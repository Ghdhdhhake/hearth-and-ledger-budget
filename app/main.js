// Hearth & Ledger — the household budget book, as a hash-routed single-page site.
//
//   #/               dashboard: the month at a glance
//   #/budget         planner: income, the 50/30/20 guide and every category's budget
//   #/transactions   the ledger: every November row, add and delete, filter and search
//   #/goals          savings goals and the months-to-goal calculator
//   #/bills          recurring bills and their next due dates
//
// State lives here and is persisted to localStorage: the ledger, the budgets, the income the
// guide is based on, and each goal's monthly contribution. Everything shown is summed from the
// ledger at render time (see totals()), so an edit anywhere is reflected everywhere at once.
// window.__shotReady is false while a page renders and true once it is on screen, so a
// screenshot script knows when to capture.

import { CATEGORIES, DEFAULT_BUDGETS, DEFAULT_INCOME_BASIS, SEED_BILLS, SEED_GOALS, SEED_TRANSACTIONS } from './data.js';
import { billsView, dashboardView, goalsView, plannerView, transactionsView } from './views.js';

const STORAGE_KEY = 'hearth-ledger-v1';

function seedState() {
  return {
    transactions: structuredClone(SEED_TRANSACTIONS),
    budgets: { ...DEFAULT_BUDGETS },
    incomeBasis: DEFAULT_INCOME_BASIS,
    bills: structuredClone(SEED_BILLS),
    goals: structuredClone(SEED_GOALS),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions) || typeof parsed.budgets !== 'object' || parsed.budgets === null) {
      return seedState();
    }
    const fresh = seedState();
    return {
      transactions: parsed.transactions,
      budgets: { ...fresh.budgets, ...parsed.budgets },
      incomeBasis: Number.isFinite(parsed.incomeBasis) ? parsed.incomeBasis : fresh.incomeBasis,
      bills: Array.isArray(parsed.bills) ? parsed.bills : fresh.bills,
      goals: Array.isArray(parsed.goals) ? parsed.goals : fresh.goals,
    };
  } catch {
    return seedState();
  }
}

const store = {
  state: loadState(),
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
    } catch {
      // Private browsing or a full store: the site still works, it just forgets on reload.
    }
  },
  reset() {
    store.state = seedState();
    store.save();
    render();
  },
  rerender: () => render(),
  totals: () => totals(store.state),
};

/** Every headline figure, summed from the ledger. Nothing anywhere else adds numbers up. */
export function totals(state) {
  let income = 0;
  let spent = 0;
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  for (const t of state.transactions) {
    if (t.type === 'income') income += t.amount;
    else {
      spent += t.amount;
      if (t.category in byCategory) byCategory[t.category] += t.amount;
    }
  }
  const remaining = income - spent;
  return {
    income,
    spent,
    remaining,
    byCategory,
    savingsRate: income > 0 ? (remaining / income) * 100 : 0,
    budgetTotal: CATEGORIES.reduce((sum, c) => sum + (state.budgets[c.id] ?? 0), 0),
  };
}

const app = document.getElementById('app');
const navLinks = [...document.querySelectorAll('[data-nav]')];

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  for (const link of navLinks) {
    link.classList.toggle('active', link.getAttribute('href') === hash);
  }
  const view = {
    '#/': dashboardView,
    '#/budget': plannerView,
    '#/transactions': transactionsView,
    '#/goals': goalsView,
    '#/bills': billsView,
  }[hash] ?? dashboardView;
  const title = {
    '#/': 'Dashboard',
    '#/budget': 'Budget planner',
    '#/transactions': 'Transactions',
    '#/goals': 'Savings goals',
    '#/bills': 'Recurring bills',
  }[hash] ?? 'Dashboard';
  document.title = `${title} · Hearth & Ledger`;
  app.innerHTML = view(store);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
