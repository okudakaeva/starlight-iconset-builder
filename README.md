# ✨ Starlight Iconset Builder (`sib`) ✨

[![CI/CD](https://github.com/okudakaeva/starlight-iconset-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/okudakaeva/starlight-iconset-builder/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/starlight-iconset-builder.svg)](https://www.npmjs.com/package/starlight-iconset-builder)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Runtime](https://img.shields.io/badge/Runtime-Zero%20%7C%20Dart%20Sass-8CAAEE.svg)](#why-css-data-uris-performance--architecture)

A lightweight, zero-bundler SVG iconset generator and inline `data-URI` Sass/SCSS mixin library with dynamic fill support and custom palette integration.

https://okudakaeva.github.io/starlight-iconset-builder/

---

## ✨ Features

- **Zero Bundler Configuration:** Works purely with Dart Sass (`@use` / `@forward`). Just compile your Sass/SCSS and go.
- **Sass & SCSS Output Support:** Generates indented `.sass` by default or `.scss` (with braces and semicolons) via `--scss` (`-s`).
- **Automatic SVG Optimization:** Built-in `svgo` pipeline strips metadata and optimizes paths automatically during generation.
- **Dynamic Fill & Multicolor Support:** Monochrome icons (both filled and stroked) accept any fill color at compile time; multicolor/brand icons keep their original colors untouched.
- **Zero-Opinion Core & Auto-Generated Palettes:** The core library imposes no hardcoded color tokens by default. Pass `--colors <palette.sass>` to automatically build a `$sib-palette` map from your `$sib-*` color variables, or use raw hex colors directly.
- **Interactive Demo Showcase Generator:** Build a zero-dependency static HTML/JS showcase for your own icon sets and color tokens with a single CLI flag (`--demo`).

---

## ⚡ Why CSS Data-URIs? (Performance & Architecture)

Modern web applications often render hundreds of icons per view (tables, menus, toolbars, cards). Inlining icons via `<svg>` components or `<use>` sprites bloats the DOM tree with thousands of extra nodes, slowing down initial render, style recalculation, and memory usage.

**Starlight Iconset Builder** moves icon rendering entirely to the CSS layer:
- **🌳 Slimmer DOM Tree:** Icons are rendered via `background-image` (`::before` / `::after` or utility classes) without extra `<svg>` / `<path>` DOM nodes.
- **⚡ Zero Extra Network Requests:** Icons load together with your stylesheet—no FOUC (Flash of Unstyled Content) or waterfall requests for external SVG files.
- **⚖️ Trade-off & Best Practice:** Embedding SVGs increases the size of your compiled CSS file. For optimal loading performance, preload your stylesheet (`<link rel="preload" href="/styles.css" as="style">`) and leverage gzip/brotli compression, which compresses repetitive SVG markup extremely well.
- **✏️ Single-Path Optimization:** Best compression and rendering results are achieved with monochrome SVGs whose shapes are merged into a single `<path>`. Because automated path merging can unpredictably distort complex geometries or break `fill-rule` cutouts, this step must be done and verified manually in a vector editor—this library intentionally does not (and will not) perform automatic path merging.
- **✂️ Compile-Time Tree-Shaking:** Icons are generated as pure Sass functions rather than pre-built CSS classes. Only the icons you actually invoke via `+sib-icon` / `@include sib-icon` end up in the compiled CSS&#8209;unused icons add zero bytes.

---

## 🛠️ Origin Story

This library was born out of a real-world production bottleneck in large Angular and legacy AngularJS applications. Previously, inline SVG icons were injected via custom PostCSS plugins hooked directly into Webpack and `AngularCompilerPlugin` internals—causing slow builds, random build instability, and bloated Node.js memory limits.

Moving SVG processing out of the bundler pipeline into a standalone Sass code-generation step eliminated all custom Webpack injections, **cut build times in half**, and restored 100% build stability with zero runtime overhead.

---

## 📦 Installation

```bash
npm install -D starlight-iconset-builder
```

> **Peer Dependency:** Requires `sass` (`^1.77.0` or higher).

---

## 🚀 Quick Start

### 1. Generate Sass/SCSS Iconsets from Your SVGs

Place your `.svg` files into a folder (e.g., `assets/icons/ui/`) and run the CLI:

```bash
npx sib ./assets/icons/ui ./src/styles/icons
```

This generates `src/styles/icons/_ui-icons.sass` containing optimized inline SVG functions and metadata (`$sib-ui-icons`).

#### Batch Mode & Optional Flags
- **Multiple Icon Sets (`--batch` / `-b`):** Generates `_<set>-icons.sass` for each subfolder along with a combined registry `_icons.sass`:
  ```bash
  npx sib ./assets/icons ./src/styles/icons --batch
  ```
- **SCSS Syntax (`--scss` / `-s`):** Generates `.scss` files with braces and semicolons (works in single-set, `--batch`, and `--demo` modes):
  ```bash
  npx sib ./assets/icons ./src/styles/icons --batch --scss
  ```
- **Auto-Generated Palette (`--colors` / `-c`):** Define flat `$sib-*` color variables in a file (e.g., `$sib-brand-primary: #5E4AE3`) and let the CLI generate a `_palette` partial (`.sass` or `.scss` when combined with `--scss`) with a ready-to-use `$sib-palette` map:
  ```bash
  npx sib ./assets/icons ./src/styles/icons --batch --colors ./src/styles/_raw-palette.sass
  ```
- **Interactive Demo Showcase (`--demo` / `-d`):** Builds a standalone static HTML/JS showcase for **your own** icon sets and optional color palette:
  ```bash
  npx sib ./assets/icons ./dist-demo --demo --colors ./src/styles/_raw-palette.sass
  ```

---

### 2. Use in Your Sass / SCSS Styles

#### Option A: Minimal Setup (Icons Only, No Palette)
If you only want generated icons and prefer passing hex colors directly (or relying on the default `#000` fill):

```sass
@use "./icons/icons" as gen
@use "starlight-iconset-builder" as * with (
  $sib-custom-icons: gen.$sib-icons-list
)

.icon-default
  // Uses default $sib-default-fill (#000)
  +sib-icon('ui/search')

.icon-hex
  // Pass any CSS hex color directly
  +sib-icon('ui/star', $fill: #8CAAEE)
```

#### Option B: Full Design-System Setup (Custom Palette + Default Fill)
Load `starlight-iconset-builder` alongside your generated icon sets and auto-generated `_palette`:

```sass
@use "./icons/palette" as * // provides $sib-brand-primary, $sib-brand-accent, $sib-palette, etc.
@use "./icons/icons" as gen
@use "starlight-iconset-builder" as * with (
  $sib-default-fill: $sib-brand-primary,
  $sib-custom-icons: gen.$sib-icons-list,
  $sib-custom-colors: $sib-palette
)

.search-button
  // Uses overridden $sib-default-fill ($sib-brand-primary)
  +sib-icon('ui/search')

.accent-button
  // Pass any Sass color variable directly
  +sib-icon('ui/search', $fill: $sib-brand-accent)

.token-button
  // Or reference a token name registered in $sib-custom-colors
  +sib-icon('ui/star', $fill: 'brand-accent')
```

*(In `.scss` files, use `@include sib-icon('ui/search', $fill: #8CAAEE);`.)*

---

## SVG Guidelines

- **Monochrome Icons (Default):** Can contain any standard SVG shapes (`<path>`, `<circle>`, `<rect>`, `<polygon>`, etc.), both filled and stroked. During generation, `svgo` cleans the markup and injects dynamic `#{$fill}` into filled shapes and strokes while preserving `fill="none"`.
- **Multicolor / Brand Icons:** Name your file with a `.color.svg` suffix (e.g., `github.color.svg`) or place it inside a folder named `brands`, `multicolor`, or `color`. Its original colors will remain untouched.

---

## API Reference & Usage Examples

### Mixins

| Mixin                           | Parameters                                                                                                                          | Description |
|:--------------------------------|:------------------------------------------------------------------------------------------------------------------------------------| :--- |
| **+sib&#8209;icon**             | _$icon&#8209;path_, _$fill:&#160;$sib&#8209;default&#8209;fill_, _$dims:&#160;true_, _$center:&#160;true_, _$important:&#160;false_ | Sets `background-image` as an encoded SVG data-URI, applies `no-repeat`, optional centering, and exact `width`/`height` from the SVG `viewBox`. `$sib-default-fill` defaults to `#000`. |
| **+sib&#8209;inline&#8209;svg** | _$svg&#8209;raw_, _$important:&#160;false_                                                                                                | Encodes any raw inline SVG string into a `background-image` data-URI without registering it in an iconset. |

#### `+sib-inline-svg` Example
Useful for one-off patterns, dividers, or decorative SVG backgrounds right inside your stylesheet:

```sass
$obsidian-mist:    #232634
$opacity: .06

.checkerboard-surface
  +sib-inline-svg('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><path fill="#{$obsidian-mist}" d="M0 0h10v10H0z" opacity="#{$opacity}"/><path fill="#{$obsidian-mist}" d="M10 10h10v10H10z" opacity="#{$opacity}"/></svg>')
  background-repeat: repeat
```

### Functions

| Function                      | Parameters         | Returns | Description |
|:------------------------------|:-------------------| :--- | :--- |
| **sib&#8209;icon&#8209;width** | _$icon&#8209;path_ | `px` | Returns the parsed width of the icon (useful for `calc()` expressions). |
| **sib&#8209;icon&#8209;height**       | _$icon&#8209;path_       | `px` | Returns the parsed height of the icon. |

#### `sib-icon-width` & `sib-icon-height` Example
Use dimension helpers to align padding, containers, or badges dynamically without hardcoding pixel sizes:

```sass
.input-with-icon
  $icon-w: sib-icon-width('ui/search')
  $icon-h: sib-icon-height('ui/search')

  position: relative
  padding-right: calc($icon-w + 16px) // sass calc
  min-height: calc(#{$icon-h} + 12px) // css calc function

  &::after
    content: ''
    position: absolute
    right: 8px
    top: 50%
    transform: translateY(-50%)
    +sib-icon('ui/search', $fill: #737994)
```

---

## Interactive Demo Showcase

Explore the **[Live Demo Showcase](https://okudakaeva.github.io/starlight-iconset-builder/)** or generate a static, zero-dependency HTML/JS showcase for **your own** icon sets (and an optional `$sib-*` color palette file):

```bash
npx sib ./assets/icon-sets ./dist-demo --demo --colors ./src/styles/_palette.sass
```

### 💡 Pro Tip: Automated WCAG Contrast Auditing for Your Palette

Because the generated showcase renders every color token from `--colors` as an interactive swatch card with adaptive foreground text (`YIQ` luminance contrast) and action controls, you can use it as a **zero-config WCAG contrast validator** for your design system:

1. Generate the demo with your palette:
   ```bash
   npx sib ./assets/icons ./dist-demo --demo --colors ./src/styles/_palette.sass
   ```
2. Open the page in Chrome and run **Lighthouse (Accessibility)** — `axe-core` will automatically audit every single color token card and flag any mid-tone shades that fail the `4.5:1` AA contrast threshold for text or buttons.

### Running the Built-in Example Showcase Locally

1. The repository ships with curated example icon sets in `example/sets/` (`outline/`, `solid/`, `brands/`, `chart/`, `files/`, `misc/`, `user/`) built from open-source **MIT-licensed** icon collections (such as [Lucide](https://lucide.dev/icons/)), alongside a 27-shade pastel palette in `example/_palette.sass`.
2. Run the build script to generate the static showcase into `dist/`:
   ```bash
   npm run build
   ```
3. Serve the `dist` folder with any static server (e.g., `npx serve dist`) and open it in your browser.

## License

MIT © [Oksana Kudakaeva](https://github.com/okudakaeva)
