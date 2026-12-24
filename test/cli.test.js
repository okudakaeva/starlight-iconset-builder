const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const sass = require('sass');

const CLI_PATH = path.resolve(__dirname, '..', 'bin', 'cli.js');
const LIB_ENTRY = path.resolve(__dirname, '..', 'src', 'lib', 'index.sass');

test('CLI --batch --colors generates Sass files and compiles +sib-icon with custom palette', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-sass-'));
    const iconsSrc = path.join(tmpDir, 'sets', 'ui');
    const outDir = path.join(tmpDir, 'out');
    const paletteSrc = path.join(tmpDir, 'raw-palette.sass');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'dot.svg'),
            '<svg xmlns="http://w3.org" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg>'
    );
    fs.writeFileSync(
            path.join(iconsSrc, 'logo.color.svg'),
            '<svg xmlns="http://w3.org" viewBox="0 0 32 32"><rect width="32" height="32" fill="#FF3E00"/></svg>'
    );
    fs.writeFileSync(paletteSrc, '$sib-brand-blue: #8CAAEE\n');

    execFileSync(process.execPath, [
        CLI_PATH,
        path.join(tmpDir, 'sets'),
        outDir,
        '--batch',
        '--colors',
        paletteSrc,
    ]);

    assert.ok(fs.existsSync(path.join(outDir, '_icons.sass')));
    assert.ok(fs.existsSync(path.join(outDir, '_palette.sass')));

    const uiSass = fs.readFileSync(path.join(outDir, '_ui-icons.sass'), 'utf8');
    assert.match(uiSass, /fill="#\{\$fill}"/);
    assert.match(uiSass, /fill="#FF3E00"/);

    const entrySass = path.join(tmpDir, 'entry.sass');
    fs.writeFileSync(
            entrySass,
            `@use "palette" as p\n` +
            `@use "icons" as gen\n` +
            `@use "index" as * with ($sib-custom-icons: gen.$sib-icons-list, $sib-custom-colors: p.$sib-palette)\n` +
            `.btn\n  +sib-icon('ui/dot', 'brand-blue')\n`
    );

    const compiled = sass.compile(entrySass, {
        loadPaths: [outDir, path.dirname(LIB_ENTRY)],
    });
    assert.match(compiled.css, /data:image\/svg\+xml;charset=utf-8,/);
    assert.match(compiled.css, /%238CAAEE/i);

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('CLI --batch --scss --colors generates SCSS files and compiles @include sib-icon', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-scss-'));
    const iconsSrc = path.join(tmpDir, 'sets', 'ui');
    const outDir = path.join(tmpDir, 'out');
    const paletteSrc = path.join(tmpDir, 'raw-palette.scss');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'star.svg'),
            '<svg xmlns="http://w3.org" viewBox="0 0 20 20"><circle cx="10" cy="10" r="5"/></svg>'
    );
    fs.writeFileSync(paletteSrc, '$sib-terracotta: #E78284;\n');

    execFileSync(process.execPath, [
        CLI_PATH,
        path.join(tmpDir, 'sets'),
        outDir,
        '--batch',
        '--scss',
        '--colors',
        paletteSrc,
    ]);

    assert.ok(fs.existsSync(path.join(outDir, '_icons.scss')));
    assert.ok(fs.existsSync(path.join(outDir, '_ui-icons.scss')));
    assert.ok(fs.existsSync(path.join(outDir, '_palette.scss')));

    const entryScss = path.join(tmpDir, 'entry.scss');
    fs.writeFileSync(
            entryScss,
            `@use "palette" as p;\n` +
            `@use "icons" as gen;\n` +
            `@use "index" as * with ($sib-custom-icons: gen.$sib-icons-list, $sib-custom-colors: p.$sib-palette);\n` +
            `.badge {\n  @include sib-icon('ui/star', 'terracotta');\n}\n`
    );

    const compiled = sass.compile(entryScss, {
        loadPaths: [outDir, path.dirname(LIB_ENTRY)],
    });
    assert.match(compiled.css, /data:image\/svg\+xml;charset=utf-8,/);
    assert.match(compiled.css, /%23E78284/i);
    assert.match(compiled.css, /width:\s*20px/);

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('CLI --demo --scss builds static showcase with SCSS generated assets', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-demo-scss-'));
    const iconsSrc = path.join(tmpDir, 'sets', 'ui');
    const demoOut = path.join(tmpDir, 'dist-demo');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'check.svg'),
            '<svg xmlns="http://w3.org" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" fill="none" stroke="#000"/></svg>'
    );

    execFileSync(process.execPath, [
        CLI_PATH,
        path.join(tmpDir, 'sets'),
        demoOut,
        '--demo',
        '--scss',
    ]);

    assert.ok(fs.existsSync(path.join(demoOut, 'index.html')));
    assert.ok(fs.existsSync(path.join(demoOut, 'demo.js')));
    assert.ok(fs.existsSync(path.join(demoOut, 'generated', '_icons.scss')));
    assert.ok(fs.existsSync(path.join(demoOut, 'generated', '_palette.scss')));
    assert.ok(fs.existsSync(path.join(demoOut, 'generated', 'demo.css')));

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('CLI single-set mode generates _<set>-icons.sass and compiles without palette', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-single-sass-'));
    const iconsSrc = path.join(tmpDir, 'navigation');
    const outDir = path.join(tmpDir, 'out');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'arrow.svg'),
            '<svg xmlns="http://w3.org" viewBox="0 0 16 16"><path d="M2 8h12"/></svg>'
    );

    execFileSync(process.execPath, [CLI_PATH, iconsSrc, outDir]);

    assert.ok(fs.existsSync(path.join(outDir, '_navigation-icons.sass')));
    assert.ok(!fs.existsSync(path.join(outDir, '_icons.sass')), 'Single mode should not generate _icons.sass');

    const entrySass = path.join(tmpDir, 'entry.sass');
    fs.writeFileSync(
            entrySass,
            `@use "navigation-icons" as nav\n` +
            `@use "index" as * with ($sib-custom-icons: ('navigation': nav.$sib-navigation-icons))\n` +
            `.arrow\n  +sib-icon('navigation/arrow', #8CAAEE)\n`
    );

    const compiled = sass.compile(entrySass, {
        loadPaths: [outDir, path.dirname(LIB_ENTRY)],
    });
    assert.match(compiled.css, /data:image\/svg\+xml;charset=utf-8,/);
    assert.match(compiled.css, /%238CAAEE/i);
    assert.match(compiled.css, /width:\s*16px/);

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('CLI single-set mode with --scss generates _<set>-icons.scss and compiles @include sib-icon', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-single-scss-'));
    const iconsSrc = path.join(tmpDir, 'badges');
    const outDir = path.join(tmpDir, 'out');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'verified.svg'),
            '<svg xmlns="http://w3.org" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>'
    );

    execFileSync(process.execPath, [CLI_PATH, iconsSrc, outDir, '--scss']);

    assert.ok(fs.existsSync(path.join(outDir, '_badges-icons.scss')));
    assert.ok(!fs.existsSync(path.join(outDir, '_icons.scss')), 'Single mode should not generate _icons.scss');

    const entryScss = path.join(tmpDir, 'entry.scss');
    fs.writeFileSync(
            entryScss,
            `@use "badges-icons" as b;\n` +
            `@use "index" as * with ($sib-custom-icons: ('badges': b.$sib-badges-icons));\n` +
            `.verified {\n  @include sib-icon('badges/verified');\n}\n`
    );

    const compiled = sass.compile(entryScss, {
        loadPaths: [outDir, path.dirname(LIB_ENTRY)],
    });
    assert.match(compiled.css, /data:image\/svg\+xml;charset=utf-8,/);
    assert.match(compiled.css, /%23000/i);

    fs.rmSync(tmpDir, { recursive: true, force: true });
});
