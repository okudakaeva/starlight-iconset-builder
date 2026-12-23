#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { generateIconSet, generateAllSets } = require('../scripts/core-generator');
const { buildDemo } = require('../scripts/build-demo');

const args = process.argv.slice(2);

function printHelp () {
    console.log(`
✨ Starlight Iconset Builder (sib)

Usage:
  sib <source-dir> <output-dir> [--batch] [--demo] [--colors <palette.sass>]

Arguments:
  <source-dir>   Path to a folder with .svg files (or parent folder with --batch/--demo)
  <output-dir>   Path where generated .sass files (or static demo) will be saved

Options:
  --batch, -b    Treat <source-dir> as a parent folder containing multiple icon set folders
  --demo, -d     Generate a static HTML/JS interactive demo showcase for your icons
  --colors, -c   Optional path to a .sass file with $sib-* color tokens for --demo
  --help, -h     Show this help message

Examples:
  sib ./assets/icons/ui ./src/styles/icons
  sib ./assets/icon-sets ./src/styles/icons --batch
  sib ./assets/icon-sets ./dist-demo --demo --colors ./src/styles/_palette.sass
`);
}

if (args.includes('--help') || args.includes('-h') || args.length < 2) {
    printHelp();
    process.exit(args.length < 2 && !args.includes('--help') && !args.includes('-h') ? 1 : 0);
}

const isBatch = args.includes('--batch') || args.includes('-b');
const isDemo = args.includes('--demo') || args.includes('-d');

let customColorsPath;
const colorsFlagIdx = args.findIndex((a) => a === '--colors' || a === '-c');
if (colorsFlagIdx !== -1 && args[colorsFlagIdx + 1]) {
    customColorsPath = path.resolve(process.cwd(), args[colorsFlagIdx + 1]);
}

const positionalArgs = args.filter(
        (arg, idx) => !arg.startsWith('-') && (colorsFlagIdx === -1 || idx !== colorsFlagIdx + 1)
);

const sourceDir = path.resolve(process.cwd(), positionalArgs[0]);
const outputDir = path.resolve(process.cwd(), positionalArgs[1]);

if (!fs.existsSync(sourceDir)) {
    console.error(`❌ Error: Source directory does not exist: ${ sourceDir }`);
    process.exit(1);
}

try {
    if (isDemo) {
        buildDemo({
            setsDir: sourceDir,
            outputDir,
            colorsSassPath: customColorsPath,
        });
    } else if (isBatch) {
        console.log(`🌟 Generating all icon sets from: ${ sourceDir }`);
        generateAllSets(sourceDir, outputDir);
        console.log(`✅ Done! Output saved to: ${ outputDir }`);
    } else {
        const setName = path.basename(sourceDir);
        console.log(`🌟 Generating icon set "${ setName }"...`);
        generateIconSet(sourceDir, outputDir, setName);
        console.log(`✅ Done! Output saved to: ${ outputDir }`);
    }
} catch (error) {
    console.error(`❌ Generation failed: ${ error.message }`);
    process.exit(1);
}
