const fs = require('fs');
const path = require('path');
const sass = require('sass');
const { generateAllSets } = require('./core-generator');
const { generatePaletteFile } = require('./build-colors');

const ROOT_DIR = path.resolve(__dirname, '..');
const DEMO_SRC_DIR = path.join(ROOT_DIR, 'src', 'demo');
const LIB_DIR = path.join(ROOT_DIR, 'src', 'lib');

function ensureDir (dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}

function encodeSvgDataUri (svgString, fillHex = '#232634') {
    const withFill = svgString.replace(/#\{\$fill}/g, fillHex);
    const encoded = encodeURIComponent(withFill)
            .replace(/'/g, '%27')
            .replace(/"/g, '%22');
    return `data:image/svg+xml;charset=utf-8,${ encoded }`;
}

function buildDemo ({
    setsDir,
    outputDir,
    colorsSassPath,
    isScss = false,
    isOfficial = false,
}) {
    const outGeneratedDir = path.join(outputDir, 'generated');
    console.log(`🌟 Building Starlight Iconset Builder demo (${ isScss ? 'SCSS' : 'Sass' }) into ${ outputDir }...`);
    fs.rmSync(outputDir, { recursive: true, force: true });
    ensureDir(outGeneratedDir);

    const generatedSets = generateAllSets(setsDir, outGeneratedDir, { isScss });
    const { colors } = generatePaletteFile(colorsSassPath, outGeneratedDir, isScss);
    console.log(`📦 Processed ${ generatedSets.length } icon set(s).`);
    console.log(`🎨 Parsed ${ colors.length } color(s).`);

    const officialMetaPattern = /\s*<!-- OFFICIAL_META -->/;
    let html = fs.readFileSync(path.join(DEMO_SRC_DIR, 'index.html'), 'utf8');

    if (isOfficial) {
        const officialLink = 'https://okudakaeva.github.io/starlight-iconset-builder/';
        const officialPreview = 'og-preview.jpg';
        const officialMeta = [
            `<link rel="canonical" href="${ officialLink }" />`,
            `<meta property="og:url" content="${ officialLink }" />`,
        ].map((tag) => `\n    ${ tag }`).join('');

        html = html.replace(officialMetaPattern, officialMeta);

        const previewSrc = path.join(DEMO_SRC_DIR, officialPreview);
        if (fs.existsSync(previewSrc)) {
            fs.copyFileSync(previewSrc, path.join(outputDir, officialPreview));
        }
    } else {
        html = html.replace(officialMetaPattern, '');
    }

    fs.writeFileSync(path.join(outputDir, 'index.html'), html, 'utf8');
    fs.copyFileSync(path.join(DEMO_SRC_DIR, 'demo.js'), path.join(outputDir, 'demo.js'));

    const demoStylesPath = path.join(DEMO_SRC_DIR, 'styles.sass');
    const compiled = sass.compile(demoStylesPath, {
        loadPaths: [DEMO_SRC_DIR, outGeneratedDir, LIB_DIR],
        style: 'compressed',
    });
    fs.writeFileSync(path.join(outGeneratedDir, 'demo.css'), compiled.css, 'utf8');

    const demoPayload = {
        generatedAt: new Date().toISOString(),
        colors,
        sets: generatedSets.map(({ setName, icons }) => ({
            name: setName,
            icons: icons.map((icon) => ({
                name: icon.name,
                path: `${ setName }/${ icon.name }`,
                width: icon.width,
                height: icon.height,
                isMulticolor: icon.isMulticolor,
                svgTemplate: icon.svg,
                previewUrl: encodeSvgDataUri(icon.svg),
            })),
        })),
    };

    fs.writeFileSync(
            path.join(outGeneratedDir, 'demo-data.json'),
            JSON.stringify(demoPayload, null, 2),
            'utf8'
    );

    console.log(`✅ Static demo ready in ${ outputDir }`);
}

module.exports = { buildDemo };
