import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Pencil, X } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';

export interface InlineValueProps {
  value: string;
  onSave: (nextValue: string) => void | Promise<void>;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4';
  multiline?: boolean;
  inputType?: 'text' | 'number';
  displayValue?: string;
  className?: string;
  testId?: string;
  label?: string;
  placeholder?: string;
}

export function InlineValue({
  value,
  onSave,
  as = 'span',
  multiline = false,
  inputType = 'text',
  displayValue,
  className = '',
  testId,
  label,
  placeholder,
}: InlineValueProps) {
  const { isAdmin, lang } = useAtelier();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isAdmin && isEditing) {
      setIsEditing(false);
    }
  }, [isAdmin, isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsEditing(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing]);

  const Tag = as;
  const shown = displayValue ?? value;

  const handleOpenEditor = (event: React.MouseEvent) => {
    if (!isAdmin) return;
    event.preventDefault();
    event.stopPropagation();
    setDraft(value);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await onSave(draft);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setIsEditing(false);
      return;
    }
    if (!multiline && event.key === 'Enter') {
      event.preventDefault();
      void handleSave();
    }
    if (multiline && (event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSave();
    }
  };

  if (!isAdmin) {
    return (
      <Tag className={className} data-testid={testId}>
        {shown}
      </Tag>
    );
  }

  return (
    <>
      <Tag
        className={`${className} outline-dashed outline-1 outline-slateAccent/35 rounded-lg px-1 -mx-1 cursor-text hover:bg-ceramic/75 transition-colors`}
        data-testid={testId}
        title={lang === 'zh-CN' ? '点击直接修改' : 'Click to edit'}
        onClick={handleOpenEditor}
      >
        {shown}
      </Tag>

      {isEditing &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[75] flex items-center justify-center bg-charcoal/20 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={label || (lang === 'zh-CN' ? '就地编辑内容' : 'Inline Value Editor')}
            onClick={() => setIsEditing(false)}
          >
            <div
              className="glass-pearl-lg w-full max-w-lg p-5 sm:p-6 space-y-4 bg-ceramic/92"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-glacial text-slateAccent shrink-0">
                    <Pencil className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-charcoal truncate">
                      {label || (lang === 'zh-CN' ? '自定义内容编辑' : 'Edit Item Content')}
                    </p>
                    <p className="text-[11px] text-graphite">
                      {lang === 'zh-CN'
                        ? '当前语言：简体中文 (zh-CN)'
                        : 'Active Language: English (en)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  aria-label={lang === 'zh-CN' ? '关闭编辑器' : 'Close editor'}
                  className="min-h-[44px] min-w-[44px] rounded-full btn-glass inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {multiline ? (
                <textarea
                  data-testid="inline-value-input"
                  autoFocus
                  rows={4}
                  value={draft}
                  placeholder={placeholder}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  className="w-full rounded-glass-sm border border-mist/30 bg-ceramic px-4 py-3 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
                />
              ) : (
                <input
                  data-testid="inline-value-input"
                  type={inputType}
                  autoFocus
                  value={draft}
                  placeholder={placeholder}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  className="w-full min-h-[44px] rounded-glass-sm border border-mist/30 bg-ceramic px-4 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
                />
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  data-testid="inline-value-cancel"
                  onClick={() => setIsEditing(false)}
                  className="btn-glass min-h-[44px] px-5 text-xs sm:text-sm font-medium"
                >
                  {lang === 'zh-CN' ? '取消' : 'Cancel'}
                </button>
                <button
                  type="button"
                  data-testid="inline-value-save"
                  disabled={isSaving}
                  onClick={() => void handleSave()}
                  className="btn-slate min-h-[44px] px-5 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{lang === 'zh-CN' ? '保存修改' : 'Save'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
