import React, { useState } from 'react';
import { ArrowRight, ChevronDown, UserCheck } from 'lucide-react';
import { PortfolioData } from '../types/portfolio';
import { publicAssetUrl } from '../utils/mediaDb';
import { InlineText } from './InlineText';

interface HeroSectionProps {
  data: PortfolioData;
  isPreview: boolean;
  onUpdateHero: (patch: Partial<PortfolioData['hero']>) => void;
  onSetGender: (gender: 'male' | 'female') => void;
  onJumpToWorks: () => void;
  onJumpToAbout: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  data,
  isPreview,
  onUpdateHero,
  onSetGender,
  onJumpToWorks,
  onJumpToAbout,
}) => {
  const [genderPickerOpen, setGenderPickerOpen] = useState(false);

  return (
    <section id="hero" className="model5-home">
      <div className="model5-stage">
        {/* Hero Typography & CTA (Centered & Enlarged) */}
        <div className="model5-hero-copy">
          <div className="model5-eyebrow">
            <InlineText
              value={data.hero.eyebrow}
              onChange={(eyebrow) => onUpdateHero({ eyebrow })}
              editable={!isPreview}
              ariaLabel="顶部英文副标"
            />
          </div>
          <h1 className="model5-title">
            <InlineText
              value={data.hero.titleStart}
              onChange={(titleStart) => onUpdateHero({ titleStart })}
              editable={!isPreview}
              ariaLabel="主标题前半部分"
            />
            <InlineText
              value={data.hero.titleAccent}
              onChange={(titleAccent) => onUpdateHero({ titleAccent })}
              editable={!isPreview}
              className="model5-title-accent"
              ariaLabel="主标题主题色高亮部分"
            />
          </h1>
          <p className="model5-description">
            <InlineText
              value={data.hero.subtitle}
              onChange={(subtitle) => onUpdateHero({ subtitle })}
              editable={!isPreview}
              multiline
              ariaLabel="主视觉简介"
            />
          </p>
          <button
            type="button"
            className="model5-cta"
            onClick={onJumpToWorks}
          >
            <span>{data.hero.ctaText}</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Clean Minimal 3D Glowing Stage Floor & Character */}
        <div className="model5-stage-art">
          <div className="model5-reference-layer">
            <svg
              className="model5-stage-svg"
              viewBox="0 0 1672 941"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <radialGradient id="stageFloorSpotlight" cx="50%" cy="80%" r="46%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="16%" stopColor="var(--theme)" stopOpacity="0.82" />
                  <stop offset="46%" stopColor="var(--theme)" stopOpacity="0.28" />
                  <stop offset="80%" stopColor="#041528" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#010207" stopOpacity="0" />
                </radialGradient>

                <radialGradient id="stageHorizonGlow" cx="50%" cy="66%" r="52%">
                  <stop offset="0%" stopColor="var(--theme)" stopOpacity="0.38" />
                  <stop offset="55%" stopColor="var(--theme)" stopOpacity="0.09" />
                  <stop offset="100%" stopColor="#010207" stopOpacity="0" />
                </radialGradient>

                <linearGradient id="stageDeckGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#010207" stopOpacity="0" />
                  <stop offset="35%" stopColor="var(--theme)" stopOpacity="0.08" />
                  <stop offset="70%" stopColor="var(--theme)" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#020714" stopOpacity="0.95" />
                </linearGradient>

                <linearGradient id="ringBeamGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--theme)" stopOpacity="0.05" />
                  <stop offset="22%" stopColor="var(--theme)" stopOpacity="0.75" />
                  <stop offset="50%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="78%" stopColor="var(--theme)" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="var(--theme)" stopOpacity="0.05" />
                </linearGradient>

                <filter id="ringNeonBlur" x="-10%" y="-40%" width="120%" height="180%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <radialGradient id="model5-figure-ground-shadow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#02040a" stopOpacity="0.72" />
                  <stop offset="58%" stopColor="#061127" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#081b3a" stopOpacity="0" />
                </radialGradient>

                <filter id="model5-figure-ground-shadow-blur" x="-40%" y="-80%" width="180%" height="260%">
                  <feGaussianBlur stdDeviation="2.2" />
                </filter>

                <linearGradient id="reflectionFade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
                  <stop offset="55%" stopColor="#ffffff" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <mask id="model5-figure-reflection-mask">
                  <rect x="760" y="600" width="152" height="200" fill="url(#reflectionFade)" />
                </mask>
              </defs>

              {/* Atmospheric Amphitheater Floor & Glowing Rings */}
              <rect x="0" y="540" width="1672" height="401" fill="url(#stageDeckGradient)" />
              <ellipse cx="836" cy="605" rx="760" ry="215" fill="url(#stageHorizonGlow)" />
              <ellipse cx="836" cy="790" rx="520" ry="155" fill="url(#stageFloorSpotlight)" />

              {/* Sweeping Glowing Elliptical Floor Tracks */}
              <path
                d="M -60 540 Q 836 740 1732 540"
                fill="none"
                stroke="url(#ringBeamGrad)"
                strokeWidth="2.4"
                opacity="0.72"
                filter="url(#ringNeonBlur)"
              />
              <path
                d="M -80 578 Q 836 778 1752 578"
                fill="none"
                stroke="url(#ringBeamGrad)"
                strokeWidth="1.4"
                opacity="0.48"
              />
              <path
                d="M -100 660 Q 836 862 1772 660"
                fill="none"
                stroke="url(#ringBeamGrad)"
                strokeWidth="3.2"
                opacity="0.92"
                filter="url(#ringNeonBlur)"
              />
              <path
                d="M 140 735 Q 836 845 1532 735"
                fill="none"
                stroke="url(#ringBeamGrad)"
                strokeWidth="1.2"
                opacity="0.55"
              />

              {/* Figure Ground Shadow + Inverted Floor Reflection + Standing Character */}
              <ellipse
                cx="836"
                cy="781"
                rx="26"
                ry="4.8"
                fill="url(#model5-figure-ground-shadow)"
                filter="url(#model5-figure-ground-shadow-blur)"
              />
              <ellipse
                cx="836"
                cy="780.6"
                rx="11"
                ry="1.5"
                fill="#02040b"
                opacity="0.54"
              />

              {/* Inverted Floor Reflection */}
              <g
                className="model5-stage-figure-reflection"
                transform="translate(0 1562) scale(1 -1)"
                mask="url(#model5-figure-reflection-mask)"
              >
                {data.characterGender === 'male' ? (
                  <image
                    href={publicAssetUrl('/assets/figure-male.png')}
                    x="780"
                    y="601"
                    width="122"
                    height="183"
                    preserveAspectRatio="xMidYMid meet"
                  />
                ) : (
                  <g transform="translate(783 617) scale(0.588 0.541)">
                    <CharacterSvgContent gender="female" />
                  </g>
                )}
              </g>

              {/* Standing Character */}
              {data.characterGender === 'male' ? (
                <image
                  className="model5-stage-figure"
                  href={publicAssetUrl('/assets/figure-male.png')}
                  x="780"
                  y="601"
                  width="122"
                  height="183"
                  preserveAspectRatio="xMidYMid meet"
                />
              ) : (
                <g
                  className="model5-stage-figure"
                  transform="translate(783 617) scale(0.588 0.541)"
                >
                  <CharacterSvgContent gender="female" />
                </g>
              )}
            </svg>
          </div>

          {/* Standing Figure Interactive Picker / Preview Link */}
          {isPreview ? (
            <button
              type="button"
              className="model5-figure-about-link"
              onClick={onJumpToAbout}
              title="点击查看关于我"
            >
              <span className="character-preview-hint">
                <UserCheck size={12} /> 查看关于我
              </span>
            </button>
          ) : (
            <div className="model5-figure-picker">
              <div className="hero-quick-tools">
                <button
                  type="button"
                  className="character-select-pill"
                  onClick={() => setGenderPickerOpen((v) => !v)}
                >
                  人物选择 · {data.characterGender === 'male' ? '男生' : '女生'}
                  <ChevronDown size={12} />
                </button>
              </div>

              {genderPickerOpen && (
                <div className="gender-popover">
                  <button
                    type="button"
                    className={data.characterGender === 'male' ? 'active' : ''}
                    onClick={() => {
                      onSetGender('male');
                      setGenderPickerOpen(false);
                    }}
                  >
                    男生
                  </button>
                  <button
                    type="button"
                    className={data.characterGender === 'female' ? 'active' : ''}
                    onClick={() => {
                      onSetGender('female');
                      setGenderPickerOpen(false);
                    }}
                  >
                    女生
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        className="model5-scroll-hint"
        onClick={onJumpToWorks}
        aria-label="向下滚动"
      />
    </section>
  );
};

const CharacterSvgContent: React.FC<{ gender: 'male' | 'female' }> = ({ gender }) => {
  if (gender === 'female') {
    return (
      <g>
        <path d="M64 307 L78 307 L79 320 C79 323 62 323 62 319 Z" fill="#181c24" />
        <path d="M63 317 L79 317 L79 321 L63 321 Z" fill="#cbd5e1" opacity="0.65" />
        <path d="M102 307 L116 307 L118 319 C118 323 101 323 101 320 Z" fill="#181c24" />
        <path d="M101 317 L117 317 L117 321 L101 321 Z" fill="#cbd5e1" opacity="0.65" />
        <path d="M64 198 L88 198 L85 310 L62 310 C60 272 61 232 64 198 Z" fill="#141922" />
        <path d="M92 198 L116 198 C119 232 120 272 118 310 L95 310 Z" fill="#141922" />
        <path
          d="M64 84 C74 78 106 78 116 84 L132 104 L139 182 L126 185 L121 132 L122 204 C104 209 76 209 58 204 L59 132 L54 185 L41 182 L48 104 Z"
          fill="#1b212d"
          stroke="var(--theme)"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path d="M90 88 L90 202" stroke="#05070b" strokeOpacity="0.55" strokeWidth="2" />
        <path d="M81 66 L99 66 L101 82 L79 82 Z" fill="#181c24" />
        <path
          d="M90 26 C70 26 61 42 61 62 C61 84 56 106 58 124 C68 128 112 128 122 124 C124 106 119 84 119 62 C119 42 110 26 90 26 Z"
          fill="#10141c"
          stroke="var(--theme)"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
      </g>
    );
  }

  return null;
};
