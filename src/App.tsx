import React, { useEffect, useRef, useState } from 'react';
import { ArchiveRestore, RotateCcw } from 'lucide-react';
import { DEFAULT_PORTFOLIO } from './data/defaultPortfolio';
import publishedSnapshot from '../public/published/portfolio.json';
import { PortfolioData, SectionConfig, SectionId } from './types/portfolio';
import { getContrastInk, hexToRgb } from './utils/color';
import { publicAssetUrl } from './utils/mediaDb';
import {
  applyRecoveredMediaToPortfolio,
  fillMissingCoversFromPdfs,
  hasOnlyDefaultMedia,
  RecoveredBlobEntry,
  RecoveryRole,
  scanIndexedDbMedia,
  scanOrphanIndexedDbMedia,
} from './utils/recovery';
import { TopNav } from './components/TopNav';
import { HeroSection } from './components/HeroSection';
import { WorksSection } from './components/WorksSection';
import { AboutSection } from './components/AboutSection';
import { ExperienceSection } from './components/ExperienceSection';
import { ContactSection } from './components/ContactSection';
import { EditorToolbar } from './components/EditorToolbar';
import { RecoveryModal } from './components/RecoveryModal';

const STORAGE_KEY = 'portfolio_exhibition_3d_v4';
const STORAGE_BACKUP_KEY = 'portfolio_exhibition_3d_backup_v4';
export const IS_PUBLIC_SITE = import.meta.env.VITE_PUBLIC_SHOWCASE === 'true';

function applyThemeVars(themeColor: string) {
  const { r, g, b } = hexToRgb(themeColor);
  const ink = getContrastInk(themeColor);
  const root = document.documentElement;
  root.style.setProperty('--theme', themeColor);
  root.style.setProperty('--theme-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--theme-ink', ink);
}

function loadInitialData(): PortfolioData {
  if (IS_PUBLIC_SITE) {
    const snap = publishedSnapshot as unknown as PortfolioData;
    const initial =
      snap && snap.hero && snap.works && snap.about ? snap : DEFAULT_PORTFOLIO;
    applyThemeVars(initial.themeColor);
    return initial;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PortfolioData;
      if (parsed && parsed.hero && parsed.works && parsed.about) {
        // Non-destructively upgrade abbreviated default awards card to full 15-award listing
        const defaultAwards = DEFAULT_PORTFOLIO.experience.items.filter(
          (i) => i.id === 'e4' || i.id === 'e5'
        );
        const hasAbbreviated = parsed.experience?.items?.some((item) =>
          item.description?.includes('等十余项荣誉')
        );
        const nextWorksItems = parsed.works.items.map((w) =>
          w.id === 'w5' && w.title === '赛事荣誉与专业技能'
            ? {
                ...w,
                title: '赛事竞赛作品集',
                subtitle: '国家级 / 省级技能大赛 · 学科艺术设计竞赛作品合集',
              }
            : w
        );
        const nextExp =
          hasAbbreviated && defaultAwards.length > 0
            ? parsed.experience.items.flatMap((item) =>
                item.description?.includes('等十余项荣誉') ? defaultAwards : [item]
              )
            : parsed.experience.items;
        const resolved = {
          ...parsed,
          works: { ...parsed.works, items: nextWorksItems },
          experience: { ...parsed.experience, items: nextExp },
        };
        applyThemeVars(resolved.themeColor);
        return resolved;
      }
    }
  } catch {
    // ignore storage errors
  }
  applyThemeVars(DEFAULT_PORTFOLIO.themeColor);
  return DEFAULT_PORTFOLIO;
}

export const App: React.FC = () => {
  const [data, setData] = useState<PortfolioData>(loadInitialData);
  const [isPreview, setIsPreview] = useState(IS_PUBLIC_SITE);
  const [activeSection, setActiveSection] = useState<SectionId>('hero');
  const [saveState, setSaveState] = useState<'editing' | 'saving' | 'saved'>('saved');
  const [orphanEntries, setOrphanEntries] = useState<RecoveredBlobEntry[]>([]);
  const [recoveryEntries, setRecoveryEntries] = useState<RecoveredBlobEntry[]>([]);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetUndoData, setResetUndoData] = useState<PortfolioData | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const initialScanDoneRef = useRef(false);

  // Public GitHub Pages showcase: fetch static baked portfolio.json cleanly in read-only mode
  useEffect(() => {
    if (!IS_PUBLIC_SITE) return;
    let active = true;
    fetch(publicAssetUrl('published/portfolio.json'))
      .then((res) => (res.ok ? res.json() : null))
      .then((parsed: PortfolioData | null) => {
        if (active && parsed && parsed.hero && parsed.works && parsed.about) {
          setData(parsed);
        }
      })
      .catch(() => {
        // fallback to DEFAULT_PORTFOLIO
      });
    return () => {
      active = false;
    };
  }, []);

  // Detect surviving uploaded media in IndexedDB after accidental reset (local editor only)
  useEffect(() => {
    if (IS_PUBLIC_SITE) return;
    let active = true;
    void scanOrphanIndexedDbMedia(data).then((found) => {
      if (!active) return;
      setOrphanEntries(found);
      if (!initialScanDoneRef.current) {
        initialScanDoneRef.current = true;
        if (found.length > 0 && hasOnlyDefaultMedia(data)) {
          setRecoveryEntries(found);
          setRecoveryOpen(true);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [data]);

  useEffect(() => {
    if (!resetUndoData) return;
    const t = window.setTimeout(() => setResetUndoData(null), 15000);
    return () => window.clearTimeout(t);
  }, [resetUndoData]);

  // Sync theme CSS variables dynamically
  useEffect(() => {
    applyThemeVars(data.themeColor);
  }, [data.themeColor]);

  // Debounced auto-save to localStorage (local editor only)
  useEffect(() => {
    if (IS_PUBLIC_SITE) return;
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // ignore quota errors
      }
      setSaveState('saved');
    }, 350);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [data]);

  // Scroll-spy active section tracking
  useEffect(() => {
    const ids = data.sections.filter((s) => s.visible).map((s) => s.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { threshold: [0.25, 0.5, 0.75], rootMargin: '-80px 0px -20% 0px' }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [data.sections]);

  const jumpTo = (id: SectionId) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRequestResetDefault = () => {
    setConfirmResetOpen(true);
  };

  const handleConfirmResetDefault = () => {
    const snapshot = structuredClone(data);
    try {
      localStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(snapshot));
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setResetUndoData(snapshot);
    setData(DEFAULT_PORTFOLIO);
    setConfirmResetOpen(false);
  };

  const handleUndoReset = () => {
    if (!resetUndoData) return;
    setData(resetUndoData);
    setResetUndoData(null);
  };

  const handleOpenRecoveryManager = async () => {
    const all = await scanIndexedDbMedia(data, true);
    setRecoveryEntries(all);
    setRecoveryOpen(true);
  };

  const handleApplyRecovery = async (
    roleMap: Record<string, RecoveryRole>,
    applyTextPatch: boolean
  ) => {
    const reassigned = applyRecoveredMediaToPortfolio(
      data,
      recoveryEntries,
      roleMap,
      applyTextPatch
    );
    const withCovers = await fillMissingCoversFromPdfs(reassigned);
    setData(withCovers);
    setRecoveryOpen(false);
  };

  const renderSection = (sec: SectionConfig) => {
    if (!sec.visible) return null;
    switch (sec.id) {
      case 'hero':
        return (
          <HeroSection
            key="hero"
            data={data}
            isPreview={isPreview}
            onUpdateHero={(patch) =>
              setData((d) => ({ ...d, hero: { ...d.hero, ...patch } }))
            }
            onSetGender={(characterGender) =>
              setData((d) => ({ ...d, characterGender }))
            }
            onJumpToWorks={() => jumpTo('works')}
            onJumpToAbout={() => jumpTo('about')}
          />
        );
      case 'works':
        return (
          <WorksSection
            key="works"
            data={data.works}
            isPreview={isPreview}
            onUpdateWorks={(patch) =>
              setData((d) => ({ ...d, works: { ...d.works, ...patch } }))
            }
          />
        );
      case 'about':
        return (
          <AboutSection
            key="about"
            data={data.about}
            isPreview={isPreview}
            onUpdateAbout={(patch) =>
              setData((d) => ({ ...d, about: { ...d.about, ...patch } }))
            }
            onJumpToWorks={() => jumpTo('works')}
            onJumpToContact={() => jumpTo('contact')}
          />
        );
      case 'experience':
        return (
          <ExperienceSection
            key="experience"
            data={data.experience}
            isPreview={isPreview}
            onUpdateExperience={(patch) =>
              setData((d) => ({
                ...d,
                experience: { ...d.experience, ...patch },
              }))
            }
          />
        );
      case 'contact':
        return (
          <ContactSection
            key="contact"
            data={data.contact}
            isPreview={isPreview}
            onUpdateContact={(patch) =>
              setData((d) => ({ ...d, contact: { ...d.contact, ...patch } }))
            }
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`app-shell ${
        IS_PUBLIC_SITE || isPreview ? 'is-preview-mode' : 'is-edit-mode'
      }`}
    >
      {!IS_PUBLIC_SITE && isPreview && (
        <div className="preview-breathing-frame" aria-hidden="true" />
      )}

      <TopNav
        sections={data.sections}
        activeSection={activeSection}
        isPreview={IS_PUBLIC_SITE || isPreview}
        isPublicSite={IS_PUBLIC_SITE}
        saveState={saveState}
        onJump={jumpTo}
        onExitPreview={() => {
          if (!IS_PUBLIC_SITE) setIsPreview(false);
        }}
        onResetDefault={handleRequestResetDefault}
      />

      <main className="main-flow">
        {data.sections.map((sec) => renderSection(sec))}
      </main>

      {!IS_PUBLIC_SITE && (
        <EditorToolbar
          data={data}
          isPreview={isPreview}
          onTogglePreview={() => setIsPreview(true)}
          onChangeTheme={(themeColor) => setData((d) => ({ ...d, themeColor }))}
          onUpdateSections={(sections) => setData((d) => ({ ...d, sections }))}
          onResetDefault={handleRequestResetDefault}
          onImportJson={(imported) => setData(imported)}
          onOpenRecovery={() => void handleOpenRecoveryManager()}
        />
      )}

      {!isPreview && orphanEntries.length > 0 && !recoveryOpen && !resetUndoData && (
        <div className="exp-undo-toast">
          <span>
            检测到本地还有 {orphanEntries.length} 个未关联的已上传文件
          </span>
          <button
            type="button"
            onClick={() => {
              setRecoveryEntries(orphanEntries);
              setRecoveryOpen(true);
            }}
          >
            <ArchiveRestore size={13} /> 一键找回
          </button>
        </div>
      )}

      {resetUndoData && (
        <div className="exp-undo-toast">
          <span>已恢复默认示例</span>
          <button type="button" onClick={handleUndoReset}>
            <RotateCcw size={13} /> 撤销恢复
          </button>
        </div>
      )}

      {confirmResetOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="modal-panel confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h4>确定要恢复默认示例吗？</h4>
            <p>
              当前文字修改和排布将还原为初始示例（你上传的 PDF、视频与图片文件仍保留在浏览器本地库，之后也可点击左下角或弹窗撤销恢复）。
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => setConfirmResetOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="btn-danger-sm"
                onClick={handleConfirmResetDefault}
              >
                确认恢复示例
              </button>
            </div>
          </div>
        </div>
      )}

      {recoveryOpen && recoveryEntries.length > 0 && (
        <RecoveryModal
          entries={recoveryEntries}
          onApply={(map, textPatch) => void handleApplyRecovery(map, textPatch)}
          onClose={() => setRecoveryOpen(false)}
        />
      )}
    </div>
  );
};

export default App;
