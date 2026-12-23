const fs = require('fs');
const path = require('path');
const sass = require('sass');
const { generateAllSets } = require('./core-generator');
const { getDemoColors } = require('./build-colors');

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

function writeDemoPaletteSass (outGeneratedDir, colorsSassPath, colors) {
    const targetPalette = path.join(outGeneratedDir, '_palette.sass');
    if (colorsSassPath && fs.existsSync(colorsSassPath)) {
        let content = fs.readFileSync(colorsSassPath, 'utf8');
        if (!content.includes('$sib-demo-palette')) {
            const entries = colors.map((c) => `'${ c.name }': ${ c.variable }`).join(', ');
            content += `\n$sib-demo-palette: (${ entries })\n`;
        }
        fs.writeFileSync(targetPalette, content, 'utf8');
    } else {
        fs.writeFileSync(targetPalette, '$sib-demo-palette: () !default\n', 'utf8');
    }
}

function buildDemo ({ setsDir, outputDir, colorsSassPath }) {
    const outGeneratedDir = path.join(outputDir, 'generated');
    console.log(`🌟 Building Starlight Iconset Builder demo into ${ outputDir }...`);
    fs.rmSync(outputDir, { recursive: true, force: true });
    ensureDir(outGeneratedDir);

    const generatedSets = generateAllSets(setsDir, outGeneratedDir);
    const colors = colorsSassPath ? getDemoColors(colorsSassPath) : [];
    console.log(`📦 Processed ${ generatedSets.length } icon set(s).`);
    console.log(`🎨 Parsed ${ colors.length } color(s).`);

    writeDemoPaletteSass(outGeneratedDir, colorsSassPath, colors);

    fs.copyFileSync(path.join(DEMO_SRC_DIR, 'index.html'), path.join(outputDir, 'index.html'));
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
