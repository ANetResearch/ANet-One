#!/usr/bin/env node
// Generates the application icons and installer artwork from the brand masters.
//
//   node scripts/anet-brand-assets.mjs [--root <tree>]
//
// Masters (added by the patch series): packages/ui/src/assets/brand/anet-smiley-dark.svg
// (the speech-bubble mark) and agent-network-logo.svg (the horizontal badge). Requires
// the `sharp` package (resolved from NODE_PATH or the current directory). The output
// replaces the files listed in OUTPUTS; their difference is kept in the patch series as
// a binary patch (docs/anet/fork/brand.rst).

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const rootArg = args.indexOf("--root");
const root = path.resolve(rootArg >= 0 ? args[rootArg + 1] : path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const require = createRequire(path.join(process.cwd(), "noop.js"));
const sharp = require("sharp");

const MARK = path.join(root, "packages/ui/src/assets/brand/anet-smiley-dark.svg");
const BADGE = path.join(root, "packages/ui/src/assets/brand/agent-network-logo.svg");

// Brand palette (docs/anet/fork/brand.rst).
const CANVAS = "#0A0B0D";
const LIGHT_CANVAS = "#F9FAFB";
const NEUTRAL = "#6F747A";

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const HICOLOR_SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
// ICNS element types with PNG payloads: [type, pixel size].
const ICNS_TYPES = [
  ["icp4", 16],
  ["icp5", 32],
  ["ic11", 32],
  ["ic12", 64],
  ["ic07", 128],
  ["ic13", 256],
  ["ic08", 256],
  ["ic14", 512],
  ["ic09", 512],
  ["ic10", 1024],
];

async function svgToPng(file, width) {
  // Rasterise well above the target size, then downsample for even antialiasing.
  const density = Math.max(72, Math.ceil((72 * width * 4) / svgWidth(file)));
  return sharp(file, { density }).resize({ width, kernel: "lanczos3" }).png().toBuffer();
}

function svgWidth(file) {
  const text = fs.readFileSync(file, "utf8");
  const viewBox = /viewBox="([^"]+)"/.exec(text)?.[1].trim().split(/[\s,]+/).map(Number);
  return viewBox?.[2] ?? 1000;
}

// The mark alone, centred on a transparent square with the given padding ratio.
async function bareMark(size, padding = 0.04) {
  const inner = Math.round(size * (1 - 2 * padding));
  const mark = await svgToPng(MARK, inner);
  const meta = await sharp(mark).metadata();
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: mark, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) }])
    .png()
    .toBuffer();
}

// The macOS application icon: a rounded plate on the 1024 grid (824 px, radius 185)
// in the canvas colour, the mark centred with a quarter of its width as clear space.
async function platedMark(size) {
  const scale = size / 1024;
  const plate = Math.round(824 * scale);
  const offset = Math.round(100 * scale);
  const radius = 185 * scale;
  const plateSvg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
      `<rect x="${offset}" y="${offset}" width="${plate}" height="${plate}" rx="${radius}" ry="${radius}" fill="${CANVAS}"/></svg>`,
  );
  const markWidth = Math.round(plate * 0.66);
  const mark = await svgToPng(MARK, markWidth);
  const meta = await sharp(mark).metadata();
  return sharp(plateSvg)
    .composite([{ input: mark, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) }])
    .png()
    .toBuffer();
}

async function resizePng(png, size) {
  return sharp(png).resize({ width: size, height: size, kernel: "lanczos3" }).png().toBuffer();
}

function ico(images) {
  // ICONDIR + ICONDIRENTRY[] + PNG payloads (PNG entries are valid from Windows Vista on).
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, at);
    header.writeUInt8(size >= 256 ? 0 : size, at + 1);
    header.writeUInt8(0, at + 2);
    header.writeUInt8(0, at + 3);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

function icns(elements) {
  const parts = elements.map(({ type, data }) => {
    const head = Buffer.alloc(8);
    head.write(type, 0, "ascii");
    head.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([head, data]);
  });
  const head = Buffer.alloc(8);
  head.write("icns", 0, "ascii");
  head.writeUInt32BE(8 + parts.reduce((n, p) => n + p.length, 0), 4);
  return Buffer.concat([head, ...parts]);
}

// Installer window background: light canvas, so that Finder's dark icon labels stay
// legible; the badge above, a neutral arrow between the two icon slots (130,220) and
// (410,220) of the 540x380 window.
async function dmgBackground(scale) {
  const width = 540 * scale;
  const height = 380 * scale;
  const badgeWidth = 200 * scale;
  const badge = await svgToPng(BADGE, badgeWidth);
  const meta = await sharp(badge).metadata();
  const s = scale;
  const arrow = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<rect width="100%" height="100%" fill="${LIGHT_CANVAS}"/>` +
      `<g fill="none" stroke="${NEUTRAL}" stroke-width="${2 * s}" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="M${215 * s} ${220 * s}H${325 * s}"/>` +
      `<path d="M${317 * s} ${212 * s}L${325 * s} ${220 * s}L${317 * s} ${228 * s}"/>` +
      `</g></svg>`,
  );
  return sharp(arrow)
    .composite([{ input: badge, left: Math.round((width - meta.width) / 2), top: Math.round(56 * s) }])
    .png()
    .toBuffer();
}

// Android adaptive icon (API 26 and later): the layers are vector drawables on a
// 108 dp canvas; the mark is drawn 48 dp tall in the middle, inside the 66 dp safe
// zone that every launcher mask keeps. The background is the canvas colour; the
// monochrome layer (themed icons) is the outline of the mark in one colour.
const ANDROID_RES = "packages/android/app/src/main/res";
const ANDROID_MARK_DP = 48;

// The master uses <path> and <g fill> with <rect rx> only; anything else stops the run.
function markShapes(svgText) {
  const shapes = [];
  const attrs = (text) => Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const body = svgText.replace(/<\?xml[^>]*>|<title>[^<]*<\/title>/g, "").replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, "");
  for (const m of body.matchAll(/<g([^>]*)>([\s\S]*?)<\/g>|<path([^>]*)\/>|<(\w+)/g)) {
    if (m[1] !== undefined) {
      const group = attrs(m[1]);
      for (const r of m[2].matchAll(/<rect([^>]*)\/>/g)) {
        const a = attrs(r[1]);
        const [x, y, w, h, rx] = ["x", "y", "width", "height", "rx"].map((k) => Number(a[k] ?? 0));
        const d = `M${x + rx},${y}h${w - 2 * rx}a${rx},${rx} 0 0 1 ${rx},${rx}v${h - 2 * rx}a${rx},${rx} 0 0 1 -${rx},${rx}h-${w - 2 * rx}a${rx},${rx} 0 0 1 -${rx},-${rx}v-${h - 2 * rx}a${rx},${rx} 0 0 1 ${rx},-${rx}z`;
        shapes.push({ d, fill: group.fill });
      }
      if (/<(?!rect)\w+/.test(m[2])) throw new Error("brand master: unexpected element inside <g>");
    } else if (m[3] !== undefined) {
      const a = attrs(m[3]);
      shapes.push({ d: a.d, fill: a.fill, stroke: a.stroke, width: a["stroke-width"], join: a["stroke-linejoin"], cap: a["stroke-linecap"] });
    } else {
      throw new Error(`brand master: unexpected element <${m[4]}>`);
    }
  }
  return shapes;
}

function androidVector(shapes, { background, mono } = {}) {
  const text = fs.readFileSync(MARK, "utf8");
  const [vx, vy, vw, vh] = /viewBox="([^"]+)"/.exec(text)[1].trim().split(/[\s,]+/).map(Number);
  const scale = ANDROID_MARK_DP / vh;
  const tx = (108 - vw * scale) / 2 - vx * scale;
  const ty = (108 - vh * scale) / 2 - vy * scale;
  const colour = (c) => (c && c !== "none" ? `#FF${c.replace("#", "").toUpperCase()}` : null);
  const lines = [
    '<?xml version="1.0" encoding="utf-8"?>',
    "<!-- Generated by scripts/anet-brand-assets.mjs from packages/ui/src/assets/brand/anet-smiley-dark.svg. -->",
    '<vector xmlns:android="http://schemas.android.com/apk/res/android"',
    '    android:width="108dp"',
    '    android:height="108dp"',
    '    android:viewportWidth="108"',
    '    android:viewportHeight="108">',
  ];
  if (background) {
    lines.push(`    <path android:fillColor="#FF${background.replace("#", "")}" android:pathData="M0,0h108v108h-108z" />`);
  } else {
    lines.push(`    <group android:scaleX="${scale.toFixed(6)}" android:scaleY="${scale.toFixed(6)}" android:translateX="${tx.toFixed(4)}" android:translateY="${ty.toFixed(4)}">`);
    for (const shape of shapes) {
      const fill = mono ? (shape.fill && shape.fill !== "none" && !shape.stroke ? "#FFFFFFFF" : null) : colour(shape.fill);
      const stroke = mono ? (shape.stroke ? "#FFFFFFFF" : null) : colour(shape.stroke);
      const a = [`android:pathData="${shape.d}"`];
      if (fill) a.push(`android:fillColor="${fill}"`);
      if (stroke) {
        a.push(`android:strokeColor="${stroke}"`, `android:strokeWidth="${shape.width}"`);
        if (shape.join) a.push(`android:strokeLineJoin="${shape.join}"`);
        if (shape.cap) a.push(`android:strokeLineCap="${shape.cap}"`);
      }
      lines.push(`        <path ${a.join(" ")} />`);
    }
    lines.push("    </group>");
  }
  lines.push("</vector>", "");
  return lines.join("\n");
}

// Launchers before API 26 use bitmaps: the mark on a rounded plate or a disc.
async function androidLegacyIcon(size, round) {
  const plate = size * 0.92;
  const offset = (size - plate) / 2;
  const shape = round
    ? `<circle cx="${size / 2}" cy="${size / 2}" r="${plate / 2}" fill="${CANVAS}"/>`
    : `<rect x="${offset}" y="${offset}" width="${plate}" height="${plate}" rx="${plate * 0.18}" fill="${CANVAS}"/>`;
  const plateSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${shape}</svg>`);
  const mark = await svgToPng(MARK, Math.round(plate * (round ? 0.6 : 0.66)));
  const meta = await sharp(mark).metadata();
  return sharp(plateSvg)
    .composite([{ input: mark, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) }])
    .webp({ lossless: true })
    .toBuffer();
}

async function main() {
  for (const master of [MARK, BADGE]) {
    if (!fs.existsSync(master)) throw new Error(`missing brand master ${path.relative(root, master)}`);
  }
  const out = new Map();
  const plated1024 = await platedMark(1024);
  const bare1024 = await bareMark(1024);
  const bare = new Map();
  for (const size of new Set([...ICO_SIZES, ...HICOLOR_SIZES, 16, 24, 32, 48, 128])) {
    bare.set(size, size === 1024 ? bare1024 : await bareMark(size, size <= 32 ? 0 : 0.04));
  }
  const plated = new Map();
  for (const [, size] of ICNS_TYPES) {
    if (!plated.has(size)) plated.set(size, size === 1024 ? plated1024 : await resizePng(plated1024, size));
  }
  const appIcns = icns(ICNS_TYPES.map(([type, size]) => ({ type, data: plated.get(size) })));
  const appIco = ico(ICO_SIZES.map((size) => ({ size, data: bare.get(size) })));

  out.set("packages/desktop/build/icon.png", plated1024);
  out.set("packages/desktop/build/icon.icns", appIcns);
  out.set("packages/desktop/build/icon.ico", appIco);
  out.set("packages/desktop/build/icon_windows.png", bare1024);
  out.set("packages/desktop/build/icon_installer.png", plated1024);
  out.set("packages/desktop/build/icon_installer.icns", appIcns);
  out.set("packages/desktop/build/icon_installer.ico", appIco);
  for (const size of HICOLOR_SIZES) {
    out.set(`packages/desktop/build/icons/${size}x${size}.png`, bare.get(size));
    out.set(`public/logo/icons/${size}x${size}.png`, bare.get(size));
  }
  out.set("public/logo/icons/icon.icns", appIcns);
  out.set("public/logo/icons/icon.ico", appIco);
  out.set("public/icon_512@2x.png", plated1024);
  out.set("packages/web/public/favicon.ico", appIco);
  for (const size of [16, 24, 32]) out.set(`packages/desktop/resources/chrome-extension/icons/action${size}.png`, bare.get(size));
  for (const size of [16, 32, 48, 128]) out.set(`packages/desktop/resources/chrome-extension/icons/icon${size}.png`, bare.get(size));
  // Android: adaptive icon layers and the bitmaps for older launchers.
  const markText = fs.readFileSync(MARK, "utf8");
  const shapes = markShapes(markText);
  out.set(`${ANDROID_RES}/drawable/ic_launcher_background.xml`, androidVector(shapes, { background: CANVAS }));
  out.set(`${ANDROID_RES}/drawable/ic_launcher_foreground.xml`, androidVector(shapes));
  out.set(`${ANDROID_RES}/drawable/ic_launcher_monochrome.xml`, androidVector(shapes.filter((shape) => shape.stroke !== "#000000"), { mono: true }));
  const adaptive = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">',
    '    <background android:drawable="@drawable/ic_launcher_background" />',
    '    <foreground android:drawable="@drawable/ic_launcher_foreground" />',
    '    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />',
    "</adaptive-icon>",
    "",
  ].join("\n");
  out.set(`${ANDROID_RES}/mipmap-anydpi-v26/ic_launcher.xml`, adaptive);
  out.set(`${ANDROID_RES}/mipmap-anydpi-v26/ic_launcher_round.xml`, adaptive);
  for (const [density, size] of [["mdpi", 48], ["hdpi", 72], ["xhdpi", 96], ["xxhdpi", 144], ["xxxhdpi", 192]]) {
    out.set(`${ANDROID_RES}/mipmap-${density}/ic_launcher.webp`, await androidLegacyIcon(size, false));
    out.set(`${ANDROID_RES}/mipmap-${density}/ic_launcher_round.webp`, await androidLegacyIcon(size, true));
  }
  out.set("packages/desktop/build/dmg_background.png", await dmgBackground(1));
  out.set("packages/desktop/build/dmg_background@2x.png", await dmgBackground(2));

  for (const [file, data] of out) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), data);
  }
  // The web page embeds a 32 px icon as a data URI.
  const favicon32 = `data:image/png;base64,${bare.get(32).toString("base64")}`;
  console.log(`wrote ${out.size} files`);
  console.log(`favicon data URI (32 px, ${favicon32.length} characters) for packages/web/index.html`);
  if (args.includes("--print-favicon")) console.log(favicon32);
}

await main();
