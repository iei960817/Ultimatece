export type InAppBrowserKind =
  | 'whatsapp'
  | 'instagram'
  | 'xiaohongshu'
  | 'wechat'
  | 'facebook'
  | 'tiktok'
  | 'line'
  | null;

export interface BrowserEnvInfo {
  isInApp: boolean;
  kind: InAppBrowserKind;
  label: {
    'zh-CN': string;
    en: string;
  };
  recommendedBrowser: 'Safari' | 'Chrome';
  userAgent: string;
}

const IN_APP_RULES: Array<{
  kind: Exclude<InAppBrowserKind, null>;
  pattern: RegExp;
  label: { 'zh-CN': string; en: string };
}> = [
  {
    kind: 'whatsapp',
    pattern: /WhatsApp/i,
    label: { 'zh-CN': 'WhatsApp 内置浏览器', en: 'WhatsApp In-App Browser' },
  },
  {
    kind: 'xiaohongshu',
    pattern: /xhslink|XiaoHongShu|discover\//i,
    label: { 'zh-CN': '小红书内置浏览器', en: 'XiaoHongShu In-App Browser' },
  },
  {
    kind: 'wechat',
    pattern: /MicroMessenger/i,
    label: { 'zh-CN': '微信内置浏览器', en: 'WeChat In-App Browser' },
  },
  {
    kind: 'instagram',
    pattern: /Instagram/i,
    label: { 'zh-CN': 'Instagram 内置浏览器', en: 'Instagram In-App Browser' },
  },
  {
    kind: 'facebook',
    pattern: /FBAN|FBAV|FB_IAB/i,
    label: { 'zh-CN': 'Facebook 内置浏览器', en: 'Facebook In-App Browser' },
  },
  {
    kind: 'tiktok',
    pattern: /BytedanceWebview|musical_ly|TikTok/i,
    label: { 'zh-CN': 'TikTok 内置浏览器', en: 'TikTok In-App Browser' },
  },
  {
    kind: 'line',
    pattern: /\bLine\//i,
    label: { 'zh-CN': 'LINE 内置浏览器', en: 'LINE In-App Browser' },
  },
];

export function detectInAppBrowser(userAgent?: string): BrowserEnvInfo {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const recommendedBrowser: 'Safari' | 'Chrome' = /iPhone|iPad|iPod/i.test(ua) ? 'Safari' : 'Chrome';

  for (const rule of IN_APP_RULES) {
    if (rule.pattern.test(ua)) {
      return {
        isInApp: true,
        kind: rule.kind,
        label: rule.label,
        recommendedBrowser,
        userAgent: ua,
      };
    }
  }

  return {
    isInApp: false,
    kind: null,
    label: { 'zh-CN': '标准浏览器', en: 'Standard Browser' },
    recommendedBrowser,
    userAgent: ua,
  };
}
