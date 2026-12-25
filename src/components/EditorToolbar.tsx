import React, { useRef, useState } from 'react';
import {
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Layers,
  Palette,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { PortfolioData, SectionConfig, SectionId } from '../types/portfolio';
import {
  EXTENDED_THEME_COLORS,
  hexToHsl,
  hslToHex,
  normalizeHex,
  PRESET_THEME_COLORS,
} from '../utils/color';
import { generateStandaloneHtml } from '../utils/exportHtml';
import { PublishSyncSummary, syncPortfolioForDeployment } from '../utils/publishSnapshot';

interface EditorToolbarProps {
  data: PortfolioData;
  isPreview: boolean;
  onTogglePreview: () => void;
  onChangeTheme: (color: string) => void;
  onUpdateSections: (sections: SectionConfig[]) => void;
  onResetDefault: () => void;
  onImportJson: (imported: PortfolioData) => void;
  onOpenRecovery?: () => void;
}

type ActivePopover = 'none' | 'pages' | 'theme';

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  data,
  isPreview,
  onTogglePreview,
  onChangeTheme,
  onUpdateSections,
  onResetDefault,
  onImportJson,
  onOpenRecovery,
}) => {
  const [popover, setPopover] = useState<ActivePopover>('none');
  const [showCustomColor, setShowCustomColor] = useState(false);
  const [hexDraft, setHexDraft] = useState(data.themeColor);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const [syncSummary, setSyncSummary] = useState<PublishSyncSummary | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  if (isPreview) return null;

  const hsl = hexToHsl(data.themeColor);

  const togglePopover = (target: ActivePopover) => {
    setPopover((prev) => (prev === target ? 'none' : target));
  };

  const handleMoveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (idx === 0 || nextIdx <= 0 || nextIdx >= data.sections.length) return;
    const copy = [...data.sections];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    onUpdateSections(copy);
  };

  const handleToggleVisibility = (id: SectionId) => {
    if (id === 'hero') return;
    onUpdateSections(
      data.sections.map((s) =>
        s.id === id ? { ...s, visible: !s.visible } : s
      )
    );
  };

  const handleDownloadHtml = () => {
    const html = generateStandaloneHtml(data);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.about.name || 'portfolio'}-exhibition.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.about.name || 'portfolio'}-data.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyHtml = async () => {
    const html = generateStandaloneHtml(data);
    await navigator.clipboard.writeText(html);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.hero && parsed.works && parsed.about) {
          onImportJson(parsed as PortfolioData);
          setExportOpen(false);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <div className="floating-toolbar-wrap">
        {/* Pages Manager Popover */}
        {popover === 'pages' && (
          <div className="toolbar-popover pages-popover">
            <div className="popover-head">
              <span>页面顺序与显示</span>
              <button
                type="button"
                className="popover-close"
                onClick={() => setPopover('none')}
              >
                <X size={14} />
              </button>
            </div>
            <div className="pages-list">
              {data.sections.map((sec, idx) => {
                const isHero = sec.id === 'hero';
                const canMoveUp = !isHero && idx > 1;
                const canMoveDown = !isHero && idx < data.sections.length - 1;
                return (
                  <div key={sec.id} className="page-row">
                    <span className="page-num">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="page-label">{sec.label}</span>
                    <div className="page-row-actions">
                      <button
                        type="button"
                        disabled={!canMoveUp}
                        onClick={() => handleMoveSection(idx, -1)}
                        aria-label={`上移${sec.label}`}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={!canMoveDown}
                        onClick={() => handleMoveSection(idx, 1)}
                        aria-label={`下移${sec.label}`}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={isHero}
                        className={!sec.visible ? 'is-off' : ''}
                        onClick={() => handleToggleVisibility(sec.id)}
                        aria-label={
                          sec.visible ? `隐藏${sec.label}` : `显示${sec.label}`
                        }
                        title={isHero ? '首屏展厅不可隐藏' : undefined}
                      >
                        {sec.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {onOpenRecovery && (
              <button
                type="button"
                className="restore-default-link"
                onClick={() => {
                  setPopover('none');
                  onOpenRecovery();
                }}
              >
                <ArchiveRestore size={13} /> 本地上传素材归位 / 找回
              </button>
            )}
            <button
              type="button"
              className="restore-default-link"
              onClick={onResetDefault}
            >
              <RotateCcw size={13} /> 恢复默认示例
            </button>
          </div>
        )}

        {/* Theme Color Popover */}
        {popover === 'theme' && (
          <div className="toolbar-popover theme-popover">
            <div className="popover-head">
              <span>选择主题色</span>
              <button
                type="button"
                className="popover-close"
                onClick={() => setPopover('none')}
              >
                <X size={14} />
              </button>
            </div>

            <div className="swatch-grid">
              {PRESET_THEME_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`swatch-dot ${
                    data.themeColor.toUpperCase() === hex ? 'is-selected' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  onClick={() => {
                    onChangeTheme(hex);
                    setHexDraft(hex);
                  }}
                  aria-label={`主题色 ${hex}`}
                />
              ))}
            </div>

            <button
              type="button"
              className="custom-color-toggle"
              onClick={() => setShowCustomColor((v) => !v)}
            >
              <Palette size={13} />
              <span>{showCustomColor ? '收起自定义颜色' : '自定义颜色'}</span>
            </button>

            {showCustomColor && (
              <div className="custom-color-panel">
                <div className="swatch-grid compact">
                  {EXTENDED_THEME_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`swatch-dot ${
                        data.themeColor.toUpperCase() === hex
                          ? 'is-selected'
                          : ''
                      }`}
                      style={{ backgroundColor: hex }}
                      onClick={() => {
                        onChangeTheme(hex);
                        setHexDraft(hex);
                      }}
                      aria-label={`扩展色 ${hex}`}
                    />
                  ))}
                </div>

                <div className="hex-input-row">
                  <input
                    type="text"
                    value={hexDraft}
                    onChange={(e) => setHexDraft(e.target.value)}
                    placeholder="#00B8A9"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const norm = normalizeHex(hexDraft);
                      onChangeTheme(norm);
                      setHexDraft(norm);
                    }}
                  >
                    应用
                  </button>
                </div>

                <div className="hsl-sliders">
                  <label>
                    <span>色相 {hsl.h}°</span>
                    <input
                      type="range"
                      min={0}
                      max={359}
                      value={hsl.h}
                      onChange={(e) => {
                        const next = hslToHex(
                          Number(e.target.value),
                          hsl.s,
                          hsl.l
                        );
                        onChangeTheme(next);
                        setHexDraft(next);
                      }}
                    />
                  </label>
                  <label>
                    <span>饱和 {hsl.s}%</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={hsl.s}
                      onChange={(e) => {
                        const next = hslToHex(
                          hsl.h,
                          Number(e.target.value),
                          hsl.l
                        );
                        onChangeTheme(next);
                        setHexDraft(next);
                      }}
                    />
                  </label>
                  <label>
                    <span>明度 {hsl.l}%</span>
                    <input
                      type="range"
                      min={15}
                      max={90}
                      value={hsl.l}
                      onChange={(e) => {
                        const next = hslToHex(
                          hsl.h,
                          hsl.s,
                          Number(e.target.value)
                        );
                        onChangeTheme(next);
                        setHexDraft(next);
                      }}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Floating Pill Bar */}
        <div className="editor-toolbar" role="toolbar" aria-label="编辑工具栏">
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => {
              setPopover('none');
              onTogglePreview();
            }}
          >
            <Eye size={14} /> 预览
          </button>

          <button
            type="button"
            className={`toolbar-btn ${popover === 'pages' ? 'is-open' : ''}`}
            onClick={() => togglePopover('pages')}
          >
            <Layers size={14} /> 页面
          </button>

          <button
            type="button"
            className={`toolbar-btn ${popover === 'theme' ? 'is-open' : ''}`}
            onClick={() => togglePopover('theme')}
          >
            <span
              className="theme-dot-swatch"
              style={{ backgroundColor: data.themeColor }}
            />
            主题色
          </button>

          <button
            type="button"
            className="toolbar-export-btn"
            onClick={() => {
              setPopover('none');
              setExportOpen(true);
            }}
          >
            <Download size={14} /> 导出网页
          </button>
        </div>
      </div>

      {/* Functional Export & Backup Modal */}
      {exportOpen && (
        <div className="modal-backdrop" onClick={() => setExportOpen(false)}>
          <div
            className="modal-panel export-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>导出与备份你的个人作品集</h3>
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setExportOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <p className="export-intro">
              支持一键打包为独立可运行的单文件 HTML 网页（可直接部署至 GitHub
              Pages / Vercel / 个人服务器），也支持导出 JSON 数据随时备份与导入恢复。
            </p>

            <div className="export-options-grid">
              <button
                type="button"
                className="export-card-btn is-primary"
                onClick={handleDownloadHtml}
              >
                <Download size={22} />
                <strong>下载独立 HTML 网页</strong>
                <span>包含全部排版、主题色与交互轮播脚本</span>
              </button>

              <button
                type="button"
                className="export-card-btn"
                onClick={handleCopyHtml}
              >
                {copiedNotice ? <Check size={22} /> : <Code2 size={22} />}
                <strong>{copiedNotice ? '已复制 HTML 代码' : '复制网页源码'}</strong>
                <span>快速粘贴到任意静态托管平台</span>
              </button>

              <button
                type="button"
                className="export-card-btn"
                onClick={handleDownloadJson}
              >
                <FileJson size={22} />
                <strong>导出 JSON 数据备份</strong>
                <span>保存当前所有文案、图片与配置</span>
              </button>

              <button
                type="button"
                className="export-card-btn"
                onClick={() => importRef.current?.click()}
              >
                <Upload size={22} />
                <strong>导入 JSON 恢复配置</strong>
                <span>从本地备份文件还原页面内容</span>
              </button>

              {import.meta.env.DEV && (
                <button
                  type="button"
                  className="export-card-btn export-sync-deploy-btn"
                  disabled={Boolean(syncStatus && !syncSummary)}
                  onClick={async () => {
                    setSyncSummary(null);
                    setSyncStatus('准备同步静态部署文件...');
                    try {
                      const summary = await syncPortfolioForDeployment(
                        data,
                        (msg) => setSyncStatus(msg)
                      );
                      setSyncSummary(summary);
                      setSyncStatus(
                        `已导出 ${summary.exportedFiles} 个文件与配置到 public/published/${
                          summary.compressedVideo ? '（视频已自动压缩）' : ''
                        }`
                      );
                    } catch {
                      setSyncStatus('同步失败，请确认在本地开发服务下运行');
                    }
                  }}
                >
                  <ArchiveRestore size={22} />
                  <strong>同步当前内容供 GitHub 部署</strong>
                  <span>
                    {syncStatus ||
                      '把本地图片、PDF 与文案打包为线上只读静态版本'}
                  </span>
                </button>
              )}
            </div>

            <input
              ref={importRef}
              type="file"
              accept="application/json"
              hidden
              onChange={handleImportFile}
            />
          </div>
        </div>
      )}
    </>
  );
};
