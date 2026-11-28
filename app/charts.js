// Hearth & Ledger — the charts. Both are drawn as inline SVG by hand: no chart library, no canvas,
// no network. The donut shows where the money went; the split bar shows the month's shape against
// the 50/30/20 guide. Each function takes plain numbers and returns an SVG string.

import { fmtMoney, fmtMoney0 } from './data.js';

/**
 * A donut of category spending. `parts` is [{ label, value, color }] with positive values; the
 * centre carries the total. Segments are circles with dash arrays, rotated so the first starts
 * at twelve o'clock; a single-part donut is just a full ring.
 */
export function donutChart(parts, size = 220) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const r = 80;
  const c = 2 * Math.PI * r;
  const mid = size / 2;
  let acc = 0;
  const rings = parts
    .filter((p) => p.value > 0)
    .map((p) => {
      const frac = total > 0 ? p.value / total : 0;
      const dash = Math.max(frac * c - 2, 0.5);
      const el = `<circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${p.color}" stroke-width="26"
        stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-acc * c).toFixed(2)}"
        transform="rotate(-90 ${mid} ${mid})"><title>${p.label}: ${fmtMoney0(p.value)}</title></circle>`;
      acc += frac;
      return el;
    })
    .join('');
  return `<svg class="donut" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img"
    aria-label="Spending by category, ${fmtMoney0(total)} in total">
    <circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="#ead9c2" stroke-width="26"></circle>
    ${rings}
    <text x="${mid}" y="${mid - 8}" text-anchor="middle" class="donut-total">${fmtMoney0(total)}</text>
    <text x="${mid}" y="${mid + 16}" text-anchor="middle" class="donut-caption">spent in November</text>
  </svg>`;
}

/**
 * The 50/30/20 split as one horizontal bar: how the month's money divides between needs, wants
 * and what is left for savings, against where the guide says the joins should fall. `values` is
 * { needs, wants, savings } in dollars; the guide joins are drawn as ticks at 50% and 80%.
 */
export function splitBar(values, width = 720, height = 64) {
  const total = values.needs + values.wants + values.savings;
  if (total <= 0) return '<p class="muted">Nothing to split yet.</p>';
  const y = 14;
  const h = height - y - 18;
  const seg = (value, color, label) => {
    const w = (value / total) * width;
    return { w, color, label, value };
  };
  const segs = [
    seg(values.needs, '#a34a28', 'Needs'),
    seg(values.wants, '#bd7f22', 'Wants'),
    seg(values.savings, '#5f7d3a', 'Savings'),
  ];
  let x = 0;
  const rects = segs
    .map((s) => {
      const el = `<rect x="${x.toFixed(1)}" y="${y}" width="${Math.max(s.w - 1.5, 0).toFixed(1)}" height="${h}" rx="3" fill="${s.color}">
        <title>${s.label}: ${fmtMoney0(s.value)} (${((s.value / total) * 100).toFixed(1)}%)</title></rect>`;
      x += s.w;
      return el;
    })
    .join('');
  const tick = (frac, label) => {
    const tx = (frac * width).toFixed(1);
    return `<line x1="${tx}" y1="${y - 5}" x2="${tx}" y2="${y + h + 4}" stroke="#4a3826" stroke-width="1.5" stroke-dasharray="3 2"></line>
      <text x="${tx}" y="${height - 2}" text-anchor="middle" class="split-tick">${label}</text>`;
  };
  return `<svg class="splitbar" viewBox="0 0 ${width} ${height}" role="img"
    aria-label="Needs ${fmtMoney0(values.needs)}, wants ${fmtMoney0(values.wants)}, savings ${fmtMoney0(values.savings)}">
    ${rects}${tick(0.5, 'guide 50%')}${tick(0.8, 'guide 80%')}
  </svg>`;
}

/**
 * A month of daily spending as slim vertical bars, one per day, the heaviest day picked out in
 * the accent colour. `transactions` is the ledger; only expenses count, bucketed by day of month.
 * Days with nothing spent keep a baseline tick so the month's shape reads honestly.
 */
export function dailyBars(transactions, days = 30, width = 720, height = 150) {
  const per = Array.from({ length: days }, () => 0);
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    const d = Number(String(t.date).slice(8, 10));
    if (d >= 1 && d <= days) per[d - 1] += t.amount;
  }
  const max = Math.max(...per, 1);
  const base = height - 20;
  const bw = width / days;
  const bars = per
    .map((v, i) => {
      const h = v > 0 ? Math.max((v / max) * (base - 16), 2.5) : 1.5;
      const fill = v === max && v > 0 ? '#a34a28' : '#c99a4e';
      return `<rect x="${(i * bw + 1.5).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${(bw - 3).toFixed(1)}"
        height="${h.toFixed(1)}" rx="2" fill="${fill}"><title>Nov ${i + 1}: ${fmtMoney(v)} spent</title></rect>`;
    })
    .join('');
  const label = (day) =>
    `<text x="${((day - 0.5) * bw).toFixed(1)}" y="${height - 5}" text-anchor="middle" class="split-tick">${day}</text>`;
  return `<svg class="dailybars" viewBox="0 0 ${width} ${height}" role="img" aria-label="Spending by day of November">
    <line x1="0" y1="${base}" x2="${width}" y2="${base}" stroke="#d9c8ab" stroke-width="1.5"></line>
    ${bars}${label(1)}${label(10)}${label(20)}${label(30)}
  </svg>`;
}

/**
 * A small horizontal meter: `value` of `max`, filled in `color`. Used wherever a full chart
 * would be noise — under each goal and beside each budget line the views build their own, so
 * this one serves the dashboard's savings-rate card.
 */
export function meter(value, max, color) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return `<div class="meter" role="img" aria-label="${pct.toFixed(0)} percent">
    <div class="meter-fill" style="width:${pct.toFixed(1)}%;background:${color}"></div></div>`;
}
