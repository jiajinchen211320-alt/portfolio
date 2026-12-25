import * as pdfjsLib from 'pdfjs-dist';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import { PortfolioData, WorkMediaItem } from '../types/portfolio';
import { isDefaultCardAsset } from './gallerySync';
import { resolveMediaBlob, saveMediaBlob } from './mediaDb';

const DB_NAME = 'portfolio_exhibition_media_v1';
const STORE_NAME = 'blobs';

export type RecoveryRole =
  | 'ignore'
  | 'avatar'
  | 'qr'
  | 'cover-w1'
  | 'cover-w2'
  | 'cover-w3'
  | 'cover-w4'
  | 'cover-w5'
  | 'media-w1'
  | 'media-w2'
  | 'media-w3'
  | 'media-w4'
  | 'media-w5';

export interface RecoveredBlobEntry {
  id: string;
  url: string;
  name: string;
  mime: string;
  size: number;
  kind: 'pdf' | 'video' | 'image';
  previewUrl: string;
  pdfPages?: number;
  timestamp: number;
  suggestedRole: RecoveryRole;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function inferKind(blob: Blob, name: string): 'pdf' | 'video' | 'image' | null {
  const mime = (blob.type || '').toLowerCase();
  const lower = name.toLowerCase();
  if (mime === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(lower)) return 'video';
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|avif)$/.test(lower)) {
    return 'image';
  }
  return null;
}

function inferTimestamp(id: string, blob: Blob): number {
  const match = id.match(/(?:media|img)-(\d{13})/);
  if (match) return Number(match[1]);
  const lm = (blob as Partial<File>).lastModified;
  return typeof lm === 'number' && lm > 0 ? lm : 0;
}

function suggestRole(
  id: string,
  name: string,
  kind: 'pdf' | 'video' | 'image'
): RecoveryRole {
  const lower = name.toLowerCase();
  const isCoverKey = id.startsWith('img-');

  if (/春枫|chunfeng|东海湾/.test(lower)) {
    return isCoverKey && kind === 'image' ? 'cover-w1' : 'media-w1';
  }
  if (/阿东|旺炉|烧烤|adong|wanglu/.test(lower)) {
    return isCoverKey && kind === 'image' ? 'cover-w2' : 'media-w2';
  }
  if (/三样|dapaidang/.test(lower) || lower === '5.pdf') {
    return isCoverKey && kind === 'image' ? 'cover-w3' : 'media-w3';
  }
  if (/杨梅|桃园|商标|bayberry|taoyuan/.test(lower)) {
    return isCoverKey && kind === 'image' ? 'cover-w4' : 'media-w4';
  }
  if (/yanna|晏纳|荆见|jingjian|竞赛|作品集|4k/.test(lower)) {
    return isCoverKey && kind === 'image' ? 'cover-w5' : 'media-w5';
  }

  if (kind === 'video') return 'media-w5';
  if (kind === 'pdf') return 'media-w5';
  if (isCoverKey) return 'cover-w1';
  return 'media-w4';
}

async function renderPdfThumbPreview(blob: Blob): Promise<{
  previewUrl: string;
  numPages: number;
}> {
  try {
    const buf = await blob.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: buf }).promise;
    const numPages = doc.numPages;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = 320 / Math.max(1, base.width);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    }
    await doc.cleanup();
    return { previewUrl: canvas.toDataURL('image/webp', 0.85), numPages };
  } catch {
    return { previewUrl: '', numPages: 0 };
  }
}

export function collectReferencedIdbKeys(data: PortfolioData): Set<string> {
  const keys = new Set<string>();
  const add = (u?: string) => {
    if (u && u.startsWith('idb://')) keys.add(u.slice('idb://'.length));
  };
  add(data.about.avatar);
  add(data.contact.qrCode);
  data.hero.cards.forEach((c) => add(c.image));
  data.works.items.forEach((w) => {
    add(w.cover);
    w.media.forEach((m) => add(m.url));
  });
  return keys;
}

export function hasOnlyDefaultMedia(data: PortfolioData): boolean {
  return (
    isDefaultCardAsset(data.about.avatar) ||
    data.about.avatar === '/assets/avatar-default.svg'
  ) &&
    data.works.items.every(
      (w) =>
        isDefaultCardAsset(w.cover) &&
        w.media.every((m) => isDefaultCardAsset(m.url))
    );
}

function findCurrentRole(url: string, data: PortfolioData): RecoveryRole | null {
  if (data.about.avatar === url) return 'avatar';
  if (data.contact.qrCode === url) return 'qr';
  for (const w of data.works.items) {
    if (w.cover === url && ['w1', 'w2', 'w3', 'w4', 'w5'].includes(w.id)) {
      return `cover-${w.id}` as RecoveryRole;
    }
    if (
      w.media.some((m) => m.url === url) &&
      ['w1', 'w2', 'w3', 'w4', 'w5'].includes(w.id)
    ) {
      return `media-${w.id}` as RecoveryRole;
    }
  }
  return null;
}

/**
 * Scans IndexedDB for surviving user-uploaded files (PDFs, videos, cover/gallery images).
 * When `includeAssigned` is true, returns ALL stored files with their current assignment so users can reassign mis-matched items.
 */
export async function scanIndexedDbMedia(
  currentData: PortfolioData,
  includeAssigned = false
): Promise<RecoveredBlobEntry[]> {
  try {
    const db = await openMediaDb();
    const rawEntries: Array<{ id: string; blob: Blob }> = await new Promise(
      (resolve, reject) => {
        const list: Array<{ id: string; blob: Blob }> = [];
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) {
            resolve(list);
            return;
          }
          const id = String(cursor.key);
          const blob = cursor.value as Blob;
          if (
            blob instanceof Blob &&
            !id.startsWith('pdf-thumb-') &&
            !id.startsWith('pdf-cover-')
          ) {
            list.push({ id, blob });
          }
          cursor.continue();
        };
        req.onerror = () => reject(req.error);
      }
    );

    const referenced = collectReferencedIdbKeys(currentData);
    const targets = includeAssigned
      ? rawEntries
      : rawEntries.filter((e) => !referenced.has(e.id));

    const results: RecoveredBlobEntry[] = [];
    for (const { id, blob } of targets) {
      const fileName = (blob as Partial<File>).name || id;
      const kind = inferKind(blob, fileName);
      if (!kind) continue;

      let previewUrl = '';
      let pdfPages: number | undefined;
      if (kind === 'image' || kind === 'video') {
        previewUrl = URL.createObjectURL(blob);
      } else if (kind === 'pdf') {
        const rendered = await renderPdfThumbPreview(blob);
        previewUrl = rendered.previewUrl;
        pdfPages = rendered.numPages;
      }

      const url = `idb://${id}`;
      const existingRole = includeAssigned ? findCurrentRole(url, currentData) : null;

      results.push({
        id,
        url,
        name: fileName,
        mime: blob.type || kind,
        size: blob.size,
        kind,
        previewUrl,
        pdfPages,
        timestamp: inferTimestamp(id, blob),
        suggestedRole: existingRole ?? suggestRole(id, fileName, kind),
      });
    }

    results.sort((a, b) => a.timestamp - b.timestamp);
    return results;
  } catch {
    return [];
  }
}

export async function scanOrphanIndexedDbMedia(
  currentData: PortfolioData
): Promise<RecoveredBlobEntry[]> {
  return scanIndexedDbMedia(currentData, false);
}

export const RECENT_USER_TEXT_PATCH = {
  aboutBio:
    '「视觉设计 × 广告文案」复合型创作者，兼具广告设计与数字媒体艺术专业背景。具备实体餐饮及地方品牌线下商业落地实战经验，擅长将品牌定位、传播文案与视觉识别一体化表达；持有二级广告设计师（国家技师）以及福建省泉州市人社局授予“泉州市技术能手”荣誉称号，屡获全国及省级视觉/广告技能大赛一、二等奖，熟练覆盖平面、动态、3D 及 AI 辅助创作工具链。',
  nowText: '福建 · 2005.03',
  note4Text: 'PS / AI/ Figma / Ae/ C4D /Blender /Agent工具等',
  contactDesc:
    '坐标福建（邮箱 a2193271699@126.com），欢迎联系交流品牌视觉设计、广告创意文案、三维动态制作或线下商业落地合作。',
  contactTag1: '福建',
};

export function applyRecoveredMediaToPortfolio(
  base: PortfolioData,
  entries: RecoveredBlobEntry[],
  roleMap: Record<string, RecoveryRole>,
  applyTextPatch: boolean
): PortfolioData {
  let next: PortfolioData = structuredClone(base);

  if (applyTextPatch) {
    next.about.bio = RECENT_USER_TEXT_PATCH.aboutBio;
    next.about.statusBadge = {
      ...next.about.statusBadge,
      visible: true,
      text: RECENT_USER_TEXT_PATCH.nowText,
    };
    if (next.about.notes[3]) {
      next.about.notes[3] = {
        ...next.about.notes[3],
        text: RECENT_USER_TEXT_PATCH.note4Text,
      };
    }
    next.contact.description = RECENT_USER_TEXT_PATCH.contactDesc;
    if (next.contact.tags[0] === '福建泉州') {
      next.contact.tags[0] = RECENT_USER_TEXT_PATCH.contactTag1;
    }
  }

  for (const entry of entries) {
    const role = roleMap[entry.id] ?? entry.suggestedRole;

    // Detach from any previous slot so reassigning an existing asset moves it cleanly without duplicates
    if (next.about.avatar === entry.url && role !== 'avatar') {
      next.about.avatar = DEFAULT_PORTFOLIO.about.avatar;
    }
    if (next.contact.qrCode === entry.url && role !== 'qr') {
      next.contact.qrCode = '';
    }
    next.works.items = next.works.items.map((w) => {
      const def = DEFAULT_PORTFOLIO.works.items.find((d) => d.id === w.id);
      const nextCover =
        w.cover === entry.url && role !== `cover-${w.id}`
          ? def?.cover || '/assets/card-creative.svg'
          : w.cover;
      const nextMedia =
        role === `media-${w.id}`
          ? w.media
          : w.media.filter((m) => m.url !== entry.url);
      return { ...w, cover: nextCover, media: nextMedia };
    });

    if (role === 'ignore') continue;

    if (role === 'avatar' && entry.kind === 'image') {
      next.about.avatar = entry.url;
      continue;
    }
    if (role === 'qr' && entry.kind === 'image') {
      next.contact.qrCode = entry.url;
      continue;
    }

    if (role.startsWith('cover-') && entry.kind === 'image') {
      const workId = role.slice('cover-'.length);
      next.works.items = next.works.items.map((w) =>
        w.id === workId ? { ...w, cover: entry.url } : w
      );
      continue;
    }

    if (role.startsWith('media-')) {
      const workId = role.slice('media-'.length);
      next.works.items = next.works.items.map((w) => {
        if (w.id !== workId) return w;
        if (w.media.some((m) => m.url === entry.url)) return w;
        const filtered = w.media.filter((m) => !isDefaultCardAsset(m.url));
        const restoredItem: WorkMediaItem = {
          id: entry.id,
          type: entry.kind,
          url: entry.url,
          caption: entry.name === entry.id ? `${w.title} 素材` : entry.name,
        };
        return { ...w, media: [...filtered, restoredItem] };
      });
    }
  }

  return next;
}

/**
 * Generates covers from Page 1 of restored PDFs for any work still showing a default SVG placeholder.
 */
export async function fillMissingCoversFromPdfs(
  data: PortfolioData
): Promise<PortfolioData> {
  const next = structuredClone(data);
  for (let i = 0; i < next.works.items.length; i++) {
    const work = next.works.items[i];
    if (!isDefaultCardAsset(work.cover)) continue;
    const pdfItem = work.media.find((m) => m.type === 'pdf' && m.url.startsWith('idb://'));
    if (!pdfItem) continue;
    try {
      const blob = await resolveMediaBlob(pdfItem.url);
      if (!blob) continue;
      const buf = await blob.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: buf }).promise;
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const scale = 720 / Math.max(1, base.width);
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        const imgBlob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/webp', 0.9)
        );
        if (imgBlob) {
          work.cover = await saveMediaBlob(`pdf-cover-${work.id}-${Date.now()}`, imgBlob);
        }
      }
      await doc.cleanup();
    } catch {
      // ignore invalid pdf
    }
  }
  return next;
}
