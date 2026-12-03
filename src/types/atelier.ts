import type { AreaCategory } from '../utils/filenameParser';

export type {
  AreaCategory,
  ParsedPortfolioMeta,
  ParsedCompareFileInfo,
  ComparePairGroup,
} from '../utils/filenameParser';

export type Lang = 'zh-CN' | 'en';

export interface LocalizedText {
  'zh-CN': string;
  en: string;
}

export type MediaRef = string;

export interface PortfolioWork {
  id: string;
  title: LocalizedText;
  originalFilename: string;
  category: AreaCategory;
  colors: string[];
  widthFt: number | null;
  heightFt: number | null;
  venue: string;
  specialTags: string[];
  duplicateIndex?: number;
  variantNum?: number;
  imageRef: MediaRef;
  createdAt: string;
  isPreset?: boolean;
}

export interface ComparePair {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  venue?: string;
  dimensionsLabel?: string;
  conceptRef: MediaRef;
  actualRef: MediaRef;
  createdAt: string;
  isPreset?: boolean;
}

export type PackageItemKey =
  | 'backdrop'
  | 'memoryLane'
  | 'walkway'
  | 'roundStage'
  | 'reception';

export interface PackageItemAsset {
  key: PackageItemKey;
  title: LocalizedText;
  plainDesc: LocalizedText;
  images: MediaRef[];
}

export interface PackageItemOverride {
  title?: LocalizedText;
  plainDesc?: LocalizedText;
  images?: MediaRef[];
}

export interface PackageDefinition {
  id: string;
  name: LocalizedText;
  badge?: LocalizedText;
  priceRm: number;
  subtitle: LocalizedText;
  includedItems: PackageItemKey[];
  upgradeNewItems: PackageItemKey[];
  itemOverrides: Partial<Record<PackageItemKey, PackageItemOverride>>;
}

export interface AddonItem {
  id: string;
  category: string;
  categoryLabel: LocalizedText;
  name: LocalizedText;
  note: LocalizedText;
  priceLabel: LocalizedText;
  priceRm: number | null;
  unitType?: 'fixed' | 'per_sqft' | 'inquiry';
  images?: MediaRef[];
}

export interface SpecialServiceTier {
  id: string;
  label: LocalizedText;
  priceRm: number;
  note?: LocalizedText;
}

export interface SpecialServiceItem {
  id: string;
  group: 'fx' | 'instant_print';
  name: LocalizedText;
  summary: LocalizedText;
  tiers: SpecialServiceTier[];
  images?: MediaRef[];
}

export interface CarpetConfig {
  lengths: number[];
  noWoodWidthFt: number;
  withWoodWidthFt: number;
  noWoodPerSqft: number;
  withWoodPerSqft: number;
}

export interface SalesAdvisor {
  id: string;
  name: string;
  role: LocalizedText;
  whatsappNumber: string;
  active: boolean;
}

export interface VisitorLog {
  id: string;
  name: string;
  email: string;
  source: 'gis' | 'fallback_ua' | 'manual';
  inAppBrowser: string | null;
  action: string;
  quote: string;
  timestamp: string;
  syncedToSheets: boolean;
}

export interface InquiryItem {
  id: string;
  type: 'package' | 'addon' | 'fx' | 'instant_print' | 'carpet' | 'portfolio_ref';
  title: string;
  detail: string;
  priceText: string;
  numericRm?: number;
  quantity: number;
}

export interface AuthConfig {
  requireGmailForPricing: boolean;
  googleClientId: string;
  sheetsWebhookUrl: string;
}

export interface BrandContact {
  address: LocalizedText;
  email: string;
  instagramUrl: string;
  facebookUrl: string;
  hours: LocalizedText;
  coordinates: string;
}

export interface SiteConfig {
  texts: Record<string, LocalizedText>;
  authConfig: AuthConfig;
  adminPasswordHashOrPlain: string;
  brandContact: BrandContact;
  sharedPackageItems: Record<PackageItemKey, PackageItemAsset>;
  packages: PackageDefinition[];
  addons: AddonItem[];
  specialServices: SpecialServiceItem[];
  carpetConfig: CarpetConfig;
  salesAdvisors: SalesAdvisor[];
}

export interface MediaMeta {
  mime: string;
  width?: number;
  height?: number;
  bytes: number;
  originalName?: string;
}

export interface BackupEnvelope {
  app: 'ultimate-wedding-atelier';
  schemaVersion: 1;
  exportedAt: string;
  siteConfig: SiteConfig;
  portfolioWorks: PortfolioWork[];
  comparePairs: ComparePair[];
  visitorLogs: VisitorLog[];
  mediaBlobs: Array<{
    id: string;
    meta: MediaMeta;
    dataUrl: string;
  }>;
}
