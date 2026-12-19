#!/usr/bin/env node
// Pure-Node SVG renderer for the five diagram archetypes in this package.
// It turns a JSON diagram spec (or a full question JSON with .diagram.spec) into a
// self-contained vector infographic for the course lessons.
//
// Usage:
//   node scripts/render-diagram.mjs <spec-or-question.json> [out.svg]
//   node scripts/render-diagram.mjs --example chart
// No dependencies. Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const IS_CLI = process.argv[1] && path.resolve(process.argv[1]) === __filename;

export const TOKENS = {
  bg: '#edeaf0',
  ink: '#27212c',
  inkSoft: '#4b4550',
  muted: '#796c84',
  accent: '#8d3f8d',
  accentSoft: '#975097',
  zone: '#e7e2eb',
  zoneBorder: '#bcb6c0',
  line: '#d5d1d7',
  line2: '#d2ced6',
  card: '#fffdfa',
  white: '#ffffff',
  lifeline: '#b6b2b9',
  grid: '#d5d1d7',
  rowAlt: '#f7f3f9',
  highlightCol: '#f4eef8',
  highlightHeader: '#8d3f8d',
};

export const TONES = {
  blue: { bg: '#eff6ff', fg: '#1d4ed8', bd: '#bfdbfe' },
  amber: { bg: '#fffbeb', fg: '#92400e', bd: '#fde68a' },
  green: { bg: '#ecfdf5', fg: '#047857', bd: '#a7f3d0' },
  red: { bg: '#fef2f2', fg: '#b91c1c', bd: '#fecaca' },
  purple: { bg: '#f5f3ff', fg: '#6d28d9', bd: '#ddd6fe' },
  pink: { bg: '#fdf2f8', fg: '#9d174d', bd: '#fbcfe8' },
  teal: { bg: '#f0fdfa', fg: '#0f766e', bd: '#99f6e4' },
  neutral: { bg: '#f1f5f9', fg: '#334155', bd: '#cbd5e1' },
};

const FONT_SANS = 'Inter, "Segoe UI", Arial, Helvetica, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cascadia Mono", Consolas, "Courier New", monospace';
const WIDTH = 1600;
const MARGIN = 72;
const FOOTER_H = 150;

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function r(n) { return Math.round(n * 100) / 100; }
function tone(name) { return TONES[name] || TONES.neutral; }

function textWidth(str, size, weight = 400, mono = false) {
  const factor = mono ? 0.605 : weight >= 800 ? 0.57 : weight >= 700 ? 0.555 : weight >= 600 ? 0.535 : 0.51;
  return String(str).length * size * factor;
}

function wrapText(text, maxWidth, size, weight = 400, mono = false) {
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (textWidth(test, size, weight, mono) <= maxWidth || !cur) cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function fitLines(text, maxWidth, size, weight, mono, maxLines) {
  const lines = wrapText(text, maxWidth, size, weight, mono);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && textWidth(last + '…', size, weight, mono) > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = last.replace(/[\s,.;:]+$/g, '') + '…';
  return kept;
}

function T(x, y, str, opts = {}) {
  const { size = 16, fill = TOKENS.ink, weight = 400, anchor = 'start', mono = false, italic = false, ls = 0, opacity = 1 } = opts;
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"`
    + (mono ? ` font-family='${FONT_MONO}'` : '')
    + (italic ? ' font-style="italic"' : '')
    + (ls ? ` letter-spacing="${ls}"` : '')
    + (opacity !== 1 ? ` opacity="${opacity}"` : '')
    + `>${esc(str)}</text>`;
}

function rect(x, y, w, h, opts = {}) {
  const { fill = 'none', stroke = 'none', sw = 1.5, rx = 0, dash = '', opacity = 1, filter = '' } = opts;
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"`
    + (dash ? ` stroke-dasharray="${dash}"` : '')
    + (opacity !== 1 ? ` opacity="${opacity}"` : '')
    + (filter ? ` filter="url(#${filter})"` : '')
    + '/>';
}

function circle(cx, cy, rad, opts = {}) {
  const { fill = TOKENS.accent, stroke = 'none', sw = 2, opacity = 1 } = opts;
  return `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${opacity !== 1 ? ` opacity="${opacity}"` : ''}/>`;
}

function line(x1, y1, x2, y2, opts = {}) {
  const { stroke = TOKENS.ink, sw = 2, dash = '', markerEnd = '', markerStart = '', opacity = 1, cap = 'round' } = opts;
  return `<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="${cap}"`
    + (dash ? ` stroke-dasharray="${dash}"` : '')
    + (markerEnd ? ` marker-end="url(#${markerEnd})"` : '')
    + (markerStart ? ` marker-start="url(#${markerStart})"` : '')
    + (opacity !== 1 ? ` opacity="${opacity}"` : '')
    + '/>';
}

function pathEl(d, opts = {}) {
  const { fill = 'none', stroke = TOKENS.ink, sw = 2, dash = '', markerEnd = '', opacity = 1, join = 'round', cap = 'round' } = opts;
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="${join}" stroke-linecap="${cap}"`
    + (dash ? ` stroke-dasharray="${dash}"` : '')
    + (markerEnd ? ` marker-end="url(#${markerEnd})"` : '')
    + (opacity !== 1 ? ` opacity="${opacity}"` : '')
    + '/>';
}

function defs() {
  const marker = (id, fill) => `<marker id="${id}" viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${fill}"/></marker>`;
  return `<defs>
    <filter id="cardShadow" x="-8%" y="-8%" width="118%" height="126%"><feDropShadow dx="0" dy="2" stdDeviation="2.4" flood-color="#27212c" flood-opacity="0.07"/></filter>
    <filter id="floatShadow" x="-12%" y="-12%" width="126%" height="132%"><feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#27212c" flood-opacity="0.09"/></filter>
    ${marker('arrow-ink', TOKENS.ink)}
    ${marker('arrow-accent', TOKENS.accent)}
    ${marker('arrow-muted', TOKENS.muted)}
  </defs>`;
}

// Tiny line icons drawn in a 28x28 box placed at (x,y) with a tone tile.
function iconTile(x, y, name, toneName = 'blue', size = 36) {
  const t = tone(toneName);
  const stroke = t.fg;
  const s = size / 36;
  const g = (inner) => `<g transform="translate(${r(x)},${r(y)}) scale(${r(s)})" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
  const tile = rect(x, y, size, size, { fill: t.bg, stroke: t.bd, sw: 1.2, rx: 9 });
  const icons = {
    db: '<ellipse cx="18" cy="10" rx="9" ry="3.5"/><path d="M9 10v8c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5v-8"/><path d="M9 18v8c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5v-8"/>',
    server: '<rect x="7" y="6" width="22" height="9" rx="2"/><rect x="7" y="19" width="22" height="9" rx="2"/><path d="M11 10.5h.01M11 23.5h.01M15 10.5h2M15 23.5h2"/>',
    cache: '<path d="M18 5l11 6-11 6L7 11z"/><path d="M7 17l11 6 11-6"/><path d="M7 23l11 6 11-6"/>',
    queue: '<rect x="5" y="8" width="8" height="8" rx="2"/><rect x="14" y="8" width="8" height="8" rx="2"/><rect x="23" y="8" width="8" height="8" rx="2"/><path d="M9 23h18M21 19l6 4-6 4"/>',
    user: '<circle cx="18" cy="11" r="5"/><path d="M8 29c0-5 4.5-8 10-8s10 3 10 8"/>',
    globe: '<circle cx="18" cy="18" r="12"/><path d="M6 18h24M18 6c3.2 3.2 5 7.4 5 12s-1.8 8.8-5 12c-3.2-3.2-5-7.4-5-12s1.8-8.8 5-12z"/>',
    lock: '<rect x="9" y="16" width="18" height="13" rx="2.5"/><path d="M13 16v-4a5 5 0 0110 0v4M18 22v3"/>',
    cloud: '<path d="M11 26a6 6 0 01-.5-11.9A8.5 8.5 0 0127 13a6.5 6.5 0 01.2 13z"/>',
    gear: '<circle cx="18" cy="18" r="4.5"/><path d="M18 5v4M18 27v4M5 18h4M27 18h4M8.8 8.8l2.8 2.8M24.4 24.4l2.8 2.8M27.2 8.8l-2.8 2.8M11.6 24.4l-2.8 2.8"/>',
    chart: '<path d="M7 28V7M7 28h22M12 22l6-7 5 4 7-9"/>',
    shield: '<path d="M18 5l11 4v8c0 6.5-4.5 11.5-11 14-6.5-2.5-11-7.5-11-14V9z"/><path d="M13 18l3.5 3.5L23 14"/>',
    file: '<path d="M10 5h11l6 6v20H10z"/><path d="M21 5v7h6M14 17h8M14 22h8"/>',
    bolt: '<path d="M20 4L8 20h9l-2 12 13-17h-9z"/>',
    search: '<circle cx="16" cy="16" r="8"/><path d="M22 22l8 8"/>',
    clock: '<circle cx="18" cy="18" r="12"/><path d="M18 11v7l5 3"/>',
    bell: '<path d="M10 25h16c-2-2-3-4-3-8a5 5 0 00-10 0c0 4-1 6-3 8z"/><path d="M16 29h4M18 8v-2"/>',
    route: '<circle cx="9" cy="9" r="3"/><circle cx="27" cy="27" r="3"/><path d="M12 9h8a5 5 0 010 10h-4a5 5 0 000 10h8"/>',
    wallet: '<rect x="5" y="9" width="26" height="20" rx="3"/><path d="M5 15h26M23 21h4"/><path d="M9 9V7a2 2 0 012-2h12"/>',
    check: '<circle cx="18" cy="18" r="12"/><path d="M12 18l4 4 8-9"/>',
  };
  return tile + g(icons[name] || icons.server);
}

function chipLayout(chips, maxWidth, chipH = 27, gapX = 7, gapY = 7, size = 13.5) {
  const rows = [];
  let row = [];
  let x = 0;
  for (const raw of chips || []) {
    const c = typeof raw === 'string' ? { text: raw, tone: 'neutral' } : raw;
    const w = Math.max(42, textWidth(c.text, size, 600) + 22);
    if (row.length && x + w > maxWidth) { rows.push({ items: row, width: x - gapX }); row = []; x = 0; }
    row.push({ ...c, w, x });
    x += w + gapX;
  }
  if (row.length) rows.push({ items: row, width: x - gapX });
  return rows.map((rw) => ({ ...rw, h: chipH }));
}

function drawChipRow(x, y, row, size = 13.5, chipH = 27) {
  let out = '';
  for (const c of row.items) {
    const t = tone(c.tone);
    out += rect(x + c.x, y, c.w, chipH, { fill: t.bg, stroke: t.bd, sw: 1.1, rx: 8 });
    out += T(x + c.x + 11, y + chipH / 2 + 4.8, c.text, { size, weight: 600, fill: t.fg });
  }
  return out;
}

function header(spec) {
  const kicker = String(spec.kicker || 'SYSTEM DESIGN · Q000 · CHAPTER').toUpperCase();
  const headline = String(spec.headline || 'One-sentence claim headline goes here');
  const lines = fitLines(headline, WIDTH - MARGIN * 2, 40, 800, false, 3);
  let out = T(MARGIN, 62, kicker, { size: 16.5, weight: 700, fill: TOKENS.muted, mono: true, ls: 2.1 });
  const lineH = 48;
  lines.forEach((ln, i) => { out += T(MARGIN, 124 + i * lineH, ln, { size: 40, weight: 800, fill: TOKENS.ink, ls: -0.9 }); });
  const contentTop = 124 + (lines.length - 1) * lineH + 58;
  return { out, contentTop, lines };
}

function footer(spec, H) {
  const takeaway = String(spec.takeaway || 'One-line takeaway that names the trade-off.');
  const brand = String(spec.brand || 'SYSTEM DESIGN CURRICULUM').toUpperCase();
  const lines = fitLines(takeaway, WIDTH - MARGIN * 2 - 28, 22, 500, false, 2);
  let out = '';
  const top = H - 132;
  const barH = lines.length > 1 ? 58 : 36;
  out += rect(MARGIN, top, 5, barH, { fill: TOKENS.accent, rx: 2.5 });
  lines.forEach((ln, i) => {
    out += T(MARGIN + 26, top + 23 + i * 25, ln, { size: 22, weight: 500, fill: TOKENS.ink, italic: true });
  });
  const hairY = H - 52;
  out += line(MARGIN, hairY, WIDTH - MARGIN, hairY, { stroke: TOKENS.line, sw: 1.5, cap: 'butt' });
  const brandY = H - 20;
  out += rect(MARGIN, brandY - 12, 11, 11, { fill: TOKENS.accent, rx: 1.5 });
  out += T(MARGIN + 20, brandY, brand, { size: 14, weight: 700, fill: TOKENS.ink, mono: true, ls: 2.0 });
  return out;
}

function svgWrap(spec, H, body, extraDefs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${r(H)}" width="${WIDTH}" height="${r(H)}" role="img" aria-label="${esc(spec.alt || spec.headline || 'System design diagram')}">
  <title>${esc(spec.headline || 'System design diagram')}</title>
  ${defs()}
  ${extraDefs}
  <rect x="0" y="0" width="${WIDTH}" height="${r(H)}" rx="18" fill="${TOKENS.bg}"/>
  <g font-family='${FONT_SANS}'>
    ${body}
  </g>
</svg>
`;
}

// ---------------------------------------------------------------------------
// 1. CHART
// ---------------------------------------------------------------------------
function renderChart(spec) {
  const c = spec.chart || {};
  const H = spec.height || 930;
  const hd = header(spec);
  let out = hd.out;
  const footerTop = H - FOOTER_H;
  const notes = c.notes || c.notes === null ? (c.notes || []) : [];
  const notesW = 356;
  const plotX = 132;
  const plotRight = notes.length ? WIDTH - MARGIN - notesW - 30 : WIDTH - MARGIN;
  const plotY = hd.contentTop + 36;
  const plotBottom = footerTop - 76;
  const plotW = plotRight - plotX;
  const plotH = plotBottom - plotY;
  const xMin = c.xMin ?? 0;
  const xMax = c.xMax ?? Math.max(...c.series.flatMap((s) => s.points.map((p) => p[0])));
  const yMin = c.yMin ?? 0;
  const yMax = c.yMax ?? 100;
  const sx = (x) => plotX + ((x - xMin) / (xMax - xMin)) * plotW;
  const sy = (y) => plotY + plotH - ((y - yMin) / (yMax - yMin)) * plotH;

  // horizontal grid + y ticks
  for (const t of (c.yTicks || [])) {
    const y = sy(t.value);
    out += line(plotX, y, plotRight, y, { stroke: TOKENS.grid, sw: 1.3, cap: 'butt' });
    out += T(plotX - 14, y + 5.5, t.label ?? String(t.value), { size: 15, weight: 600, fill: TOKENS.muted, anchor: 'end' });
  }
  // x ticks
  for (const t of (c.xTicks || [])) {
    const x = sx(t.value);
    out += line(x, plotBottom, x, plotBottom + 7, { stroke: TOKENS.ink, sw: 2 });
    out += T(x, plotBottom + 30, t.label ?? String(t.value), { size: 15, weight: 600, fill: TOKENS.muted, anchor: 'middle' });
  }
  // axes
  out += line(plotX, plotY - 6, plotX, plotBottom, { stroke: TOKENS.ink, sw: 2.2, cap: 'butt' });
  out += line(plotX, plotBottom, plotRight + 4, plotBottom, { stroke: TOKENS.ink, sw: 2.2, cap: 'butt' });
  if (c.yLabel) out += T(plotX - 6, plotY - 16, c.yLabel, { size: 15.5, weight: 700, fill: TOKENS.ink });
  if (c.xLabel) out += T(plotX + plotW / 2, plotBottom + 58, c.xLabel, { size: 16, weight: 700, fill: TOKENS.ink, anchor: 'middle' });

  // threshold
  if (c.threshold) {
    const y = sy(c.threshold.y);
    out += line(plotX, y, plotRight, y, { stroke: TOKENS.accent, sw: 2, dash: '9 1', opacity: 0.8, cap: 'butt' });
    if (c.threshold.label) {
      const lx = c.threshold.labelX != null ? sx(c.threshold.labelX) : plotRight - 8;
      const anchor = c.threshold.labelX != null ? 'start' : 'end';
      out += T(lx, y - 10, c.threshold.label, { size: 14.5, weight: 700, fill: TOKENS.accent, anchor });
    }
  }

  // series
  for (const s of (c.series || [])) {
    const pts = s.points.map(([x, y]) => [sx(x), sy(y)]).sort((a, b) => a[0] - b[0]);
    if (!pts.length) continue;
    const col = s.color === 'ink' ? TOKENS.ink : s.color === 'muted' ? TOKENS.muted : TOKENS.accent;
    if (s.fillUnder) {
      const d = `M ${r(pts[0][0])} ${r(pts[0][1])} ` + pts.slice(1).map((p) => `L ${r(p[0])} ${r(p[1])}`).join(' ') + ` L ${r(pts[pts.length - 1][0])} ${r(plotBottom)} L ${r(pts[0][0])} ${r(plotBottom)} Z`;
      out += `<path d="${d}" fill="${col}" opacity="0.075"/>`;
    }
    const d = `M ${pts.map((p) => `${r(p[0])} ${r(p[1])}`).join(' L ')}`;
    out += pathEl(d, { stroke: col, sw: s.width || 4.2, dash: s.dashed ? '10 8' : '' });
  }

  // formula badge
  if (c.formula) {
    const fw = textWidth(c.formula, 17, 700, true) + 34;
    const fx = c.formulaPosition === 'top-right' ? plotRight - fw - 16 : plotX + 18;
    const fy = plotY + 16;
    out += rect(fx, fy, fw, 42, { fill: TOKENS.card, stroke: TOKENS.line2, sw: 1.3, rx: 11, filter: 'cardShadow' });
    out += T(fx + 17, fy + 26.5, c.formula, { size: 17, weight: 700, fill: TOKENS.accent, mono: true });
  }

  // markers
  for (const m of (c.markers || [])) {
    const px = sx(m.x), py = sy(m.y);
    const t = tone(m.tone || 'neutral');
    const label = String(m.label || '');
    const sub = m.sub ? String(m.sub) : '';
    const lw = textWidth(label, 17, 700);
    const sw2 = sub ? textWidth(sub, 14, 500) : 0;
    const boxW = Math.max(lw, sw2) + 36;
    const boxH = sub ? 64 : 46;
    let boxX, boxY;
    const pos = m.pos || 'above';
    if (pos === 'left') { boxX = px - 18 - boxW; boxY = py - boxH / 2; }
    else if (pos === 'right') { boxX = px + 18; boxY = py - boxH / 2; }
    else if (pos === 'below') { boxX = px + 16; if (boxX + boxW > plotRight - 8) boxX = px - 16 - boxW; boxY = py + 16; }
    else { boxX = px + 16; if (boxX + boxW > plotRight - 8) boxX = px - 16 - boxW; boxY = py - boxH - 16; }
    boxX = clamp(boxX, plotX + 8, plotRight - boxW - 8);
    boxY = clamp(boxY, plotY + 8, plotBottom - boxH - 8);
    if (m.offsetX) boxX += m.offsetX;
    if (m.offsetY) boxY += m.offsetY;
    out += line(px, py, clamp(px, boxX, boxX + boxW), clamp(py, boxY, boxY + boxH), { stroke: TOKENS.zoneBorder, sw: 1.2 });
    out += circle(px, py, 7.5, { fill: m.tone === 'amber' ? '#d97706' : TOKENS.accent, stroke: TOKENS.white, sw: 2.5 });
    const fill = m.tone ? t.bg : TOKENS.card;
    const border = m.tone ? t.bd : TOKENS.line2;
    out += rect(boxX, boxY, boxW, boxH, { fill, stroke: border, sw: 1.3, rx: 12, filter: 'cardShadow' });
    out += rect(boxX, boxY + 10, 4, boxH - 20, { fill: m.tone === 'amber' ? '#d97706' : TOKENS.accent, rx: 2 });
    out += T(boxX + 17, boxY + (sub ? 27 : 29), label, { size: 17, weight: 700, fill: TOKENS.ink });
    if (sub) out += T(boxX + 17, boxY + 48, sub, { size: 14, weight: 500, fill: TOKENS.muted });
  }

  // side notes
  if (notes.length) {
    const nx = WIDTH - MARGIN - notesW;
    let ny = hd.contentTop + 4;
    for (const n of notes) {
      const t = tone(n.tone || 'neutral');
      const pad = 20;
      const titleLines = wrapText(n.title || 'NOTE', notesW - pad * 2, 14.5, 700, true);
      const bodyLines = [];
      if (n.text) bodyLines.push(...wrapText(n.text, notesW - pad * 2, 15.5, 400).map((x) => ({ bullet: false, text: x })));
      for (const it of (n.items || [])) {
        const wrapped = wrapText(it, notesW - pad * 2 - 16, 15.5, 400);
        wrapped.forEach((ln, i) => bodyLines.push({ bullet: i === 0, text: ln }));
      }
      const h = pad + titleLines.length * 22 + 8 + bodyLines.length * 22.5 + pad - 6;
      out += rect(nx, ny, notesW, h, { fill: TOKENS.card, stroke: TOKENS.line2, sw: 1.4, rx: 17, filter: 'cardShadow' });
      for (let i = 0; i < titleLines.length; i++) out += T(nx + pad, ny + pad + 12 + i * 22, titleLines[i], { size: 14.5, weight: 700, fill: TOKENS.accent, mono: true, ls: 1.4 });
      let by = ny + pad + titleLines.length * 22 + 8;
      for (const bl of bodyLines) {
        if (bl.bullet) out += circle(nx + pad + 4.5, by + 11, 3, { fill: t.fg === '#334155' ? TOKENS.accent : t.fg });
        out += T(nx + pad + (bl.bullet ? 17 : 0), by + 16, bl.text, { size: 15.5, weight: 400, fill: TOKENS.inkSoft });
        by += 22.5;
      }
      ny += h + 18;
    }
  }

  out += footer(spec, H);
  return svgWrap(spec, H, out);
}

// ---------------------------------------------------------------------------
// 2. ARCHITECTURE (zones + cards + labelled flows)
// ---------------------------------------------------------------------------
function layoutCard(card, cardW) {
  const pad = 20;
  const icon = card.icon ? 34 : 0;
  const titleXOff = icon ? 46 : 0;
  const titleLines = fitLines(card.title || '', cardW - pad * 2 - titleXOff, 20.5, 700, false, 2);
  const top = 18;
  const titleBlockH = Math.max(icon, titleLines.length * 26);
  const subLines = card.subtitle ? fitLines(card.subtitle, cardW - pad * 2, 15.2, 400, false, 3) : [];
  const chipRows = chipLayout(card.chips || [], cardW - pad * 2);
  let req = top + titleBlockH + (subLines.length ? 11 : 0) + subLines.length * 21.5 + (chipRows.length ? 12 : 0) + chipRows.length * 27 + Math.max(0, chipRows.length - 1) * 7 + 18;
  return { pad, icon, titleXOff, titleLines, top, titleBlockH, subLines, chipRows, req };
}

function drawArchCard(card, lc, x, y, w, h) {
  let out = rect(x, y, w, h, { fill: TOKENS.card, stroke: TOKENS.line2, sw: 1.4, rx: 18, filter: 'cardShadow' });
  const { pad, icon, titleXOff, titleLines, top } = lc;
  if (icon && card.icon) {
    out += iconTile(x + pad, y + top, card.icon, card.iconTone || 'blue', 34);
  }
  const titleBase = y + top + (icon ? 24 : 21);
  titleLines.forEach((ln, i) => {
    out += T(x + pad + titleXOff, titleBase + i * 26, ln, { size: 20.5, weight: 700, fill: TOKENS.ink });
  });
  let cur = y + top + lc.titleBlockH;
  if (lc.subLines.length) {
    cur += 11;
    lc.subLines.forEach((ln, i) => out += T(x + pad, cur + 16 + i * 21.5, ln, { size: 15.2, weight: 400, fill: TOKENS.muted }));
    cur += lc.subLines.length * 21.5;
  }
  let cy = cur + 12;
  for (const row of lc.chipRows) {
    out += drawChipRow(x + pad, cy, row);
    cy += 27 + 7;
  }
  return out;
}

function renderArchitecture(spec) {
  const zones = spec.zones || [];
  if (zones.length < 2 || zones.length > 4) throw new Error('architecture spec needs 2-4 zones');
  const hd = header(spec);
  const maxCards = Math.max(...zones.map((z) => (z.cards || []).length));
  const nCols = zones.length;
  const gap = nCols === 2 ? 128 : nCols === 3 ? 96 : 64;
  const colW = (WIDTH - MARGIN * 2 - gap * (nCols - 1)) / nCols;
  const allLayouts = zones.flatMap((z) => (z.cards || []).map((c) => layoutCard(c, colW - 44)));
  let cardH = Math.ceil(Math.max(...allLayouts.map((l) => l.req), 132));
  if (maxCards <= 2) cardH += 26;
  const cardGap = 16;
  const zonePadTop = 58;
  const zonePadBottom = 24;
  const zoneH = zonePadTop + maxCards * cardH + (maxCards - 1) * cardGap + zonePadBottom;
  const zoneY = hd.contentTop;
  const H = spec.height || Math.ceil(zoneY + zoneH + 42 + FOOTER_H);
  let out = hd.out;

  const zoneRects = [];
  zones.forEach((z, zi) => {
    const x = MARGIN + zi * (colW + gap);
    zoneRects.push({ x, y: zoneY, w: colW, h: zoneH });
    out += rect(x, zoneY, colW, zoneH, { fill: TOKENS.zone, stroke: TOKENS.zoneBorder, sw: 1.6, rx: 22, dash: '7 7' });
    const label = String(z.label || `ZONE ${zi + 1}`).toUpperCase();
    const lw = textWidth(label, 14.5, 700, true) + 30;
    out += rect(x + 22, zoneY - 15, lw, 30, { fill: TOKENS.bg, stroke: TOKENS.zoneBorder, sw: 1.4, rx: 9 });
    out += T(x + 22 + lw / 2, zoneY + 5, label, { size: 14.5, weight: 700, fill: TOKENS.ink, mono: true, anchor: 'middle', ls: 1.5 });
    const cards = z.cards || [];
    cards.forEach((c, ci) => {
      const lc = layoutCard(c, colW - 44);
      const cx = x + 22;
      const cy = zoneY + zonePadTop + ci * (cardH + cardGap);
      out += drawArchCard(c, lc, cx, cy, colW - 44, cardH);
    });
  });

  // flows between zones
  const flows = spec.flows || [];
  const byGap = new Map();
  for (const f of flows) {
    const a = Math.min(f.from, f.to), b = Math.max(f.from, f.to);
    const key = `${a}-${b}`;
    if (!byGap.has(key)) byGap.set(key, []);
    byGap.get(key).push(f);
  }
  for (const [key, list] of byGap) {
    const [a, b] = key.split('-').map(Number);
    if (b !== a + 1) throw new Error('architecture flows must connect adjacent zones');
    const left = zoneRects[a], right = zoneRects[b];
    const x1 = left.x + left.w + 14;
    const x2 = right.x - 14;
    const spacing = 78;
    const midY = zoneY + zoneH / 2;
    const startY = midY - ((list.length - 1) * spacing) / 2;
    list.forEach((f, i) => {
      const y = startY + i * spacing;
      const both = f.bidir || f.direction === 'both';
      const reverse = f.direction === 'reverse';
      if (both) {
        out += line(x1, y - 5, x2, y - 5, { stroke: TOKENS.accent, sw: 2.8, markerEnd: 'arrow-accent' });
        out += line(x2, y + 5, x1, y + 5, { stroke: TOKENS.accent, sw: 2.8, markerEnd: 'arrow-accent' });
      } else if (reverse) {
        out += line(x2, y, x1, y, { stroke: TOKENS.accent, sw: 2.8, markerEnd: 'arrow-accent', dash: f.dashed ? '7 6' : '' });
      } else {
        out += line(x1, y, x2, y, { stroke: TOKENS.accent, sw: 2.8, markerEnd: 'arrow-accent', dash: f.dashed ? '7 6' : '' });
      }
      const label = String(f.label || '');
      const maxW = gap + 24;
      const lines = fitLines(label, maxW, 14.5, 700, false, 2);
      lines.forEach((ln, li) => {
        const base = y + (both ? -10 : -11) - (lines.length - 1 - li) * 18;
        out += T((x1 + x2) / 2, base, ln, { size: 14.5, weight: 700, fill: TOKENS.accent, anchor: 'middle' });
      });
    });
  }
  out += footer(spec, H);
  return svgWrap(spec, H, out);
}

// ---------------------------------------------------------------------------
// 3. SEQUENCE
// ---------------------------------------------------------------------------
function renderSequence(spec) {
  const seq = spec.sequence || {};
  const participants = seq.participants || [];
  const steps = seq.steps || [];
  if (participants.length < 2 || participants.length > 6) throw new Error('sequence spec needs 2-6 participants');
  const hd = header(spec);
  const x0 = 128, x1 = WIDTH - 128;
  const stepH = seq.stepHeight || 88;
  const xs = participants.map((_, i) => x0 + (i * (x1 - x0)) / (participants.length - 1));
  const headerY = hd.contentTop;
  const headerH = 62;
  const firstY = headerY + headerH + 64;
  const lastY = firstY + Math.max(0, steps.length - 1) * stepH;
  const lifeBottom = lastY + 36;
  const H = spec.height || Math.ceil(lifeBottom + 42 + FOOTER_H);
  let out = hd.out;
  const boxW = Math.min(242, Math.min(...xs.slice(1).map((x, i) => x - xs[i])) - 28);

  // lifelines
  participants.forEach((_, i) => {
    out += line(xs[i], headerY + headerH + 6, xs[i], lifeBottom, { stroke: TOKENS.lifeline, sw: 1.7, dash: '4 7', cap: 'butt' });
  });
  // participant boxes
  participants.forEach((name, i) => {
    out += rect(xs[i] - boxW / 2, headerY, boxW, headerH, { fill: TOKENS.card, stroke: TOKENS.line2, sw: 1.5, rx: 16, filter: 'cardShadow' });
    const lines = fitLines(name, boxW - 24, 20, 700, false, 2);
    if (lines.length === 1) out += T(xs[i], headerY + 39, lines[0], { size: 20, weight: 700, fill: TOKENS.ink, anchor: 'middle' });
    else {
      out += T(xs[i], headerY + 27, lines[0], { size: 17.5, weight: 700, fill: TOKENS.ink, anchor: 'middle' });
      out += T(xs[i], headerY + 47, lines[1], { size: 17.5, weight: 700, fill: TOKENS.ink, anchor: 'middle' });
    }
  });

  steps.forEach((st, i) => {
    const y = firstY + i * stepH;
    const from = clamp(st.from, 0, participants.length - 1);
    const to = clamp(st.to, 0, participants.length - 1);
    const ax = xs[from], bx = xs[to];
    const kind = st.kind || 'sync';
    const dashed = kind === 'return' || kind === 'async' || kind === 'timeout';
    const col = (kind === 'async' || kind === 'timeout') ? TOKENS.accent : TOKENS.ink;
    const marker = (kind === 'async' || kind === 'timeout') ? 'arrow-accent' : 'arrow-ink';
    // number badge
    out += circle(56, y - 4, 14, { fill: TOKENS.ink });
    out += T(56, y + 0.5, String(st.num ?? i + 1), { size: 13, weight: 700, fill: TOKENS.white, mono: true, anchor: 'middle' });
    if (from === to) {
      // self-call loop
      const d = `M ${r(ax + 6)} ${r(y)} C ${r(ax + 64)} ${r(y)} ${r(ax + 64)} ${r(y + 34)} ${r(ax + 6)} ${r(y + 28)}`;
      out += pathEl(d, { stroke: col, sw: 2.4, dash: dashed ? '7 6' : '', markerEnd: marker });
      const lines = fitLines(st.label || '', 380, 16.5, 600, false, 2);
      lines.forEach((ln, li) => out += T(ax + 78, y - 12 + li * 20 + (lines.length > 1 ? -12 : 0), ln, { size: 16.5, weight: 600, fill: col }));
      return;
    }
    const dir = bx > ax ? 1 : -1;
    const sx1 = ax + dir * 4;
    const ex1 = bx - dir * 8;
    out += line(sx1, y, ex1, y, { stroke: col, sw: kind === 'return' ? 2.2 : 2.6, dash: dashed ? '8 6' : '', markerEnd: marker });
    const label = String(st.label || '');
    const span = Math.abs(bx - ax);
    const maxW = Math.max(150, Math.min(span - 18, 480));
    const lines = fitLines(label, maxW, 17, 600, false, 2);
    const mid = (ax + bx) / 2;
    lines.forEach((ln, li) => {
      const base = y - 13 - (lines.length - 1 - li) * 20;
      out += T(mid, base, ln, { size: 17, weight: 600, fill: col, anchor: 'middle' });
    });
    if (st.note) {
      out += T(mid, y + 22, st.note, { size: 13.5, weight: 500, fill: TOKENS.muted, anchor: 'middle', italic: true });
    }
  });

  out += footer(spec, H);
  return svgWrap(spec, H, out);
}

// ---------------------------------------------------------------------------
// 4. FLOW
// ---------------------------------------------------------------------------
function layoutFlowStep(step, w) {
  const pad = 20;
  const titleLines = fitLines(step.title || '', w - pad * 2, 20.5, 700, false, 3);
  const subLines = step.subtitle ? fitLines(step.subtitle, w - pad * 2, 15.2, 400, false, 6) : [];
  const chipRows = chipLayout(step.chips || [], w - pad * 2, 26, 6, 6, 13);
  const req = 20 + 30 + 14 + titleLines.length * 26 + (subLines.length ? 10 : 0) + subLines.length * 21 + (chipRows.length ? 12 : 0) + chipRows.length * 26 + Math.max(0, chipRows.length - 1) * 6 + 20;
  return { pad, titleLines, subLines, chipRows, req };
}

function renderFlow(spec) {
  const flow = spec.flow || {};
  const steps = flow.steps || [];
  if (steps.length < 2 || steps.length > 6) throw new Error('flow spec needs 2-6 steps');
  const hd = header(spec);
  const n = steps.length;
  const gap = n <= 4 ? 54 : 38;
  const cardW = (WIDTH - MARGIN * 2 - gap * (n - 1)) / n;
  const layouts = steps.map((s) => layoutFlowStep(s, cardW));
  const cardH = Math.ceil(Math.max(...layouts.map((l) => l.req), 250));
  const notes = flow.bottomNotes || [];
  let notesH = 0;
  if (notes.length) {
    const nw = (WIDTH - MARGIN * 2 - 20 * (notes.length - 1)) / notes.length;
    let maxReq = 0;
    for (const note of notes) {
      const tl = fitLines(note.title || '', nw - 40, 16.5, 700, false, 2);
      const bl = fitLines(note.text || '', nw - 40, 15, 400, false, 5);
      maxReq = Math.max(maxReq, 18 + tl.length * 22 + 8 + bl.length * 21 + 18);
    }
    notesH = Math.ceil(maxReq);
  }
  const stepsY = hd.contentTop;
  const notesY = stepsY + cardH + 34;
  const H = spec.height || Math.ceil((notes.length ? notesY + notesH : stepsY + cardH) + 44 + FOOTER_H);
  let out = hd.out;

  steps.forEach((step, i) => {
    const x = MARGIN + i * (cardW + gap);
    const t = tone(step.tone || (i === n - 1 ? 'purple' : 'blue'));
    const lc = layouts[i];
    out += rect(x, stepsY, cardW, cardH, { fill: TOKENS.card, stroke: TOKENS.line2, sw: 1.4, rx: 20, filter: 'cardShadow' });
    // badge
    out += rect(x + 20, stepsY + 20, 32, 32, { fill: t.bg, stroke: t.bd, sw: 1.2, rx: 10 });
    out += T(x + 36, stepsY + 41.5, String(step.step ?? i + 1), { size: 15, weight: 700, fill: t.fg, mono: true, anchor: 'middle' });
    const eyebrow = String(step.kicker || '').toUpperCase();
    if (eyebrow) out += T(x + 62, stepsY + 40.5, eyebrow, { size: 12.5, weight: 700, fill: TOKENS.muted, mono: true, ls: 1.2 });
    let y = stepsY + 20 + 30 + 14;
    lc.titleLines.forEach((ln, li) => out += T(x + 20, y + 21 + li * 26, ln, { size: 20.5, weight: 700, fill: TOKENS.ink }));
    y += lc.titleLines.length * 26;
    if (lc.subLines.length) {
      y += 10;
      lc.subLines.forEach((ln, li) => out += T(x + 20, y + 16 + li * 21, ln, { size: 15.2, weight: 400, fill: TOKENS.muted }));
      y += lc.subLines.length * 21;
    }
    y += 12;
    for (const row of lc.chipRows) {
      out += drawChipRow(x + 20, y, row, 13, 26);
      y += 32;
    }
    if (i < n - 1) {
      const ax = x + cardW + 8, bx = x + cardW + gap - 8;
      const my = stepsY + cardH / 2;
      out += line(ax, my, bx, my, { stroke: TOKENS.accent, sw: 2.8, markerEnd: 'arrow-accent' });
    }
  });

  if (notes.length) {
    const nw = (WIDTH - MARGIN * 2 - 20 * (notes.length - 1)) / notes.length;
    notes.forEach((note, i) => {
      const x = MARGIN + i * (nw + 20);
      const t = tone(note.tone || 'neutral');
      out += rect(x, notesY, nw, notesH, { fill: note.tone ? t.bg : TOKENS.card, stroke: note.tone ? t.bd : TOKENS.line2, sw: 1.3, rx: 16 });
      const tl = fitLines(note.title || '', nw - 40, 16.5, 700, false, 2);
      const bl = fitLines(note.text || '', nw - 40, 15, 400, false, 5);
      let yy = notesY + 18;
      tl.forEach((ln) => { out += T(x + 20, yy + 16, ln, { size: 16.5, weight: 700, fill: note.tone ? t.fg : TOKENS.ink }); yy += 22; });
      yy += 8;
      bl.forEach((ln) => { out += T(x + 20, yy + 14, ln, { size: 15, weight: 400, fill: TOKENS.inkSoft }); yy += 21; });
    });
  }
  out += footer(spec, H);
  return svgWrap(spec, H, out);
}

// ---------------------------------------------------------------------------
// 5. TABLE
// ---------------------------------------------------------------------------
function renderTable(spec) {
  const tb = spec.table || {};
  const columns = tb.columns || [];
  const rows = tb.rows || [];
  if (columns.length < 2) throw new Error('table spec needs 2+ columns');
  const hd = header(spec);
  const contentW = WIDTH - MARGIN * 2;
  const weights = tb.colWeights && tb.colWeights.length === columns.length ? tb.colWeights : columns.map((_, i) => (i === 0 ? 1.15 : 1));
  const sumW = weights.reduce((a, b) => a + b, 0);
  const colW = weights.map((w) => (w / sumW) * contentW);
  const colX = [];
  let acc = MARGIN;
  for (const w of colW) { colX.push(acc); acc += w; }
  const headerLines = columns.map((c, i) => fitLines(c, colW[i] - 32, 16.5, 700, false, 2));
  const headerH = Math.max(52, Math.max(...headerLines.map((l) => l.length)) * 22 + 28);
  const rowLayouts = rows.map((row) => row.map((cell, i) => fitLines(cell, colW[i] - 32, 15.3, 400, false, 4)));
  const rowHs = rowLayouts.map((cells) => Math.max(52, Math.max(...cells.map((l) => l.length)) * 21.5 + 30));
  const tableY = hd.contentTop;
  const tableH = headerH + rowHs.reduce((a, b) => a + b, 0);
  const H = spec.height || Math.ceil(tableY + tableH + 30 + 40 + FOOTER_H);
  const hl = tb.highlightColumn;
  let out = hd.out;
  const clipId = 'tableClip';
  const extraDefs = `<defs><clipPath id="${clipId}"><rect x="${MARGIN}" y="${r(tableY)}" width="${contentW}" height="${r(tableH)}" rx="20"/></clipPath></defs>`;
  out += `<g clip-path="url(#${clipId})">`;
  // base
  out += rect(MARGIN, tableY, contentW, tableH, { fill: TOKENS.card });
  // header bg
  out += rect(MARGIN, tableY, contentW, headerH, { fill: TOKENS.ink });
  if (hl != null) out += rect(colX[hl], tableY, colW[hl], headerH, { fill: TOKENS.highlightHeader });
  // header text
  headerLines.forEach((lines, i) => {
    const total = lines.length;
    const base = tableY + headerH / 2 - ((total - 1) * 22) / 2 + 5.5;
    lines.forEach((ln, li) => out += T(colX[i] + 16, base + li * 22, ln, { size: 16.5, weight: 700, fill: TOKENS.white }));
  });
  // rows
  let y = tableY + headerH;
  rowLayouts.forEach((cells, ri) => {
    const rh = rowHs[ri];
    out += rect(MARGIN, y, contentW, rh, { fill: ri % 2 ? TOKENS.rowAlt : TOKENS.card });
    if (hl != null) out += rect(colX[hl], y, colW[hl], rh, { fill: TOKENS.highlightCol });
    out += line(MARGIN, y, MARGIN + contentW, y, { stroke: '#e6e0e9', sw: 1.1, cap: 'butt' });
    cells.forEach((lines, ci) => {
      const base = y + rh / 2 - ((lines.length - 1) * 21.5) / 2 + 5.3;
      const bold = hl === ci;
      lines.forEach((ln, li) => out += T(colX[ci] + 16, base + li * 21.5, ln, { size: 15.3, weight: bold ? 600 : 400, fill: bold ? TOKENS.ink : TOKENS.inkSoft }));
    });
    y += rh;
  });
  // column separators (subtle)
  for (let i = 1; i < colX.length; i++) {
    out += line(colX[i], tableY + headerH, colX[i], tableY + tableH, { stroke: TOKENS.line2, sw: 1, opacity: 0.55, cap: 'butt' });
  }
  out += `</g>`;
  out += rect(MARGIN, tableY, contentW, tableH, { fill: 'none', stroke: TOKENS.line2, sw: 1.4, rx: 20 });
  out += footer(spec, H);
  return svgWrap(spec, H, out, extraDefs);
}

// ---------------------------------------------------------------------------
export function renderDiagram(spec) {
  if (!spec || typeof spec !== 'object') throw new Error('Diagram spec must be an object');
  const type = spec.type;
  if (type === 'chart') return renderChart(spec);
  if (type === 'architecture') return renderArchitecture(spec);
  if (type === 'sequence') return renderSequence(spec);
  if (type === 'flow') return renderFlow(spec);
  if (type === 'table') return renderTable(spec);
  throw new Error(`Unsupported diagram type "${type}". Use chart, architecture, sequence, flow or table.`);
}

export function extractSpec(input) {
  if (input && input.diagram && input.diagram.spec) {
    const alt = input.diagram.alt;
    if (alt && input.diagram.spec.alt == null) return { ...input.diagram.spec, alt };
    return input.diagram.spec;
  }
  if (input && input.spec && !input.type) return input.spec;
  return input;
}

export const EXAMPLES = {
  architecture: {
    type: 'architecture',
    kicker: 'SYSTEM DESIGN · Q000 · EXAMPLE ARCHITECTURE',
    headline: 'Keep the read path short and push slow work behind the API',
    takeaway: 'Three zones are enough when every arrow names the contract it carries.',
    brand: 'SYSTEM DESIGN CURRICULUM',
    alt: 'Example three-zone architecture: clients, service and data.',
    zones: [
      { label: 'CLIENTS', cards: [
        { title: 'Web app', subtitle: 'Reads pages and submits forms', chips: [{ text: 'HTTPS', tone: 'blue' }], icon: 'user', iconTone: 'blue' },
        { title: 'Mobile app', subtitle: 'Reads APIs and subscribes to updates', chips: [{ text: 'JSON', tone: 'neutral' }], icon: 'globe', iconTone: 'teal' },
      ] },
      { label: 'SERVICE', cards: [
        { title: 'Read API', subtitle: 'Serves cached reads and validates access', chips: [{ text: 'p99 < 100 ms', tone: 'green' }], icon: 'bolt', iconTone: 'amber' },
        { title: 'Write API', subtitle: 'Commits state and emits an event', chips: [{ text: 'idempotent', tone: 'purple' }], icon: 'server', iconTone: 'purple' },
      ] },
      { label: 'DATA', cards: [
        { title: 'Redis cache', subtitle: 'Hot keys with TTL and jitter', chips: [{ text: 'low latency', tone: 'amber' }], icon: 'cache', iconTone: 'amber' },
        { title: 'Primary database', subtitle: 'Source of truth with read replicas', chips: [{ text: 'durable', tone: 'green' }], icon: 'db', iconTone: 'green' },
        { title: 'Event queue', subtitle: 'Buffers slow downstream work', chips: [{ text: 'at-least-once', tone: 'blue' }], icon: 'queue', iconTone: 'blue' },
      ] },
    ],
    flows: [
      { from: 0, to: 1, label: 'HTTPS', bidir: true },
      { from: 1, to: 2, label: 'cache / read', bidir: true },
      { from: 1, to: 2, label: 'write + event' },
    ],
  },
  sequence: {
    type: 'sequence',
    kicker: 'SYSTEM DESIGN · Q000 · EXAMPLE SEQUENCE',
    headline: 'A timeout is an unknown state, so resolve it before deciding',
    takeaway: 'Only forward state transitions and one idempotent resolution path keep the outcome honest.',
    brand: 'SYSTEM DESIGN CURRICULUM',
    alt: 'Example four-lane sequence diagram.',
    sequence: {
      participants: ['Checkout', 'Payment service', 'Provider', 'Status job'],
      steps: [
        { from: 0, to: 1, label: 'POST /payments (key K)' },
        { from: 1, to: 2, label: 'charge with key K' },
        { from: 1, to: 2, label: 'no reply: timeout', kind: 'async' },
        { from: 1, to: 0, label: '202 processing, state UNKNOWN', kind: 'return' },
        { from: 3, to: 2, label: 'status check for key K' },
        { from: 2, to: 3, label: 'captured', kind: 'return' },
        { from: 3, to: 1, label: 'UNKNOWN -> SUCCEEDED (conditional)' },
        { from: 2, to: 1, label: 'webhook: already applied, ignore', kind: 'async' },
      ],
    },
  },
  flow: {
    type: 'flow',
    kicker: 'SYSTEM DESIGN · Q000 · EXAMPLE FLOW',
    headline: 'Five steps turn an uncertain event into a reconciled outcome',
    takeaway: 'Durable state at every step makes retries safe and recovery boring.',
    brand: 'SYSTEM DESIGN CURRICULUM',
    alt: 'Example five-step flow diagram.',
    flow: {
      steps: [
        { title: 'Accept request', subtitle: 'Validate input and store an idempotency key', chips: [{ text: 'durable', tone: 'green' }], tone: 'blue' },
        { title: 'Write intent', subtitle: 'Commit business state and outbox row in one transaction', chips: [{ text: 'atomic', tone: 'purple' }], tone: 'blue' },
        { title: 'Publish', subtitle: 'Relay reads the outbox and sends with retries', chips: [{ text: 'at-least-once', tone: 'amber' }], tone: 'amber' },
        { title: 'Process', subtitle: 'Consumer deduplicates and applies the change', chips: [{ text: 'idempotent', tone: 'blue' }], tone: 'amber' },
        { title: 'Verify', subtitle: 'Reconcile counts and alert on gaps', chips: [{ text: 'audited', tone: 'green' }], tone: 'green' },
      ],
      bottomNotes: [
        { title: 'If publish fails', text: 'The outbox row stays pending, so the relay retries after the broker recovers. The business transaction is never repeated.', tone: 'amber' },
        { title: 'If processing fails', text: 'The consumer retries only transient errors and sends poison messages to a dead-letter queue with context for replay.', tone: 'red' },
      ],
    },
  },
  table: {
    type: 'table',
    kicker: 'SYSTEM DESIGN · Q000 · EXAMPLE COMPARISON',
    headline: 'Choose the consistency tool that matches the invariant you must protect',
    takeaway: 'Name the cost of each option before naming your recommendation.',
    brand: 'SYSTEM DESIGN CURRICULUM',
    alt: 'Example comparison table.',
    table: {
      columns: ['Option', 'Guarantee', 'Cost', 'Best fit'],
      rows: [
        ['Conditional write', 'Linearizable on one key', 'Retry on conflict', 'Seat booking, driver assignment'],
        ['Session token read', 'Read-your-writes', 'Replica wait or primary read', 'Profile and cart refresh'],
        ['Async replica', 'Eventual within lag window', 'Stale reads', 'Catalog and analytics dashboards'],
        ['Distributed lock', 'Mutual exclusion with lease', 'Fencing tokens and ops', 'Leader election, rare critical sections'],
      ],
      highlightColumn: 0,
    },
  },
  chart: {
    type: 'chart',
    kicker: 'SYSTEM DESIGN · Q000 · EXAMPLE CHART',
    headline: 'Fan-out turns a rare slow dependency into a common page slowdown',
    takeaway: 'Cut fan-out, hedge only the slowest calls and budget the extra load.',
    brand: 'SYSTEM DESIGN CURRICULUM',
    alt: 'Example chart showing probability of a slow page rising with parallel calls.',
    chart: {
      xLabel: 'Parallel calls (n)',
      yLabel: 'P(page slow)',
      xMin: 0, xMax: 50,
      yMin: 0, yMax: 25,
      xTicks: [0, 10, 20, 30, 40, 50].map((v) => ({ value: v, label: String(v) })),
      yTicks: [0, 5, 10, 15, 20, 25].map((v) => ({ value: v, label: `${v}%` })),
      formula: 'P(slow) = 1 - 0.995^n',
      series: [{ points: Array.from({ length: 50 }, (_, i) => { const n = i + 1; return [n, (1 - Math.pow(0.995, n)) * 100]; }), fillUnder: true }],
      markers: [
        { x: 1, y: 0.5, label: '1 call: 0.5%', sub: 'the per-shard tail', pos: 'above' },
        { x: 10, y: 4.9, label: '10 calls: 4.9%', sub: 'already 10x worse', pos: 'above' },
        { x: 50, y: 22.2, label: '50 calls: 22.2%', sub: 'more than 1 page in 5', pos: 'left' },
      ],
      notes: [
        { title: 'WHAT HELPS', items: ['Hedge at p95 to another replica; cap extra load', 'Precompute or aggregate to query fewer shards', 'Return partial results within a deadline'] },
        { title: 'WHAT BREAKS THE MATH', tone: 'amber', items: ['Shared config, switch or dependency makes slowness correlated', 'Retries and hedges amplify overload if every shard is slow'] },
      ],
    },
  },
};

function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.log('Usage: node scripts/render-diagram.mjs <spec-or-question.json> [out.svg]');
    console.log('       node scripts/render-diagram.mjs --example <chart|architecture|sequence|flow|table> [out.svg]');
    process.exit(1);
  }
  if (args[0] === '--example') {
    const type = args[1] || 'chart';
    if (!EXAMPLES[type]) throw new Error(`Unknown example "${type}"`);
    const svg = renderDiagram(EXAMPLES[type]);
    const outPath = args[2] || path.resolve(process.cwd(), `example-${type}.svg`);
    fs.writeFileSync(outPath, svg, 'utf8');
    console.log(`Wrote ${outPath}`);
    return;
  }
  const inPath = path.resolve(process.cwd(), args[0]);
  const input = JSON.parse(fs.readFileSync(inPath, 'utf8'));
  const spec = extractSpec(input);
  const svg = renderDiagram(spec);
  const outPath = args[1] ? path.resolve(process.cwd(), args[1]) : inPath.replace(/\.json$/i, '') + '.svg';
  fs.writeFileSync(outPath, svg, 'utf8');
  console.log(`Wrote ${outPath}`);
}

if (IS_CLI) {
  try { main(); } catch (err) { console.error(err.message); process.exit(1); }
}
