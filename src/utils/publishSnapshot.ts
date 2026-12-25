import { PortfolioData } from '../types/portfolio';
import { resolveMediaBlob } from './mediaDb';

export interface PublishSyncSummary {
  exportedFiles: number;
  compressedVideo: boolean;
  skippedOversized: Array<{ name: string; sizeMB: number }>;
}

function guessExtension(blob: Blob, fallbackName?: string): string {
  const nameExt = fallbackName?.match(/\.([a-zA-Z0-9]{2,5})$/)?.[1]?.toLowerCase();
  if (nameExt) return nameExt;
  const mime = (blob.type || '').toLowerCase();
  if (mime.includes('pdf')) return 'pdf';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('quicktime')) return 'mov';
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
}

/**
 * Exports IndexedDB media + current PortfolioData into `public/published/` via the local Vite dev server
 * so the static GitHub Pages build renders the user's real works without editing UI.
 */
export async function syncPortfolioForDeployment(
  data: PortfolioData,
  onProgress?: (status: string) => void
): Promise<PublishSyncSummary> {
  await fetch('/__publish_snapshot_start', { method: 'POST' });

  const idbMeta = new Map<string, string>();
  const register = (u?: string, caption?: string) => {
    if (u && u.startsWith('idb://') && !idbMeta.has(u)) {
      idbMeta.set(u, caption || '');
    }
  };

  register(data.about.avatar, 'avatar');
  register(data.contact.qrCode, 'qrcode');
  data.hero.cards.forEach((c) => register(c.image, c.title));
  data.works.items.forEach((w) => {
    register(w.cover, `${w.id}-cover`);
    w.media.forEach((m) => register(m.url, m.caption || m.id));
  });

  const urlMap = new Map<string, string>();
  const skippedOversized: Array<{ name: string; sizeMB: number }> = [];
  let compressedVideo = false;
  let idx = 0;

  for (const [idbUrl, hint] of idbMeta.entries()) {
    idx += 1;
    onProgress?.(`正在同步素材 ${idx} / ${idbMeta.size}...`);
    const blob = await resolveMediaBlob(idbUrl);
    if (!blob) continue;

    const id = idbUrl.slice('idb://'.length).replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileNameHint = (blob as Partial<File>).name || hint;
    const ext = guessExtension(blob, fileNameHint);
    const outName = `${id}.${ext}`;

    if (blob.size > 90 * 1024 * 1024) {
      onProgress?.(`正在压缩视频以适配 GitHub 100MB 限制（${idx} / ${idbMeta.size}）...`);
    }

    const res = await fetch(
      `/__publish_snapshot_asset?name=${encodeURIComponent(outName)}`,
      {
        method: 'POST',
        body: blob,
      }
    );
    const payload = (await res.json()) as {
      ok: boolean;
      url?: string;
      compressed?: boolean;
      sizeMB?: number;
    };

    if (payload.ok && payload.url) {
      urlMap.set(idbUrl, payload.url);
      if (payload.compressed) compressedVideo = true;
    } else {
      skippedOversized.push({
        name: fileNameHint || outName,
        sizeMB: payload.sizeMB || Math.round(blob.size / (1024 * 1024)),
      });
    }
  }

  const next = structuredClone(data);
  const remap = (u: string) => urlMap.get(u) || u;

  next.about.avatar = remap(next.about.avatar);
  if (next.contact.qrCode) next.contact.qrCode = remap(next.contact.qrCode);
  next.hero.cards = next.hero.cards.map((c) => ({ ...c, image: remap(c.image) }));
  next.works.items = next.works.items.map((w) => ({
    ...w,
    cover: remap(w.cover),
    media: w.media.map((m) => ({ ...m, url: remap(m.url) })),
  }));

  onProgress?.('正在写入静态页面配置...');
  await fetch('/__publish_snapshot_json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(next, null, 2),
  });

  return {
    exportedFiles: urlMap.size,
    compressedVideo,
    skippedOversized,
  };
}
