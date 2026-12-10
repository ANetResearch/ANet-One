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
