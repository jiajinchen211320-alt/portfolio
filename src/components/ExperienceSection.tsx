import React, { useEffect, useRef, useState } from 'react';
import { Award, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import { ExperienceItem, PortfolioData } from '../types/portfolio';
import { InlineText } from './InlineText';

interface ExperienceSectionProps {
  data: PortfolioData['experience'];
  isPreview: boolean;
  onUpdateExperience: (patch: Partial<PortfolioData['experience']>) => void;
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({
  data,
  isPreview,
  onUpdateExperience,
}) => {
  const [deletedUndo, setDeletedUndo] = useState<{
    item: ExperienceItem;
    index: number;
  } | null>(null);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [headerRevealed, setHeaderRevealed] = useState(false);

  const timelineRef = useRef<HTMLDivElement>(null);
  const spineFillRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (!deletedUndo) return;
    const timer = window.setTimeout(() => setDeletedUndo(null), 10000);
    return () => window.clearTimeout(timer);
  }, [deletedUndo]);

  // Scroll-triggered directional reveal + dynamic glowing spine progress (rAF throttled, zero React re-render for spine)
  useEffect(() => {
    let rafId: number | null = null;

    const runUpdate = () => {
      rafId = null;
      const vh = window.innerHeight || 800;

      if (headerRef.current) {
        const hRect = headerRef.current.getBoundingClientRect();
        if (hRect.top < vh * 0.9) setHeaderRevealed((v) => (v ? v : true));
        else if (hRect.top > vh + 60) setHeaderRevealed((v) => (v ? false : v));
      }

      if (timelineRef.current && spineFillRef.current) {
        const tRect = timelineRef.current.getBoundingClientRect();
        const triggerY = vh * 0.72;
        const pct = Math.max(
          0,
          Math.min(100, ((triggerY - tRect.top) / Math.max(1, tRect.height)) * 100)
        );
        spineFillRef.current.style.transform = `scaleY(${(pct / 100).toFixed(4)})`;
      }

      setRevealedIds((prev) => {
        const next = new Set(prev);
        let changed = false;
        rowRefs.current.forEach((el, id) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < vh * 0.88) {
            if (!next.has(id)) {
              next.add(id);
              changed = true;
            }
          } else if (rect.top > vh + 60) {
            if (next.has(id)) {
              next.delete(id);
              changed = true;
            }
          }
        });
        return changed ? next : prev;
      });
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(runUpdate);
    };

    runUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [data.items]);

  const defaultAwardsItems = DEFAULT_PORTFOLIO.experience.items.filter(
    (i) => i.id === 'e4' || i.id === 'e5'
  );
  const missingAwards = defaultAwardsItems.filter(
    (def) => !data.items.some((i) => i.id === def.id || i.company === def.company)
  );
  const hasAwardsEntry = missingAwards.length === 0;

  const handleAddExp = () => {
    const newItem: ExperienceItem = {
      id: `exp-${Date.now()}`,
      period: '开始时间 — 至今',
      company: '公司 / 团队名称',
      role: '职位名称',
      description: '在这里填写你的工作内容、项目职责与阶段成果。',
    };
    onUpdateExperience({ items: [newItem, ...data.items] });
  };

  const handleRestoreAwards = () => {
    if (missingAwards.length === 0) return;
    onUpdateExperience({ items: [...data.items, ...missingAwards] });
    setDeletedUndo(null);
  };

  const handleUpdateItem = (updated: ExperienceItem) => {
    onUpdateExperience({
      items: data.items.map((item) =>
        item.id === updated.id ? updated : item
      ),
    });
  };

  const handleDeleteItem = (id: string) => {
    const index = data.items.findIndex((item) => item.id === id);
    const target = data.items[index];
    if (!target) return;
    setDeletedUndo({ item: target, index });
    onUpdateExperience({
      items: data.items.filter((item) => item.id !== id),
    });
  };

  const handleUndoDelete = () => {
    if (!deletedUndo) return;
    const next = [...data.items];
    next.splice(Math.min(deletedUndo.index, next.length), 0, deletedUndo.item);
    onUpdateExperience({ items: next });
    setDeletedUndo(null);
  };

  return (
    <section id="experience" className="m5m3-page m5m3-experience-page">
      <div className="stage-diagonal-beam" aria-hidden="true" />
      <div className="m5m3-exp-inner">
        <div
          ref={headerRef}
          className={`m5m3-page-header exp-scroll-header ${
            headerRevealed ? 'is-revealed' : ''
          }`}
        >
          <div>
            <div className="m5m3-eyebrow">
              <InlineText
                value={data.eyebrow}
                onChange={(eyebrow) => onUpdateExperience({ eyebrow })}
                editable={!isPreview}
                ariaLabel="经历英文标识"
              />
            </div>
            <h2 className="m5m3-page-title">
              <InlineText
                value={data.enTitle}
                onChange={(enTitle) => onUpdateExperience({ enTitle })}
                editable={!isPreview}
                ariaLabel="经历主标题"
              />
            </h2>
            <p className="m5m3-page-sub">
              <InlineText
                value={data.subtitle}
                onChange={(subtitle) => onUpdateExperience({ subtitle })}
                editable={!isPreview}
                ariaLabel="经历副标题"
              />
            </p>
          </div>

          {!isPreview && (
            <div className="exp-toolbar-row">
              <button
                type="button"
                className="add-item-pill"
                onClick={handleAddExp}
              >
                <Plus size={14} /> 添加工作经历
              </button>
              {!hasAwardsEntry && (
                <button
                  type="button"
                  className="add-item-pill is-restore"
                  onClick={handleRestoreAwards}
                >
                  <Award size={14} /> 恢复赛事荣誉
                </button>
              )}
              <span className="exp-count-text">
                已添加 {data.items.length} 段经历
              </span>
            </div>
          )}
        </div>

        <div ref={timelineRef} className="m5m3-timeline">
          <div className="m5m3-timeline-spine" aria-hidden="true">
            <div ref={spineFillRef} className="m5m3-timeline-spine-fill" />
          </div>
          {data.items.map((item, idx) => {
            const cardOnLeft = idx % 2 === 0;
            const isRevealed = revealedIds.has(item.id);
            const cardEl = (
              <div className="m5m3-timeline-card">
                <h3 className="timeline-company">
                  <InlineText
                    value={item.company}
                    onChange={(company) =>
                      handleUpdateItem({ ...item, company })
                    }
                    editable={!isPreview}
                    ariaLabel="公司或团队名称"
                  />
                </h3>
                <div className="timeline-role">
                  <InlineText
                    value={item.role}
                    onChange={(role) => handleUpdateItem({ ...item, role })}
                    editable={!isPreview}
                    ariaLabel="职位名称"
                  />
                </div>
                {isPreview && item.description.includes('\n') ? (
                  <ul className="timeline-desc-list">
                    {item.description
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line, lineIdx) => (
                        <li key={lineIdx}>{line}</li>
                      ))}
                  </ul>
                ) : (
                  <p className="timeline-desc">
                    <InlineText
                      value={item.description}
                      onChange={(description) =>
                        handleUpdateItem({ ...item, description })
                      }
                      editable={!isPreview}
                      multiline
                      ariaLabel="工作内容描述"
                    />
                  </p>
                )}
                {!isPreview && data.items.length > 1 && (
                  <button
                    type="button"
                    className="exp-del-btn"
                    onClick={() => handleDeleteItem(item.id)}
                  >
                    <Trash2 size={13} /> 删除这段经历
                  </button>
                )}
              </div>
            );

            const dateEl = (
              <div
                className={`m5m3-timeline-date ${
                  cardOnLeft ? 'align-left' : 'align-right'
                }`}
              >
                <InlineText
                  value={item.period}
                  onChange={(period) => handleUpdateItem({ ...item, period })}
                  editable={!isPreview}
                  ariaLabel="时间段"
                />
              </div>
            );

            return (
              <div
                key={item.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(item.id, el);
                  else rowRefs.current.delete(item.id);
                }}
                className={`m5m3-timeline-row ${
                  cardOnLeft ? 'card-left' : 'card-right'
                } ${isRevealed ? 'is-revealed' : ''}`}
              >
                <div className="m5m3-col-left">
                  {cardOnLeft ? cardEl : dateEl}
                </div>
                <div className="m5m3-timeline-node">{idx + 1}</div>
                <div className="m5m3-col-right">
                  {cardOnLeft ? dateEl : cardEl}
                </div>
              </div>
            );
          })}
        </div>

        {deletedUndo && !isPreview && (
          <div className="exp-undo-toast">
            <span>已删除「{deletedUndo.item.company}」</span>
            <button type="button" onClick={handleUndoDelete}>
              <RotateCcw size={13} /> 撤销删除
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
