import type { CarpetConfig, LocalizedText } from '../types/atelier';

export interface CarpetQuoteInput {
  isVenueCarpetFloor: boolean;
  lengthFt: number;
  withWoodSelected: boolean;
}

export interface CarpetQuoteResult {
  isVenueCarpetFloor: boolean;
  lockedToWood: boolean;
  effectiveWithWood: boolean;
  lengthFt: number;
  widthFt: number;
  areaSqft: number;
  ratePerSqft: number;
  totalRm: number;
  lockReason: LocalizedText | null;
}

export function calculateCarpetQuote(
  params: CarpetQuoteInput,
  config: CarpetConfig
): CarpetQuoteResult {
  const lockedToWood = params.isVenueCarpetFloor === true;
  const effectiveWithWood = lockedToWood ? true : params.withWoodSelected;
  const widthFt = effectiveWithWood ? config.withWoodWidthFt : config.noWoodWidthFt;
  const ratePerSqft = effectiveWithWood ? config.withWoodPerSqft : config.noWoodPerSqft;
  const areaSqft = Math.max(0, params.lengthFt) * widthFt;
  const totalRm = Number((areaSqft * ratePerSqft).toFixed(2));

  const lockReason: LocalizedText | null = lockedToWood
    ? {
        'zh-CN': `场地原本为地毯地面，必须铺设 ${config.withWoodWidthFt}ft 实木底板以防走道软塌及地毯移位。`,
        en: `Since the venue already has a carpeted floor, an ${config.withWoodWidthFt}ft solid wood base is required to keep the aisle firm and prevent shifting.`,
      }
    : null;

  return {
    isVenueCarpetFloor: params.isVenueCarpetFloor,
    lockedToWood,
    effectiveWithWood,
    lengthFt: params.lengthFt,
    widthFt,
    areaSqft,
    ratePerSqft,
    totalRm,
    lockReason,
  };
}
