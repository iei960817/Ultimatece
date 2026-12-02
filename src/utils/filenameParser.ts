export type AreaCategory =
  | '背景'
  | '照片墙'
  | '迎宾区'
  | '互动区'
  | '长桌'
  | '走道'
  | '舞台';

export interface ParsedPortfolioMeta {
  originalFilename: string;
  category: AreaCategory;
  colors: string[];
  primaryColors: string[];
  widthFt: number | null;
  heightFt: number | null;
  venue: string;
  specialTags: string[];
  duplicateIndex?: number;
  variantNum?: number;
  title: {
    'zh-CN': string;
    en: string;
  };
}

export interface ParsedCompareFileInfo {
  originalFilename: string;
  role: '3d' | 'actual' | 'unknown';
  pairKey: string;
  displayTitle: string;
}

export interface ComparePairGroup {
  pairKey: string;
  title: {
    'zh-CN': string;
    en: string;
  };
  subtitle: {
    'zh-CN': string;
    en: string;
  };
  conceptFile?: string;
  actualFile?: string;
}

interface ColorEntry {
  primary: string;
  expanded: string[];
}

const CN_MULTI_COLORS: Array<{ token: string; primary: string; expanded: string[] }> = [
  { token: '雾蓝色', primary: '雾蓝色', expanded: ['雾蓝色', '蓝色'] },
  { token: '雾蓝', primary: '雾蓝色', expanded: ['雾蓝色', '蓝色'] },
  { token: '柠檬黄', primary: '柠檬黄', expanded: ['柠檬黄', '黄色'] },
  { token: '柠檬', primary: '柠檬黄', expanded: ['柠檬黄', '黄色'] },
  { token: '香槟色', primary: '香槟色', expanded: ['香槟色'] },
  { token: '香槟', primary: '香槟色', expanded: ['香槟色'] },
  { token: '星空', primary: '星空', expanded: ['星空'] },
  { token: '彩色', primary: '彩色', expanded: ['彩色'] },
  { token: '秋色', primary: '秋色', expanded: ['秋色'] },
  { token: '秋', primary: '秋色', expanded: ['秋色'] },
];

const CN_SINGLE_COLORS: Record<string, string> = {
  白: '白色',
  粉: '粉色',
  青: '青色',
  红: '红色',
  蓝: '蓝色',
  紫: '紫色',
  橙: '橙色',
  黄: '黄色',
  褐: '褐色',
  金: '金色',
  黑: '黑色',
};

const EN_COLOR_PATTERNS: Array<{ pattern: RegExp; primary: string; expanded: string[] }> = [
  { pattern: /(?<![a-z])(?:dusty|mist)[\s_-]+blue(?![a-z])/gi, primary: '雾蓝色', expanded: ['雾蓝色', '蓝色'] },
  { pattern: /(?<![a-z])lemon[\s_-]+yellow(?![a-z])/gi, primary: '柠檬黄', expanded: ['柠檬黄', '黄色'] },
  { pattern: /(?<![a-z])starry[\s_-]+sky(?![a-z])/gi, primary: '星空', expanded: ['星空'] },
  { pattern: /(?<![a-z])lemon(?![a-z])/gi, primary: '柠檬黄', expanded: ['柠檬黄', '黄色'] },
  { pattern: /(?<![a-z])champagne(?![a-z])/gi, primary: '香槟色', expanded: ['香槟色'] },
  { pattern: /(?<![a-z])starry(?![a-z])/gi, primary: '星空', expanded: ['星空'] },
  { pattern: /(?<![a-z])(?:multicolor|colorful)(?![a-z])/gi, primary: '彩色', expanded: ['彩色'] },
  { pattern: /(?<![a-z])autumn(?![a-z])/gi, primary: '秋色', expanded: ['秋色'] },
  { pattern: /(?<![a-z])white(?![a-z])/gi, primary: '白色', expanded: ['白色'] },
  { pattern: /(?<![a-z])(?:pink|blush)(?![a-z])/gi, primary: '粉色', expanded: ['粉色'] },
  { pattern: /(?<![a-z])(?:sage|green|mint|teal)(?![a-z])/gi, primary: '青色', expanded: ['青色'] },
  { pattern: /(?<![a-z])(?:red|crimson|burgundy)(?![a-z])/gi, primary: '红色', expanded: ['红色'] },
  { pattern: /(?<![a-z])blue(?![a-z])/gi, primary: '蓝色', expanded: ['蓝色'] },
  { pattern: /(?<![a-z])(?:purple|lavender|lilac)(?![a-z])/gi, primary: '紫色', expanded: ['紫色'] },
  { pattern: /(?<![a-z])(?:orange|terracotta)(?![a-z])/gi, primary: '橙色', expanded: ['橙色'] },
  { pattern: /(?<![a-z])yellow(?![a-z])/gi, primary: '黄色', expanded: ['黄色'] },
  { pattern: /(?<![a-z])(?:brown|mocha)(?![a-z])/gi, primary: '褐色', expanded: ['褐色'] },
  { pattern: /(?<![a-z])gold(?![a-z])/gi, primary: '金色', expanded: ['金色'] },
  { pattern: /(?<![a-z])black(?![a-z])/gi, primary: '黑色', expanded: ['黑色'] },
];

const SPECIAL_TAG_RULES: Array<{ tag: string; pattern: RegExp }> = [
  { tag: '拱门', pattern: /拱门|(?<![a-z])arch(?:es)?(?![a-z])/gi },
  { tag: '双层台阶', pattern: /双层台阶|双层台|(?<![a-z])two[\s_-]?layer(?![a-z])/gi },
  { tag: 'T台', pattern: /T台|t台|(?<![a-z])t[\s_-]?stage(?![a-z])/gi },
  { tag: '圆台', pattern: /圆形站台|圆台|(?<![a-z])round[\s_-]?stage(?![a-z])/gi },
  { tag: '气球', pattern: /气球|(?<![a-z])balloons?(?![a-z])/gi },
  { tag: '甜品台', pattern: /甜品台|(?<![a-z])dessert[\s_-]?(?:bar|table)(?![a-z])/gi },
];

const CATEGORY_RULES: Array<{ category: AreaCategory; pattern: RegExp }> = [
  {
    category: '照片墙',
    pattern:
      /照片墙|拍照打卡|拍照区|(?<![a-z])(?:memory[\s_-]*lane|photo[\s_-]*(?:booth|zone|wall))(?![a-z])/gi,
  },
  {
    category: '迎宾区',
    pattern: /迎宾区|迎宾|签到|(?<![a-z])(?:reception|welcome(?:[\s_-]*area)?)(?![a-z])/gi,
  },
  {
    category: '走道',
    pattern: /走道|步道|(?<![a-z])(?:walkway|aisle)(?![a-z])/gi,
  },
  {
    category: '背景',
    pattern: /主背景|主舞台|背景|(?<![a-z])(?:main[\s_-]*)?backdrop(?![a-z])/gi,
  },
  {
    category: '舞台',
    pattern: /舞台|圆台|(?<![a-z])(?:main[\s_-]*)?stage(?![a-z])/gi,
  },
  {
    category: '互动区',
    pattern: /互动区|(?<![a-z])interactive(?:[\s_-]*zone)?(?![a-z])/gi,
  },
  {
    category: '长桌',
    pattern: /长桌|主桌|(?<![a-z])long[\s_-]*table(?![a-z])/gi,
  },
];

const VENUE_NORMALIZATION: Record<string, string> = {
  thegem: 'The Gem',
  sutera: 'Sutera',
  suterapekin: 'Sutera Pekin',
  jjpekin: 'JJ Pekin',
  galapalace2: 'Gala Palace 2',
  dayals: 'Daya LS',
  sunwayls: 'Sunway LS',
  yijia: 'Yijia',
  crystal: 'Crystal',
  geneva: 'Geneva',
  therome: 'The Rome',
  sheraton: 'Sheraton',
  tuya: 'Tuya',
  云华宫: '云华宫',
};

const COLOR_EN_MAP: Record<string, string> = {
  雾蓝色: 'Mist Blue',
  柠檬黄: 'Lemon Yellow',
  香槟色: 'Champagne',
  星空: 'Starry',
  彩色: 'Multicolor',
  秋色: 'Autumn',
  白色: 'White',
  粉色: 'Pink',
  青色: 'Sage',
  红色: 'Red',
  蓝色: 'Blue',
  紫色: 'Purple',
  橙色: 'Orange',
  黄色: 'Yellow',
  褐色: 'Mocha',
  金色: 'Gold',
  黑色: 'Black',
};

const CATEGORY_EN_MAP: Record<AreaCategory, string> = {
  背景: 'Backdrop',
  照片墙: 'Memory Lane',
  迎宾区: 'Reception',
  互动区: 'Interactive Zone',
  长桌: 'Long Table',
  走道: 'Walkway',
  舞台: 'Stage',
};

function addUnique(list: string[], value: string): void {
  if (value && !list.includes(value)) {
    list.push(value);
  }
}

function parseCnColorToken(raw: string): ColorEntry[] | null {
  const cleaned = raw.replace(/\s+/g, '');
  if (!cleaned || !/[\u4e00-\u9fff]/.test(cleaned)) {
    return null;
  }

  const parsed: ColorEntry[] = [];
  let idx = 0;

  while (idx < cleaned.length) {
    let matched = false;

    for (const entry of CN_MULTI_COLORS) {
      if (cleaned.startsWith(entry.token, idx)) {
        parsed.push({ primary: entry.primary, expanded: entry.expanded });
        idx += entry.token.length;
        matched = true;
        break;
      }
    }

    if (matched) {
      continue;
    }

    const ch = cleaned[idx];
    const single = CN_SINGLE_COLORS[ch];
    if (single) {
      parsed.push({ primary: single, expanded: [single] });
      idx += 1;
      continue;
    }

    if (ch === '色' && parsed.length > 0) {
      idx += 1;
      continue;
    }

    return null;
  }

  return parsed.length > 0 ? parsed : null;
}

function normalizeVenue(tokens: string[]): string {
  const joined = tokens
    .join(' ')
    .replace(/^[_-\s]+|[_-\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!joined) {
    return '';
  }

  const lookupKey = joined.toLowerCase().replace(/\s+/g, '');
  if (VENUE_NORMALIZATION[lookupKey]) {
    return VENUE_NORMALIZATION[lookupKey];
  }

  return joined
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      if (/[\u4e00-\u9fff]/.test(word)) {
        return word;
      }
      if (word.length <= 3 && word === word.toUpperCase()) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function stripPatternAndRecord(input: string, pattern: RegExp): { next: string; matched: boolean } {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const re = new RegExp(pattern.source, flags);
  let matched = false;
  const next = input.replace(re, () => {
    matched = true;
    return '_';
  });
  return { next, matched };
}

function extractEnColorsFromChunk(
  chunk: string,
  primaryColors: string[],
  colors: string[]
): string {
  interface MatchedRange {
    start: number;
    end: number;
    primary: string;
    expanded: string[];
  }

  const matched: MatchedRange[] = [];
  const overlapsExisting = (start: number, end: number): boolean =>
    matched.some((m) => start < m.end && end > m.start);

  for (const rule of EN_COLOR_PATTERNS) {
    const flags = rule.pattern.flags.includes('g') ? rule.pattern.flags : `${rule.pattern.flags}g`;
    const re = new RegExp(rule.pattern.source, flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(chunk)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (!overlapsExisting(start, end)) {
        matched.push({
          start,
          end,
          primary: rule.primary,
          expanded: rule.expanded,
        });
      }
      if (m[0].length === 0) {
        re.lastIndex += 1;
      }
    }
  }

  if (matched.length === 0) {
    return chunk;
  }

  matched.sort((a, b) => a.start - b.start);

  let next = '';
  let cursor = 0;
  for (const item of matched) {
    addUnique(primaryColors, item.primary);
    for (const c of item.expanded) {
      addUnique(colors, c);
    }
    next += chunk.slice(cursor, item.start) + '_';
    cursor = item.end;
  }
  next += chunk.slice(cursor);

  return next;
}

export function parsePortfolioFilename(filename: string): ParsedPortfolioMeta {
  const baseName = (filename.trim().split(/[/\\]/).pop() ?? filename).trim();

  // Stage 1: Strip extensions, trailing OS duplicate index "(N)", and leading year token
  let stem = baseName.replace(/(\.(jpe?g|png|webp|avif|gif))+$/i, '').trim();
  let duplicateIndex: number | undefined;
  const dupMatch = stem.match(/\s*\((\d+)\)\s*$/);
  if (dupMatch) {
    duplicateIndex = Number(dupMatch[1]);
    stem = stem.slice(0, dupMatch.index).trim();
  }
  stem = stem.replace(/^(?:19|20)\d{2}(?=[_\-\s])/, '').replace(/^[_\-\s]+/, '');

  // Stage 2: Extract dimensions (e.g. 20x10ft, 20x10, 24x14ft)
  const dimMatch = stem.match(/(?<!\d)(\d{1,2})\s*[x×*]\s*(\d{1,2})\s*(?:ft)?/i);
  let widthFt: number | null = null;
  let heightFt: number | null = null;
  let beforeDim = stem;
  let afterDim = '';
  const hasDim = Boolean(dimMatch && dimMatch.index !== undefined);

  if (dimMatch && dimMatch.index !== undefined) {
    widthFt = Number(dimMatch[1]);
    heightFt = Number(dimMatch[2]);
    beforeDim = stem.slice(0, dimMatch.index);
    afterDim = stem.slice(dimMatch.index + dimMatch[0].length);
  }

  // Stage 3 & 4: Extract special tags, area category, and multi-word EN colors before splitting on [_ -]
  const specialTags: string[] = [];
  let category: AreaCategory = '背景';
  let categoryMatched = false;

  const processTagsAndCategories = (chunk: string): string => {
    let working = chunk;
    for (const rule of SPECIAL_TAG_RULES) {
      const res = stripPatternAndRecord(working, rule.pattern);
      if (res.matched) {
        addUnique(specialTags, rule.tag);
        working = res.next;
      }
    }
    for (const rule of CATEGORY_RULES) {
      const res = stripPatternAndRecord(working, rule.pattern);
      if (res.matched) {
        if (!categoryMatched) {
          category = rule.category;
          categoryMatched = true;
        }
        working = res.next;
      }
    }
    return working;
  };

  const primaryColors: string[] = [];
  const colors: string[] = [];

  const cleanBefore = extractEnColorsFromChunk(
    processTagsAndCategories(beforeDim),
    primaryColors,
    colors
  );
  const cleanAfter = extractEnColorsFromChunk(
    processTagsAndCategories(afterDim),
    primaryColors,
    colors
  );

  if (!categoryMatched && specialTags.includes('圆台')) {
    category = '舞台';
    categoryMatched = true;
  }

  const rawSegments: Array<{ text: string; side: 'pre' | 'post'; idx: number }> = [];
  cleanBefore
    .split(/[_\-]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((text, idx) => {
      rawSegments.push({ text, side: 'pre', idx });
    });
  cleanAfter
    .split(/[_\-]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((text, idx) => {
      rawSegments.push({ text, side: 'post', idx });
    });

  // Stage 5: Chinese color extraction, compound splitting & variant detection
  const venueTokens: string[] = [];
  let variantNum: number | undefined;

  for (const seg of rawSegments) {
    const working = seg.text.replace(/\s+/g, ' ').trim();
    if (!working) {
      continue;
    }

    // 5b. Chinese color token extraction (must consume 100% of remaining segment)
    if (/[\u4e00-\u9fff]/.test(working)) {
      let candidate = working.replace(/主题$/g, '');
      let candidateVariant: number | undefined;
      const trailDigitMatch = candidate.match(/(\d+)$/);
      if (trailDigitMatch) {
        candidateVariant = Number(trailDigitMatch[1]);
        candidate = candidate.slice(0, trailDigitMatch.index);
      }

      const cnParsed = parseCnColorToken(candidate);
      if (cnParsed) {
        for (const item of cnParsed) {
          addUnique(primaryColors, item.primary);
          for (const c of item.expanded) {
            addUnique(colors, c);
          }
        }
        if (
          candidateVariant !== undefined &&
          variantNum === undefined &&
          seg.side === 'pre' &&
          (hasDim || seg.idx === 0)
        ) {
          variantNum = candidateVariant;
        }
        continue;
      }
    }

    // Remaining text is a venue token
    venueTokens.push(working);
  }

  // Stage 6: Venue normalization
  const venue = normalizeVenue(venueTokens);

  // Stage 7: Bilingual title synthesis
  const colorLabelZh = primaryColors.length > 0 ? primaryColors.join(' / ') : category;
  const colorLabelEn =
    primaryColors.length > 0
      ? primaryColors.map((c) => COLOR_EN_MAP[c] ?? c).join(' / ')
      : CATEGORY_EN_MAP[category];
  const dimLabel = widthFt !== null && heightFt !== null ? `${widthFt}×${heightFt}ft` : '';

  const titleZh = [colorLabelZh, dimLabel, venue].filter(Boolean).join(' · ');
  const titleEn = [colorLabelEn, dimLabel, venue].filter(Boolean).join(' · ');

  return {
    originalFilename: baseName,
    category,
    colors,
    primaryColors,
    widthFt,
    heightFt,
    venue,
    specialTags,
    ...(duplicateIndex !== undefined ? { duplicateIndex } : {}),
    ...(variantNum !== undefined ? { variantNum } : {}),
    title: {
      'zh-CN': titleZh || baseName,
      en: titleEn || baseName,
    },
  };
}

export function parseCompareFilename(filename: string): ParsedCompareFileInfo {
  const baseName = (filename.trim().split(/[/\\]/).pop() ?? filename).trim();
  const stem = baseName.replace(/(\.(jpe?g|png|webp|avif|gif))+$/i, '').trim();

  const roleRegex = /(?:^|[_\-\s])(3d|concept|render|实景|actual|real|realized)(?=$|[_\-\s])/i;
  const match = stem.match(roleRegex);

  let role: '3d' | 'actual' | 'unknown' = 'unknown';
  let cleanStem = stem;

  if (match) {
    const token = match[1].toLowerCase();
    role = token === '3d' || token === 'concept' || token === 'render' ? '3d' : 'actual';
    cleanStem = stem.replace(roleRegex, ' ');
  }

  cleanStem = cleanStem
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const pairKey = cleanStem.toLowerCase().replace(/\s+/g, '') || stem.toLowerCase();
  const displayTitle = cleanStem || stem;

  return {
    originalFilename: baseName,
    role,
    pairKey,
    displayTitle,
  };
}

function formatCaseTitleEn(displayTitle: string): string {
  const cnCaseMatch = displayTitle.match(/^案例\s*([A-Za-z0-9]+)$/i);
  if (cnCaseMatch) {
    return `Case ${cnCaseMatch[1].toUpperCase()}`;
  }
  return displayTitle;
}

export function pairCompareFiles(filenames: string[]): {
  pairs: ComparePairGroup[];
  unpaired: ParsedCompareFileInfo[];
} {
  const groupMap = new Map<
    string,
    {
      pairKey: string;
      displayTitle: string;
      conceptFile?: string;
      actualFile?: string;
      extras: ParsedCompareFileInfo[];
    }
  >();
  const unpaired: ParsedCompareFileInfo[] = [];

  for (const filename of filenames) {
    const info = parseCompareFilename(filename);
    if (info.role === 'unknown') {
      unpaired.push(info);
      continue;
    }

    let group = groupMap.get(info.pairKey);
    if (!group) {
      group = {
        pairKey: info.pairKey,
        displayTitle: info.displayTitle,
        extras: [],
      };
      groupMap.set(info.pairKey, group);
    }

    if (info.role === '3d') {
      if (!group.conceptFile) {
        group.conceptFile = filename;
      } else {
        group.extras.push(info);
      }
    } else if (info.role === 'actual') {
      if (!group.actualFile) {
        group.actualFile = filename;
      } else {
        group.extras.push(info);
      }
    }
  }

  const pairs: ComparePairGroup[] = [];
  const unpairedSet = new Set<string>();
  for (const item of unpaired) {
    unpairedSet.add(item.originalFilename);
  }

  for (const group of groupMap.values()) {
    for (const extra of group.extras) {
      unpairedSet.add(extra.originalFilename);
    }

    if (group.conceptFile && group.actualFile) {
      pairs.push({
        pairKey: group.pairKey,
        title: {
          'zh-CN': `${group.displayTitle} · 3D 与实景对比`,
          en: `${formatCaseTitleEn(group.displayTitle)} · 3D vs Real`,
        },
        subtitle: {
          'zh-CN': '3D 设计提案与现场实景还原对比',
          en: '3D Design Concept vs Realized Venue Setup',
        },
        conceptFile: group.conceptFile,
        actualFile: group.actualFile,
      });
    } else {
      if (group.conceptFile) {
        unpairedSet.add(parseCompareFilename(group.conceptFile).originalFilename);
      }
      if (group.actualFile) {
        unpairedSet.add(parseCompareFilename(group.actualFile).originalFilename);
      }
    }
  }

  const orderedUnpaired: ParsedCompareFileInfo[] = [];
  for (const filename of filenames) {
    const parsed = parseCompareFilename(filename);
    if (unpairedSet.has(parsed.originalFilename)) {
      orderedUnpaired.push(parsed);
      unpairedSet.delete(parsed.originalFilename);
    }
  }

  return { pairs, unpaired: orderedUnpaired };
}
