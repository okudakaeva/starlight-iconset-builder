const fs = require('fs');
const path = require('path');

function parseColors (colorsFilePath) {
    if (!colorsFilePath || !fs.existsSync(colorsFilePath)) {
        return [];
    }

    const content = fs.readFileSync(colorsFilePath, 'utf8');
    const colorRegex = /^\$([a-z0-9-]+):\s*(#[0-9a-f]{3,8})(?:\s*!default)?\s*;?\s*$/gim;
    const matches = [...content.matchAll(colorRegex)];

    return matches
            .filter((match) => match[1].toLowerCase() !== 'sib-palette')
            .map((match) => {
                const rawVar = match[1].trim();
                const tokenName = rawVar.replace(/^sib-/i, '');
                return {
                    name: tokenName,
                    variable: `$${ rawVar }`,
                    hex: match[2].trim().toUpperCase(),
                };
            });
}

function generatePaletteFile (colorsFilePath, outputDir, isScss = false) {
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const ext = isScss ? 'scss' : 'sass';
    const semi = isScss ? ';' : '';
    const targetPath = path.join(outputDir, `_palette.${ ext }`);
    const colors = parseColors(colorsFilePath);

    if (!colorsFilePath || !fs.existsSync(colorsFilePath)) {
        fs.writeFileSync(targetPath, `$sib-palette: () !default${ semi }\n`, 'utf8');
        return { colors: [], targetPath };
    }

    const rawContent = fs.readFileSync(colorsFilePath, 'utf8');
    const cleanedLines = [];
    let skippingManualMap = false;

    for (const line of rawContent.split(/\r?\n/)) {
        if (/^\$sib-palette\s*:/.test(line.trim())) {
            skippingManualMap = line.includes('(') && !line.includes(')');
            continue;
        }
        if (skippingManualMap) {
            if (line.includes(')')) skippingManualMap = false;
            continue;
        }

        const varMatch = line.match(/^(\s*\$[a-z0-9-]+:\s*#[0-9a-f]{3,8}(?:\s*!default)?)\s*;?\s*$/i);
        if (varMatch) {
            cleanedLines.push(`${ varMatch[1] }${ semi }`);
        } else if (line.trim() !== '') {
            const comment = line.replace(/;+\s*$/, '');
            cleanedLines.push(comment);
        }
    }

    const mapEntries = colors
            .map((c) => `  '${ c.name }': ${ c.variable },`)
            .join('\n');

    const mapBlock = colors.length
            ? `\n$sib-palette: (\n${ mapEntries }\n)${ semi }\n`
            : `\n$sib-palette: () !default${ semi }\n`;

    const header = `// Auto-generated palette by starlight-iconset-builder. Do not edit manually.\n`;
    const finalContent = `${ header }${ cleanedLines.join('\n') }\n${ mapBlock }`;

    fs.writeFileSync(targetPath, finalContent, 'utf8');
    return { colors, targetPath };
}

module.exports = {
    parseColors,
    generatePaletteFile,
};
