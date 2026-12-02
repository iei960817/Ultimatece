import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pairCompareFiles, parsePortfolioFilename } from '../src/utils/filenameParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const DEFAULT_SOURCE_DIR = 'C:\\Users\\iei81\\Pictures\\新背景\\赛选用的\\New folder';
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp)$/i;
const PRESET_CREATED_AT = '2026-01-01T00:00:00.000Z';

function parseCliArgs(argv) {
  let sourceDir = process.env.ATELIER_SOURCE_DIR || DEFAULT_SOURCE_DIR;
  let force = false;

  for (const arg of argv) {
    if (arg === '--force') {
      force = true;
    } else if (arg.startsWith('--source=')) {
      sourceDir = arg.slice('--source='.length).replace(/^["']|["']$/g, '');
    }
  }

  return { sourceDir, force };
}

function codePointCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function convertToWebp(inputPath, outputPath, force) {
  const srcStat = fs.statSync(inputPath);
  if (!force && fs.existsSync(outputPath)) {
    const outStat = fs.statSync(outputPath);
    if (outStat.size > 0 && outStat.mtimeMs >= srcStat.mtimeMs) {
      return {
        skipped: true,
        inputBytes: srcStat.size,
        outputBytes: outStat.size,
      };
    }
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const vfFilter =
    "scale='if(gte(iw,ih),trunc(min(1920,iw)/2)*2,-2)':'if(gt(ih,iw),trunc(min(1920,ih)/2)*2,-2)':flags=lanczos";

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      inputPath,
      '-vf',
      vfFilter,
      '-c:v',
      'libwebp',
      '-quality',
      '82',
      '-preset',
      'picture',
      '-compression_level',
      '6',
      '-map_metadata',
      '-1',
      outputPath,
    ],
    { stdio: 'pipe' }
  );

  const outStat = fs.statSync(outputPath);
  if (outStat.size <= 0) {
    throw new Error(`Generated WebP is empty: ${outputPath}`);
  }

  return {
    skipped: false,
    inputBytes: srcStat.size,
    outputBytes: outStat.size,
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function main() {
  const { sourceDir, force } = parseCliArgs(process.argv.slice(2));
  const isDefaultSource = path.resolve(sourceDir) === path.resolve(DEFAULT_SOURCE_DIR);

  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Source directory does not exist: ${sourceDir}`);
  }

  const portfolioOutDir = path.join(projectRoot, 'public', 'assets', 'portfolio');
  const compareOutDir = path.join(projectRoot, 'public', 'assets', 'compare');
  fs.mkdirSync(portfolioOutDir, { recursive: true });
  fs.mkdirSync(compareOutDir, { recursive: true });

  const topEntries = fs
    .readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE_EXT_REGEX.test(entry.name))
    .map((entry) => entry.name)
    .sort(codePointCompare);

  let totalInputBytes = 0;
  let totalOutputBytes = 0;
  let convertedCount = 0;
  let skippedCount = 0;

  const portfolioWorks = topEntries.map((filename, index) => {
    const num = String(index + 1).padStart(2, '0');
    const outName = `work-${num}.webp`;
    const inputPath = path.join(sourceDir, filename);
    const outputPath = path.join(portfolioOutDir, outName);

    const stats = convertToWebp(inputPath, outputPath, force);
    totalInputBytes += stats.inputBytes;
    totalOutputBytes += stats.outputBytes;
    if (stats.skipped) {
      skippedCount += 1;
    } else {
      convertedCount += 1;
    }

    const parsed = parsePortfolioFilename(filename);

    return {
      id: `preset-work-${num}`,
      title: parsed.title,
      originalFilename: parsed.originalFilename,
      category: parsed.category,
      colors: parsed.colors,
      widthFt: parsed.widthFt,
      heightFt: parsed.heightFt,
      venue: parsed.venue,
      specialTags: parsed.specialTags,
      ...(parsed.duplicateIndex !== undefined ? { duplicateIndex: parsed.duplicateIndex } : {}),
      ...(parsed.variantNum !== undefined ? { variantNum: parsed.variantNum } : {}),
      imageRef: `preset:/assets/portfolio/${outName}`,
      createdAt: PRESET_CREATED_AT,
      isPreset: true,
    };
  });

  // Process 3D实体对比 subfolder
  const compareDir = path.join(sourceDir, '3D实体对比');
  const comparePairs = [];

  if (fs.existsSync(compareDir)) {
    const compareFiles = fs
      .readdirSync(compareDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && IMAGE_EXT_REGEX.test(entry.name))
      .map((entry) => entry.name)
      .sort(codePointCompare);

    const grouped = pairCompareFiles(compareFiles);
    const sortedGroups = [...grouped.pairs].sort((a, b) =>
      codePointCompare(a.pairKey, b.pairKey)
    );

    if (grouped.unpaired.length > 0) {
      console.warn(
        '[convert-assets] Unpaired compare files:',
        grouped.unpaired.map((u) => u.originalFilename)
      );
    }

    sortedGroups.forEach((group, idx) => {
      const letter = String.fromCharCode(97 + idx);
      const conceptOutName = `pair-${letter}-3d.webp`;
      const actualOutName = `pair-${letter}-real.webp`;

      const conceptStats = convertToWebp(
        path.join(compareDir, group.conceptFile),
        path.join(compareOutDir, conceptOutName),
        force
      );
      const actualStats = convertToWebp(
        path.join(compareDir, group.actualFile),
        path.join(compareOutDir, actualOutName),
        force
      );

      totalInputBytes += conceptStats.inputBytes + actualStats.inputBytes;
      totalOutputBytes += conceptStats.outputBytes + actualStats.outputBytes;
      if (conceptStats.skipped) skippedCount += 1;
      else convertedCount += 1;
      if (actualStats.skipped) skippedCount += 1;
      else convertedCount += 1;

      comparePairs.push({
        id: `preset-compare-${letter}`,
        title: group.title,
        subtitle: group.subtitle,
        conceptRef: `preset:/assets/compare/${conceptOutName}`,
        actualRef: `preset:/assets/compare/${actualOutName}`,
        createdAt: PRESET_CREATED_AT,
        isPreset: true,
      });
    });
  }

  // Validate counts for default source directory
  if (isDefaultSource) {
    if (portfolioWorks.length !== 52) {
      throw new Error(`Expected 52 portfolio works, found ${portfolioWorks.length}`);
    }
    if (comparePairs.length !== 2) {
      throw new Error(`Expected 2 compare pairs, found ${comparePairs.length}`);
    }
  }

  // Validate all output files exist and are non-empty
  for (const work of portfolioWorks) {
    const relPath = work.imageRef.replace(/^preset:/, '').replace(/^\//, '');
    const fullPath = path.join(projectRoot, 'public', relPath);
    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).size <= 0) {
      throw new Error(`Missing or empty output asset: ${fullPath}`);
    }
  }
  for (const pair of comparePairs) {
    for (const ref of [pair.conceptRef, pair.actualRef]) {
      const relPath = ref.replace(/^preset:/, '').replace(/^\//, '');
      const fullPath = path.join(projectRoot, 'public', relPath);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).size <= 0) {
        throw new Error(`Missing or empty compare asset: ${fullPath}`);
      }
    }
  }

  // Write src/data/presetPortfolio.ts
  const portfolioManifestPath = path.join(projectRoot, 'src', 'data', 'presetPortfolio.ts');
  fs.mkdirSync(path.dirname(portfolioManifestPath), { recursive: true });
  const portfolioTs = `// Auto-generated by scripts/convert-assets.mjs — do not edit manually.\nimport type { PortfolioWork } from '../types/atelier';\n\nexport const PRESET_PORTFOLIO_WORKS: PortfolioWork[] = ${JSON.stringify(
    portfolioWorks,
    null,
    2
  )};\n`;
  fs.writeFileSync(portfolioManifestPath, portfolioTs, 'utf8');

  // Write src/data/presetComparePairs.ts
  const compareManifestPath = path.join(projectRoot, 'src', 'data', 'presetComparePairs.ts');
  const compareTs = `// Auto-generated by scripts/convert-assets.mjs — do not edit manually.\nimport type { ComparePair } from '../types/atelier';\n\nexport const PRESET_COMPARE_PAIRS: ComparePair[] = ${JSON.stringify(
    comparePairs,
    null,
    2
  )};\n`;
  fs.writeFileSync(compareManifestPath, compareTs, 'utf8');

  const savingsPct =
    totalInputBytes > 0
      ? (((totalInputBytes - totalOutputBytes) / totalInputBytes) * 100).toFixed(1)
      : '0.0';

  console.log(
    `[convert-assets] Portfolio: ${portfolioWorks.length}, Compare Pairs: ${comparePairs.length}`
  );
  console.log(
    `[convert-assets] Converted: ${convertedCount}, Skipped (up-to-date): ${skippedCount}`
  );
  console.log(
    `[convert-assets] Total size: ${formatBytes(totalInputBytes)} -> ${formatBytes(
      totalOutputBytes
    )} (${savingsPct}% saved)`
  );
}

main();
