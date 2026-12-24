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
  sib <source-dir> <output-dir> [--batch] [--scss] [--demo] [--colors <palette.sass>]

Arguments:
  <source-dir>   Path to a folder with .svg files (or parent folder with --batch/--demo)
  <output-dir>   Path where generated .sass/.scss files (or static demo) will be saved

Options:
  --batch, -b    Treat <source-dir> as a parent folder containing multiple icon set folders
  --scss, -s     Generate .scss files (with braces and semicolons) instead of indented .sass
  --demo, -d     Generate a static HTML/JS interactive demo showcase for your icons
  --colors, -c   Path to a .sass/.scss file with color variables to auto-generate $sib-palette
  --help, -h     Show this help message

Examples:
  sib ./assets/icons/ui ./src/styles/icons
  sib ./assets/icons/ui ./src/styles/icons --scss --colors ./src/styles/_palette.scss
  sib ./assets/icon-sets ./src/styles/icons --batch --colors ./src/styles/_palette.sass
  sib ./assets/icon-sets ./dist-demo --demo --colors ./src/styles/_palette.sass
`);
}

if (args.includes('--help') || args.includes('-h') || args.length < 2) {
    printHelp();
    process.exit(args.length < 2 && !args.includes('--help') && !args.includes('-h') ? 1 : 0);
}

const isBatch = args.includes('--batch') || args.includes('-b');
const isDemo = args.includes('--demo') || args.includes('-d');
const isScss = args.includes('--scss') || args.includes('-s');
const isOfficial = args.includes('--official');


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

if (customColorsPath && !fs.existsSync(customColorsPath)) {
    console.error(`❌ Error: Colors file does not exist: ${ customColorsPath }`);
    process.exit(1);
}

try {
    if (isDemo) {
        buildDemo({
            setsDir: sourceDir,
            outputDir,
            colorsSassPath: customColorsPath,
            isScss,
            isOfficial,
        });
    } else if (isBatch) {
        console.log(`🌟 Generating all icon sets (${ isScss ? 'SCSS' : 'Sass' }) from: ${ sourceDir }`);
        generateAllSets(sourceDir, outputDir, { isScss, colorsPath: customColorsPath });
        console.log(`✅ Done! Output saved to: ${ outputDir }`);
    } else {
        const setName = path.basename(sourceDir);
        console.log(`🌟 Generating icon set "${ setName }" (${ isScss ? 'SCSS' : 'Sass' })...`);
        generateIconSet(sourceDir, outputDir, setName, { isScss, colorsPath: customColorsPath });
        console.log(`✅ Done! Output saved to: ${ outputDir }`);
    }
} catch (error) {
    console.error(`❌ Generation failed: ${ error.message }`);
    process.exit(1);
}

