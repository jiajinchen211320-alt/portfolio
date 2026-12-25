import React, { useLayoutEffect, useRef } from 'react';

interface InlineTextProps {
  value: string;
  onChange: (next: string) => void;
  editable: boolean;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  ariaLabel?: string;
}

/**
 * Auto-sizing inline text editor.
 * - Single-line uses CSS grid mirror + size={1} so narrow text never stretches or clips.
 * - Multiline uses ResizeObserver + textarea scrollHeight so wrapped CJK lines never clip at any width.
 */
export const InlineText: React.FC<InlineTextProps> = ({
  value,
  onChange,
  editable,
  multiline = false,
  placeholder = '点击输入...',
  className = '',
  inputClassName = '',
  ariaLabel,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    if (!editable || !multiline) return;
    const el = textareaRef.current;
    if (!el) return;

    const syncHeight = () => {
      el.style.height = '0px';
      el.style.height = `${el.scrollHeight}px`;
    };

    syncHeight();

    let rafId = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(syncHeight);
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [editable, multiline, value, placeholder]);

  if (!editable) {
    return (
      <span
        className={`${multiline ? 'inline-readonly-multiline' : ''} ${className}`.trim()}
      >
        {value || placeholder}
      </span>
    );
  }

  const displayText = value || placeholder;

  if (multiline) {
    return (
      <span className={`inline-edit-wrap inline-edit-multiline ${className}`}>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel || placeholder}
          rows={1}
          className={`inline-edit-control inline-edit-textarea ${inputClassName}`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-edit-wrap ${className}`}>
      <span className="inline-edit-mirror" aria-hidden="true">
        {displayText}
      </span>
      <input
        type="text"
        size={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className={`inline-edit-control ${inputClassName}`}
      />
    </span>
  );
};
