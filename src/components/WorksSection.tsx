import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crop,
  FolderOpen,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { PortfolioData, WorkItem } from '../types/portfolio';
import { InlineText } from './InlineText';
import { CoverCropModal } from './CoverCropModal';
import { WorkDetailModal } from './WorkDetailModal';
import { ResolvedImg } from './ResolvedImg';

interface WorksSectionProps {
  data: PortfolioData['works'];
  isPreview: boolean;
  onUpdateWorks: (patch: Partial<PortfolioData['works']>) => void;
}

export const WorksSection: React.FC<WorksSectionProps> = ({
  data,
  isPreview,
  onUpdateWorks,
}) => {
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.min(2, Math.max(0, data.items.length - 1))
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hoverTilt, setHoverTilt] = useState({ rx: 0, ry: 0 });
  const [dragOffset, setDragOffset] = useState(0);
  const [cropTargetId, setCropTargetId] = useState<string | null>(null);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const match = window.location.hash.match(/^#work-(.+)$/);
    if (!match) return null;
    const target = data.items.find((w) => w.id === decodeURIComponent(match[1]));
    return target ? target.id : null;
  });
  const [confirmDeleteWork, setConfirmDeleteWork] = useState<WorkItem | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
  const wheelAccumRef = useRef(0);
  const wheelCooldownRef = useRef(0);
  const lastSideClickRef = useRef<{
    id: string;
    idx: number;
    time: number;
    x: number;
    y: number;
  } | null>(null);
  const pointerDragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    pointerId: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    pointerId: -1,
  });

  const count = data.items.length;
  const safeIndex = count === 0 ? 0 : Math.min(activeIndex, count - 1);
  const activeWork = data.items[safeIndex];

  const handlePrev = useCallback(() => {
    if (count === 0) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const handleNext = useCallback(() => {
    if (count === 0) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  // Native non-passive horizontal wheel/trackpad swipe listener (prevents Mac browser back/forward swipe)
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const horizontalDelta = absX > absY ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (Math.abs(horizontalDelta) < 3) return;

      e.preventDefault();
      const now = Date.now();
      if (now < wheelCooldownRef.current) return;

      wheelAccumRef.current += horizontalDelta;
      if (wheelAccumRef.current >= 48) {
        wheelAccumRef.current = 0;
        wheelCooldownRef.current = now + 260;
        handleNext();
      } else if (wheelAccumRef.current <= -48) {
        wheelAccumRef.current = 0;
        wheelCooldownRef.current = now + 260;
        handlePrev();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [handleNext, handlePrev]);

  const handleAddWork = () => {
    if (count >= 12) return;
    const nextNum = String(count + 1).padStart(2, '0');
    const newItem: WorkItem = {
      id: `work-${Date.now()}`,
      title: `作品 ${nextNum}`,
      subtitle: '创意探索 × 视觉实验',
      cover: '/assets/card-creative.svg',
      crop: { scale: 100, x: 50, y: 50 },
      media: [],
      introPanel: null,
    };
    const nextItems = [...data.items, newItem];
    onUpdateWorks({ items: nextItems });
    setActiveIndex(nextItems.length - 1);
  };

  const handleUpdateItem = (updated: WorkItem) => {
    onUpdateWorks({
      items: data.items.map((w) => (w.id === updated.id ? updated : w)),
    });
  };

  const handleDeleteConfirmed = () => {
    if (!confirmDeleteWork) return;
    const nextItems = data.items.filter((w) => w.id !== confirmDeleteWork.id);
    onUpdateWorks({ items: nextItems });
    setActiveIndex((prev) => Math.max(0, Math.min(prev, nextItems.length - 1)));
    setConfirmDeleteWork(null);
  };

  const cropTarget = data.items.find((w) => w.id === cropTargetId) || null;
  const detailIndex = detailTargetId
    ? data.items.findIndex((w) => w.id === detailTargetId)
    : -1;
  const detailTarget = detailIndex >= 0 ? data.items[detailIndex] : null;

  // Deep-link modal open/step/close with URL hash (#work-<id>)
  useEffect(() => {
    if (detailTargetId) {
      const idx = data.items.findIndex((w) => w.id === detailTargetId);
      if (idx >= 0) setActiveIndex(idx);
      const nextHash = `#work-${encodeURIComponent(detailTargetId)}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } else if (window.location.hash.startsWith('#work-')) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
  }, [detailTargetId, data.items]);

  // Support external hash changes and initial #work-<id> scroll
  useEffect(() => {
    if (window.location.hash.startsWith('#work-')) {
      document.getElementById('works')?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
    const onHashChange = () => {
      const match = window.location.hash.match(/^#work-(.+)$/);
      if (match) {
        const found = data.items.find((w) => w.id === decodeURIComponent(match[1]));
        if (found) setDetailTargetId(found.id);
      } else {
        setDetailTargetId(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [data.items]);

  const stepDetailWork = useCallback(
    (dir: -1 | 1) => {
      if (data.items.length <= 1 || detailIndex < 0) return;
      const nextIdx = (detailIndex + dir + data.items.length) % data.items.length;
      setActiveIndex(nextIdx);
      setDetailTargetId(data.items[nextIdx].id);
    },
    [data.items, detailIndex]
  );

  return (
    <section id="works" className="model5-works-page">
      <div className="stage-diagonal-beam" aria-hidden="true" />
      <div className="model5-works-header">
        <h2 className="model5-works-title">
          <InlineText
            value={data.title}
            onChange={(title) => onUpdateWorks({ title })}
            editable={!isPreview}
            ariaLabel="作品案例主标题"
          />
        </h2>
        <p className="model5-works-description">
          <InlineText
            value={data.subtitle}
            onChange={(subtitle) => onUpdateWorks({ subtitle })}
            editable={!isPreview}
            ariaLabel="作品案例副标题"
          />
        </p>
      </div>

      {/* 3D Cover-Flow Carousel (supports trackpad horizontal swipe, drag, and touch) */}
      <div
        ref={carouselRef}
        className={`model5-work-carousel ${dragOffset !== 0 ? 'is-dragging' : ''}`}
        onPointerDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button, input, textarea, a')) return;
          pointerDragRef.current = {
            active: true,
            moved: false,
            startX: e.clientX,
            startY: e.clientY,
            pointerId: e.pointerId,
          };
        }}
        onPointerMove={(e) => {
          if (!pointerDragRef.current.active) return;
          const dx = e.clientX - pointerDragRef.current.startX;
          const dy = e.clientY - pointerDragRef.current.startY;
          if (!pointerDragRef.current.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
            pointerDragRef.current.moved = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }
          if (pointerDragRef.current.moved) {
            setDragOffset(Math.max(-160, Math.min(160, dx)));
          }
        }}
        onPointerUp={() => {
          if (!pointerDragRef.current.active) return;
          if (pointerDragRef.current.moved) {
            if (dragOffset <= -55) handleNext();
            else if (dragOffset >= 55) handlePrev();
          }
          pointerDragRef.current.active = false;
          setDragOffset(0);
          window.setTimeout(() => {
            pointerDragRef.current.moved = false;
          }, 50);
        }}
        onPointerCancel={() => {
          pointerDragRef.current.active = false;
          pointerDragRef.current.moved = false;
          setDragOffset(0);
        }}
      >
        <div className="carousel-floor-glow" aria-hidden="true" />
        <button
          type="button"
          className="model5-work-carousel-arrow left"
          onClick={handlePrev}
          aria-label="上一件作品"
        >
          <ChevronLeft size={20} />
        </button>

        <div
          className="carousel-stage"
          onClickCapture={(e) => {
            if (pointerDragRef.current.moved) return;
            const last = lastSideClickRef.current;
            if (!last) return;
            const target = e.target as HTMLElement;
            if (target.closest('button, input, textarea, a')) return;
            const now = Date.now();
            if (
              now - last.time <= 420 &&
              Math.hypot(e.clientX - last.x, e.clientY - last.y) <= 36
            ) {
              e.stopPropagation();
              lastSideClickRef.current = null;
              setActiveIndex(last.idx);
              setDetailTargetId(last.id);
            }
          }}
        >
          {data.items.map((item, idx) => {
            let offset = idx - safeIndex;
            if (count > 2) {
              if (offset > count / 2) offset -= count;
              if (offset < -count / 2) offset += count;
            }
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const visible = absOffset <= 2;
            const isHovered = hoveredIndex === idx;
            const anotherHovered = hoveredIndex !== null && !isHovered;

            const translateX = offset * 270 + dragOffset * 0.65;
            const baseRotateY = -offset * 22;
            const baseScale = isCenter ? 1 : Math.max(0.72, 1 - absOffset * 0.14);

            const popScale = isHovered
              ? isCenter
                ? 1.09
                : Math.min(1.03, baseScale * 1.24)
              : anotherHovered
                ? baseScale * 0.96
                : baseScale;
            const popY = isHovered ? -18 : 0;
            const popRotateY = isHovered
              ? (isCenter ? 0 : baseRotateY * 0.22) + hoverTilt.ry
              : baseRotateY;
            const popRotateX = isHovered ? hoverTilt.rx : 0;
            const cardOpacity = !visible
              ? 0
              : isHovered
                ? 1
                : anotherHovered
                  ? Math.max(0.28, (1 - absOffset * 0.28) * 0.8)
                  : Math.max(0.38, 1 - absOffset * 0.28);

            return (
              <article
                key={item.id}
                className={`carousel-card ${isCenter ? 'is-center' : 'is-side'} ${
                  isHovered ? 'is-hovered' : ''
                } ${!visible ? 'is-hidden' : ''}`}
                style={{
                  transform: `perspective(1200px) translateX(${translateX}px) translateY(${popY}px) rotateX(${popRotateX}deg) rotateY(${popRotateY}deg) scale(${popScale})`,
                  zIndex: isHovered ? 35 : 10 - absOffset,
                  opacity: cardOpacity,
                  pointerEvents: visible ? 'auto' : 'none',
                }}
                onMouseEnter={() => {
                  if (visible) setHoveredIndex(idx);
                }}
                onMouseMove={(e) => {
                  if (!visible) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const px = (e.clientX - rect.left) / rect.width - 0.5;
                  const py = (e.clientY - rect.top) / rect.height - 0.5;
                  e.currentTarget.style.setProperty('--px', px.toFixed(3));
                  e.currentTarget.style.setProperty('--py', py.toFixed(3));
                  e.currentTarget.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
                  e.currentTarget.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
                  setHoverTilt({ rx: -py * 7, ry: px * 9 });
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.setProperty('--px', '0');
                  e.currentTarget.style.setProperty('--py', '0');
                  setHoveredIndex((curr) => (curr === idx ? null : curr));
                  setHoverTilt({ rx: 0, ry: 0 });
                }}
                onClick={(e) => {
                  if (pointerDragRef.current.moved) return;
                  const target = e.target as HTMLElement;
                  if (target.closest('button, input, textarea, a')) return;
                  if (!isCenter) {
                    lastSideClickRef.current = {
                      id: item.id,
                      idx,
                      time: Date.now(),
                      x: e.clientX,
                      y: e.clientY,
                    };
                    setActiveIndex(idx);
                  } else {
                    lastSideClickRef.current = null;
                  }
                }}
              >
                <span className="work-card-rim-glow" aria-hidden="true" />
                <div
                  className="work-cover-box"
                  title={isCenter ? '双击封面打开作品详情' : '点击居中 / 双击直接打开'}
                  onDoubleClick={(e) => {
                    if (pointerDragRef.current.moved) return;
                    const target = e.target as HTMLElement;
                    if (target.closest('button, input, textarea, a')) return;
                    setActiveIndex(idx);
                    setDetailTargetId(item.id);
                  }}
                >
                  <ResolvedImg
                    src={item.cover}
                    alt={item.title}
                    style={{
                      objectPosition: `${item.crop.x}% ${item.crop.y}%`,
                      transform: `scale(${item.crop.scale / 100})`,
                    }}
                  />
                  <span className="work-card-sheen" aria-hidden="true" />
                  {isCenter && (
                    <span
                      key={`glint-${safeIndex}`}
                      className="work-card-glint"
                      aria-hidden="true"
                    />
                  )}

                  {/* Only render delete/edit controls on the active center card so back cards don't leak controls */}
                  {isCenter && (
                    <div className="work-card-overlay">
                      <div className="work-overlay-top">
                        <span className="work-count-badge">
                          {item.media.length} 个内容
                        </span>
                        {!isPreview && count > 1 && (
                          <button
                            type="button"
                            className="work-del-btn"
                            aria-label={`删除 ${item.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteWork(item);
                            }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>

                      <div className="work-overlay-actions">
                        <button
                          type="button"
                          className="work-pill-btn is-primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailTargetId(item.id);
                          }}
                        >
                          <FolderOpen size={13} />{' '}
                          {isPreview ? '查看作品详情' : '打开内容'}
                        </button>
                        {!isPreview && (
                          <button
                            type="button"
                            className="work-pill-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCropTargetId(item.id);
                            }}
                          >
                            <Crop size={13} /> 更换/调整封面
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="work-card-meta">
                  <h3>
                    <InlineText
                      value={item.title}
                      onChange={(title) => handleUpdateItem({ ...item, title })}
                      editable={!isPreview && isCenter}
                      ariaLabel="作品标题"
                    />
                  </h3>
                  <p>
                    <InlineText
                      value={item.subtitle}
                      onChange={(subtitle) =>
                        handleUpdateItem({ ...item, subtitle })
                      }
                      editable={!isPreview && isCenter}
                      ariaLabel="作品副标题"
                    />
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          className="model5-work-carousel-arrow right"
          onClick={handleNext}
          aria-label="下一件作品"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Synced Work Card Player Bar */}
      {activeWork && (
        <div className="model5-work-player">
          <div className="player-nav-controls">
            <button
              type="button"
              className="player-ctrl-btn"
              onClick={handlePrev}
              aria-label="播放器上一项"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="player-ctrl-btn is-play"
              onClick={() => setDetailTargetId(activeWork.id)}
              aria-label="打开作品展示"
            >
              <Play size={15} fill="currentColor" />
            </button>
            <button
              type="button"
              className="player-ctrl-btn"
              onClick={handleNext}
              aria-label="播放器下一项"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            className="model5-work-player-track"
            onClick={() => setDetailTargetId(activeWork.id)}
            title="点击查看作品详情"
          >
            <ResolvedImg
              src={activeWork.cover}
              alt={activeWork.title}
              className="player-track-thumb"
            />
            <div className="player-track-meta">
              <div className="player-track-top">
                <strong>{activeWork.title}</strong>
                <span>
                  {String(safeIndex + 1).padStart(2, '0')} /{' '}
                  {String(count).padStart(2, '0')}
                </span>
              </div>
              <span className="player-track-sub">{activeWork.subtitle}</span>
              <div className="player-progress-track">
                <div
                  className="player-progress-fill"
                  style={{
                    width: `${((safeIndex + 1) / Math.max(1, count)) * 100}%`,
                  }}
                />
              </div>
            </div>
          </button>

          <div className="player-spectrum" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      )}

      {!isPreview && (
        <div className="works-footer-action">
          <button
            type="button"
            className="add-item-pill"
            disabled={count >= 12}
            onClick={handleAddWork}
          >
            <Plus size={15} /> 添加作品卡 {count}/12
          </button>
        </div>
      )}

      {cropTarget && (
        <CoverCropModal
          image={cropTarget.cover}
          crop={cropTarget.crop}
          onSave={(cover, crop) =>
            handleUpdateItem({ ...cropTarget, cover, crop })
          }
          onClose={() => setCropTargetId(null)}
        />
      )}

      {detailTarget && (
        <WorkDetailModal
          work={detailTarget}
          workIndex={detailIndex}
          totalWorks={count}
          isPreview={isPreview}
          onPrevWork={() => stepDetailWork(-1)}
          onNextWork={() => stepDetailWork(1)}
          onUpdateWork={handleUpdateItem}
          onClose={() => setDetailTargetId(null)}
        />
      )}

      {confirmDeleteWork && (
        <div
          className="modal-backdrop"
          onClick={() => setConfirmDeleteWork(null)}
        >
          <div
            className="modal-panel confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h4>确认删除“{confirmDeleteWork.title}”吗？</h4>
            <p>删除后该作品卡片及内部媒体内容将被移除。</p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => setConfirmDeleteWork(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="btn-danger-sm"
                onClick={handleDeleteConfirmed}
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
