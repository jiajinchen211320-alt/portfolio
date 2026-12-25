import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Film, Image as ImageIcon, Sparkles, X } from 'lucide-react';
import { RecoveredBlobEntry, RecoveryRole } from '../utils/recovery';

interface RecoveryModalProps {
  entries: RecoveredBlobEntry[];
  onApply: (roleMap: Record<string, RecoveryRole>, applyTextPatch: boolean) => void;
  onClose: () => void;
}

const ROLE_OPTIONS: Array<{ value: RecoveryRole; label: string }> = [
  { value: 'media-w1', label: '加入「01 赣春枫·江西小炒」详情' },
  { value: 'cover-w1', label: '设为「01 赣春枫」封面' },
  { value: 'media-w2', label: '加入「02 旺炉·东北阿东烧烤」详情' },
  { value: 'cover-w2', label: '设为「02 旺炉」封面' },
  { value: 'media-w3', label: '加入「03 赣三样·江西大排档」详情' },
  { value: 'cover-w3', label: '设为「03 赣三样」封面' },
  { value: 'media-w4', label: '加入「04 南安桃园杨梅商标」详情' },
  { value: 'cover-w4', label: '设为「04 杨梅商标」封面' },
  { value: 'media-w5', label: '加入「05 赛事竞赛作品集」详情' },
  { value: 'cover-w5', label: '设为「05 赛事竞赛」封面' },
  { value: 'avatar', label: '设为「关于我」头像' },
  { value: 'qr', label: '设为「联系我」二维码' },
  { value: 'ignore', label: '暂不恢复此项' },
];

export const RecoveryModal: React.FC<RecoveryModalProps> = ({
  entries,
  onApply,
  onClose,
}) => {
  const [roleMap, setRoleMap] = useState<Record<string, RecoveryRole>>(() =>
    Object.fromEntries(entries.map((e) => [e.id, e.suggestedRole]))
  );
  const [applyTextPatch, setApplyTextPatch] = useState(true);

  useEffect(() => {
    setRoleMap(Object.fromEntries(entries.map((e) => [e.id, e.suggestedRole])));
  }, [entries]);

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel recovery-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3>本地文件与文案一键抢救</h3>
            <p className="recovery-sub">
              检测到浏览器本地库（IndexedDB）中仍保留着你之前上传的{' '}
              <strong>{entries.length}</strong> 个文件（PDF / 视频 / 大图），可直接还原归位
            </p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="关闭抢救弹窗"
          >
            <X size={18} />
          </button>
        </div>

        <label className="recovery-text-check">
          <input
            type="checkbox"
            checked={applyTextPatch}
            onChange={(e) => setApplyTextPatch(e.target.checked)}
          />
          <span>
            <Sparkles size={13} /> 同时恢复你近期修改的个人简介（国家二级技师/泉州市技术能手、NOW「福建 · 2005.03」、便签与联系方式）
          </span>
        </label>

        <div className="recovery-list">
          {entries.map((entry) => (
            <div key={entry.id} className="recovery-item-row">
              <div className="recovery-thumb">
                {entry.kind === 'video' ? (
                  <video src={entry.previewUrl} muted preload="metadata" />
                ) : entry.previewUrl ? (
                  <img src={entry.previewUrl} alt={entry.name} />
                ) : (
                  <FileText size={24} />
                )}
              </div>

              <div className="recovery-meta">
                <div className="recovery-name-row">
                  <span className="jump-type">
                    {entry.kind === 'pdf'
                      ? 'PDF'
                      : entry.kind === 'video'
                        ? '视频'
                        : '图片'}
                  </span>
                  <strong>{entry.name}</strong>
                </div>
                <div className="recovery-info-line">
                  {entry.kind === 'pdf' && entry.pdfPages ? (
                    <span><FileText size={11} /> {entry.pdfPages} 页</span>
                  ) : entry.kind === 'video' ? (
                    <span><Film size={11} /> 视频</span>
                  ) : (
                    <span><ImageIcon size={11} /> 图片</span>
                  )}
                  <span>· {formatSize(entry.size)}</span>
                </div>
              </div>

              <select
                className="recovery-select"
                value={roleMap[entry.id] ?? entry.suggestedRole}
                onChange={(e) =>
                  setRoleMap((prev) => ({
                    ...prev,
                    [entry.id]: e.target.value as RecoveryRole,
                  }))
                }
                aria-label={`选择 ${entry.name} 恢复位置`}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-ghost-sm" onClick={onClose}>
            暂不恢复
          </button>
          <button
            type="button"
            className="btn-theme-sm recovery-confirm-btn"
            onClick={() => onApply(roleMap, applyTextPatch)}
          >
            <CheckCircle2 size={14} /> 确认一键恢复到页面
          </button>
        </div>
      </div>
    </div>
  );
};
