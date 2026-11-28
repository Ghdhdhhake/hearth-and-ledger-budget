// Hearth & Ledger — the five views. Each is a function of the store that returns the page's HTML
// and then wires its own controls. Figures always come from store.totals() (main.js), which sums
// the ledger, so an edit on any page is reflected on every other page at the next render — and
// the number-patching helpers below update the open page live, without waiting for one.

import {
  ALL_CATEGORIES,
  CATEGORIES,
  categoryById,
  esc,
  fmtDate,
  fmtDateLong,
  fmtMoney,
  fmtMoney0,
  fmtMonthYear,
  uid,
} from './data.js';
import { dailyBars, donutChart, meter, splitBar } from './charts.js';

// ------------------------------------------------------------------ shared bits

const dot = (cat) => `<span class="dot" style="background:${cat.color}" aria-hidden="true"></span>`;

const signed = (t) =>
  t.type === 'income'
    ? `<span class="amt in">+${fmtMoney(t.amount)}</span>`
    : `<span class="amt out">−${fmtMoney(t.amount)}</span>`;

function txnRows(list) {
  if (list.length === 0) return '<tr><td colspan="5" class="empty">No transactions match. Clear the filter, or add one above.</td></tr>';
  return list
    .map((t) => {
      const cat = categoryById(t.category);
      return `<tr>
        <td class="nowrap">${fmtDate(t.date)}</td>
        <td>${esc(t.description)}</td>
        <td><span class="chip">${dot(cat)}${cat.label}</span></td>
        <td class="num">${signed(t)}</td>
        <td class="num"><button class="del" data-del="${t.id}" title="Delete this transaction" aria-label="Delete ${esc(t.description)}">×</button></td>
      </tr>`;
    })
    .join('');
}

function wireDelete(store, root) {
  for (const btn of root.querySelectorAll('[data-del]')) {
    btn.addEventListener('click', () => {
      store.state.transactions = store.state.transactions.filter((t) => t.id !== btn.dataset.del);
      store.save();
      store.rerender();
    });
  }
}

/** Spent-vs-budget rows for a list of categories, shared by the dashboard and the planner. */
function budgetLine(cat, spent, budget) {
  const pct = budget > 0 ? (spent / budget) * 100 : spent > 0 ? 100 : 0;
  const over = spent - budget;
  const badge =
    budget === 0
      ? '<span class="badge flat">no budget set</span>'
      : over > 0.004
        ? `<span class="badge over">${fmtMoney(over)} over</span>`
        : `<span class="badge under">${fmtMoney(-over)} left</span>`;
  return { pct, badge };
}

// ------------------------------------------------------------------ dashboard

export function dashboardView(store) {
  const t = store.totals();
  const parts = CATEGORIES.map((c) => ({ label: c.label, value: t.byCategory[c.id], color: c.color })).filter(
    (p) => p.value > 0,
  );
  const legend = parts
    .map(
      (p) => `<li>${dot(CATEGORIES.find((c) => c.label === p.label))}<span class="legend-name">${p.label}</span>
        <span class="legend-amt">${fmtMoney(p.value)}</span>
        <span class="legend-pct">${t.spent > 0 ? ((p.value / t.spent) * 100).toFixed(1) : '0.0'}%</span></li>`,
    )
    .join('');
  const bars = CATEGORIES.map((c) => {
    const spent = t.byCategory[c.id];
    const budget = store.state.budgets[c.id] ?? 0;
    const { pct, badge } = budgetLine(c, spent, budget);
    return `<div class="bar-row">
      <div class="bar-head">${dot(c)}<span class="bar-name">${c.label}</span>${badge}</div>
      <div class="bar-track"><div class="bar-fill ${pct > 100 ? 'over' : ''}" style="width:${Math.min(pct, 100).toFixed(1)}%;background:${c.color}"></div></div>
      <div class="bar-figs">${fmtMoney(spent)} <span class="muted">of ${fmtMoney(budget)}</span></div>
    </div>`;
  }).join('');
  const recent = [...store.state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 6);
  const overs = CATEGORIES.filter((c) => t.byCategory[c.id] - (store.state.budgets[c.id] ?? 0) > 0.004).map(
    (c) => `<li><strong>${c.label}</strong> ran ${fmtMoney(t.byCategory[c.id] - store.state.budgets[c.id])} over its ${fmtMoney(store.state.budgets[c.id])} budget.</li>`,
  );
  const notes = [
    ...overs,
    `<li>The month kept <strong>${fmtMoney(t.remaining)}</strong> of ${fmtMoney(t.income)} — a savings rate of ${t.savingsRate.toFixed(1)}%, against the 20% rule of thumb.</li>`,
    '<li>The quarterly car insurance landed on Nov 16; that, not everyday driving, is what pushed Transport over.</li>',
  ].join('');

  const perDay = Array.from({ length: 30 }, () => 0);
  for (const x of store.state.transactions) {
    if (x.type !== 'expense') continue;
    const d = Number(String(x.date).slice(8, 10));
    if (d >= 1 && d <= 30) perDay[d - 1] += x.amount;
  }
  const heaviest = perDay.indexOf(Math.max(...perDay));

  setTimeout(() => wireDelete(store, document), 0);
  return `
  <section class="page-head">
    <h1>November 2026 at a glance</h1>
    <p class="lede">The household book for the month: what came in, what went out, and what is left.</p>
  </section>
  <section class="cards">
    <div class="card"><div class="card-label">Income</div><div class="card-value">${fmtMoney(t.income)}</div><div class="card-note">Two salaries and one freelance payout</div></div>
    <div class="card"><div class="card-label">Spent</div><div class="card-value">${fmtMoney(t.spent)}</div><div class="card-note">Across ${store.state.transactions.filter((x) => x.type === 'expense').length} expenses in ${CATEGORIES.length} categories</div></div>
    <div class="card"><div class="card-label">Remaining</div><div class="card-value good">${fmtMoney(t.remaining)}</div><div class="card-note">Unspent and unassigned, ready to move to savings</div></div>
    <div class="card"><div class="card-label">Savings rate</div><div class="card-value">${t.savingsRate.toFixed(1)}%</div>${meter(t.savingsRate, 50, '#5f7d3a')}<div class="card-note">Of every dollar in, this much stayed</div></div>
  </section>
  <section class="cols">
    <div class="panel">
      <h2>Where it went</h2>
      <div class="donut-wrap">${donutChart(parts)}<ul class="legend">${legend}</ul></div>
    </div>
    <div class="panel">
      <h2>Spent against budget</h2>
      ${bars}
    </div>
  </section>
  <section class="cols">
    <div class="panel">
      <h2>Recent transactions</h2>
      <table class="ledger"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${txnRows(recent)}</tbody></table>
      <p class="more"><a href="#/transactions">See the whole ledger →</a></p>
    </div>
    <div class="panel">
      <h2>Ledger notes</h2>
      <ul class="notes">${notes}</ul>
      <p class="more"><a href="#/budget">Open the planner →</a></p>
    </div>
  </section>
  <section class="panel">
    <h2>Spending by day</h2>
    ${dailyBars(store.state.transactions)}
    <p class="muted small">The heaviest day was <strong>Nov ${heaviest + 1}</strong> at ${fmtMoney(perDay[heaviest])} — the rent sees to that. Most days sit under $150; the month is a few large fixed costs and a long, quiet tail.</p>
  </section>`;
}

// ------------------------------------------------------------------ planner

function plannerFigures(store) {
  const t = store.totals();
  const basis = store.state.incomeBasis;
  const needs = CATEGORIES.filter((c) => c.group === 'need');
  const wants = CATEGORIES.filter((c) => c.group === 'want');
  const needsBudget = needs.reduce((s, c) => s + (store.state.budgets[c.id] ?? 0), 0);
  const wantsBudget = wants.reduce((s, c) => s + (store.state.budgets[c.id] ?? 0), 0);
  const plannedSavings = basis - needsBudget - wantsBudget;
  return { t, basis, needs, wants, needsBudget, wantsBudget, plannedSavings };
}

function splitSummary(fig) {
  const pct = (v) => (fig.basis > 0 ? ((v / fig.basis) * 100).toFixed(1) : '0.0');
  return `<div class="split-figs">
    <div><span class="dot" style="background:#a34a28"></span>Needs budgeted <strong>${fmtMoney(fig.needsBudget)}</strong> · ${pct(fig.needsBudget)}% <span class="muted">(guide: ${fmtMoney(fig.basis * 0.5)})</span></div>
    <div><span class="dot" style="background:#bd7f22"></span>Wants budgeted <strong>${fmtMoney(fig.wantsBudget)}</strong> · ${pct(fig.wantsBudget)}% <span class="muted">(guide: ${fmtMoney(fig.basis * 0.3)})</span></div>
    <div><span class="dot" style="background:#5f7d3a"></span>Left for savings <strong>${fmtMoney(fig.plannedSavings)}</strong> · ${pct(fig.plannedSavings)}% <span class="muted">(guide: ${fmtMoney(fig.basis * 0.2)})</span></div>
  </div>`;
}

export function plannerView(store) {
  const fig = plannerFigures(store);
  const row = (c) => {
    const spent = fig.t.byCategory[c.id];
    const budget = store.state.budgets[c.id] ?? 0;
    const { pct, badge } = budgetLine(c, spent, budget);
    return `<div class="plan-row" data-row="${c.id}">
      <div class="plan-name">${dot(c)}<span>${c.label}</span><span class="tag ${c.group}">${c.group}</span></div>
      <div class="bar-track grow"><div class="bar-fill js-fill ${pct > 100 ? 'over' : ''}" style="width:${Math.min(pct, 100).toFixed(1)}%;background:${c.color}"></div></div>
      <div class="plan-spent">${fmtMoney(spent)} spent</div>
      <label class="plan-input">$ <input type="number" min="0" step="10" value="${budget}" data-budget="${c.id}" aria-label="Monthly budget for ${c.label}"></label>
      <div class="js-badge">${badge}</div>
    </div>`;
  };
  const html = `
  <section class="page-head">
    <h1>Budget planner</h1>
    <p class="lede">Set the month's shape: an income to plan against, the 50/30/20 guide, and a budget for every category. Amounts save as you type, and the dashboard follows.</p>
  </section>
  <section class="panel">
    <div class="income-row">
      <label for="income-basis"><strong>Household monthly income</strong><span class="muted"> — the figure the guide and the split below are worked out from</span></label>
      <span class="money-input">$ <input id="income-basis" type="number" min="0" step="50" value="${fig.basis}"></span>
    </div>
    <div id="plan-split">${splitBar({ needs: fig.needsBudget, wants: fig.wantsBudget, savings: Math.max(fig.plannedSavings, 0) })}</div>
    <div id="plan-summary">${splitSummary(fig)}</div>
    <p class="muted small">The guide asks for roughly 50% of take-home on needs, 30% on wants and 20% into savings. This household's needs run heavy — rent in the city does that — and its wants run light, which is how the savings share stays ahead of the guide.</p>
  </section>
  <section class="panel">
    <h2>Category budgets</h2>
    <div class="plan-list">
      ${fig.needs.map(row).join('')}
      <div class="plan-subtotal"><span>Needs subtotal</span><strong id="needs-subtotal">${fmtMoney(fig.needsBudget)}</strong></div>
      ${fig.wants.map(row).join('')}
      <div class="plan-subtotal"><span>Wants subtotal</span><strong id="wants-subtotal">${fmtMoney(fig.wantsBudget)}</strong></div>
    </div>
    <div class="plan-total">
      <span>Total budgeted <strong id="plan-total">${fmtMoney(fig.t.budgetTotal)}</strong></span>
      <span id="plan-leftover">${fig.plannedSavings >= 0
        ? `Leaving <strong>${fmtMoney(fig.plannedSavings)}</strong> of the income unbudgeted, for savings`
        : `<strong class="over-text">${fmtMoney(-fig.plannedSavings)}</strong> budgeted beyond the income — something has to give`}</span>
    </div>
  </section>`;

  setTimeout(() => {
    const root = document;
    const refresh = () => {
      const f = plannerFigures(store);
      root.getElementById('plan-split').innerHTML = splitBar({
        needs: f.needsBudget,
        wants: f.wantsBudget,
        savings: Math.max(f.plannedSavings, 0),
      });
      root.getElementById('plan-summary').innerHTML = splitSummary(f);
      root.getElementById('needs-subtotal').textContent = fmtMoney(f.needsBudget);
      root.getElementById('wants-subtotal').textContent = fmtMoney(f.wantsBudget);
      root.getElementById('plan-total').textContent = fmtMoney(f.t.budgetTotal);
      root.getElementById('plan-leftover').innerHTML =
        f.plannedSavings >= 0
          ? `Leaving <strong>${fmtMoney(f.plannedSavings)}</strong> of the income unbudgeted, for savings`
          : `<strong class="over-text">${fmtMoney(-f.plannedSavings)}</strong> budgeted beyond the income — something has to give`;
      for (const c of CATEGORIES) {
        const rowEl = root.querySelector(`[data-row="${c.id}"]`);
        if (!rowEl) continue;
        const { pct, badge } = budgetLine(c, f.t.byCategory[c.id], store.state.budgets[c.id] ?? 0);
        const fill = rowEl.querySelector('.js-fill');
        fill.style.width = `${Math.min(pct, 100).toFixed(1)}%`;
        fill.classList.toggle('over', pct > 100);
        rowEl.querySelector('.js-badge').innerHTML = badge;
      }
    };
    root.getElementById('income-basis').addEventListener('input', (e) => {
      const v = Number(e.target.value);
      store.state.incomeBasis = Number.isFinite(v) && v >= 0 ? v : 0;
      store.save();
      refresh();
    });
    for (const input of root.querySelectorAll('[data-budget]')) {
      input.addEventListener('input', () => {
        const v = Number(input.value);
        store.state.budgets[input.dataset.budget] = Number.isFinite(v) && v >= 0 ? v : 0;
        store.save();
        refresh();
      });
    }
  }, 0);
  return html;
}

// ------------------------------------------------------------------ transactions

let filterCategory = 'all';
let filterText = '';

function filteredTransactions(store) {
  const q = filterText.trim().toLowerCase();
  return [...store.state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .filter((t) => (filterCategory === 'all' ? true : t.category === filterCategory))
    .filter((t) => (q === '' ? true : t.description.toLowerCase().includes(q) || categoryById(t.category).label.toLowerCase().includes(q)));
}

export function transactionsView(store) {
  const t = store.totals();
  const options = [
    '<option value="all">All categories</option>',
    ...ALL_CATEGORIES.map((c) => `<option value="${c.id}" ${filterCategory === c.id ? 'selected' : ''}>${c.label}</option>`),
  ].join('');
  const formCats = ALL_CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('');
  const html = `
  <section class="page-head">
    <h1>Transactions</h1>
    <p class="lede">The November ledger, row by row. Money in <strong>${fmtMoney(t.income)}</strong> · money out <strong>${fmtMoney(t.spent)}</strong> · net <strong>${fmtMoney(t.remaining)}</strong>. Additions and deletions save on this device and update every page.</p>
  </section>
  <section class="panel">
    <h2>Add a transaction</h2>
    <form id="txn-form" class="txn-form">
      <label>Date <input type="date" name="date" value="2026-11-28" required></label>
      <label class="grow">Description <input type="text" name="description" placeholder="Groceries — GreenMart" maxlength="90" required></label>
      <label>Category <select name="category">${formCats}</select></label>
      <label>Type <select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <label>Amount $ <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button type="submit" class="btn">Add row</button>
    </form>
  </section>
  <section class="panel">
    <div class="ledger-tools">
      <label>Category <select id="txn-filter">${options}</select></label>
      <label class="grow">Search <input id="txn-search" type="search" placeholder="Search descriptions…" value="${esc(filterText)}"></label>
      <span class="muted" id="txn-count"></span>
    </div>
    <table class="ledger"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
    <tbody id="txn-body"></tbody></table>
    <div class="ledger-foot">
      <span class="muted">The seeded book is November 2026. Your edits are kept in this browser's local storage.</span>
      <span class="foot-btns">
        <button id="txn-export" class="btn ghost">Download as CSV</button>
        <button id="txn-reset" class="btn ghost">Reset to the seeded November book</button>
      </span>
    </div>
  </section>`;

  setTimeout(() => {
    const root = document;
    const body = root.getElementById('txn-body');
    const count = root.getElementById('txn-count');
    const paint = () => {
      const list = filteredTransactions(store);
      body.innerHTML = txnRows(list);
      count.textContent = `Showing ${list.length} of ${store.state.transactions.length}`;
      wireDelete(store, body);
    };
    paint();
    root.getElementById('txn-filter').addEventListener('change', (e) => {
      filterCategory = e.target.value;
      paint();
    });
    root.getElementById('txn-search').addEventListener('input', (e) => {
      filterText = e.target.value;
      paint();
    });
    const form = root.getElementById('txn-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const amount = Number(fd.get('amount'));
      const description = String(fd.get('description') ?? '').trim();
      if (!description || !Number.isFinite(amount) || amount <= 0) return;
      let type = String(fd.get('type'));
      let category = String(fd.get('category'));
      if (type === 'income') category = 'income';
      if (category === 'income') type = 'income';
      store.state.transactions.push({
        id: uid('txn'),
        date: String(fd.get('date') || '2026-11-28'),
        description,
        category,
        type,
        amount: Math.round(amount * 100) / 100,
      });
      store.save();
      store.rerender();
    });
    const typeSel = form.querySelector('[name="type"]');
    const catSel = form.querySelector('[name="category"]');
    typeSel.addEventListener('change', () => {
      if (typeSel.value === 'income') catSel.value = 'income';
      else if (catSel.value === 'income') catSel.value = 'groceries';
    });
    catSel.addEventListener('change', () => {
      if (catSel.value === 'income') typeSel.value = 'income';
      else if (typeSel.value === 'income') typeSel.value = 'expense';
    });
    root.getElementById('txn-reset').addEventListener('click', () => {
      if (window.confirm('Throw away your edits and restore the seeded November 2026 book?')) store.reset();
    });
    root.getElementById('txn-export').addEventListener('click', () => {
      const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
      const lines = [
        'date,description,category,type,amount',
        ...[...store.state.transactions]
          .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
          .map((x) => [x.date, x.description, categoryById(x.category).label, x.type, x.amount.toFixed(2)].map(cell).join(',')),
      ];
      const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hearth-and-ledger-november-2026.csv';
      a.click();
      URL.revokeObjectURL(url);
    });
  }, 0);
  return html;
}

// ------------------------------------------------------------------ goals

function goalMath(goal) {
  const remaining = Math.max(goal.target - goal.saved, 0);
  const pct = goal.target > 0 ? Math.min((goal.saved / goal.target) * 100, 100) : 100;
  const months = remaining <= 0 ? 0 : goal.monthly > 0 ? Math.ceil(remaining / goal.monthly) : Infinity;
  const when = Number.isFinite(months) ? new Date(new Date().getFullYear(), new Date().getMonth() + months, 1) : null;
  return { remaining, pct, months, when };
}

function goalLine(goal) {
  const m = goalMath(goal);
  if (m.remaining <= 0) return 'Fully funded — nothing left to save.';
  if (!Number.isFinite(m.months)) return 'Set a monthly contribution to see when this lands.';
  return `<strong>${m.months} month${m.months === 1 ? '' : 's'}</strong> to go at this pace — fully funded around <strong>${fmtMonthYear(m.when)}</strong>.`;
}

export function goalsView(store) {
  const cards = store.state.goals
    .map((g) => {
      const m = goalMath(g);
      return `<article class="panel goal" data-goal="${g.id}">
        <h2>${esc(g.name)}</h2>
        <p class="muted">${esc(g.note)}</p>
        <div class="bar-track tall"><div class="bar-fill" style="width:${m.pct.toFixed(1)}%;background:#5f7d3a"></div></div>
        <div class="goal-figs">
          <span><strong>${fmtMoney(g.saved)}</strong> saved</span>
          <span>of <strong>${fmtMoney(g.target)}</strong></span>
          <span>${m.pct.toFixed(0)}% funded</span>
          <span><strong>${fmtMoney(m.remaining)}</strong> to go</span>
        </div>
        <label class="goal-input">Monthly contribution $ <input type="number" min="0" step="10" value="${g.monthly}" data-monthly="${g.id}" aria-label="Monthly contribution to ${esc(g.name)}"></label>
        <p class="goal-line" id="goal-line-${g.id}">${goalLine(g)}</p>
      </article>`;
    })
    .join('');
  const totalSaved = store.state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = store.state.goals.reduce((s, g) => s + g.target, 0);
  const html = `
  <section class="page-head">
    <h1>Savings goals</h1>
    <p class="lede">Three pots, one habit. Change a monthly contribution and the months-to-goal maths answers at once.</p>
  </section>
  <section class="cards">
    <div class="card"><div class="card-label">Saved across goals</div><div class="card-value" id="goals-saved">${fmtMoney(totalSaved)}</div><div class="card-note">Of ${fmtMoney(totalTarget)} aimed for</div></div>
    <div class="card"><div class="card-label">Committed each month</div><div class="card-value" id="goals-monthly">${fmtMoney(store.state.goals.reduce((s, g) => s + g.monthly, 0))}</div><div class="card-note">The sum of the three contributions below</div></div>
    <div class="card"><div class="card-label">November kept</div><div class="card-value">${fmtMoney(store.totals().remaining)}</div><div class="card-note">What the month left over, against ${fmtMoney(store.state.goals.reduce((s, g) => s + g.monthly, 0))} of monthly goal contributions</div></div>
  </section>
  <section class="goal-grid">${cards}</section>`;

  setTimeout(() => {
    for (const input of document.querySelectorAll('[data-monthly]')) {
      input.addEventListener('input', () => {
        const goal = store.state.goals.find((g) => g.id === input.dataset.monthly);
        const v = Number(input.value);
        goal.monthly = Number.isFinite(v) && v >= 0 ? v : 0;
        store.save();
        document.getElementById(`goal-line-${goal.id}`).innerHTML = goalLine(goal);
        document.getElementById('goals-monthly').textContent = fmtMoney(
          store.state.goals.reduce((s, g) => s + g.monthly, 0),
        );
      });
    }
  }, 0);
  return html;
}

// ------------------------------------------------------------------ bills

function ordinal(day) {
  const suffix = day % 10 === 1 && day !== 11 ? 'st' : day % 10 === 2 && day !== 12 ? 'nd' : day % 10 === 3 && day !== 13 ? 'rd' : 'th';
  return `${day}${suffix}`;
}

function nextDueDate(day, from = new Date()) {
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let candidate = new Date(from.getFullYear(), from.getMonth(), Math.min(day, daysIn(from.getFullYear(), from.getMonth())));
  if (candidate < today) {
    const nm = from.getMonth() + 1;
    const y = from.getFullYear() + Math.floor(nm / 12);
    const m = nm % 12;
    candidate = new Date(y, m, Math.min(day, daysIn(y, m)));
  }
  return candidate;
}

export function billsView(store) {
  const today = new Date();
  const rows = [...store.state.bills]
    .sort((a, b) => a.day - b.day)
    .map((b) => {
      const cat = categoryById(b.category);
      const next = nextDueDate(b.day, today);
      const days = Math.round((next - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
      const when =
        days === 0 ? 'due today' : days === 1 ? 'tomorrow' : `in ${days} days`;
      return `<tr>
        <td>${esc(b.name)}</td>
        <td><span class="chip">${dot(cat)}${cat.label}</span></td>
        <td class="nowrap">the ${ordinal(b.day)}</td>
        <td class="nowrap">${next.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
        <td><span class="badge ${days <= 3 ? 'over' : 'under'}">${when}</span></td>
        <td class="num">${fmtMoney(b.amount)}</td>
      </tr>`;
    })
    .join('');
  const monthly = store.state.bills.reduce((s, b) => s + b.amount, 0);
  return `
  <section class="page-head">
    <h1>Recurring bills</h1>
    <p class="lede">The standing orders and subscriptions that leave on their own. Next due dates are worked out from today, ${fmtDateLong(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`)}.</p>
  </section>
  <section class="cards">
    <div class="card"><div class="card-label">Bills each month</div><div class="card-value">${fmtMoney(monthly)}</div><div class="card-note">Across ${store.state.bills.length} recurring bills</div></div>
    <div class="card"><div class="card-label">Bills each year</div><div class="card-value">${fmtMoney(monthly * 12)}</div><div class="card-note">If nothing changes — it always changes</div></div>
    <div class="card"><div class="card-label">Share of income</div><div class="card-value">${store.totals().income > 0 ? ((monthly / store.totals().income) * 100).toFixed(1) : '0.0'}%</div><div class="card-note">Of November's ${fmtMoney(store.totals().income)} was spoken for before the month began</div></div>
  </section>
  <section class="panel">
    <table class="ledger"><thead><tr><th>Bill</th><th>Category</th><th>Due</th><th>Next due</th><th></th><th class="num">Amount</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="5"><strong>Total</strong></td><td class="num"><strong>${fmtMoney(monthly)}</strong></td></tr></tfoot></table>
    <p class="muted small">Every amount here matches a November payment in the ledger — the bills are the same money, seen from the calendar side. Variable bills (electric, water) are shown at their November amounts.</p>
  </section>`;
}
