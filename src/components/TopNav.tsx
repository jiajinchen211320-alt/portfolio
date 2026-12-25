import React from 'react';
import { ArrowUpRight, Check, RotateCcw, Sparkles, X } from 'lucide-react';
import { SectionConfig, SectionId } from '../types/portfolio';

interface TopNavProps {
  sections: SectionConfig[];
  activeSection: SectionId;
  isPreview: boolean;
  isPublicSite?: boolean;
  saveState: 'editing' | 'saving' | 'saved';
  onJump: (id: SectionId) => void;
  onExitPreview: () => void;
  onResetDefault: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  sections,
  activeSection,
  isPreview,
  isPublicSite = false,
  saveState,
  onJump,
  onExitPreview,
  onResetDefault,
}) => {
  const visibleNav = sections.filter((s) => s.visible && s.id !== 'contact');
  const contactVisible = sections.some((s) => s.visible && s.id === 'contact');

  return (
    <header className={`model5-header ${isPublicSite ? 'is-public' : ''}`}>
      <nav className="model5-nav" aria-label="页面导航">
        {visibleNav.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onJump(sec.id)}
              className={`model5-nav-item ${active ? 'is-active' : ''}`}
            >
              {sec.label}
            </button>
          );
        })}
        {contactVisible && (
          <button
            type="button"
            onClick={() => onJump('contact')}
            className={`model5-nav-item is-contact ${
              activeSection === 'contact' ? 'is-active' : ''
            }`}
          >
            联系我 <ArrowUpRight size={14} />
          </button>
        )}
      </nav>

      {!isPublicSite && (
        <div className="top-status-group">
          {isPreview ? (
            <div className="preview-status-pill">
              <span className="pulse-dot" />
              <span>当前为预览窗口</span>
              <button
                type="button"
                className="preview-close-btn"
                onClick={onExitPreview}
              >
                关闭预览 <X size={14} />
              </button>
            </div>
          ) : (
            <div className="dual-status-capsule">
              <span className="dual-status-left">
                {saveState === 'saved' ? (
                  <>
                    <Check size={12} /> 已自动保存
                  </>
                ) : saveState === 'saving' ? (
                  <>
                    <Sparkles size={12} /> 编辑中...
                  </>
                ) : (
                  '编辑中...'
                )}
              </span>
              <button
                type="button"
                className="dual-status-right"
                onClick={onResetDefault}
                title="恢复默认示例内容"
              >
                <RotateCcw size={12} /> 恢复示例
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
