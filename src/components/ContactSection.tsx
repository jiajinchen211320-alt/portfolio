import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail, Phone, Plus, QrCode, Upload, X } from 'lucide-react';
import { PortfolioData } from '../types/portfolio';
import { copyTextToClipboard } from '../utils/clipboard';
import { storeImageFile } from '../utils/gallerySync';
import { InlineText } from './InlineText';
import { ResolvedImg } from './ResolvedImg';

interface ContactSectionProps {
  data: PortfolioData['contact'];
  isPreview: boolean;
  onUpdateContact: (patch: Partial<PortfolioData['contact']>) => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  data,
  isPreview,
  onUpdateContact,
}) => {
  const qrInputRef = useRef<HTMLInputElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedKey) return;
    const t = window.setTimeout(() => setCopiedKey(null), 2000);
    return () => window.clearTimeout(t);
  }, [copiedKey]);

  const copyText = async (text: string, key: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    await copyTextToClipboard(trimmed);
    setCopiedKey(key);
  };

  const detectedEmail =
    data.tags
      .concat([data.qrCaption, data.description])
      .map((s) => s.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0])
      .find(Boolean) || '';

  const handleQrChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const stored = await storeImageFile(file);
    if (stored) onUpdateContact({ qrCode: stored });
  };

  const handleAddTag = () => {
    if (data.tags.length >= 6) return;
    onUpdateContact({
      tags: [...data.tags, `联系标签 ${data.tags.length + 1}`],
    });
  };

  const handleUpdateTag = (idx: number, val: string) => {
    onUpdateContact({
      tags: data.tags.map((t, i) => (i === idx ? val : t)),
    });
  };

  const handleDeleteTag = (idx: number) => {
    onUpdateContact({
      tags: data.tags.filter((_, i) => i !== idx),
    });
  };

  return (
    <section id="contact" className="m5m3-page m5m3-contact-page">
      <div className="stage-diagonal-beam" aria-hidden="true" />
      <div className="m5m3-contact-panel">
        <div className="contact-watermark" aria-hidden="true">
          LET&apos;S BUILD
        </div>

        <div className="contact-left">
          <div className="m5m3-contact-kicker">
            <InlineText
              value={data.eyebrow}
              onChange={(eyebrow) => onUpdateContact({ eyebrow })}
              editable={!isPreview}
              ariaLabel="联系我英文标识"
            />
          </div>

          <h2 className="m5m3-contact-title">
            <InlineText
              value={data.headline}
              onChange={(headline) => onUpdateContact({ headline })}
              editable={!isPreview}
              multiline
              ariaLabel="联系主标题"
            />
          </h2>

          <p className="m5m3-contact-sub">
            <InlineText
              value={data.description}
              onChange={(description) => onUpdateContact({ description })}
              editable={!isPreview}
              multiline
              ariaLabel="联系说明"
            />
          </p>

          <div className="m5m3-contact-tags">
            {data.tags.map((tag, idx) => (
              <span
                key={`${idx}-${tag}`}
                className={`m5m3-tag ${!isPreview ? 'is-editable' : ''}`}
              >
                <InlineText
                  value={tag}
                  onChange={(val) => handleUpdateTag(idx, val)}
                  editable={!isPreview}
                  ariaLabel={`联系标签 ${idx + 1}`}
                />
                {!isPreview && (
                  <button
                    type="button"
                    className="tag-del-btn"
                    onClick={() => handleDeleteTag(idx)}
                    aria-label="删除标签"
                  >
                    <X size={10} />
                  </button>
                )}
              </span>
            ))}

            {!isPreview && data.tags.length < 6 && (
              <button
                type="button"
                className="contact-tag-add"
                onClick={handleAddTag}
              >
                <Plus size={11} /> 添加标签
              </button>
            )}
          </div>

          <div className="m5m3-contact-direct-row">
            <div className="m5m3-contact-phone">
              <span className="phone-label">
                <Phone size={12} /> PHONE
              </span>
              <strong className="phone-value">
                <InlineText
                  value={data.phone}
                  onChange={(phone) => onUpdateContact({ phone })}
                  editable={!isPreview}
                  ariaLabel="联系电话"
                />
              </strong>
              {data.phone && (
                <button
                  type="button"
                  className={`contact-copy-btn ${copiedKey === 'phone' ? 'is-done' : ''}`}
                  onClick={() => void copyText(data.phone, 'phone')}
                  aria-label="复制联系电话"
                >
                  {copiedKey === 'phone' ? <Check size={12} /> : <Copy size={12} />}
                  {copiedKey === 'phone' ? '已复制' : '复制'}
                </button>
              )}
            </div>

            {detectedEmail && (
              <div className="m5m3-contact-phone">
                <span className="phone-label">
                  <Mail size={12} /> EMAIL
                </span>
                <strong className="phone-value">{detectedEmail}</strong>
                <button
                  type="button"
                  className={`contact-copy-btn ${copiedKey === 'email' ? 'is-done' : ''}`}
                  onClick={() => void copyText(detectedEmail, 'email')}
                  aria-label="复制联系邮箱"
                >
                  {copiedKey === 'email' ? <Check size={12} /> : <Copy size={12} />}
                  {copiedKey === 'email' ? '已复制' : '复制'}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="m5m3-qr">
          <div
            className={`m5m3-qr-box ${!isPreview ? 'is-clickable' : ''}`}
            onClick={() => {
              if (!isPreview) qrInputRef.current?.click();
            }}
          >
            {data.qrCode ? (
              <ResolvedImg src={data.qrCode} alt="联系二维码" className="qr-preview-img" />
            ) : (
              <div className="qr-placeholder">
                <QrCode size={42} strokeWidth={1.5} />
                {!isPreview ? (
                  <span>
                    <Upload size={12} /> 点击上传联系二维码
                  </span>
                ) : (
                  <span>扫码联系</span>
                )}
              </div>
            )}
          </div>

          <div className="qr-caption">
            <InlineText
              value={data.qrCaption}
              onChange={(qrCaption) => onUpdateContact({ qrCaption })}
              editable={!isPreview}
              ariaLabel="二维码下方文字"
            />
          </div>
        </div>
      </div>

      <input
        ref={qrInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleQrChange}
      />
    </section>
  );
};
