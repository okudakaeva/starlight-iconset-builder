const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const CLI_PATH = path.resolve(__dirname, '..', 'bin', 'cli.js');

test('CLI --batch generates valid Sass iconset files', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-batch-'));
    const iconsSrc = path.join(tmpDir, 'sets', 'ui');
    const outDir = path.join(tmpDir, 'out');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'dot.svg'),
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg>'
    );
    fs.writeFileSync(
            path.join(iconsSrc, 'logo.color.svg'),
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#FF3E00"/></svg>'
    );

    execFileSync(process.execPath, [CLI_PATH, path.join(tmpDir, 'sets'), outDir, '--batch']);

    const generatedIndex = path.join(outDir, '_icons.sass');
    assert.ok(fs.existsSync(generatedIndex), 'Expected _icons.sass to be generated');

    const indexSass = fs.readFileSync(generatedIndex, 'utf8');
    assert.match(indexSass, /@use "ui-icons" as \*/);
    assert.match(indexSass, /'ui': \$sib-ui-icons/);

    const uiSass = fs.readFileSync(path.join(outDir, '_ui-icons.sass'), 'utf8');
    assert.match(uiSass, /fill="#\{\$fill}"/, 'Expected monochrome SVG fill to be parameterized');
    assert.match(uiSass, /fill="#FF3E00"/, 'Expected .color.svg fill to stay untouched');

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('CLI --demo builds static showcase without custom palette', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-demo-'));
    const iconsSrc = path.join(tmpDir, 'sets', 'ui');
    const demoOut = path.join(tmpDir, 'dist-demo');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'check.svg'),
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" fill="none" stroke="#000"/></svg>'
    );

    execFileSync(process.execPath, [CLI_PATH, path.join(tmpDir, 'sets'), demoOut, '--demo']);

    assert.ok(fs.existsSync(path.join(demoOut, 'index.html')));
    assert.ok(fs.existsSync(path.join(demoOut, 'demo.js')));
    assert.ok(fs.existsSync(path.join(demoOut, 'generated', 'demo.css')));

    const payload = JSON.parse(fs.readFileSync(path.join(demoOut, 'generated', 'demo-data.json'), 'utf8'));
    assert.equal(payload.colors.length, 0);
    assert.equal(payload.sets.length, 1);
    assert.equal(payload.sets[0].icons[0].name, 'check');

    fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('CLI --demo --colors parses custom Sass palette tokens', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sib-demo-colors-'));
    const iconsSrc = path.join(tmpDir, 'sets', 'ui');
    const demoOut = path.join(tmpDir, 'dist-demo');
    const paletteFile = path.join(tmpDir, '_palette.sass');
    fs.mkdirSync(iconsSrc, { recursive: true });

    fs.writeFileSync(
            path.join(iconsSrc, 'star.svg'),
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg>'
    );
    fs.writeFileSync(paletteFile, '$sib-brand-blue: #8CAAEE\n');

    execFileSync(process.execPath, [
        CLI_PATH,
        path.join(tmpDir, 'sets'),
        demoOut,
        '--demo',
        '--colors',
        paletteFile,
    ]);

    const payload = JSON.parse(fs.readFileSync(path.join(demoOut, 'generated', 'demo-data.json'), 'utf8'));
    assert.equal(payload.colors.length, 1);
    assert.equal(payload.colors[0].variable, '$sib-brand-blue');
    assert.equal(payload.colors[0].hex, '#8CAAEE');

    fs.rmSync(tmpDir, { recursive: true, force: true });
});
