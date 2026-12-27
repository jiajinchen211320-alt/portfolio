import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  GripVertical,
  ImagePlus,
  Link2,
  Maximize2,
  RotateCcw,
  Trash2,
  Video,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WorkIntroPanel, WorkItem, WorkMediaItem } from '../types/portfolio';
import { deleteMediaBlob, publicAssetUrl, resolveMediaUrl, saveMediaBlob } from '../utils/mediaDb';
import { copyTextToClipboard } from '../utils/clipboard';
import { prefetchPdf } from '../utils/pdfCache';
import { InlineText } from './InlineText';
import { PdfBookViewer } from './PdfBookViewer';

interface WorkDetailModalProps {
  work: WorkItem;
  workIndex?: number;
  totalWorks?: number;
  isPreview: boolean;
  onPrevWork?: () => void;
  onNextWork?: () => void;
  onUpdateWork: (updated: WorkItem) => void;
  onClose: () => void;
}

const ResolvedMediaImg: React.FC<{
  url: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  draggable?: boolean;
  onClick?: () => void;
}> = ({ url, alt, className, style, draggable, onClick }) => {
  const [src, setSrc] = useState(
    url.startsWith('idb://') ? '' : publicAssetUrl(url)
  );

  useEffect(() => {
    let mounted = true;
    if (!url.startsWith('idb://')) {
      setSrc(publicAssetUrl(url));
      return;
    }
    resolveMediaUrl(url).then((resolved) => {
      if (mounted) setSrc(resolved);
    });
    return () => {
      mounted = false;
    };
  }, [url]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      draggable={draggable}
      decoding="async"
      loading="lazy"
      onClick={onClick}
    />
  );
};

function parseEmbedVideoUrl(rawUrl: string): { kind: 'iframe'; embedUrl: string } | { kind: 'local-path' } | { kind: 'video' } {
  const trimmed = rawUrl.trim();
  if (
    !trimmed.startsWith('/assets/') &&
    !trimmed.startsWith('/published/') &&
    /^(\/|file:\/\/|[a-zA-Z]:\\)/.test(trimmed)
  ) {
    return { kind: 'local-path' };
  }
  const bvMatch = trimmed.match(/bilibili\.com\/video\/(BV[0-9A-Za-z]+)/i);
  if (bvMatch) {
    return {
      kind: 'iframe',
      embedUrl: `https://player.bilibili.com/player.html?bvid=${bvMatch[1]}&page=1&high_quality=1&as_wide=1&autoplay=0`,
    };
  }
  const ytMatch =
    trimmed.match(/youtube\.com\/watch\?v=([0-9A-Za-z_-]+)/i) ||
    trimmed.match(/youtu\.be\/([0-9A-Za-z_-]+)/i);
  if (ytMatch) {
    return {
      kind: 'iframe',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
    };
  }
  return { kind: 'video' };
}

const ResolvedVideoPlayer: React.FC<{ url: string }> = ({ url }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [src, setSrc] = useState(
    url.startsWith('idb://') ? '' : publicAssetUrl(url)
  );
  const [decodeError, setDecodeError] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [audioState, setAudioState] = useState<'idle' | 'decoding' | 'silent'>('idle');

  const parsed = parseEmbedVideoUrl(url);

  useEffect(() => {
    let mounted = true;
    setDecodeError(false);
    setAudioState('idle');
    if (!url.startsWith('idb://')) {
      setSrc(publicAssetUrl(url));
      return;
    }
    resolveMediaUrl(url).then((resolved) => {
      if (mounted) setSrc(resolved);
    });
    return () => {
      mounted = false;
    };
  }, [url]);

  const syncVolumeState = () => {
    const v = videoRef.current;
    if (!v) return;
    setIsMuted(v.muted);
    setVolume(v.volume);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted || v.volume === 0) {
      v.muted = false;
      if (v.volume === 0) v.volume = 1;
    } else {
      v.muted = true;
    }
    syncVolumeState();
  };

  const handleVolumeChange = (nextVol: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = nextVol;
    v.muted = nextVol === 0;
    syncVolumeState();
  };

  const probeAudioTrack = () => {
    const v = videoRef.current as
      | (HTMLVideoElement & {
          webkitAudioDecodedByteCount?: number;
          mozHasAudio?: boolean;
        })
      | null;
    if (!v || v.paused || v.currentTime < 0.6) return;
    if (typeof v.webkitAudioDecodedByteCount === 'number') {
      setAudioState(v.webkitAudioDecodedByteCount > 0 ? 'decoding' : 'silent');
    } else if (typeof v.mozHasAudio === 'boolean') {
      setAudioState(v.mozHasAudio ? 'decoding' : 'silent');
    }
  };

  if (parsed.kind === 'local-path') {
    return (
      <div className="video-error-box">
        <AlertCircle size={20} />
        <p>浏览器禁止通过链接直接读取本机磁盘路径</p>
        <span>请点上方「上传视频」按钮选择电脑里的视频文件即可播放。</span>
      </div>
    );
  }

  if (parsed.kind === 'iframe') {
    return (
      <iframe
        src={parsed.embedUrl}
        className="detail-video-iframe"
        allowFullScreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        title="嵌入视频播放器"
      />
    );
  }

  if (!src) {
    return <div className="video-loading-box">正在加载视频...</div>;
  }

  if (decodeError) {
    const looksLikeWebpage =
      /^https?:\/\//i.test(url) && !/\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(url);
    return (
      <div className="video-error-box">
        <AlertCircle size={20} />
        <p>
          {looksLikeWebpage
            ? '该链接不是可直连播放的视频文件（可能为网页链接或防盗链限制）'
            : '当前浏览器无法加载或解码该视频'}
        </p>
        <span>
          {looksLikeWebpage
            ? '请填写以 .mp4 / .webm 结尾的视频直链、B 站视频链接，或下载后点上方「上传视频」直接导入本地文件。'
            : '若为本地或云端视频，请确认链接可公开访问且采用 H.264 编码的 MP4 格式。'}
        </span>
      </div>
    );
  }

  return (
    <div className="detail-video-wrap">
      <div className="detail-video-bar">
        <span className="pdf-badge">VIDEO</span>
        <button
          type="button"
          className={`pdf-action-btn ${isMuted || volume === 0 ? 'is-muted-warn' : ''}`}
          onClick={toggleMute}
          aria-label={isMuted || volume === 0 ? '取消静音' : '静音'}
        >
          {isMuted || volume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
          {isMuted || volume === 0 ? '取消静音' : `${Math.round(volume * 100)}%`}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={isMuted ? 0 : volume}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          className="video-volume-slider"
          aria-label="视频音量"
        />
        <span className="video-audio-status">
          {isMuted || volume === 0
            ? '已静音 · 点左侧喇叭恢复'
            : audioState === 'decoding'
              ? '音频正常 · 无声请看顶部标签 🔇'
              : audioState === 'silent'
                ? '未检测到可解码音轨'
                : '默认已开启声音'}
        </span>
        <button
          type="button"
          className="pdf-action-btn"
          onClick={() => videoRef.current?.requestFullscreen?.()}
        >
          <Maximize2 size={12} /> 全屏播放
        </button>
      </div>
      <video
        ref={videoRef}
        key={src}
        src={src}
        controls
        playsInline
        preload="metadata"
        {...({ referrerPolicy: 'no-referrer' } as Record<string, string>)}
        onLoadedMetadata={syncVolumeState}
        onVolumeChange={syncVolumeState}
        onTimeUpdate={probeAudioTrack}
        onError={() => setDecodeError(true)}
      />
    </div>
  );
};

export const WorkDetailModal: React.FC<WorkDetailModalProps> = ({
  work,
  workIndex = 0,
  totalWorks = 1,
  isPreview,
  onPrevWork,
  onNextWork,
  onUpdateWork,
  onClose,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const mediaItemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const fullscreenPdfRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [modalScrollEl, setModalScrollEl] = useState<HTMLDivElement | null>(null);
  const [fullscreenScrollEl, setFullscreenScrollEl] =
    useState<HTMLDivElement | null>(null);
  const [videoUrlInputOpen, setVideoUrlInputOpen] = useState(false);
  const [videoUrlDraft, setVideoUrlDraft] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [draggedMediaId, setDraggedMediaId] = useState<string | null>(null);
  const [dragOverMediaId, setDragOverMediaId] = useState<string | null>(null);
  const [fullscreenPdf, setFullscreenPdf] = useState<{
    mediaId: string;
    pageNumber: number;
  } | null>(null);
  const [readyFsPdfIds, setReadyFsPdfIds] = useState<string[]>([]);
  const [draftPanel, setDraftPanel] = useState<WorkIntroPanel>(
    work.introPanel || {
      projectType: '品牌 / 数字体验项目',
      background: '结合空间叙事与品牌调性，完成从视觉概念到互动落地的全链路呈现。',
      role: '视觉设计、交互原型、前端动效监修。',
    }
  );

  // Lightbox Zoom & Pan state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const imageMedia = work.media.filter((m) => m.type === 'image');
  const pdfMedia = work.media.filter((m) => m.type === 'pdf');
  const firstPdfId = pdfMedia[0]?.id ?? null;
  const targetFsIdx = fullscreenPdf
    ? pdfMedia.findIndex((p) => p.id === fullscreenPdf.mediaId)
    : -1;
  const targetPrefixReady =
    targetFsIdx >= 0 &&
    pdfMedia.slice(0, targetFsIdx + 1).every((p) => readyFsPdfIds.includes(p.id));
  const imagesCount = imageMedia.length;
  const videosCount = work.media.filter((m) => m.type === 'video').length;
  const pdfsCount = pdfMedia.length;
  const activeLightboxItem =
    lightboxIndex !== null ? imageMedia[lightboxIndex] || null : null;

  const openLightboxById = (mediaId: string) => {
    const idx = imageMedia.findIndex((m) => m.id === mediaId);
    if (idx === -1) return;
    setLightboxIndex(idx);
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  };

  const closeLightbox = () => {
    setLightboxIndex(null);
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  };

  const resetZoom = () => {
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  };

  const adjustZoom = (delta: number) => {
    setZoomScale((prev) => {
      const next = Math.max(1, Math.min(4, Number((prev + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const stepLightbox = (dir: -1 | 1) => {
    if (imageMedia.length <= 1 || lightboxIndex === null) return;
    setLightboxIndex((lightboxIndex + dir + imageMedia.length) % imageMedia.length);
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  };

  // Sync sub-states when switching works via < / >
  useEffect(() => {
    setDraftPanel(
      work.introPanel || {
        projectType: '品牌 / 数字体验项目',
        background: '结合空间叙事与品牌调性，完成从视觉概念到互动落地的全链路呈现。',
        role: '视觉设计、交互原型、前端动效监修。',
      }
    );
    setLightboxIndex(null);
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
    setFullscreenPdf(null);
    setReadyFsPdfIds([]);
    setVideoUrlInputOpen(false);
    setLinkCopied(false);
    modalScrollEl?.scrollTo({ top: 0 });
  }, [work.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!linkCopied) return;
    const t = window.setTimeout(() => setLinkCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [linkCopied]);

  const handleCopyDeepLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}${window.location.search}#work-${encodeURIComponent(work.id)}`;
    await copyTextToClipboard(shareUrl);
    setLinkCopied(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (fullscreenPdf) {
        if (e.key === 'Escape') setFullscreenPdf(null);
        return;
      }
      if (lightboxIndex === null) {
        if (e.key === 'Escape') {
          onClose();
          return;
        }
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        const isTyping = tag === 'input' || tag === 'textarea';
        if (!isTyping && totalWorks > 1) {
          if (e.key === 'ArrowLeft') onPrevWork?.();
          if (e.key === 'ArrowRight') onNextWork?.();
        }
        return;
      }
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === '+' || e.key === '=') adjustZoom(0.5);
      if (e.key === '-') adjustZoom(-0.5);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const MAX_IMAGES = 12;
  const MAX_VIDEOS = 5;
  const MAX_PDFS = 20;

  const handleAddMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'image' | 'video' | 'pdf'
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const currentCount =
      type === 'image' ? imagesCount : type === 'video' ? videosCount : pdfsCount;
    const maxAllowed =
      type === 'image' ? MAX_IMAGES : type === 'video' ? MAX_VIDEOS : MAX_PDFS;
    const remaining = Math.max(0, maxAllowed - currentCount);
    const batch = files.slice(0, remaining);
    if (batch.length === 0) return;

    const added: WorkMediaItem[] = [];
    for (const file of batch) {
      const mediaId = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      // Persist all uploaded media (videos, PDFs, and all images regardless of size) in IndexedDB
      const blobToSave =
        type === 'pdf' && file.type !== 'application/pdf'
          ? new Blob([file], { type: 'application/pdf' })
          : file;
      const idbUrl = await saveMediaBlob(mediaId, blobToSave);
      added.push({
        id: mediaId,
        type,
        url: idbUrl,
        caption: file.name,
      });
    }
    onUpdateWork({ ...work, media: [...work.media, ...added] });
  };

  const handleAddVideoUrl = () => {
    const trimmed = videoUrlDraft.trim();
    if (!trimmed || videosCount >= 5) return;
    const nextItem: WorkMediaItem = {
      id: `media-${Date.now()}`,
      type: 'video',
      url: trimmed,
      caption: '外部视频链接',
    };
    onUpdateWork({ ...work, media: [...work.media, nextItem] });
    setVideoUrlDraft('');
    setVideoUrlInputOpen(false);
  };

  const handleRemoveMedia = (item: WorkMediaItem) => {
    if (item.url.startsWith('idb://')) {
      void deleteMediaBlob(item.url);
    }
    onUpdateWork({
      ...work,
      media: work.media.filter((m) => m.id !== item.id),
    });
  };

  const handleRenameMedia = (mediaId: string, nextCaption: string) => {
    onUpdateWork({
      ...work,
      media: work.media.map((m) =>
        m.id === mediaId ? { ...m, caption: nextCaption } : m
      ),
    });
  };

  const handleReorderMedia = (fromId: string, toId: string) => {
    const fromIdx = work.media.findIndex((m) => m.id === fromId);
    const toIdx = work.media.findIndex((m) => m.id === toId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const next = [...work.media];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onUpdateWork({ ...work, media: next });
  };

  const handleAddIntroPanel = () => {
    const newPanel: WorkIntroPanel = { ...draftPanel };
    onUpdateWork({ ...work, introPanel: newPanel });
  };

  const handleSavePanel = () => {
    onUpdateWork({ ...work, introPanel: { ...draftPanel } });
  };

  const handleDeletePanel = () => {
    onUpdateWork({ ...work, introPanel: null });
  };

  return (
    <div className="modal-backdrop detail-backdrop" onClick={onClose}>
      <div
        ref={setModalScrollEl}
        className="modal-panel work-detail-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="detail-top-bar">
          <div>
            <h3>
              <InlineText
                value={work.title}
                onChange={(title) => onUpdateWork({ ...work, title })}
                editable={!isPreview}
                ariaLabel="作品标题"
              />
            </h3>
            <span className="detail-sub">
              <InlineText
                value={work.subtitle}
                onChange={(subtitle) => onUpdateWork({ ...work, subtitle })}
                editable={!isPreview}
                ariaLabel="作品副标题"
              />
            </span>
          </div>

          <div className="detail-top-actions">
            {!isPreview && (
              <>
                <button
                  type="button"
                  className="detail-pill-btn"
                  disabled={imagesCount >= MAX_IMAGES}
                  onClick={() => imageInputRef.current?.click()}
                >
                  <ImagePlus size={14} /> 添加图片 {imagesCount}/{MAX_IMAGES}
                </button>
                <button
                  type="button"
                  className="detail-pill-btn"
                  disabled={videosCount >= MAX_VIDEOS}
                  onClick={() => videoInputRef.current?.click()}
                >
                  <Video size={14} /> 上传视频 {videosCount}/{MAX_VIDEOS}
                </button>
                <button
                  type="button"
                  className="detail-pill-btn"
                  disabled={videosCount >= MAX_VIDEOS}
                  onClick={() => setVideoUrlInputOpen((v) => !v)}
                >
                  <Link2 size={14} /> 视频链接
                </button>
                <button
                  type="button"
                  className="detail-pill-btn"
                  disabled={pdfsCount >= MAX_PDFS}
                  onClick={() => pdfInputRef.current?.click()}
                >
                  <FileUp size={14} /> 上传 PDF {pdfsCount}/{MAX_PDFS}
                </button>
                {!work.introPanel && (
                  <button
                    type="button"
                    className="detail-pill-btn is-accent"
                    onClick={handleAddIntroPanel}
                  >
                    <FileText size={14} /> 添加介绍面板
                  </button>
                )}
              </>
            )}
            <div className="detail-work-pager">
              {totalWorks > 1 && (
                <>
                  <button
                    type="button"
                    className="icon-close-btn"
                    onClick={onPrevWork}
                    aria-label="上一件作品"
                    title="上一件作品 (←)"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="detail-work-counter">
                    {String(workIndex + 1).padStart(2, '0')} /{' '}
                    {String(totalWorks).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className="icon-close-btn"
                    onClick={onNextWork}
                    aria-label="下一件作品"
                    title="下一件作品 (→)"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
              <button
                type="button"
                className={`detail-pill-btn detail-copy-link-btn ${linkCopied ? 'is-done' : ''}`}
                onClick={() => void handleCopyDeepLink()}
                title="复制当前作品直达链接"
              >
                {linkCopied ? <Check size={13} /> : <Link2 size={13} />}
                {linkCopied ? '已复制链接' : '复制直链'}
              </button>
              <button
                type="button"
                className="icon-close-btn"
                onClick={onClose}
                aria-label="关闭作品详情"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        {!isPreview && videoUrlInputOpen && (
          <div className="video-url-bar">
            <input
              type="url"
              value={videoUrlDraft}
              onChange={(e) => setVideoUrlDraft(e.target.value)}
              placeholder="粘贴 .mp4/.webm 视频直链，或 B 站 (bilibili.com/video/BV...) / YouTube 链接"
            />
            <button
              type="button"
              className="btn-theme-sm"
              onClick={handleAddVideoUrl}
            >
              添加视频
            </button>
            <button
              type="button"
              className="btn-ghost-sm"
              onClick={() => setVideoUrlInputOpen(false)}
            >
              取消
            </button>
          </div>
        )}

        {work.media.length > 1 && (
          <div className="media-jump-strip" aria-label="快速定位素材">
            {work.media.map((item, idx) => (
              <div
                key={`jump-${item.id}`}
                role="button"
                tabIndex={0}
                draggable={!isPreview}
                title={isPreview ? undefined : '拖拽可调整展示顺序 · 点击快速定位'}
                className={`media-jump-pill ${!isPreview ? 'is-sortable' : ''} ${
                  draggedMediaId === item.id ? 'is-dragging' : ''
                } ${
                  dragOverMediaId === item.id && draggedMediaId !== item.id
                    ? 'is-drag-target'
                    : ''
                }`}
                onClick={() => {
                  const el = mediaItemRefs.current.get(item.id);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const el = mediaItemRefs.current.get(item.id);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                onDragStart={(e) => {
                  if (isPreview) return;
                  setDraggedMediaId(item.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', item.id);
                }}
                onDragOver={(e) => {
                  if (isPreview) return;
                  const fromId = draggedMediaId || e.dataTransfer.getData('text/plain');
                  if (!fromId || fromId === item.id) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverMediaId !== item.id) setDragOverMediaId(item.id);
                }}
                onDragLeave={() => {
                  if (dragOverMediaId === item.id) setDragOverMediaId(null);
                }}
                onDrop={(e) => {
                  if (isPreview) return;
                  e.preventDefault();
                  const fromId = draggedMediaId || e.dataTransfer.getData('text/plain');
                  if (fromId && fromId !== item.id) {
                    handleReorderMedia(fromId, item.id);
                  }
                  setDraggedMediaId(null);
                  setDragOverMediaId(null);
                }}
                onDragEnd={() => {
                  setDraggedMediaId(null);
                  setDragOverMediaId(null);
                }}
              >
                {!isPreview && (
                  <GripVertical size={12} className="jump-grip" aria-hidden="true" />
                )}
                <span className="jump-type">
                  {item.type === 'pdf' ? 'PDF' : item.type === 'video' ? '视频' : '图'}
                </span>
                <span>{item.caption || `素材 ${idx + 1}`}</span>
              </div>
            ))}
            {!isPreview && (
              <span className="media-sort-hint">拖拽标签可自由排序</span>
            )}
          </div>
        )}

        <div
          key={work.id}
          className={`detail-content-grid detail-switch-stage ${
            work.introPanel ? 'has-panel' : ''
          }`}
        >
          {work.introPanel && (
            <aside className="detail-intro-panel">
              <div className="intro-panel-head">
                <div className="intro-panel-badge">项目介绍</div>
                {!isPreview && (
                  <div className="intro-form-actions">
                    <button
                      type="button"
                      className="btn-theme-sm"
                      onClick={handleSavePanel}
                    >
                      保存内容
                    </button>
                    <button
                      type="button"
                      className="btn-danger-sm"
                      onClick={handleDeletePanel}
                    >
                      删除面板
                    </button>
                  </div>
                )}
              </div>
              {isPreview ? (
                <div className="intro-readonly">
                  <div>
                    <label>项目类型</label>
                    <p>{work.introPanel.projectType}</p>
                  </div>
                  <div>
                    <label>项目背景</label>
                    <p>{work.introPanel.background}</p>
                  </div>
                  <div>
                    <label>我的职责</label>
                    <p>{work.introPanel.role}</p>
                  </div>
                </div>
              ) : (
                <div className="intro-form">
                  <label>
                    <span>项目类型</span>
                    <textarea
                      rows={3}
                      value={draftPanel.projectType}
                      onChange={(e) =>
                        setDraftPanel((p) => ({ ...p, projectType: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>项目背景</span>
                    <textarea
                      rows={3}
                      value={draftPanel.background}
                      onChange={(e) =>
                        setDraftPanel((p) => ({ ...p, background: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>我的职责</span>
                    <textarea
                      rows={3}
                      value={draftPanel.role}
                      onChange={(e) =>
                        setDraftPanel((p) => ({ ...p, role: e.target.value }))
                      }
                    />
                  </label>
                </div>
              )}
            </aside>
          )}

          <div className="detail-media-feed">
            {work.media.length === 0 ? (
              <div className="detail-empty">
                <p>暂无作品详情素材</p>
                {!isPreview && (
                  <span>点击上方「添加图片」、「上传视频」或「上传 PDF」上传内容</span>
                )}
              </div>
            ) : (
              work.media.map((item) => (
                <div
                  key={item.id}
                  ref={(el) => {
                    if (el) mediaItemRefs.current.set(item.id, el);
                    else mediaItemRefs.current.delete(item.id);
                  }}
                  className="detail-media-card"
                >
                  {item.type === 'image' ? (
                    <button
                      type="button"
                      className="detail-image-trigger"
                      onClick={() => openLightboxById(item.id)}
                      aria-label={`放大查看 ${item.caption || work.title}`}
                    >
                      <ResolvedMediaImg
                        url={item.url}
                        alt={item.caption || work.title}
                      />
                      <span className="detail-zoom-hint">
                        <Maximize2 size={13} /> 点击放大查看
                      </span>
                    </button>
                  ) : item.type === 'pdf' ? (
                    <PdfBookViewer
                      url={item.url}
                      caption={item.caption}
                      editable={!isPreview}
                      priority={item.id === firstPdfId}
                      scrollRoot={modalScrollEl}
                      onReady={() => {
                        if (item.id === firstPdfId && pdfMedia[1]) {
                          prefetchPdf(pdfMedia[1].url);
                        }
                      }}
                      onRename={(next) => handleRenameMedia(item.id, next)}
                      onExpand={(pageNumber = 1) => {
                        setReadyFsPdfIds([]);
                        setFullscreenPdf({
                          mediaId: item.id,
                          pageNumber,
                        });
                      }}
                    />
                  ) : (
                    <ResolvedVideoPlayer url={item.url} />
                  )}
                  <div className="detail-media-footer">
                    <InlineText
                      value={item.caption || ''}
                      onChange={(next) => handleRenameMedia(item.id, next)}
                      editable={!isPreview}
                      placeholder="点击输入作品名称"
                      ariaLabel="编辑素材名称"
                      className="media-footer-name"
                    />
                    {!isPreview && (
                      <button
                        type="button"
                        className="media-del-btn"
                        onClick={() => handleRemoveMedia(item)}
                      >
                        <Trash2 size={13} /> 移除
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => handleAddMedia(e, 'image')}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          hidden
          onChange={(e) => handleAddMedia(e, 'video')}
        />
        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => handleAddMedia(e, 'pdf')}
        />
      </div>

      {/* Fullscreen PDF Viewer Lightbox */}
      {fullscreenPdf && (
        <div
          className="lightbox-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setFullscreenPdf(null);
          }}
        >
          <div className="lightbox-topbar" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-caption">
              <strong>{work.title}</strong>
              <span>
                {pdfMedia.find((p) => p.id === fullscreenPdf.mediaId)?.caption ||
                  'PDF 连续放大浏览'}
                {' · '}滚轮上下连续滑动跨文档浏览 · Esc 退出
              </span>
            </div>
            <div className="lightbox-pdf-top-actions">
              {pdfMedia.length > 1 && (
                <div className="lightbox-pdf-pills">
                  {pdfMedia.map((pdf, idx) => (
                    <button
                      key={`fs-jump-${pdf.id}`}
                      type="button"
                      className="media-jump-pill"
                      onClick={() => {
                        const el = fullscreenPdfRefs.current.get(pdf.id);
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                    >
                      <span className="jump-type">PDF {idx + 1}</span>
                      <span>{pdf.caption || `文档 ${idx + 1}`}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="lightbox-controls">
                <button
                  type="button"
                  className="lightbox-ctrl-btn is-close"
                  onClick={() => setFullscreenPdf(null)}
                  aria-label="关闭 PDF 全屏"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          </div>
          <div
            ref={setFullscreenScrollEl}
            className="lightbox-pdf-stage"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFullscreenPdf(null);
              else e.stopPropagation();
            }}
          >
            {pdfMedia.map((pdf, fsIdx) => (
              <div
                key={`fs-${pdf.id}`}
                ref={(el) => {
                  if (el) fullscreenPdfRefs.current.set(pdf.id, el);
                  else fullscreenPdfRefs.current.delete(pdf.id);
                }}
                className="lightbox-pdf-card"
              >
                <PdfBookViewer
                  url={pdf.url}
                  caption={pdf.caption}
                  editable={!isPreview}
                  fullscreen
                  priority={targetFsIdx < 0 || fsIdx <= targetFsIdx}
                  onRename={(next) => handleRenameMedia(pdf.id, next)}
                  initialPage={
                    pdf.id === fullscreenPdf.mediaId
                      ? fullscreenPdf.pageNumber
                      : undefined
                  }
                  readyToScroll={targetPrefixReady}
                  scrollRoot={fullscreenScrollEl}
                  onReady={() =>
                    setReadyFsPdfIds((prev) =>
                      prev.includes(pdf.id) ? prev : [...prev, pdf.id]
                    )
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fullscreen Interactive Lightbox Zoom Viewer */}
      {activeLightboxItem && (
        <div
          className="lightbox-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            closeLightbox();
          }}
          onWheel={(e) => {
            e.stopPropagation();
            adjustZoom(e.deltaY < 0 ? 0.25 : -0.25);
          }}
        >
          <div className="lightbox-topbar" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-caption">
              <strong>{work.title}</strong>
              <span>
                {activeLightboxItem.caption || '作品图片'}
                {imageMedia.length > 1 &&
                  ` · ${(lightboxIndex ?? 0) + 1} / ${imageMedia.length}`}
              </span>
            </div>

            <div className="lightbox-controls">
              <button
                type="button"
                className="lightbox-ctrl-btn"
                onClick={() => adjustZoom(-0.5)}
                disabled={zoomScale <= 1}
                aria-label="缩小"
              >
                <ZoomOut size={16} />
              </button>
              <span className="lightbox-scale-label">
                {Math.round(zoomScale * 100)}%
              </span>
              <button
                type="button"
                className="lightbox-ctrl-btn"
                onClick={() => adjustZoom(0.5)}
                disabled={zoomScale >= 4}
                aria-label="放大"
              >
                <ZoomIn size={16} />
              </button>
              <button
                type="button"
                className="lightbox-ctrl-btn"
                onClick={resetZoom}
                disabled={zoomScale === 1 && pan.x === 0 && pan.y === 0}
                aria-label="重置缩放"
                title="恢复适应屏幕"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="lightbox-ctrl-btn is-close"
                onClick={closeLightbox}
                aria-label="关闭大图"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {imageMedia.length > 1 && (
            <>
              <button
                type="button"
                className="lightbox-nav-btn left"
                onClick={(e) => {
                  e.stopPropagation();
                  stepLightbox(-1);
                }}
                aria-label="上一张"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                className="lightbox-nav-btn right"
                onClick={(e) => {
                  e.stopPropagation();
                  stepLightbox(1);
                }}
                aria-label="下一张"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <div
            className={`lightbox-stage ${zoomScale > 1 ? 'is-zoomed' : ''}`}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => {
              if (zoomScale <= 1) return;
              dragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onMouseMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                dragRef.current.moved = true;
              }
              setPan({
                x: dragRef.current.origX + dx,
                y: dragRef.current.origY + dy,
              });
            }}
            onMouseUp={() => {
              dragRef.current.active = false;
            }}
            onMouseLeave={() => {
              dragRef.current.active = false;
            }}
          >
            <ResolvedMediaImg
              url={activeLightboxItem.url}
              alt={activeLightboxItem.caption || work.title}
              draggable={false}
              className="lightbox-img"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomScale})`,
              }}
              onClick={() => {
                if (dragRef.current.moved) {
                  dragRef.current.moved = false;
                  return;
                }
                if (zoomScale === 1) {
                  setZoomScale(2);
                } else {
                  resetZoom();
                }
              }}
            />
          </div>

          <div className="lightbox-hint-bar">
            滚轮或点击图片缩放 · 放大后可拖拽查看细节 · Esc 关闭
          </div>
        </div>
      )}
    </div>
  );
};
