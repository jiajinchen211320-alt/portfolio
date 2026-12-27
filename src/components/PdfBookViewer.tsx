import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { isPdfCached, loadCachedPdf } from '../utils/pdfCache';
import { InlineText } from './InlineText';

interface PdfBookViewerProps {
  url: string;
  caption?: string;
  editable?: boolean;
  fullscreen?: boolean;
  priority?: boolean;
  initialPage?: number;
  readyToScroll?: boolean;
  scrollRoot?: HTMLElement | null;
  onExpand?: (pageNumber?: number) => void;
  onRename?: (nextCaption: string) => void;
  onReady?: () => void;
}

interface PdfPageSlotProps {
  doc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  targetWidth: number;
  defaultRatio: number;
  fullscreen: boolean;
  viewportRoot: HTMLElement | null;
  clickable?: boolean;
  onClickPage?: (page: number) => void;
  onBecomeCurrent: (page: number) => void;
  registerRef: (page: number, el: HTMLDivElement | null) => void;
}

/**
 * Lazy-rendered PDF page slot:
 * - Only renders to <canvas> when within ±750px of the scroll viewport
 * - Cleans up far-away canvases to stay memory-light & 60fps smooth
 */
const PdfPageSlot: React.FC<PdfPageSlotProps> = ({
  doc,
  pageNumber,
  targetWidth,
  defaultRatio,
  fullscreen,
  viewportRoot,
  clickable = false,
  onClickPage,
  onBecomeCurrent,
  registerRef,
}) => {
  const slotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nearViewport, setNearViewport] = useState(pageNumber <= 2);
  const [renderedKey, setRenderedKey] = useState('');
  const [pageRatio, setPageRatio] = useState(defaultRatio);

  useEffect(() => {
    registerRef(pageNumber, slotRef.current);
    return () => registerRef(pageNumber, null);
  }, [pageNumber, registerRef]);

  // Preload visibility observer (±750px buffer around scroll viewport)
  useEffect(() => {
    const el = slotRef.current;
    if (!el || !viewportRoot) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setNearViewport(entry.isIntersecting);
      },
      { root: viewportRoot, rootMargin: '750px 0px', threshold: 0.01 }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) {
          onBecomeCurrent(pageNumber);
        }
      },
      { root: viewportRoot, rootMargin: '-35% 0px -45% 0px', threshold: 0 }
    );

    preloadObserver.observe(el);
    activeObserver.observe(el);
    return () => {
      preloadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [viewportRoot, pageNumber, onBecomeCurrent]);

  // Render canvas when near viewport
  useEffect(() => {
    if (!nearViewport) {
      setRenderedKey('');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;

    const maxDpr = fullscreen ? 1.75 : 1.35;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const key = `${pageNumber}-${Math.round(targetWidth)}-${dpr}`;
    if (renderedKey === key) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function render() {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const base = page.getViewport({ scale: 1 });
        const ratio = base.height / base.width;
        setPageRatio(ratio);

        const scale = (targetWidth / base.width) * dpr;
        const viewport = page.getViewport({ scale });

        canvas!.width = Math.max(1, Math.floor(viewport.width));
        canvas!.height = Math.max(1, Math.floor(viewport.height));
        canvas!.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas!.style.height = `${Math.round(viewport.height / dpr)}px`;

        const ctx = canvas!.getContext('2d', { alpha: false });
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas!.width, canvas!.height);

        renderTask = page.render({ canvasContext: ctx, viewport, canvas: canvas! });
        await renderTask.promise;
        if (!cancelled) {
          setRenderedKey(key);
        }
      } catch {
        // ignore cancelled render tasks
      }
    }

    void render();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [nearViewport, doc, pageNumber, targetWidth, fullscreen, renderedKey]);

  return (
    <div
      ref={slotRef}
      className={`pdf-page-slot ${clickable ? 'is-clickable' : ''}`}
      style={{
        width: `${Math.round(targetWidth)}px`,
        minHeight: `${Math.round(targetWidth * pageRatio)}px`,
      }}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? `点击放大第 ${pageNumber} 页` : undefined}
      onClick={clickable ? () => onClickPage?.(pageNumber) : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClickPage?.(pageNumber);
              }
            }
          : undefined
      }
    >
      {nearViewport ? (
        <canvas ref={canvasRef} className="pdf-page-canvas" />
      ) : (
        <div className="pdf-page-placeholder">第 {pageNumber} 页</div>
      )}
      {clickable && (
        <span className="pdf-page-zoom-hint">
          <Maximize2 size={11} /> 点击放大继续滑动
        </span>
      )}
      <span className="pdf-page-badge">P.{pageNumber}</span>
    </div>
  );
};

export const PdfBookViewer: React.FC<PdfBookViewerProps> = ({
  url,
  caption,
  editable = false,
  fullscreen = false,
  priority = false,
  initialPage,
  readyToScroll = true,
  scrollRoot = null,
  onExpand,
  onRename,
  onReady,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const initialScrolledRef = useRef<number | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);
  const handleViewportRef = useCallback((el: HTMLDivElement | null) => {
    viewportRef.current = el;
    setViewportEl(el);
  }, []);
  const [shouldLoad, setShouldLoad] = useState(
    () => priority || isPdfCached(url)
  );
  const [blobUrl, setBlobUrl] = useState('');
  const [docState, setDocState] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(initialPage ?? 1);
  const [defaultRatio, setDefaultRatio] = useState(0.62);
  const [zoom, setZoom] = useState(1);
  const [viewportWidth, setViewportWidth] = useState(fullscreen ? 920 : 600);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const observerRoot = scrollRoot || viewportEl;

  // Reset lazy load trigger when url or priority changes
  useEffect(() => {
    if (priority || isPdfCached(url)) {
      setShouldLoad(true);
      return;
    }
    setShouldLoad(false);
    const el = wrapRef.current;
    if (!el) return;

    if (!scrollRoot) {
      setShouldLoad(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          io.disconnect();
        }
      },
      { root: scrollRoot, rootMargin: '950px 0px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [url, priority, scrollRoot]);

  useEffect(() => {
    if (!viewportEl) return;
    const sync = () => {
      const w = viewportEl.clientWidth;
      if (w > 120) setViewportWidth(Math.max(260, w - 36));
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(viewportEl);
    return () => ro.disconnect();
  }, [viewportEl]);

  const targetWidth = Math.min(1280, viewportWidth) * zoom;

  useEffect(() => {
    if (!shouldLoad) return;
    let cancelled = false;
    setLoadingDoc(true);
    setErrorMsg('');
    setPageNum(initialPage ?? 1);
    setDocState(null);

    loadCachedPdf(url)
      .then((entry) => {
        if (cancelled) return;
        setBlobUrl(entry.blobUrl);
        setDefaultRatio(entry.defaultRatio);
        setDocState(entry.doc);
        setNumPages(entry.numPages);
        setLoadingDoc(false);
        onReadyRef.current?.();
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'PDF 解析失败，请重新上传'
        );
        setLoadingDoc(false);
        onReadyRef.current?.();
      });

    return () => {
      cancelled = true;
    };
  }, [url, shouldLoad, initialPage]);

  const registerSlotRef = useRef((page: number, el: HTMLDivElement | null) => {
    if (el) slotRefs.current.set(page, el);
    else slotRefs.current.delete(page);
  }).current;

  useEffect(() => {
    initialScrolledRef.current = null;
  }, [url, initialPage]);

  useEffect(() => {
    if (!docState || !initialPage || numPages < 1 || !readyToScroll) return;
    if (initialScrolledRef.current === initialPage) return;
    const clamped = Math.max(1, Math.min(numPages, initialPage));
    const timer = window.setTimeout(() => {
      const el = slotRefs.current.get(clamped);
      if (el) {
        initialScrolledRef.current = initialPage;
        setPageNum(clamped);
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [docState, numPages, initialPage, readyToScroll]);

  const scrollToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(numPages, target));
    setPageNum(clamped);
    const el = slotRefs.current.get(clamped);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div ref={wrapRef} className={`detail-pdf-wrap ${fullscreen ? 'is-fullscreen' : ''}`}>
      <div className="detail-pdf-bar">
        <span className="pdf-badge">PDF</span>
        <span className="pdf-name" title={editable && onRename ? '点击修改 PDF 名称' : undefined}>
          <InlineText
            value={caption || ''}
            onChange={(next) => onRename?.(next)}
            editable={Boolean(editable && onRename)}
            placeholder="作品集文档.pdf"
            ariaLabel="编辑 PDF 名称"
            className="pdf-name-inline"
          />
        </span>

        {numPages > 0 && (
          <div className="pdf-pager">
            <button
              type="button"
              className="pdf-action-btn"
              onClick={() => scrollToPage(pageNum - 1)}
              disabled={pageNum <= 1}
              aria-label="上一页"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="pdf-page-indicator">
              {pageNum} / {numPages} 页
            </span>
            <button
              type="button"
              className="pdf-action-btn"
              onClick={() => scrollToPage(pageNum + 1)}
              disabled={pageNum >= numPages}
              aria-label="下一页"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        )}

        <div className="pdf-actions">
          {fullscreen && (
            <>
              <button
                type="button"
                className="pdf-action-btn"
                disabled={zoom <= 0.75}
                onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
                aria-label="缩小"
              >
                <ZoomOut size={12} />
              </button>
              <span className="pdf-zoom-label">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="pdf-action-btn"
                disabled={zoom >= 2}
                onClick={() => setZoom((z) => Math.min(2, z + 0.25))}
                aria-label="放大"
              >
                <ZoomIn size={12} />
              </button>
            </>
          )}
          {!fullscreen && onExpand && (
            <button
              type="button"
              className="pdf-action-btn"
              onClick={() => onExpand(pageNum)}
            >
              <Maximize2 size={12} /> 全屏查看
            </button>
          )}
          {blobUrl && (
            <>
              <a
                href={blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pdf-action-btn"
              >
                <ExternalLink size={12} /> 新窗口
              </a>
              <a
                href={blobUrl}
                download={
                  caption
                    ? caption.toLowerCase().endsWith('.pdf')
                      ? caption
                      : `${caption}.pdf`
                    : 'portfolio.pdf'
                }
                className="pdf-action-btn"
              >
                <Download size={12} /> 下载
              </a>
            </>
          )}
        </div>
      </div>

      <div
        ref={handleViewportRef}
        className="pdf-canvas-viewport"
      >
        {!shouldLoad || loadingDoc ? (
          <div className="video-loading-box pdf-skeleton-box">
            <span className="pdf-loading-shimmer" aria-hidden="true" />
            <span>
              {shouldLoad ? '正在按需流式加载 PDF 首页...' : '滑动到此处时自动加载 PDF...'}
            </span>
          </div>
        ) : errorMsg ? (
          <div className="video-error-box">
            <p>{errorMsg}</p>
          </div>
        ) : (
          docState && (
            <div className="pdf-pages-stack">
              {Array.from({ length: numPages }, (_, idx) => idx + 1).map(
                (p) => (
                  <PdfPageSlot
                    key={p}
                    doc={docState}
                    pageNumber={p}
                    targetWidth={targetWidth}
                    defaultRatio={defaultRatio}
                    fullscreen={fullscreen}
                    viewportRoot={observerRoot}
                    clickable={!fullscreen && Boolean(onExpand)}
                    onClickPage={(p) => onExpand?.(p)}
                    onBecomeCurrent={setPageNum}
                    registerRef={registerSlotRef}
                  />
                )
              )}
            </div>
          )
        )}
      </div>

      {numPages > 1 && (
        <div className="pdf-slider-footer">
          <input
            type="range"
            min={1}
            max={numPages}
            value={pageNum}
            onChange={(e) => scrollToPage(Number(e.target.value))}
            aria-label="PDF 页码滑块"
          />
        </div>
      )}
    </div>
  );
};
