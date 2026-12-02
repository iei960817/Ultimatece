import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Pencil, X } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import type { LocalizedText } from '../../types/atelier';

export interface InlineEditableProps {
  textKey: string;
  defaultValue?: string | LocalizedText;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'div';
  className?: string;
  multiline?: boolean;
}

export function InlineEditable({
  textKey,
  defaultValue,
  as = 'span',
  className = '',
  multiline = false,
}: InlineEditableProps) {
  const { config, lang, isAdmin, updateTexts } = useAtelier();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fallback =
    typeof defaultValue === 'string'
      ? defaultValue
      : defaultValue?.[lang];
  const currentText = config.texts[textKey]?.[lang] ?? fallback ?? textKey;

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

  const handleOpenEditor = (event: React.MouseEvent) => {
    if (!isAdmin) return;
    event.preventDefault();
    event.stopPropagation();
    setDraft(currentText);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateTexts(textKey, draft, lang);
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
      <Tag className={className} data-testid={`inline-editable-${textKey}`}>
        {currentText}
      </Tag>
    );
  }

  return (
    <>
      <Tag
        className={`${className} outline-dashed outline-1 outline-slateAccent/35 rounded-lg px-1 -mx-1 cursor-text hover:bg-ceramic/75 transition-colors`}
        data-testid={`inline-editable-${textKey}`}
        data-inline-editable={textKey}
        title={lang === 'zh-CN' ? '点击编辑当前语言文案' : 'Click to edit in active language'}
        onClick={handleOpenEditor}
      >
        {currentText}
      </Tag>

      {isEditing &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-charcoal/20 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'zh-CN' ? '就地编辑文案' : 'Inline Text Editor'}
            onClick={() => setIsEditing(false)}
          >
            <div
              className="glass-pearl-lg w-full max-w-lg p-5 sm:p-6 space-y-4 bg-ceramic/90"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-glacial text-slateAccent shrink-0">
                    <Pencil className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-mist truncate">{textKey}</p>
                    <p className="text-xs text-graphite">
                      {lang === 'zh-CN' ? '当前编辑语言：简体中文 (zh-CN)' : 'Active Language: English (en)'}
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
                  data-testid="inline-editor-input"
                  autoFocus
                  rows={4}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  className="w-full rounded-glass-sm border border-mist/30 bg-ceramic px-4 py-3 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
                />
              ) : (
                <input
                  data-testid="inline-editor-input"
                  type="text"
                  autoFocus
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleInputKeyDown}
                  className="w-full min-h-[44px] rounded-glass-sm border border-mist/30 bg-ceramic px-4 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
                />
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  data-testid="inline-editor-cancel"
                  onClick={() => setIsEditing(false)}
                  className="btn-glass min-h-[44px] px-5 text-xs sm:text-sm font-medium"
                >
                  {lang === 'zh-CN' ? '取消' : 'Cancel'}
                </button>
                <button
                  type="button"
                  data-testid="inline-editor-save"
                  disabled={isSaving}
                  onClick={() => void handleSave()}
                  className="btn-slate min-h-[44px] px-5 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{lang === 'zh-CN' ? '保存文案' : 'Save Copy'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
