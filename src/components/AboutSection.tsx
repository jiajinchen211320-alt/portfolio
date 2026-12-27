import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ImagePlus, Plus, X } from 'lucide-react';
import { PortfolioData } from '../types/portfolio';
import { storeImageFile } from '../utils/gallerySync';
import { InlineText } from './InlineText';
import { ResolvedImg } from './ResolvedImg';

interface AboutSectionProps {
  data: PortfolioData['about'];
  isPreview: boolean;
  onUpdateAbout: (patch: Partial<PortfolioData['about']>) => void;
  onJumpToWorks: () => void;
  onJumpToContact: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  data,
  isPreview,
  onUpdateAbout,
  onJumpToWorks,
  onJumpToContact,
}) => {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const checkVisible = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.top < vh * 0.86 && rect.bottom > 80) {
        setRevealed(true);
      }
    };

    checkVisible();
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(el);
    window.addEventListener('scroll', checkVisible, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', checkVisible);
    };
  }, []);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const stored = await storeImageFile(file);
    if (stored) onUpdateAbout({ avatar: stored });
  };

  const handleAddNote = () => {
    if (data.notes.length >= 4) return;
    onUpdateAbout({
      notes: [
        ...data.notes,
        {
          id: `note-${Date.now()}`,
          text: '个人标签 / 学历 / 业绩',
          tint: 'teal',
        },
      ],
    });
  };

  const handleUpdateNote = (id: string, text: string) => {
    onUpdateAbout({
      notes: data.notes.map((n) => (n.id === id ? { ...n, text } : n)),
    });
  };

  const handleDeleteNote = (id: string) => {
    onUpdateAbout({
      notes: data.notes.filter((n) => n.id !== id),
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const st = e.currentTarget.style;
    st.setProperty('--px', px.toFixed(3));
    st.setProperty('--py', py.toFixed(3));
    st.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
    st.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
    st.setProperty('--tilt-x', `${(-py * 8).toFixed(2)}deg`);
    st.setProperty('--tilt-y', `${(px * 10).toFixed(2)}deg`);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const st = e.currentTarget.style;
    st.setProperty('--px', '0');
    st.setProperty('--py', '0');
    st.setProperty('--tilt-x', '0deg');
    st.setProperty('--tilt-y', '0deg');
  };

  const notesFull = data.notes.length >= 4;

  return (
    <section
      ref={sectionRef}
      id="about"
      className={`m5m3-page m5m3-about-page ${revealed ? 'is-revealed' : ''}`}
    >
      <div className="stage-diagonal-beam" aria-hidden="true" />
      <div className="m5m3-about-inner">
        <div className="m5m3-about-layout">
          {/* Left: 3:4 Portrait Avatar Frame with 3D Parallax & NOW card */}
          <div className="m5m3-avatar-stage">
            <div
              className="m5m3-avatar-frame"
              style={{
                transform:
                  'perspective(1100px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
              }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <span className="avatar-rim-shimmer" aria-hidden="true" />
              <ResolvedImg src={data.avatar} alt={data.name} className="avatar-img" />
              <span className="avatar-glass-sheen" aria-hidden="true" />
              {!isPreview && (
                <button
                  type="button"
                  className="avatar-upload-btn"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <ImagePlus size={14} /> 更换头像
                </button>
              )}

              {data.statusBadge.visible ? (
                <div className="now-status-card">
                  <span className="now-live-dot" aria-hidden="true" />
                  <span className="now-pill">
                    <InlineText
                      value={data.statusBadge.tag}
                      onChange={(tag) =>
                        onUpdateAbout({
                          statusBadge: { ...data.statusBadge, tag },
                        })
                      }
                      editable={!isPreview}
                      ariaLabel="状态标签"
                    />
                  </span>
                  <span className="now-text">
                    <InlineText
                      value={data.statusBadge.text}
                      onChange={(text) =>
                        onUpdateAbout({
                          statusBadge: { ...data.statusBadge, text },
                        })
                      }
                      editable={!isPreview}
                      ariaLabel="当前状态说明"
                    />
                  </span>
                  {!isPreview && (
                    <button
                      type="button"
                      className="now-close-btn"
                      onClick={() =>
                        onUpdateAbout({
                          statusBadge: { ...data.statusBadge, visible: false },
                        })
                      }
                      aria-label="隐藏状态卡片"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ) : (
                !isPreview && (
                  <button
                    type="button"
                    className="restore-now-btn"
                    onClick={() =>
                      onUpdateAbout({
                        statusBadge: { ...data.statusBadge, visible: true },
                      })
                    }
                  >
                    <Plus size={13} /> 显示状态卡片
                  </button>
                )
              )}
            </div>
          </div>

          {/* Right: Giant Bold Editorial Typography + Actions + 4-Column Colored Note Board */}
          <div className="m5m3-about-copy">
            <div className="m5m3-eyebrow">
              <InlineText
                value={data.greeting}
                onChange={(greeting) => onUpdateAbout({ greeting })}
                editable={!isPreview}
                ariaLabel="问候语"
              />
            </div>

            <h2 className="m5m3-hero-title">
              <span className="m5m3-title-line">
                <InlineText
                  value={data.prefix}
                  onChange={(prefix) => onUpdateAbout({ prefix })}
                  editable={!isPreview}
                  ariaLabel="自我介绍前缀"
                />{' '}
                <InlineText
                  value={data.name}
                  onChange={(name) => onUpdateAbout({ name })}
                  editable={!isPreview}
                  className="about-name-accent"
                  ariaLabel="姓名"
                />
              </span>
              <span className="m5m3-title-en">
                <InlineText
                  value={data.enTitle}
                  onChange={(enTitle) => onUpdateAbout({ enTitle })}
                  editable={!isPreview}
                  ariaLabel="英文头衔"
                />
              </span>
            </h2>

            <div className="m5m3-hero-role">
              <InlineText
                value={data.occupation}
                onChange={(occupation) => onUpdateAbout({ occupation })}
                editable={!isPreview}
                placeholder="填写你的职业 / 身份"
                ariaLabel="职业描述"
              />
            </div>

            <p className="m5m3-hero-intro">
              <InlineText
                value={data.bio}
                onChange={(bio) => onUpdateAbout({ bio })}
                editable={!isPreview}
                multiline
                ariaLabel="个人简介"
              />
            </p>

            <div className="m5m3-actions">
              <button
                type="button"
                className="m5m3-btn-primary"
                onClick={onJumpToWorks}
              >
                {data.ctaPrimary} <ArrowUpRight size={15} />
              </button>
              <button
                type="button"
                className="m5m3-btn-ghost"
                onClick={onJumpToContact}
              >
                {data.ctaSecondary}
              </button>
            </div>

            <div className="about-notes-block">
              {!isPreview && (
                <div className="notes-header-row">
                  <span>关于我的便签</span>
                  <button
                    type="button"
                    className="mini-add-btn"
                    disabled={notesFull}
                    onClick={handleAddNote}
                    title={notesFull ? '最多添加 4 张便签' : '添加新便签'}
                  >
                    <Plus size={12} /> 添加便签 {data.notes.length}/4
                  </button>
                </div>
              )}

              <div className="m5m3-note-board">
                {data.notes.map((note, idx) => (
                  <div
                    key={note.id}
                    className={`m5m3-note-card slot-${idx % 4} ${
                      !isPreview ? 'is-editable' : ''
                    }`}
                  >
                    <InlineText
                      value={note.text}
                      onChange={(text) => handleUpdateNote(note.id, text)}
                      editable={!isPreview}
                      multiline
                      placeholder="个人标签 / 学历 / 业绩"
                      ariaLabel="便签内容"
                    />
                    {!isPreview && (
                      <button
                        type="button"
                        className="note-del-btn"
                        onClick={() => handleDeleteNote(note.id)}
                        aria-label="删除便签"
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleAvatarChange}
      />
    </section>
  );
};
