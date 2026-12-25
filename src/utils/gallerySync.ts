import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PortfolioData } from '../types/portfolio';
import { resolveMediaBlob, resolveMediaUrl, saveMediaBlob } from './mediaDb';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function isDefaultCardAsset(url: string): boolean {
  return !url || url.startsWith('/assets/card-') || url.startsWith('/assets/showcase-');
}

export async function storeImageFile(file: File): Promise<string> {
  const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return saveMediaBlob(id, file);
}

async function renderPdfPagesAsThumbs(
  mediaId: string,
  url: string,
  maxPages = 4
): Promise<string[]> {
  const results: string[] = [];
  try {
    let data: ArrayBuffer | null = null;
    if (url.startsWith('idb://')) {
      const blob = await resolveMediaBlob(url);
      if (blob) data = await blob.arrayBuffer();
    } else {
      const resolved = await resolveMediaUrl(url);
      if (resolved) {
        const res = await fetch(resolved);
        data = await res.arrayBuffer();
      }
    }
    if (!data) return results;

    const doc = await pdfjsLib.getDocument({ data }).promise;
    const count = Math.min(doc.numPages, maxPages);
    for (let p = 1; p <= count; p++) {
      const thumbId = `pdf-thumb-${mediaId}-p${p}`;
      const existing = await resolveMediaUrl(`idb://${thumbId}`);
      if (existing) {
        results.push(`idb://${thumbId}`);
        continue;
      }
      const page = await doc.getPage(p);
      const base = page.getViewport({ scale: 1 });
      const scale = 680 / base.width;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) continue;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, 'image/webp', 0.88)
      );
      if (blob) {
        const key = await saveMediaBlob(thumbId, blob);
        results.push(key);
      }
    }
    await doc.cleanup();
  } catch {
    // ignore invalid PDF
  }
  return results;
}

/**
 * Collects at most 1 clean representative image per work (cover first, else first
 * image or PDF page 1) so the Hero wall stays diverse without repeating one project.
 */
export async function collectUploadedWorkImages(
  data: PortfolioData
): Promise<string[]> {
  const pool: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (u: string) => {
    if (u && !isDefaultCardAsset(u) && !seen.has(u)) {
      seen.add(u);
      pool.push(u);
      return true;
    }
    return false;
  };

  for (const work of data.works.items) {
    if (pushUnique(work.cover)) continue;
    const firstImg = work.media.find((m) => m.type === 'image');
    if (firstImg && pushUnique(firstImg.url)) continue;
    const firstPdf = work.media.find((m) => m.type === 'pdf');
    if (firstPdf) {
      const thumbs = await renderPdfPagesAsThumbs(firstPdf.id, firstPdf.url, 1);
      if (thumbs[0]) pushUnique(thumbs[0]);
    }
  }

  return pool;
}
