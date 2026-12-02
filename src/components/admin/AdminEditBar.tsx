import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, LogOut, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { useAtelier } from '../../context/AtelierContext';
import { InlineEditable } from './InlineEditable';

export interface AdminEditBarProps {
  onOpenDrawer?: () => void;
}

export function AdminEditBar({ onOpenDrawer }: AdminEditBarProps) {
  const { isAdmin, lang, logoutAdmin } = useAtelier();

  if (!isAdmin) {
    return null;
  }

  return (
    <div
      data-testid="admin-edit-bar"
      className="sticky top-0 z-50 w-full bg-ceramic/85 backdrop-blur-xl border-b border-mist/20 px-4 sm:px-6 py-2"
    >
      <div className="max-w-atelier mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slateAccent text-ceramic shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
          </span>
          <InlineEditable
            textKey="admin.barTitle"
            as="p"
            className="text-xs sm:text-sm font-medium text-charcoal truncate"
          />
          <span className="hidden sm:inline-flex items-center rounded-full bg-glacial px-2.5 py-0.5 text-[11px] font-mono text-slateAccent shrink-0">
            {lang === 'zh-CN' ? '中文 (zh-CN)' : 'EN'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="admin-open-drawer-btn"
            onClick={onOpenDrawer}
            disabled={!onOpenDrawer}
            className="btn-glass min-h-[44px] px-4 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{lang === 'zh-CN' ? '工作室管理抽屉' : 'Studio Drawer'}</span>
          </button>

          <button
            type="button"
            data-testid="admin-logout-btn"
            onClick={logoutAdmin}
            className="btn-slate min-h-[44px] px-4 text-xs font-medium inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'zh-CN' ? '退出编辑' : 'Exit Admin'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminLoginModal({ isOpen, onClose }: AdminLoginModalProps) {
  const { lang, loginAdmin } = useAtelier();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const ok = loginAdmin(password);
    if (ok) {
      setPassword('');
      setErrorMsg('');
      onClose();
    } else {
      setErrorMsg(
        lang === 'zh-CN'
          ? '密码错误，请重试'
          : 'Incorrect password, please try again'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/25 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'zh-CN' ? '管理员验证' : 'Admin Verification'}
      onClick={onClose}
    >
      <div
        className="glass-pearl-lg w-full max-w-md p-6 sm:p-8 space-y-5 bg-ceramic/90"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-mist">
              <Lock className="w-3.5 h-3.5 text-slateAccent" />
              <span>ATELIER ADMIN</span>
            </div>
            <InlineEditable
              textKey="admin.loginTitle"
              as="h2"
              className="font-display text-2xl font-semibold text-charcoal"
            />
            <InlineEditable
              textKey="admin.loginSubtitle"
              as="p"
              className="text-xs sm:text-sm text-graphite leading-relaxed"
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'zh-CN' ? '关闭弹窗' : 'Close dialog'}
            className="min-h-[44px] min-w-[44px] rounded-full btn-glass inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-password-field"
              className="block text-xs font-medium text-graphite"
            >
              {lang === 'zh-CN' ? '管理员密码' : 'Admin Password'}
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-password-field"
                data-testid="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={lang === 'zh-CN' ? '请输入管理员密码' : 'Enter admin password'}
                className="w-full min-h-[44px] rounded-glass-sm border border-mist/30 bg-ceramic pl-4 pr-12 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-slateAccent/25"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? lang === 'zh-CN'
                      ? '隐藏密码'
                      : 'Hide password'
                    : lang === 'zh-CN'
                      ? '显示密码'
                      : 'Show password'
                }
                className="absolute right-1 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-graphite hover:text-charcoal"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-charcoal bg-glacial/80 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-glass min-h-[44px] px-5 text-sm font-medium"
            >
              {lang === 'zh-CN' ? '取消' : 'Cancel'}
            </button>
            <button
              type="submit"
              data-testid="admin-login-submit"
              className="btn-slate min-h-[44px] px-6 text-sm font-medium"
            >
              {lang === 'zh-CN' ? '进入编辑模式' : 'Unlock Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
