import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { resolveMediaBlob, resolveMediaUrl } from './mediaDb';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface CachedPdfEntry {
  doc: pdfjsLib.PDFDocumentProxy;
  blobUrl: string;
  defaultRatio: number;
  numPages: number;
}

const MAX_CACHED_DOCS = 12;
const docCache = new Map<string, Promise<CachedPdfEntry>>();
const resolvedKeys = new Set<string>();

function touchLru(key: string) {
  const existing = docCache.get(key);
  if (!existing) return;
  docCache.delete(key);
  docCache.set(key, existing);
}

function evictOverflow() {
  while (docCache.size > MAX_CACHED_DOCS) {
    const oldestKey = docCache.keys().next().value;
    if (!oldestKey) break;
    const oldestPromise = docCache.get(oldestKey);
    docCache.delete(oldestKey);
    resolvedKeys.delete(oldestKey);
    if (oldestPromise) {
      void oldestPromise
        .then((entry) => entry.doc.cleanup())
        .catch(() => {
          // ignore
        });
    }
  }
}

export function isPdfCached(url: string): boolean {
  return resolvedKeys.has(url) || docCache.has(url);
}

export function invalidatePdfCache(url?: string): void {
  if (!url) {
    for (const p of docCache.values()) {
      void p.then((e) => e.doc.cleanup()).catch(() => undefined);
    }
    docCache.clear();
    resolvedKeys.clear();
    return;
  }
  const existing = docCache.get(url);
  docCache.delete(url);
  resolvedKeys.delete(url);
  if (existing) {
    void existing.then((e) => e.doc.cleanup()).catch(() => undefined);
  }
}

async function openPdfUncached(url: string): Promise<CachedPdfEntry> {
  const resolvedUrl = await resolveMediaUrl(url);

  let doc: pdfjsLib.PDFDocumentProxy | null = null;

  if (url.startsWith('idb://')) {
    const blob = await resolveMediaBlob(url);
    if (!blob) throw new Error('无法读取本地 PDF 缓存');
    const data = await blob.arrayBuffer();
    const task = pdfjsLib.getDocument({ data });
    doc = await task.promise;
  } else {
    if (!resolvedUrl) throw new Error('无法解析 PDF 路径');
    try {
      // HTTP Range streaming: renders Page 1 after fetching trailer + Page 1 objects
      // instead of blocking on all 50+ MB of full document bytes.
      const streamTask = pdfjsLib.getDocument({
        url: resolvedUrl,
        rangeChunkSize: 262144,
        disableAutoFetch: true,
        disableStream: false,
      });
      doc = await streamTask.promise;
    } catch {
      // Fallback for servers or environments without byte-range support
      const res = await fetch(resolvedUrl);
      if (!res.ok) throw new Error(`PDF 加载失败 (${res.status})`);
      const data = await res.arrayBuffer();
      const fallbackTask = pdfjsLib.getDocument({ data });
      doc = await fallbackTask.promise;
    }
  }

  const firstPage = await doc.getPage(1);
  const vp = firstPage.getViewport({ scale: 1 });
  const defaultRatio = vp.width > 0 ? vp.height / vp.width : 0.62;

  return {
    doc,
    blobUrl: resolvedUrl,
    defaultRatio,
    numPages: doc.numPages,
  };
}

export function loadCachedPdf(url: string): Promise<CachedPdfEntry> {
  const existing = docCache.get(url);
  if (existing) {
    touchLru(url);
    return existing;
  }

  const promise = openPdfUncached(url)
    .then((entry) => {
      resolvedKeys.add(url);
      return entry;
    })
    .catch((err) => {
      docCache.delete(url);
      resolvedKeys.delete(url);
      throw err;
    });

  docCache.set(url, promise);
  evictOverflow();
  return promise;
}

export function prefetchPdf(url: string): void {
  if (!url || docCache.has(url)) return;
  void loadCachedPdf(url).catch(() => {
    // quiet best-effort warmup
  });
}
