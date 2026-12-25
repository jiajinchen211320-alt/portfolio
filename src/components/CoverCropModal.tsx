import React, { useRef, useState } from 'react';
import { ImagePlus, RotateCcw, X } from 'lucide-react';
import { WorkCrop } from '../types/portfolio';
import { storeImageFile } from '../utils/gallerySync';
import { ResolvedImg } from './ResolvedImg';

interface CoverCropModalProps {
  image: string;
  crop: WorkCrop;
  onSave: (image: string, crop: WorkCrop) => void;
  onClose: () => void;
}

export const CoverCropModal: React.FC<CoverCropModalProps> = ({
  image,
  crop,
  onSave,
  onClose,
}) => {
  const [draftImage, setDraftImage] = useState(image);
  const [draftCrop, setDraftCrop] = useState<WorkCrop>({ ...crop });
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const stored = await storeImageFile(file);
    if (stored) setDraftImage(stored);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel crop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>更换 / 调整封面 (1:1 正方形裁剪)</h3>
          <button type="button" className="icon-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="crop-body">
          <div className="crop-preview-box">
            <ResolvedImg
              src={draftImage}
              alt="封面预览"
              style={{
                objectPosition: `${draftCrop.x}% ${draftCrop.y}%`,
                transform: `scale(${draftCrop.scale / 100})`,
              }}
            />
            <div className="crop-grid" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="crop-controls">
            <label className="slider-field">
              <div className="slider-head">
                <span>缩放</span>
                <strong>{draftCrop.scale}%</strong>
              </div>
              <input
                type="range"
                min={80}
                max={220}
                value={draftCrop.scale}
                onChange={(e) =>
                  setDraftCrop((c) => ({ ...c, scale: Number(e.target.value) }))
                }
              />
            </label>

            <label className="slider-field">
              <div className="slider-head">
                <span>左右位置</span>
                <strong>{draftCrop.x}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={draftCrop.x}
                onChange={(e) =>
                  setDraftCrop((c) => ({ ...c, x: Number(e.target.value) }))
                }
              />
            </label>

            <label className="slider-field">
              <div className="slider-head">
                <span>上下位置</span>
                <strong>{draftCrop.y}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={draftCrop.y}
                onChange={(e) =>
                  setDraftCrop((c) => ({ ...c, y: Number(e.target.value) }))
                }
              />
            </label>

            <div className="crop-action-row">
              <button
                type="button"
                className="btn-outline"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus size={15} /> 更换图片
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setDraftCrop({ scale: 100, x: 50, y: 50 })}
              >
                <RotateCcw size={15} /> 重置
              </button>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-ghost-sm" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn-theme-sm"
            onClick={() => {
              onSave(draftImage, draftCrop);
              onClose();
            }}
          >
            保存封面
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleUpload}
        />
      </div>
    </div>
  );
};
