import { describe, expect, it } from 'vitest';
import {
  pairCompareFiles,
  parseCompareFilename,
  parsePortfolioFilename,
} from '../utils/filenameParser';

interface PortfolioFixture {
  filename: string;
  colors: string[];
  widthFt: number | null;
  heightFt: number | null;
  venue: string;
  specialTags?: string[];
  duplicateIndex?: number;
  variantNum?: number;
}

const ALL_52_PORTFOLIO_FILES: PortfolioFixture[] = [
  { filename: '彩色_12x9_thegem.jpg', colors: ['彩色'], widthFt: 12, heightFt: 9, venue: 'The Gem' },
  { filename: '彩色_16x10ft_gala palace 2.jpg', colors: ['彩色'], widthFt: 16, heightFt: 10, venue: 'Gala Palace 2' },
  { filename: '彩色_20x10ft_Daya Ls.jpg', colors: ['彩色'], widthFt: 20, heightFt: 10, venue: 'Daya LS' },
  { filename: '彩色_20x9ft_yijia.jpg', colors: ['彩色'], widthFt: 20, heightFt: 9, venue: 'Yijia' },
  { filename: '星空-24x14ft_sutera pekin.jpeg', colors: ['星空'], widthFt: 24, heightFt: 14, venue: 'Sutera Pekin' },
  { filename: '星空24x10ft_Sunway Ls.jpg', colors: ['星空'], widthFt: 24, heightFt: 10, venue: 'Sunway LS' },
  { filename: '星空2_20x9ft_sutera.jpg', colors: ['星空'], widthFt: 20, heightFt: 9, venue: 'Sutera', variantNum: 2 },
  { filename: '星空_20x10ft.png', colors: ['星空'], widthFt: 20, heightFt: 10, venue: '' },
  { filename: '星空_20x10ft_gala palace 2.jpg', colors: ['星空'], widthFt: 20, heightFt: 10, venue: 'Gala Palace 2' },
  { filename: '星空_20x9ft_yijia.jpg', colors: ['星空'], widthFt: 20, heightFt: 9, venue: 'Yijia' },
  { filename: '白粉色_20x10ft_Daya Ls.jpg', colors: ['白色', '粉色'], widthFt: 20, heightFt: 10, venue: 'Daya LS' },
  { filename: '白粉色_20x10ft_Sunway Ls.jpg', colors: ['白色', '粉色'], widthFt: 20, heightFt: 10, venue: 'Sunway LS' },
  { filename: '白粉色_20x10ft_crystal.jpg', colors: ['白色', '粉色'], widthFt: 20, heightFt: 10, venue: 'Crystal' },
  { filename: '白青色_20x10ft.jpg', colors: ['白色', '青色'], widthFt: 20, heightFt: 10, venue: '' },
  { filename: '白香槟_20x10ft_Daya Ls.jpg', colors: ['白色', '香槟色'], widthFt: 20, heightFt: 10, venue: 'Daya LS' },
  { filename: '秋褐色_20x10ft_JJ pekin.jpg', colors: ['秋色', '褐色'], widthFt: 20, heightFt: 10, venue: 'JJ Pekin' },
  { filename: '粉紫色_16x9ft_thegem.jpg', colors: ['粉色', '紫色'], widthFt: 16, heightFt: 9, venue: 'The Gem' },
  { filename: '粉紫色_20x11ft_sutera pekin.jpeg', colors: ['粉色', '紫色'], widthFt: 20, heightFt: 11, venue: 'Sutera Pekin' },
  { filename: '粉紫色_20x12ft_sutera pekin.jpg', colors: ['粉色', '紫色'], widthFt: 20, heightFt: 12, venue: 'Sutera Pekin' },
  { filename: '粉紫色_20x9ft_yijia.jpg', colors: ['粉色', '紫色'], widthFt: 20, heightFt: 9, venue: 'Yijia' },
  { filename: '粉紫香槟色_20x9ft.jpg', colors: ['粉色', '紫色', '香槟色'], widthFt: 20, heightFt: 9, venue: '' },
  { filename: '粉蓝色_16x9ft_the rome.jpg', colors: ['粉色', '蓝色'], widthFt: 16, heightFt: 9, venue: 'The Rome' },
  { filename: '粉蓝色_20x10ft_yijia.jpg', colors: ['粉色', '蓝色'], widthFt: 20, heightFt: 10, venue: 'Yijia' },
  { filename: '红橙黄_20x12ft_云华宫.png', colors: ['红色', '橙色', '黄色'], widthFt: 20, heightFt: 12, venue: '云华宫' },
  { filename: '红色_16x10ft_geneva.jpg', colors: ['红色'], widthFt: 16, heightFt: 10, venue: 'Geneva' },
  { filename: '红色_16x9ft_yijia.jpg', colors: ['红色'], widthFt: 16, heightFt: 9, venue: 'Yijia' },
  { filename: '红色_18x10ft_sutera pekin_拱门.jpg', colors: ['红色'], widthFt: 18, heightFt: 10, venue: 'Sutera Pekin', specialTags: ['拱门'] },
  { filename: '红色_20x10ft_sutera pekin.jpg', colors: ['红色'], widthFt: 20, heightFt: 10, venue: 'Sutera Pekin' },
  { filename: '红色_20x9ft.jpg', colors: ['红色'], widthFt: 20, heightFt: 9, venue: '' },
  { filename: '雾蓝色_20x11ft_JJ pekin.jpg', colors: ['雾蓝色', '蓝色'], widthFt: 20, heightFt: 11, venue: 'JJ Pekin' },
  { filename: '青白粉_20x10ft_yijia (2).jpg', colors: ['青色', '白色', '粉色'], widthFt: 20, heightFt: 10, venue: 'Yijia', duplicateIndex: 2 },
  { filename: '青白粉_20x10ft_yijia.jpg', colors: ['青色', '白色', '粉色'], widthFt: 20, heightFt: 10, venue: 'Yijia' },
  { filename: '青白色_12x10ft_thegem.jpg', colors: ['青色', '白色'], widthFt: 12, heightFt: 10, venue: 'The Gem' },
  { filename: '青白色_20x10ft_Sunway Ls.jpg', colors: ['青色', '白色'], widthFt: 20, heightFt: 10, venue: 'Sunway LS' },
  { filename: '青白色_20x10ft_Sutera Pekin.jpg', colors: ['青色', '白色'], widthFt: 20, heightFt: 10, venue: 'Sutera Pekin' },
  { filename: '青白色_32x12ft_yijia.jpg', colors: ['青色', '白色'], widthFt: 32, heightFt: 12, venue: 'Yijia' },
  { filename: '青粉白2-tuya.jpg', colors: ['青色', '粉色', '白色'], widthFt: null, heightFt: null, venue: 'Tuya', variantNum: 2 },
  { filename: '青粉白色_16x10ft_Crystal.jpg', colors: ['青色', '粉色', '白色'], widthFt: 16, heightFt: 10, venue: 'Crystal' },
  { filename: '青粉紫_16x9ft_Geneva.jpg', colors: ['青色', '粉色', '紫色'], widthFt: 16, heightFt: 9, venue: 'Geneva' },
  { filename: '青粉色_20x10ft_crystal.jpg', colors: ['青色', '粉色'], widthFt: 20, heightFt: 10, venue: 'Crystal' },
  { filename: '青紫色_12x10ft_thegem.jpg', colors: ['青色', '紫色'], widthFt: 12, heightFt: 10, venue: 'The Gem' },
  { filename: '青红色_20x9ft_sheraton.jpg', colors: ['青色', '红色'], widthFt: 20, heightFt: 9, venue: 'Sheraton' },
  { filename: '青红褐色_20x10ft_Daya Ls.jpg', colors: ['青色', '红色', '褐色'], widthFt: 20, heightFt: 10, venue: 'Daya LS' },
  { filename: '青蓝色_12x12ft_thegem.jpg', colors: ['青色', '蓝色'], widthFt: 12, heightFt: 12, venue: 'The Gem' },
  { filename: '青褐色_20x10ft_yijia.jpg', colors: ['青色', '褐色'], widthFt: 20, heightFt: 10, venue: 'Yijia' },
  { filename: '青黄柠檬主题_16x10ft_thegem.jpeg', colors: ['青色', '黄色', '柠檬黄'], widthFt: 16, heightFt: 10, venue: 'The Gem' },
  { filename: '青黄白_20x9ft_thegem.jpg', colors: ['青色', '黄色', '白色'], widthFt: 20, heightFt: 9, venue: 'The Gem' },
  { filename: '香槟橙色_20x9ft.jpg', colors: ['香槟色', '橙色'], widthFt: 20, heightFt: 9, venue: '' },
  { filename: '香槟色_12x12ft_The gem.jpg', colors: ['香槟色'], widthFt: 12, heightFt: 12, venue: 'The Gem' },
  { filename: '香槟色_20x10ft.jpg', colors: ['香槟色'], widthFt: 20, heightFt: 10, venue: '' },
  { filename: '香槟色_20x10ft_sutera Pekin.jpg', colors: ['香槟色'], widthFt: 20, heightFt: 10, venue: 'Sutera Pekin' },
  { filename: '香槟色_20x9ft_Daya Ls.jpg', colors: ['香槟色'], widthFt: 20, heightFt: 9, venue: 'Daya LS' },
];

describe('parsePortfolioFilename', () => {
  it('parses all 52 real portfolio filenames accurately', () => {
    expect(ALL_52_PORTFOLIO_FILES).toHaveLength(52);

    for (const fixture of ALL_52_PORTFOLIO_FILES) {
      const parsed = parsePortfolioFilename(fixture.filename);
      expect(parsed.category).toBe('背景');
      expect(parsed.colors).toEqual(fixture.colors);
      expect(parsed.widthFt).toBe(fixture.widthFt);
      expect(parsed.heightFt).toBe(fixture.heightFt);
      expect(parsed.venue).toBe(fixture.venue);
      expect(parsed.specialTags).toEqual(fixture.specialTags ?? []);
      expect(parsed.duplicateIndex).toBe(fixture.duplicateIndex);
      expect(parsed.variantNum).toBe(fixture.variantNum);
    }
  });

  it('handles mixed CN/EN future admin uploads with post-dimension colors and categories', () => {
    const enBackdrop = parsePortfolioFilename('backdrop_20x10_white_pink_sutera.jpg');
    expect(enBackdrop.category).toBe('背景');
    expect(enBackdrop.widthFt).toBe(20);
    expect(enBackdrop.heightFt).toBe(10);
    expect(enBackdrop.colors).toEqual(['白色', '粉色']);
    expect(enBackdrop.venue).toBe('Sutera');

    const cnMemory = parsePortfolioFilename('照片墙_8x12ft_粉白_yijia.png');
    expect(cnMemory.category).toBe('照片墙');
    expect(cnMemory.widthFt).toBe(8);
    expect(cnMemory.heightFt).toBe(12);
    expect(cnMemory.colors).toEqual(['粉色', '白色']);
    expect(cnMemory.venue).toBe('Yijia');

    const enWelcome = parsePortfolioFilename('welcome_arch_champagne_sage_sunway.jpg');
    expect(enWelcome.category).toBe('迎宾区');
    expect(enWelcome.specialTags).toEqual(['拱门']);
    expect(enWelcome.colors).toEqual(['香槟色', '青色']);
    expect(enWelcome.venue).toBe('Sunway');
  });

  it('prevents false-positive color matches on venue names like 金马皇宫, Crystal, Geneva, and Sheraton', () => {
    const jinma = parsePortfolioFilename('金马皇宫_20x10ft.jpg');
    expect(jinma.colors).toEqual([]);
    expect(jinma.venue).toBe('金马皇宫');
    expect(jinma.widthFt).toBe(20);
    expect(jinma.heightFt).toBe(10);

    const crystal = parsePortfolioFilename('白色_16x10ft_Crystal.jpg');
    expect(crystal.colors).toEqual(['白色']);
    expect(crystal.venue).toBe('Crystal');

    const sheraton = parsePortfolioFilename('红色_20x9ft_Sheraton.jpg');
    expect(sheraton.colors).toEqual(['红色']);
    expect(sheraton.venue).toBe('Sheraton');
  });

  it('keeps primaryColors concise for compound displays like 雾蓝色 while expanding parent color filters', () => {
    const mistBlue = parsePortfolioFilename('雾蓝色_20x11ft_JJ pekin.jpg');
    expect(mistBlue.primaryColors).toEqual(['雾蓝色']);
    expect(mistBlue.colors).toEqual(['雾蓝色', '蓝色']);
    expect(mistBlue.title['zh-CN']).toBe('雾蓝色 · 20×11ft · JJ Pekin');
  });

  it('handles underscore and hyphen-delimited multi-word English colors and leading year tokens', () => {
    const vipReception = parsePortfolioFilename(
      '2025_VIP_reception_champagne_dusty_blue_16x10_Sutera_Pekin_arch.webp'
    );
    expect(vipReception.category).toBe('迎宾区');
    expect(vipReception.specialTags).toEqual(['拱门']);
    expect(vipReception.widthFt).toBe(16);
    expect(vipReception.heightFt).toBe(10);
    expect(vipReception.primaryColors).toEqual(['香槟色', '雾蓝色']);
    expect(vipReception.colors).toEqual(['香槟色', '雾蓝色', '蓝色']);
    expect(vipReception.venue).not.toContain('Dusty');
    expect(vipReception.venue).not.toContain('2025');

    const underscoreMulti = parsePortfolioFilename(
      'backdrop_20x10_dusty_blue_lemon_yellow_starry_sky.jpg'
    );
    expect(underscoreMulti.category).toBe('背景');
    expect(underscoreMulti.primaryColors).toEqual(['雾蓝色', '柠檬黄', '星空']);
    expect(underscoreMulti.colors).toEqual(['雾蓝色', '蓝色', '柠檬黄', '黄色', '星空']);
    expect(underscoreMulti.venue).toBe('');

    const hyphenMulti = parsePortfolioFilename('backdrop_20x10_dusty-blue_lemon-yellow.jpg');
    expect(hyphenMulti.category).toBe('背景');
    expect(hyphenMulti.primaryColors).toEqual(['雾蓝色', '柠檬黄']);
    expect(hyphenMulti.colors).toEqual(['雾蓝色', '蓝色', '柠檬黄', '黄色']);
    expect(hyphenMulti.venue).toBe('');
  });

  it('classifies 主舞台 and 主背景 as 背景 without leaking 主 into venue, while keeping 舞台/圆台/walkway distinct', () => {
    const mainStageBackdrop = parsePortfolioFilename('主舞台_20x10_Sutera.jpg');
    expect(mainStageBackdrop.category).toBe('背景');
    expect(mainStageBackdrop.venue).toBe('Sutera');
    expect(mainStageBackdrop.widthFt).toBe(20);
    expect(mainStageBackdrop.heightFt).toBe(10);

    const mainBackdrop = parsePortfolioFilename('主背景_20x10_Yijia.jpg');
    expect(mainBackdrop.category).toBe('背景');
    expect(mainBackdrop.venue).toBe('Yijia');
    expect(mainBackdrop.widthFt).toBe(20);
    expect(mainBackdrop.heightFt).toBe(10);

    const bareStage = parsePortfolioFilename('舞台_16x10_Crystal.jpg');
    expect(bareStage.category).toBe('舞台');
    expect(bareStage.venue).toBe('Crystal');
    expect(bareStage.widthFt).toBe(16);
    expect(bareStage.heightFt).toBe(10);

    const roundStage = parsePortfolioFilename('圆台_16x10_Crystal.jpg');
    expect(roundStage.category).toBe('舞台');
    expect(roundStage.specialTags).toEqual(['圆台']);
    expect(roundStage.venue).toBe('Crystal');

    const walkwayTStage = parsePortfolioFilename('walkway_stage_20x10_red_pink_T_stage.jpg');
    expect(walkwayTStage.category).toBe('走道');
    expect(walkwayTStage.colors).toEqual(['红色', '粉色']);
    expect(walkwayTStage.specialTags).toEqual(['T台']);
    expect(walkwayTStage.venue).toBe('');
  });
});

describe('parseCompareFilename & pairCompareFiles', () => {
  it('pairs the 4 real 3D实体对比 files including double-extension 案例B_3D.jpg.jpg', () => {
    const files = [
      '案例A_3D.jpg',
      '案例A_实景.jpg',
      '案例B_3D.jpg.jpg',
      '案例B_实景.jpg',
    ];
    const { pairs, unpaired } = pairCompareFiles(files);
    expect(unpaired).toHaveLength(0);
    expect(pairs).toHaveLength(2);
    expect(pairs[0]).toMatchObject({
      pairKey: '案例a',
      conceptFile: '案例A_3D.jpg',
      actualFile: '案例A_实景.jpg',
    });
    expect(pairs[1]).toMatchObject({
      pairKey: '案例b',
      conceptFile: '案例B_3D.jpg.jpg',
      actualFile: '案例B_实景.jpg',
    });
  });

  it('supports EN compare files and isolates unpaired uploads cleanly', () => {
    const info = parseCompareFilename('CaseC_render.png');
    expect(info.role).toBe('3d');
    expect(info.pairKey).toBe('casec');

    const { pairs, unpaired } = pairCompareFiles([
      'CaseC_3D.png',
      'CaseC_real.png',
      'CaseD_3D.png',
      'random_photo.jpg',
    ]);

    expect(pairs).toHaveLength(1);
    expect(pairs[0].conceptFile).toBe('CaseC_3D.png');
    expect(pairs[0].actualFile).toBe('CaseC_real.png');
    expect(unpaired.map((u) => u.originalFilename)).toEqual(['CaseD_3D.png', 'random_photo.jpg']);
  });
});
