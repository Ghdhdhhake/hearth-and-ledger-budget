// Hearth & Ledger — the data layer. Every figure the site shows is derived from what is in this
// file (plus whatever the visitor adds, which main.js persists to localStorage): the categories
// and their monthly budgets, the seeded November 2026 ledger, the recurring bills and the savings
// goals. The views never hard-code a total; they sum these rows, so the dashboard, the planner,
// the ledger and the goals page can never disagree with each other.
//
// Seeded November 2026, for the record: income $5,195.00 (two salaries and one freelance payout),
// spending $3,507.48 across 29 expenses, leaving $1,687.52 — a 32.5% savings rate.

/** The spending categories. `group` is the 50/30/20 bucket: a need or a want. */
export const CATEGORIES = [
  { id: 'rent', label: 'Housing & rent', group: 'need', color: '#a34a28' },
  { id: 'utilities', label: 'Utilities', group: 'need', color: '#bd7f22' },
  { id: 'groceries', label: 'Groceries', group: 'need', color: '#5f7d3a' },
  { id: 'transport', label: 'Transport', group: 'need', color: '#476f7d' },
  { id: 'health', label: 'Health', group: 'need', color: '#7d4a63' },
  { id: 'dining', label: 'Dining out', group: 'want', color: '#bf5b34' },
  { id: 'entertainment', label: 'Entertainment', group: 'want', color: '#6b5b95' },
  { id: 'shopping', label: 'Shopping', group: 'want', color: '#9c4f6d' },
  { id: 'subscriptions', label: 'Subscriptions', group: 'want', color: '#52755a' },
  { id: 'personal', label: 'Personal care', group: 'want', color: '#8a6d3b' },
];

/** Income is not a budget category, but ledger rows need somewhere to live. */
export const INCOME_CATEGORY = { id: 'income', label: 'Income', group: 'income', color: '#3e6b34' };

export const ALL_CATEGORIES = [INCOME_CATEGORY, ...CATEGORIES];

export const categoryById = (id) => ALL_CATEGORIES.find((c) => c.id === id) ?? INCOME_CATEGORY;

/** The seeded monthly budget per spending category, in dollars. Sums to $3,760. */
export const DEFAULT_BUDGETS = {
  rent: 1650,
  utilities: 240,
  groceries: 520,
  transport: 320,
  health: 140,
  dining: 300,
  entertainment: 160,
  shopping: 280,
  subscriptions: 60,
  personal: 90,
};

/** The income the 50/30/20 guide is worked out from; the seeded ledger's income sums to the same. */
export const DEFAULT_INCOME_BASIS = 5195;

/**
 * The seeded ledger: November 2026, 32 rows. `type` is 'income' or 'expense'; `amount` is a
 * positive dollar figure either way (the type carries the sign). Dates are ISO, day by day.
 */
export const SEED_TRANSACTIONS = [
  { id: 't01', date: '2026-11-01', description: 'Rent — Maple Court Apartments', category: 'rent', type: 'expense', amount: 1650.0 },
  { id: 't02', date: '2026-11-02', description: 'Groceries — GreenMart', category: 'groceries', type: 'expense', amount: 132.48 },
  { id: 't03', date: '2026-11-03', description: 'Salary — Northwind Studio', category: 'income', type: 'income', amount: 3200.0 },
  { id: 't04', date: '2026-11-03', description: 'Monthly transit pass — Metro', category: 'transport', type: 'expense', amount: 84.0 },
  { id: 't05', date: '2026-11-03', description: 'Music streaming — Sonata', category: 'subscriptions', type: 'expense', amount: 11.99 },
  { id: 't06', date: '2026-11-04', description: 'Electric bill — City Power', category: 'utilities', type: 'expense', amount: 86.4 },
  { id: 't07', date: '2026-11-06', description: 'Water & sewer — City Utilities', category: 'utilities', type: 'expense', amount: 42.15 },
  { id: 't08', date: '2026-11-06', description: 'Dinner — Osteria Luna', category: 'dining', type: 'expense', amount: 68.5 },
  { id: 't09', date: '2026-11-07', description: 'Pharmacy — CarePoint', category: 'health', type: 'expense', amount: 24.6 },
  { id: 't10', date: '2026-11-08', description: 'Fuel — Shell on 9th', category: 'transport', type: 'expense', amount: 52.3 },
  { id: 't11', date: '2026-11-08', description: 'Cinema tickets — Grand Theater', category: 'entertainment', type: 'expense', amount: 32.0 },
  { id: 't12', date: '2026-11-09', description: 'Groceries — GreenMart', category: 'groceries', type: 'expense', amount: 118.73 },
  { id: 't13', date: '2026-11-09', description: 'Video streaming — Fable TV', category: 'subscriptions', type: 'expense', amount: 15.49 },
  { id: 't14', date: '2026-11-11', description: 'Winter coat — NorthPeak', category: 'shopping', type: 'expense', amount: 129.99 },
  { id: 't15', date: '2026-11-12', description: 'Internet — Fiberline', category: 'utilities', type: 'expense', amount: 59.99 },
  { id: 't16', date: '2026-11-12', description: 'Haircut — Barber on 5th', category: 'personal', type: 'expense', amount: 35.0 },
  { id: 't17', date: '2026-11-13', description: 'Dental checkup copay', category: 'health', type: 'expense', amount: 45.0 },
  { id: 't18', date: '2026-11-15', description: 'Lunch — Noodle House', category: 'dining', type: 'expense', amount: 24.3 },
  { id: 't19', date: '2026-11-16', description: 'Car insurance — SafeRoad (quarterly)', category: 'transport', type: 'expense', amount: 186.0 },
  { id: 't20', date: '2026-11-17', description: 'Salary — City Clinic', category: 'income', type: 'income', amount: 1875.0 },
  { id: 't21', date: '2026-11-17', description: 'Concert — City Philharmonic', category: 'entertainment', type: 'expense', amount: 58.0 },
  { id: 't22', date: '2026-11-19', description: 'Groceries — GreenMart', category: 'groceries', type: 'expense', amount: 121.35 },
  { id: 't23', date: '2026-11-20', description: 'Fuel — Shell on 9th', category: 'transport', type: 'expense', amount: 47.85 },
  { id: 't24', date: '2026-11-20', description: 'Gym — FitWorks (monthly)', category: 'personal', type: 'expense', amount: 39.0 },
  { id: 't25', date: '2026-11-21', description: 'Freelance illustration payout', category: 'income', type: 'income', amount: 120.0 },
  { id: 't26', date: '2026-11-21', description: 'Dinner with friends — Tapas Bar Sol', category: 'dining', type: 'expense', amount: 92.4 },
  { id: 't27', date: '2026-11-22', description: 'Pharmacy — CarePoint', category: 'health', type: 'expense', amount: 18.95 },
  { id: 't28', date: '2026-11-24', description: 'Pans & towels — HomeStore', category: 'shopping', type: 'expense', amount: 56.2 },
  { id: 't29', date: '2026-11-24', description: 'Birthday gift for Mum', category: 'shopping', type: 'expense', amount: 45.0 },
  { id: 't30', date: '2026-11-26', description: 'Groceries — GreenMart', category: 'groceries', type: 'expense', amount: 96.18 },
  { id: 't31', date: '2026-11-26', description: 'Board game — Settlers expansion', category: 'entertainment', type: 'expense', amount: 44.99 },
  { id: 't32', date: '2026-11-28', description: 'Groceries — GreenMart', category: 'groceries', type: 'expense', amount: 88.64 },
];

/** Recurring bills: the standing orders and subscriptions that leave on a fixed day each month. */
export const SEED_BILLS = [
  { id: 'b1', name: 'Rent — Maple Court Apartments', day: 1, amount: 1650.0, category: 'rent' },
  { id: 'b2', name: 'Music streaming — Sonata', day: 3, amount: 11.99, category: 'subscriptions' },
  { id: 'b3', name: 'Electric — City Power', day: 4, amount: 86.4, category: 'utilities' },
  { id: 'b4', name: 'Water & sewer — City Utilities', day: 6, amount: 42.15, category: 'utilities' },
  { id: 'b5', name: 'Video streaming — Fable TV', day: 9, amount: 15.49, category: 'subscriptions' },
  { id: 'b6', name: 'Internet — Fiberline', day: 12, amount: 59.99, category: 'utilities' },
  { id: 'b7', name: 'Gym — FitWorks', day: 20, amount: 39.0, category: 'personal' },
];

/** Savings goals. `monthly` is the planned contribution the months-to-goal maths starts from. */
export const SEED_GOALS = [
  {
    id: 'g1',
    name: 'Emergency fund',
    target: 10000,
    saved: 6400,
    monthly: 450,
    note: 'Six months of essentials, kept in a separate savings account where it is hard to spend by accident.',
  },
  {
    id: 'g2',
    name: 'Holiday trip — Lisbon',
    target: 3200,
    saved: 1450,
    monthly: 250,
    note: 'Flights for two, a week in Alfama, and a food budget with no regrets in it.',
  },
  {
    id: 'g3',
    name: 'New laptop',
    target: 1800,
    saved: 620,
    monthly: 150,
    note: 'The current one runs for about an hour unplugged and sounds like a small aircraft under load.',
  },
];

// ------------------------------------------------------------------ small helpers

/** $1,234.56 — every dollar figure on the site goes through here. */
export function fmtMoney(n) {
  const sign = n < 0 ? '-' : '';
  const [whole, cents] = Math.abs(n).toFixed(2).split('.');
  return `${sign}$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}

/** $1,235 — whole dollars, for chart labels and other tight spots. */
export function fmtMoney0(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-11-04' → 'Nov 4'. Parses by hand so no timezone can shift the day. */
export function fmtDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

/** '2026-11-04' → 'Nov 4, 2026'. */
export function fmtDateLong(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** A Date → 'Jul 2027', for projected goal dates. */
export function fmtMonthYear(date) {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Escape a visitor-typed string before it goes into innerHTML. */
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

/** A fresh id for a visitor-added row. */
export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}
