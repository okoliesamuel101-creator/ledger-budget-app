(() => {
  'use strict';

  const STORAGE_KEY = 'ledger_pwa_v1';
  const CURRENCIES = {
    NGN: { symbol: '₦', locale: 'en-NG', decimals: 0 },
    USD: { symbol: '$', locale: 'en-US', decimals: 2 },
    GBP: { symbol: '£', locale: 'en-GB', decimals: 2 },
    EUR: { symbol: '€', locale: 'de-DE', decimals: 2 },
    GHS: { symbol: '₵', locale: 'en-GH', decimals: 2 },
    KES: { symbol: 'KSh ', locale: 'en-KE', decimals: 0 },
    ZAR: { symbol: 'R', locale: 'en-ZA', decimals: 2 }
  };
  const CHART_TOKENS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--chart-6'];

  const SCHEMA_VERSION = 7;

  const DEFAULT_CATEGORIES = [
    // Expenses (16 personal categories)
    { id: 'food', name: 'Food & Drinks', type: 'expense', token: '--chart-1', bucket: 'needs', short: 'FD', hint: 'Meals, water, mineral, yoghurt, snacks' },
    { id: 'data', name: 'Data', type: 'expense', token: '--chart-3', bucket: 'needs', short: 'DT' },
    { id: 'airtime', name: 'Airtime', type: 'expense', token: '--chart-5', bucket: 'needs', short: 'AT' },
    { id: 'transport', name: 'Transportation', type: 'expense', token: '--chart-2', bucket: 'needs', short: 'TR' },
    { id: 'bank_loan', name: 'Bank Loan', type: 'expense', token: '--chart-6', bucket: 'needs', short: 'BL', hint: 'Monthly bank loan repayment' },
    { id: 'subscriptions', name: 'Subscriptions', type: 'expense', token: '--chart-5', bucket: 'needs', short: 'SB', hint: 'Google email, AI tools, voiceover, etc.' },
    { id: 'family', name: 'Family Support', type: 'expense', token: '--chart-4', bucket: 'wants', short: 'FM', hint: 'Giving money to family' },
    { id: 'tithes', name: 'Tithes & Offering', type: 'expense', token: '--chart-1', bucket: 'wants', short: 'TO' },
    { id: 'charity', name: 'Charity & Alms', type: 'expense', token: '--chart-6', bucket: 'wants', short: 'CA' },
    { id: 'betting', name: 'Betting', type: 'expense', token: '--chart-4', bucket: 'wants', short: 'BT' },
    { id: 'toiletries', name: 'Soap & Toiletries', type: 'expense', token: '--chart-5', bucket: 'needs', short: 'ST', hint: 'Detergent, soap, toothpaste, cream, perfume' },
    { id: 'haircut', name: 'Haircut', type: 'expense', token: '--chart-2', bucket: 'wants', short: 'HC' },
    { id: 'clothes', name: 'Clothes', type: 'expense', token: '--chart-1', bucket: 'wants', short: 'CL' },
    { id: 'appliances', name: 'Home Appliances', type: 'expense', token: '--chart-3', bucket: 'wants', short: 'HA' },
    { id: 'savings', name: 'Savings', type: 'expense', token: '--success', bucket: 'savings', short: 'SV', hint: 'Money set aside for savings' },
    { id: 'money_lent', name: 'Money Lent', type: 'expense', token: '--muted', bucket: 'lending', short: 'ML', hint: 'Money lent to someone (to be paid back)' },
    // Income (11 personal categories)
    { id: 'salary', name: 'Salary', type: 'income', token: '--success', bucket: 'income', short: 'SL' },
    { id: 'youtube', name: 'YouTube Income', type: 'income', token: '--chart-4', bucket: 'income', short: 'YT' },
    { id: 'side_gig', name: 'Side Gig', type: 'income', token: '--chart-2', bucket: 'income', short: 'SG' },
    { id: 'book_sales', name: 'Book Sales', type: 'income', token: '--chart-1', bucket: 'income', short: 'BS', hint: 'Sales from your published books' },
    { id: 'gift', name: 'Gift / Sent Money', type: 'income', token: '--chart-3', bucket: 'income', short: 'GF', hint: 'Someone sent or gave you money' },
    { id: 'appraisal', name: 'Appraisal Bonus', type: 'income', token: '--chart-1', bucket: 'income', short: 'AB', hint: 'Company appraisal (twice a year)' },
    { id: 'profit_sharing', name: 'Profit Sharing', type: 'income', token: '--chart-5', bucket: 'income', short: 'PS', hint: 'Company profit sharing payout' },
    { id: 'housing_allowance', name: 'Housing Allowance', type: 'income', token: '--chart-6', bucket: 'income', short: 'HO', hint: 'Company housing payment' },
    { id: 'channel_sale', name: 'YouTube Channel Sale', type: 'income', token: '--chart-2', bucket: 'income', short: 'CS', hint: 'Selling a monetized YouTube channel' },
    { id: 'borrowed_money', name: 'Borrowed Money', type: 'income', token: '--muted', bucket: 'income', short: 'BM', hint: 'Money borrowed from colleagues or friends (to be repaid)' },
    { id: 'loan_repaid', name: 'Loan Repaid to Me', type: 'income', token: '--muted', bucket: 'income', short: 'LR', hint: 'Repayment received from someone you lent money to' }
  ];

  // Safe mapping when migrating any existing transactions saved under v1 default IDs
  const LEGACY_CATEGORY_MAP = {
    groceries: 'food',
    utilities: 'data',
    shopping: 'clothes',
    freelance: 'side_gig',
    business: 'youtube',
    investment: 'profit_sharing',
    housing: 'appliances',
    health: 'toiletries',
    entertainment: 'betting',
    other_exp: 'food',
    other_inc: 'gift'
  };

  function getRealToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const REAL_TODAY = getRealToday();
  const CURRENT_MONTH = REAL_TODAY.slice(0, 7);

  function monthShift(ym, delta) {
    const [y, m] = ym.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }

  function daysInMonth(ym) {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }

  function formatMonthTitle(ym) {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  function formatShortMonth(ym) {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#5a6d66';
  }

  function categoryInitials(cat) {
    if (cat && cat.short) return cat.short;
    const words = String(cat?.name || 'OT').replace(/&/g, '').trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return words[0].slice(0, 2).toUpperCase();
  }

  function buildSeedState() {
    const m0 = CURRENT_MONTH;
    const m1 = monthShift(m0, -1);
    const m2 = monthShift(m0, -2);
    const m3 = monthShift(m0, -3);
    const m4 = monthShift(m0, -4);
    const m5 = monthShift(m0, -5);
    const dim = daysInMonth(m0);
    const todayNum = Number(REAL_TODAY.slice(8, 10));
    const d = (day) => `${m0}-${String(Math.min(day, Math.max(1, todayNum), dim)).padStart(2, '0')}`;

    const defaultBudgetMap = {
      food: 65000,
      data: 15000,
      airtime: 8000,
      transport: 40000,
      bank_loan: 55000,
      subscriptions: 25000,
      family: 35000,
      tithes: 40000,
      charity: 10000,
      betting: 10000,
      toiletries: 20000,
      haircut: 5000,
      clothes: 25000,
      appliances: 20000,
      savings: 80000
    };

    return {
      schemaVersion: SCHEMA_VERSION,
      currency: 'NGN',
      theme: 'system',
      incomeTarget: 0,
      isSample: true,
      sampleBannerDismissed: false,
      installBannerDismissed: false,
      categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
      transactions: [
        // Current month income
        { id: uid('tx'), type: 'income', amount: 380000, categoryId: 'salary', date: d(1), note: 'Monthly salary', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 95000, categoryId: 'youtube', date: d(8), note: 'Monthly YouTube AdSense payout', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 45000, categoryId: 'side_gig', date: d(15), note: 'Side gig payment', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 20000, categoryId: 'gift', date: d(20), note: 'Friend sent me money', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 18000, categoryId: 'book_sales', date: d(21), note: 'Book copies sold', method: 'Bank Transfer' },

        // Current month expenses
        { id: uid('tx'), type: 'expense', amount: 55000, categoryId: 'bank_loan', date: d(2), note: 'Monthly bank loan repayment', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 18000, categoryId: 'subscriptions', date: d(2), note: 'Google, AI & voiceover subscriptions', method: 'Card' },
        { id: uid('tx'), type: 'expense', amount: 60000, categoryId: 'savings', date: d(2), note: 'Monthly savings deposit', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 38000, categoryId: 'tithes', date: d(2), note: 'Monthly tithe & offering', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 25000, categoryId: 'family', date: d(3), note: 'Sent home to family', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 12000, categoryId: 'data', date: d(4), note: 'Monthly data plan', method: 'Mobile Wallet' },
        { id: uid('tx'), type: 'expense', amount: 3000, categoryId: 'airtime', date: d(4), note: 'Airtime recharge', method: 'Mobile Wallet' },
        { id: uid('tx'), type: 'expense', amount: 18500, categoryId: 'food', date: d(5), note: 'Foodstuff & meals', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 14200, categoryId: 'toiletries', date: d(7), note: 'Detergent, soap, toothpaste & cream', method: 'Card' },
        { id: uid('tx'), type: 'expense', amount: 8500, categoryId: 'transport', date: d(9), note: 'Transport to work', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 3500, categoryId: 'haircut', date: d(11), note: 'Barbing haircut', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 5000, categoryId: 'betting', date: d(12), note: 'Weekend ticket', method: 'Mobile Wallet' },
        { id: uid('tx'), type: 'expense', amount: 6000, categoryId: 'charity', date: d(14), note: 'Charity & alms', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 18000, categoryId: 'clothes', date: d(17), note: 'New shirt & trousers', method: 'Card' },
        { id: uid('tx'), type: 'expense', amount: 16500, categoryId: 'food', date: d(19), note: 'Meals & groceries', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 11000, categoryId: 'transport', date: d(22), note: 'Commute & rides', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 3000, categoryId: 'food', date: d(todayNum), note: 'Lunch', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 2000, categoryId: 'transport', date: d(todayNum), note: 'Transport fare', method: 'Cash' },

        // Prior months (for 6-month trend)
        { id: uid('tx'), type: 'income', amount: 380000, categoryId: 'salary', date: `${m1}-01`, note: 'Monthly salary', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 110000, categoryId: 'youtube', date: `${m1}-22`, note: 'YouTube income', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 58000, categoryId: 'food', date: `${m1}-08`, note: 'Food for the month', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 34000, categoryId: 'transport', date: `${m1}-12`, note: 'Monthly transport', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 38000, categoryId: 'tithes', date: `${m1}-02`, note: 'Tithes & offering', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 30000, categoryId: 'family', date: `${m1}-05`, note: 'Family support', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 14000, categoryId: 'data', date: `${m1}-04`, note: 'Data bundles', method: 'Mobile Wallet' },
        { id: uid('tx'), type: 'expense', amount: 45000, categoryId: 'appliances', date: `${m1}-18`, note: 'Blender / fan', method: 'Card' },

        { id: uid('tx'), type: 'income', amount: 380000, categoryId: 'salary', date: `${m2}-01`, note: 'Monthly salary', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 250000, categoryId: 'channel_sale', date: `${m2}-15`, note: 'Sold monetized YouTube channel', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 62000, categoryId: 'food', date: `${m2}-10`, note: 'Food', method: 'Cash' },
        { id: uid('tx'), type: 'expense', amount: 40000, categoryId: 'family', date: `${m2}-12`, note: 'Family support', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 110000, categoryId: 'appliances', date: `${m2}-20`, note: 'Home appliance purchase', method: 'Bank Transfer' },

        { id: uid('tx'), type: 'income', amount: 380000, categoryId: 'salary', date: `${m3}-01`, note: 'Monthly salary', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 150000, categoryId: 'appraisal', date: `${m3}-19`, note: 'Mid-year appraisal bonus', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 210000, categoryId: 'food', date: `${m3}-10`, note: 'Monthly living expenses', method: 'Bank Transfer' },

        { id: uid('tx'), type: 'income', amount: 380000, categoryId: 'salary', date: `${m4}-01`, note: 'Monthly salary', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 80000, categoryId: 'profit_sharing', date: `${m4}-21`, note: 'Company profit sharing', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 195000, categoryId: 'food', date: `${m4}-14`, note: 'Monthly living expenses', method: 'Bank Transfer' },

        { id: uid('tx'), type: 'income', amount: 380000, categoryId: 'salary', date: `${m5}-01`, note: 'Monthly salary', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'income', amount: 120000, categoryId: 'housing_allowance', date: `${m5}-15`, note: 'Housing allowance', method: 'Bank Transfer' },
        { id: uid('tx'), type: 'expense', amount: 185000, categoryId: 'food', date: `${m5}-12`, note: 'Monthly living expenses', method: 'Bank Transfer' }
      ],
      budgets: {
        [m0]: { ...defaultBudgetMap },
        [m1]: { ...defaultBudgetMap }
      },
      templates: [
        { id: uid('tpl'), label: 'Food & Drinks', type: 'expense', amount: 3000, categoryId: 'food', method: 'Cash' },
        { id: uid('tpl'), label: 'Transport', type: 'expense', amount: 2000, categoryId: 'transport', method: 'Cash' },
        { id: uid('tpl'), label: 'Data', type: 'expense', amount: 5000, categoryId: 'data', method: 'Mobile Wallet' },
        { id: uid('tpl'), label: 'Airtime', type: 'expense', amount: 1000, categoryId: 'airtime', method: 'Mobile Wallet' }
      ]
    };
  }

  function migrateToSchemaV2(p) {
    // If the user hasn't cleared sample data yet, refresh cleanly to their personalized sample set
    if (p.isSample) {
      const fresh = buildSeedState();
      fresh.currency = p.currency || 'NGN';
      fresh.theme = p.theme || 'system';
      fresh.installBannerDismissed = Boolean(p.installBannerDismissed);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch {}
      return fresh;
    }

    // Preserve real user data while replacing old default categories with the personalized list
    const newIds = new Set(DEFAULT_CATEGORIES.map(c => c.id));
    const userCustomCats = (Array.isArray(p.categories) ? p.categories : [])
      .filter(c => String(c.id || '').startsWith('cat_') && !newIds.has(c.id));
    const mergedCats = [...DEFAULT_CATEGORIES.map(c => ({ ...c })), ...userCustomCats];
    const validIds = new Set(mergedCats.map(c => c.id));
    const mapId = (id, fallbackType) => {
      if (validIds.has(id)) return id;
      if (LEGACY_CATEGORY_MAP[id] && validIds.has(LEGACY_CATEGORY_MAP[id])) return LEGACY_CATEGORY_MAP[id];
      return fallbackType === 'income' ? 'gift' : 'food';
    };

    const migratedTxs = (p.transactions || []).map(tx => ({
      ...tx,
      categoryId: mapId(tx.categoryId, tx.type)
    }));

    const migratedBudgets = {};
    for (const [ym, map] of Object.entries(p.budgets || {})) {
      const next = {};
      for (const [cid, val] of Object.entries(map || {})) {
        const target = mapId(cid, 'expense');
        next[target] = (next[target] || 0) + (Number(val) || 0);
      }
      migratedBudgets[ym] = next;
    }

    const migratedTpls = (Array.isArray(p.templates) ? p.templates : []).map(tpl => ({
      ...tpl,
      categoryId: mapId(tpl.categoryId, tpl.type)
    }));

    const result = {
      schemaVersion: SCHEMA_VERSION,
      currency: p.currency || 'NGN',
      theme: p.theme || 'system',
      incomeTarget: Number(p.incomeTarget) || 0,
      isSample: false,
      sampleBannerDismissed: Boolean(p.sampleBannerDismissed),
      installBannerDismissed: Boolean(p.installBannerDismissed),
      categories: mergedCats,
      transactions: migratedTxs,
      budgets: migratedBudgets,
      templates: migratedTpls
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); } catch {}
    return result;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildSeedState();
      const p = JSON.parse(raw);
      if (!p || !Array.isArray(p.transactions) || !Array.isArray(p.categories)) return buildSeedState();
      if ((p.schemaVersion || 1) < SCHEMA_VERSION) {
        return migrateToSchemaV2(p);
      }
      return {
        schemaVersion: SCHEMA_VERSION,
        currency: p.currency || 'NGN',
        theme: p.theme || 'system',
        incomeTarget: Number(p.incomeTarget) || 0,
        isSample: Boolean(p.isSample),
        sampleBannerDismissed: Boolean(p.sampleBannerDismissed),
        installBannerDismissed: Boolean(p.installBannerDismissed),
        categories: p.categories,
        transactions: p.transactions,
        budgets: p.budgets || {},
        templates: Array.isArray(p.templates) ? p.templates : []
      };
    } catch {
      return buildSeedState();
    }
  }

  let state = loadState();
  let activeTab = 'overview';
  let selectedMonth = CURRENT_MONTH;
  let txFilters = { search: '', type: 'all', category: 'all', sort: 'date-desc' };
  let modalTxType = 'expense';
  let modalCatId = 'food';
  let catPickerToken = '--chart-1';
  let deferredInstallPrompt = null;
  let toastTimer = null;
  let dailyBarsMeta = [];
  let trendBarsMeta = [];

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function applyTheme() {
    if (state.theme === 'light' || state.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', state.theme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  function isStandaloneMode() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function updateInstallUI() {
    const installed = isStandaloneMode();
    const headerBtn = document.getElementById('headerInstallBtn');
    const banner = document.getElementById('installBanner');
    const nativeWrap = document.getElementById('nativeInstallWrap');

    headerBtn.classList.toggle('hidden', installed);
    nativeWrap.classList.toggle('hidden', !deferredInstallPrompt);
    banner.classList.toggle('hidden', installed || state.installBannerDismissed);
  }

  function updateNetworkUI() {
    const online = navigator.onLine;
    const dot = document.getElementById('netDot');
    const label = document.getElementById('netLabel');
    if (dot) dot.classList.toggle('is-offline', !online);
    if (label) label.textContent = online ? 'Online · Offline mode ready' : 'Offline · Saving locally';
  }

  function formatMoney(amount, opts = {}) {
    const cfg = CURRENCIES[state.currency] || CURRENCIES.NGN;
    const abs = Math.abs(Number(amount) || 0);
    const dec = opts.decimals !== undefined ? opts.decimals : (abs % 1 !== 0 ? 2 : cfg.decimals);
    const numStr = abs.toLocaleString(cfg.locale, { minimumFractionDigits: dec, maximumFractionDigits: Math.max(dec, 2) });
    const sign = amount < 0 ? '-' : (opts.plus && amount > 0 ? '+' : '');
    return `${sign}${cfg.symbol}${numStr}`;
  }

  function formatCompact(amount) {
    const cfg = CURRENCIES[state.currency] || CURRENCIES.NGN;
    const abs = Math.abs(Number(amount) || 0);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1_000_000) return `${sign}${cfg.symbol}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (abs >= 1_000) return `${sign}${cfg.symbol}${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
    return `${sign}${cfg.symbol}${Math.round(abs)}`;
  }

  function getCategory(id) {
    return state.categories.find(c => c.id === id) || { id, name: 'Other', type: 'expense', token: '--muted', bucket: 'wants' };
  }

  function getMonthTransactions(ym = selectedMonth) {
    return state.transactions.filter(tx => tx.date && tx.date.startsWith(ym));
  }

  function getMonthBudgets(ym = selectedMonth) {
    return state.budgets[ym] || {};
  }

  function setCategoryBudget(ym, catId, amount) {
    if (!state.budgets[ym]) state.budgets[ym] = {};
    state.budgets[ym][catId] = Math.max(0, Number(amount) || 0);
    saveState();
  }

  function getMonthStats(ym = selectedMonth) {
    const txs = getMonthTransactions(ym);
    let income = 0, expense = 0;
    const byCategory = {};
    for (const tx of txs) {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income') income += amt;
      else {
        expense += amt;
        byCategory[tx.categoryId] = (byCategory[tx.categoryId] || 0) + amt;
      }
    }
    const budgets = getMonthBudgets(ym);
    const totalBudget = state.categories.filter(c => c.type === 'expense').reduce((s, c) => s + (Number(budgets[c.id]) || 0), 0);
    const dim = daysInMonth(ym);
    let elapsedDays = dim, remainingDays = 0;
    if (ym === CURRENT_MONTH) {
      elapsedDays = Math.max(1, Math.min(dim, Number(REAL_TODAY.slice(8, 10))));
      remainingDays = Math.max(0, dim - elapsedDays + 1);
    } else if (ym > CURRENT_MONTH) {
      elapsedDays = 0;
      remainingDays = dim;
    }
    return { txs, income, expense, net: income - expense, byCategory, budgets, totalBudget, budgetLeft: totalBudget - expense, dim, elapsedDays, remainingDays };
  }

  function formatDateHeader(iso) {
    if (iso === REAL_TODAY) return 'Today';
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const tp = REAL_TODAY.split('-').map(Number);
    const yest = new Date(tp[0], tp[1] - 1, tp[2] - 1);
    if (dt.getTime() === yest.getTime()) return 'Yesterday';
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function showToast(msg, undoFn = null) {
    const area = document.getElementById('toastArea');
    area.innerHTML = '';
    if (toastTimer) clearTimeout(toastTimer);
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="truncate">${esc(msg)}</span>${undoFn ? '<button type="button" id="toastUndoBtn" class="link-btn">Undo</button>' : ''}`;
    area.appendChild(el);
    const ub = document.getElementById('toastUndoBtn');
    if (ub) ub.addEventListener('click', () => { undoFn(); area.innerHTML = ''; clearTimeout(toastTimer); });
    toastTimer = setTimeout(() => { area.innerHTML = ''; }, 4500);
  }

  function setTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.setAttribute('aria-selected', btn.dataset.tab === tabName ? 'true' : 'false');
    });
    document.querySelectorAll('[role="tabpanel"]').forEach(p => {
      p.classList.toggle('hidden', p.id !== `view-${tabName}`);
    });
    render();
    requestAnimationFrame(() => {
      if (tabName === 'overview') drawDailyChart();
      if (tabName === 'insights') drawTrendChart();
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderHeader() {
    const title = formatMonthTitle(selectedMonth);
    document.getElementById('monthLabelBtn').textContent = title;
    document.getElementById('monthLabelBtnMobile').textContent = title;
    document.getElementById('txCountBadge').textContent = String(getMonthTransactions(selectedMonth).length);
    document.getElementById('sampleBanner').classList.toggle('hidden', !(state.isSample && !state.sampleBannerDismissed));
    updateInstallUI();
  }

  function renderTxRow(tx, opts = {}) {
    const cat = getCategory(tx.categoryId);
    const isInc = tx.type === 'income';
    return `
      <div class="tx-row" data-edit-tx="${esc(tx.id)}">
        <div class="tx-main">
          <div class="tx-avatar" style="background: color-mix(in srgb, var(${cat.token}) 15%, transparent); color: var(${cat.token});">
            ${esc(categoryInitials(cat))}
          </div>
          <div style="min-width: 0;">
            <div class="tx-title truncate">${esc(tx.note || cat.name)}</div>
            <div class="tx-meta truncate">${esc(cat.name)} · ${esc(tx.method || 'Cash')}${opts.showDate ? ` · ${esc(formatDateHeader(tx.date))}` : ''}</div>
          </div>
        </div>
        <div class="tx-amount tabular-nums" style="color: ${isInc ? 'var(--success)' : 'var(--fg)'};">
          ${isInc ? '+' : '-'}${formatMoney(tx.amount)}
        </div>
      </div>
    `;
  }

  function renderOverview() {
    const stats = getMonthStats(selectedMonth);
    const savingsRate = stats.income > 0 ? Math.round((stats.net / stats.income) * 100) : 0;
    const budgetPct = stats.totalBudget > 0 ? Math.round((stats.expense / stats.totalBudget) * 100) : 0;
    const timePct = stats.dim > 0 ? Math.round((stats.elapsedDays / stats.dim) * 100) : 0;
    const prevStats = getMonthStats(monthShift(selectedMonth, -1));
    const incDelta = prevStats.income > 0 ? Math.round(((stats.income - prevStats.income) / prevStats.income) * 100) : null;
    const expDelta = prevStats.expense > 0 ? Math.round(((stats.expense - prevStats.expense) / prevStats.expense) * 100) : null;

    let paceMsg = 'Set limits to track pace';
    let paceColor = 'var(--muted)';
    if (stats.totalBudget > 0) {
      if (stats.budgetLeft < 0) { paceMsg = `Over by ${formatCompact(Math.abs(stats.budgetLeft))}`; paceColor = 'var(--error)'; }
      else if (selectedMonth === CURRENT_MONTH && stats.remainingDays > 0) {
        paceMsg = `${formatCompact(stats.budgetLeft / stats.remainingDays)}/day left`;
        paceColor = budgetPct > timePct + 5 ? 'var(--warning)' : 'var(--success)';
      } else paceMsg = `${budgetPct}% of planned`;
    }

    document.getElementById('kpiGrid').innerHTML = `
      <div class="card kpi-card">
        <div class="kpi-top"><span>Income</span>${incDelta !== null ? `<span class="badge ${incDelta >= 0 ? 'tint-success' : 'tint-error'} tabular-nums">${incDelta >= 0 ? '+' : ''}${incDelta}%</span>` : ''}</div>
        <div class="kpi-value tabular-nums">${formatMoney(stats.income)}</div>
        <div class="kpi-sub">${stats.txs.filter(t => t.type === 'income').length} entries</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-top"><span>Expenses</span>${expDelta !== null ? `<span class="badge ${expDelta <= 0 ? 'tint-success' : 'tint-error'} tabular-nums">${expDelta >= 0 ? '+' : ''}${expDelta}%</span>` : ''}</div>
        <div class="kpi-value tabular-nums">${formatMoney(stats.expense)}</div>
        <div class="kpi-sub">${formatCompact(stats.elapsedDays > 0 ? stats.expense / stats.elapsedDays : 0)}/day avg</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-top"><span>Net Saved</span><span class="badge ${stats.net >= 0 ? 'tint-success' : 'tint-error'} tabular-nums">${savingsRate}%</span></div>
        <div class="kpi-value tabular-nums" style="color: ${stats.net >= 0 ? 'var(--success)' : 'var(--error)'}">${formatMoney(stats.net, { plus: stats.net > 0 })}</div>
        <div class="kpi-sub">Income − expenses</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-top"><span>Budget Left</span>${stats.totalBudget > 0 ? `<span class="badge ${budgetPct >= 100 ? 'tint-error' : budgetPct >= 80 ? 'tint-warning' : 'tint-primary'} tabular-nums">${budgetPct}%</span>` : ''}</div>
        <div class="kpi-value tabular-nums">${stats.totalBudget > 0 ? formatMoney(stats.budgetLeft) : '—'}</div>
        <div class="kpi-sub" style="color: ${paceColor};">${paceMsg}</div>
      </div>
    `;

    const quickList = document.getElementById('quickStripList');
    quickList.innerHTML = state.templates.length === 0
      ? `<span class="sec-sub">Add shortcuts under Insights to log daily spending in one tap.</span>`
      : state.templates.map(tpl => {
          const cat = getCategory(tpl.categoryId);
          return `<button type="button" data-quick-tpl="${esc(tpl.id)}" class="quick-chip">
            <span class="cat-dot" style="background: var(${cat.token});"></span>
            <span>${esc(tpl.label)}</span>
            <span class="tabular-nums" style="color: var(--muted);">${tpl.type === 'income' ? '+' : '-'}${formatCompact(tpl.amount)}</span>
          </button>`;
        }).join('');

    document.getElementById('cashflowSubtitle').textContent = `Income vs expenses across ${formatMonthTitle(selectedMonth)}`;
    renderDonut(stats);

    const expCats = state.categories.filter(c => c.type === 'expense').map(c => {
      const spent = stats.byCategory[c.id] || 0;
      const limit = Number(stats.budgets[c.id]) || 0;
      return { ...c, spent, limit, ratio: limit > 0 ? spent / limit : 0 };
    }).filter(c => c.limit > 0 || c.spent > 0).sort((a, b) => b.ratio - a.ratio || b.spent - a.spent).slice(0, 5);

    document.getElementById('pulseSubtitle').textContent = stats.totalBudget > 0
      ? `${formatMoney(stats.expense)} of ${formatMoney(stats.totalBudget)} planned`
      : 'No limits set yet';

    document.getElementById('budgetPulseList').innerHTML = expCats.length === 0
      ? `<div class="empty-state">Set a budget or log an expense to see progress.</div>`
      : expCats.map(c => {
          const pct = c.limit > 0 ? Math.round((c.spent / c.limit) * 100) : 0;
          const color = c.limit === 0 ? 'var(--muted)' : pct >= 100 ? 'var(--error)' : pct >= 80 ? 'var(--warning)' : 'var(--success)';
          return `<div style="display:flex; flex-direction:column; gap:6px;">
            <div class="flex-between" style="font-size:12.5px;">
              <span class="row-gap truncate" style="font-weight:600;"><span class="cat-dot" style="background: var(${c.token});"></span><span class="truncate">${esc(c.name)}</span></span>
              <span class="tabular-nums"><strong>${formatMoney(c.spent)}</strong><span style="color:var(--muted);">${c.limit > 0 ? ` / ${formatCompact(c.limit)}` : ''}</span></span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${c.limit > 0 ? Math.min(100, pct) : 100}%; background:${color};"></div></div>
          </div>`;
        }).join('');

    const recent = [...stats.txs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6);
    document.getElementById('recentTxList').innerHTML = recent.length === 0
      ? `<div class="empty-state">No entries yet for ${formatMonthTitle(selectedMonth)}.</div>`
      : recent.map(tx => renderTxRow(tx, { showDate: true })).join('');

    drawDailyChart();
  }

  function renderDonut(stats) {
    const el = document.getElementById('donutContainer');
    const entries = Object.entries(stats.byCategory).map(([id, amt]) => ({ cat: getCategory(id), amount: amt })).sort((a, b) => b.amount - a.amount);
    if (!entries.length || stats.expense <= 0) {
      el.innerHTML = `<div class="empty-state">Log an expense to see your category mix.</div>`;
      return;
    }
    const top = entries.slice(0, 5);
    const other = entries.slice(5).reduce((s, e) => s + e.amount, 0);
    if (other > 0) top.push({ cat: { id: '_other', name: 'Other', token: '--muted' }, amount: other });
    const r = 54, cx = 72, cy = 72, circ = 2 * Math.PI * r;
    let offset = 0;
    const slices = top.map(item => {
      const f = item.amount / stats.expense;
      const dash = Math.max(0, f * circ - 2);
      const s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(${item.cat.token})" stroke-width="18" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" data-filter-cat="${esc(item.cat.id)}" style="cursor:pointer;" />`;
      offset += f * circ;
      return s;
    }).join('');
    el.innerHTML = `
      <svg viewBox="0 0 144 144" width="144" height="144" role="img" aria-label="Spending breakdown">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="color-mix(in srgb, var(--fg) 8%, transparent)" stroke-width="18" />
        ${slices}
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="var(--muted)" font-size="12">Spent</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="var(--fg)" font-size="13" font-weight="700">${formatCompact(stats.expense)}</text>
      </svg>
      <div class="donut-legend">
        ${top.map(item => `<button type="button" class="donut-row" data-filter-cat="${esc(item.cat.id)}">
          <span class="row-gap truncate"><span class="cat-dot" style="background: var(${item.cat.token});"></span><span class="truncate">${esc(item.cat.name)}</span></span>
          <span class="tabular-nums" style="color:var(--muted);">${Math.round((item.amount / stats.expense) * 100)}% · <strong style="color:var(--fg);">${formatCompact(item.amount)}</strong></span>
        </button>`).join('')}
      </div>
    `;
  }

  function renderTransactions() {
    const sel = document.getElementById('txCategoryFilter');
    const prev = txFilters.category;
    sel.innerHTML = `<option value="all">All categories</option>` + state.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    sel.value = [...sel.options].some(o => o.value === prev) ? prev : 'all';
    txFilters.category = sel.value;

    document.querySelectorAll('[data-typefilter]').forEach(b => b.classList.toggle('active', b.dataset.typefilter === txFilters.type));

    const q = txFilters.search.trim().toLowerCase();
    const list = getMonthTransactions(selectedMonth).filter(tx => {
      if (txFilters.type !== 'all' && tx.type !== txFilters.type) return false;
      if (txFilters.category !== 'all' && tx.categoryId !== txFilters.category) return false;
      if (q) {
        const hay = `${tx.note || ''} ${getCategory(tx.categoryId).name} ${tx.method || ''} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (txFilters.sort === 'date-asc') return a.date.localeCompare(b.date);
      if (txFilters.sort === 'amount-desc') return b.amount - a.amount;
      if (txFilters.sort === 'amount-asc') return a.amount - b.amount;
      return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
    });

    const inc = list.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const exp = list.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    document.getElementById('txSummaryStrip').innerHTML = `
      <span style="color:var(--muted);"><strong style="color:var(--fg);">${list.length}</strong> entries</span>
      <span class="row-gap tabular-nums" style="gap:12px;">
        <span style="color:var(--success); font-weight:600;">+${formatMoney(inc)}</span>
        <span style="color:var(--error); font-weight:600;">-${formatMoney(exp)}</span>
      </span>
    `;

    const wrap = document.getElementById('txGroupedContainer');
    if (!list.length) {
      wrap.innerHTML = `<div class="card empty-state">No matching entries found for ${formatMonthTitle(selectedMonth)}.</div>`;
      return;
    }
    if (txFilters.sort.startsWith('amount')) {
      wrap.innerHTML = `<div class="card day-body tx-list">${list.map(t => renderTxRow(t, { showDate: true })).join('')}</div>`;
      return;
    }
    const groups = new Map();
    for (const tx of list) {
      if (!groups.has(tx.date)) groups.set(tx.date, []);
      groups.get(tx.date).push(tx);
    }
    wrap.innerHTML = [...groups.entries()].map(([date, items]) => {
      const di = items.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
      const de = items.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
      return `<div class="card day-card">
        <div class="day-head">
          <strong>${esc(formatDateHeader(date))}</strong>
          <span class="row-gap tabular-nums" style="gap:10px;">
            ${di > 0 ? `<span style="color:var(--success); font-weight:600;">+${formatMoney(di)}</span>` : ''}
            ${de > 0 ? `<span style="color:var(--error); font-weight:600;">-${formatMoney(de)}</span>` : ''}
          </span>
        </div>
        <div class="day-body tx-list">${items.map(t => renderTxRow(t)).join('')}</div>
      </div>`;
    }).join('');
  }

  function renderBudget() {
    const stats = getMonthStats(selectedMonth);
    const baseInc = state.incomeTarget > 0 ? state.incomeTarget : stats.income;
    const unalloc = baseInc - stats.totalBudget;
    const pct = stats.totalBudget > 0 ? Math.round((stats.expense / stats.totalBudget) * 100) : 0;
    const timePct = stats.dim > 0 ? Math.round((stats.elapsedDays / stats.dim) * 100) : 0;
    const pColor = pct >= 100 ? 'var(--error)' : pct > timePct + 5 ? 'var(--warning)' : 'var(--success)';

    document.getElementById('budgetSummaryStats').innerHTML = `
      <div class="stat-mini"><div class="stat-mini-label">${state.incomeTarget > 0 ? 'Income goal' : 'Income'}</div><div class="stat-mini-val tabular-nums">${formatMoney(baseInc)}</div></div>
      <div class="stat-mini"><div class="stat-mini-label">Budgeted</div><div class="stat-mini-val tabular-nums">${formatMoney(stats.totalBudget)}</div></div>
      <div class="stat-mini"><div class="stat-mini-label">Actual spent</div><div class="stat-mini-val tabular-nums" style="color:${pct >= 100 ? 'var(--error)' : 'var(--fg)'}">${formatMoney(stats.expense)}</div></div>
      <div class="stat-mini"><div class="stat-mini-label">${unalloc >= 0 ? 'Unallocated' : 'Over-allocated'}</div><div class="stat-mini-val tabular-nums" style="color:${unalloc >= 0 ? 'var(--success)' : 'var(--warning)'}">${formatMoney(Math.abs(unalloc))}</div></div>
    `;

    document.getElementById('pacingBarWrap').innerHTML = `
      <div class="flex-between" style="font-size:12px;">
        <strong>Spending pace</strong>
        <span class="tabular-nums" style="color:var(--muted);"><strong style="color:${pColor}">${pct}% spent</strong> · Day ${stats.elapsedDays}/${stats.dim}</span>
      </div>
      <div class="progress-track" style="height:10px;">
        <div class="progress-fill" style="width:${Math.min(100, pct)}%; background:${pColor};"></div>
        ${selectedMonth === CURRENT_MONTH ? `<div style="position:absolute; top:0; bottom:0; left:${timePct}%; width:2px; background:var(--fg); opacity:0.75;"></div>` : ''}
      </div>
      <div style="font-size:12px; color:var(--muted);">
        ${stats.totalBudget === 0
          ? 'Enter limits below or tap Suggest 50/30/20 to build a quick plan.'
          : stats.budgetLeft >= 0
            ? `${formatMoney(stats.budgetLeft)} left${stats.remainingDays > 0 ? ` · safe allowance <strong>${formatMoney(stats.budgetLeft / stats.remainingDays)}/day</strong>` : ''}`
            : `Over monthly budget by <strong>${formatMoney(Math.abs(stats.budgetLeft))}</strong>.`}
      </div>
    `;

    document.getElementById('budgetCategoriesGrid').innerHTML = state.categories.filter(c => c.type === 'expense').map(cat => {
      const spent = stats.byCategory[cat.id] || 0;
      const limit = Number(stats.budgets[cat.id]) || 0;
      const left = limit - spent;
      const cpct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const bColor = limit === 0 ? 'var(--muted)' : cpct >= 100 ? 'var(--error)' : cpct >= 80 ? 'var(--warning)' : 'var(--success)';
      return `<div class="card" style="display:flex; flex-direction:column; gap:11px;">
        <div class="flex-between">
          <div style="min-width:0;">
            <button type="button" data-filter-cat="${esc(cat.id)}" class="row-gap" style="font-weight:700; font-size:14px;">
              <span class="cat-dot" style="background: var(${cat.token}); width:11px; height:11px;"></span>
              <span>${esc(cat.name)}</span>
            </button>
            ${cat.hint ? `<div class="sec-sub" style="margin-left:19px;">${esc(cat.hint)}</div>` : ''}
          </div>
          <span class="badge ${limit === 0 ? 'tint-muted' : cpct >= 100 ? 'tint-error' : cpct >= 80 ? 'tint-warning' : 'tint-success'} tabular-nums">${limit === 0 ? 'No limit' : `${cpct}%`}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${limit > 0 ? Math.min(100, cpct) : (spent > 0 ? 100 : 0)}%; background:${bColor};"></div></div>
        <div class="flex-between" style="font-size:12px;">
          <span class="tabular-nums"><strong>${formatMoney(spent)}</strong> <span style="color:var(--muted);">${limit > 0 ? (left >= 0 ? `· ${formatCompact(left)} left` : `· over ${formatCompact(Math.abs(left))}`) : ''}</span></span>
          <label class="row-gap" style="color:var(--muted);">Limit <input type="number" min="0" step="500" inputmode="decimal" value="${limit || ''}" placeholder="0" data-budget-input="${esc(cat.id)}" class="input tabular-nums" style="width:104px; padding:5px 9px; text-align:right; font-size:12.5px;" /></label>
        </div>
      </div>`;
    }).join('');
  }

  function renderInsights() {
    const stats = getMonthStats(selectedMonth);
    const projected = stats.elapsedDays > 0 ? (stats.expense / stats.elapsedDays) * stats.dim : 0;
    const byDay = {};
    for (const t of stats.txs) if (t.type === 'expense') byDay[t.date] = (byDay[t.date] || 0) + Number(t.amount);
    const peak = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
    const overCount = state.categories.filter(c => c.type === 'expense' && (stats.budgets[c.id] || 0) > 0 && (stats.byCategory[c.id] || 0) > stats.budgets[c.id]).length;

    document.getElementById('insightsHighlights').innerHTML = `
      <div class="card"><div class="stat-mini-label">Projected month-end</div><div class="stat-mini-val tabular-nums">${formatMoney(projected)}</div></div>
      <div class="card"><div class="stat-mini-label">Highest spend day</div><div class="stat-mini-val tabular-nums">${peak ? formatMoney(peak[1]) : '—'}</div><div class="kpi-sub">${peak ? formatDateHeader(peak[0]) : 'No expenses yet'}</div></div>
      <div class="card"><div class="stat-mini-label">Budget status</div><div class="stat-mini-val" style="color:${overCount > 0 ? 'var(--error)' : 'var(--success)'}">${overCount === 0 ? 'On track' : `${overCount} over`}</div></div>
    `;

    const rate = stats.income > 0 ? Math.round((stats.net / stats.income) * 100) : 0;
    const rc = rate >= 20 ? 'var(--success)' : rate > 0 ? 'var(--warning)' : 'var(--error)';
    document.getElementById('savingsRatePanel').innerHTML = `
      <div style="text-align:center;">
        <div class="tabular-nums" style="font-size:38px; font-weight:800; color:${rc}; line-height:1.05;">${stats.income > 0 ? `${rate}%` : '—'}</div>
        <div class="kpi-sub" style="margin-top:4px;">${rate >= 20 ? 'Strong savings cushion' : rate > 0 ? 'Aim for 20%+ saved' : 'Record income to calculate'}</div>
      </div>
      <div class="progress-track" style="height:10px;"><div class="progress-fill" style="width:${Math.max(0, Math.min(100, rate))}%; background:${rc};"></div></div>
      <div class="divider-t" style="display:flex; flex-direction:column; gap:5px; font-size:12.5px;">
        <div class="flex-between"><span style="color:var(--muted);">Income</span><strong class="tabular-nums">${formatMoney(stats.income)}</strong></div>
        <div class="flex-between"><span style="color:var(--muted);">Expenses</span><strong class="tabular-nums">${formatMoney(stats.expense)}</strong></div>
        <div class="flex-between"><span style="color:var(--muted);">Net kept</span><strong class="tabular-nums" style="color:${rc}">${formatMoney(stats.net, { plus: stats.net > 0 })}</strong></div>
      </div>
    `;

    const ranked = Object.entries(stats.byCategory).map(([id, amount]) => ({ cat: getCategory(id), amount })).sort((a, b) => b.amount - a.amount);
    document.getElementById('topCategoriesList').innerHTML = !ranked.length
      ? `<div class="empty-state">No spending recorded yet.</div>`
      : ranked.slice(0, 7).map(item => {
          const share = stats.expense > 0 ? Math.round((item.amount / stats.expense) * 100) : 0;
          return `<div style="display:flex; flex-direction:column; gap:5px;">
            <div class="flex-between" style="font-size:12.5px;"><strong>${esc(item.cat.name)}</strong><span class="tabular-nums">${formatMoney(item.amount)} <span style="color:var(--muted);">(${share}%)</span></span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${share}%; background: var(${item.cat.token});"></div></div>
          </div>`;
        }).join('');

    document.getElementById('templatesManagerList').innerHTML = !state.templates.length
      ? `<div class="empty-state">Create shortcuts for daily items like transport or lunch.</div>`
      : state.templates.map(tpl => {
          const cat = getCategory(tpl.categoryId);
          return `<div class="tx-row" style="cursor:default;">
            <div class="tx-main">
              <span class="cat-dot" style="background: var(${cat.token});"></span>
              <div style="min-width:0;">
                <div class="tx-title truncate">${esc(tpl.label)}</div>
                <div class="tx-meta">${esc(cat.name)} · ${tpl.type === 'income' ? '+' : '-'}${formatMoney(tpl.amount)}</div>
              </div>
            </div>
            <div class="row-gap">
              <button type="button" data-quick-tpl="${esc(tpl.id)}" class="btn-secondary" style="padding:5px 10px;">Log</button>
              <button type="button" data-del-tpl="${esc(tpl.id)}" class="icon-btn" aria-label="Delete shortcut">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
              </button>
            </div>
          </div>`;
        }).join('');

    drawTrendChart();
  }

  function prepCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, w: rect.width, h: rect.height };
  }

  function drawDailyChart() {
    const canvas = document.getElementById('dailyChart');
    if (!canvas || activeTab !== 'overview') return;
    const setup = prepCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const muted = cssVar('--muted'), grid = cssVar('--border-subtle');
    const incC = cssVar('--success'), expC = cssVar('--error');
    const dim = daysInMonth(selectedMonth);
    const incD = new Array(dim).fill(0), expD = new Array(dim).fill(0);
    for (const tx of getMonthTransactions(selectedMonth)) {
      const i = Number(tx.date.slice(8, 10)) - 1;
      if (i >= 0 && i < dim) (tx.type === 'income' ? incD : expD)[i] += Number(tx.amount);
    }
    const maxVal = Math.max(1000, ...incD, ...expD);
    const padL = 48, padR = 8, padT = 10, padB = 24;
    const plotW = w - padL - padR, plotH = h - padT - padB;
    ctx.clearRect(0, 0, w, h);
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH - (plotH * i) / 4;
      ctx.strokeStyle = grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillStyle = muted; ctx.textAlign = 'right';
      ctx.fillText(i === 0 ? '0' : formatCompact((maxVal * i) / 4), padL - 7, y);
    }
    const slotW = plotW / dim;
    const barW = Math.max(2, Math.min(7, (slotW - 2) / 2));
    const step = w < 420 ? 5 : 3;
    dailyBarsMeta = [];
    for (let i = 0; i < dim; i++) {
      const cx = padL + i * slotW + slotW / 2;
      if (incD[i] > 0) {
        const ih = Math.max(2, (incD[i] / maxVal) * plotH);
        ctx.fillStyle = incC; ctx.beginPath();
        ctx.roundRect(cx - barW - 0.5, padT + plotH - ih, barW, ih, [2, 2, 0, 0]); ctx.fill();
      }
      if (expD[i] > 0) {
        const eh = Math.max(2, (expD[i] / maxVal) * plotH);
        ctx.fillStyle = expC; ctx.beginPath();
        ctx.roundRect(cx + 0.5, padT + plotH - eh, barW, eh, [2, 2, 0, 0]); ctx.fill();
      }
      const dn = i + 1;
      if (dn === 1 || dn === dim || dn % step === 0) {
        ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.fillText(String(dn), cx, h - 9);
      }
      dailyBarsMeta.push({ x0: padL + i * slotW, x1: padL + (i + 1) * slotW, day: dn, income: incD[i], expense: expD[i] });
    }
  }

  function drawTrendChart() {
    const canvas = document.getElementById('trendChart');
    if (!canvas || activeTab !== 'insights') return;
    const setup = prepCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const muted = cssVar('--muted'), grid = cssVar('--border-subtle');
    const incC = cssVar('--success'), expC = cssVar('--error');
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const ym = monthShift(selectedMonth, -i);
      const s = getMonthStats(ym);
      months.push({ ym, label: formatShortMonth(ym), income: s.income, expense: s.expense });
    }
    const maxVal = Math.max(1000, ...months.map(m => Math.max(m.income, m.expense)));
    const padL = 50, padR = 10, padT = 10, padB = 26;
    const plotW = w - padL - padR, plotH = h - padT - padB;
    ctx.clearRect(0, 0, w, h);
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH - (plotH * i) / 4;
      ctx.strokeStyle = grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillStyle = muted; ctx.textAlign = 'right';
      ctx.fillText(i === 0 ? '0' : formatCompact((maxVal * i) / 4), padL - 7, y);
    }
    const slotW = plotW / months.length;
    const barW = Math.min(22, Math.max(9, (slotW - 16) / 2));
    trendBarsMeta = [];
    months.forEach((m, i) => {
      const cx = padL + i * slotW + slotW / 2;
      const ih = (m.income / maxVal) * plotH;
      const eh = (m.expense / maxVal) * plotH;
      ctx.fillStyle = incC; ctx.beginPath(); ctx.roundRect(cx - barW - 2, padT + plotH - ih, barW, Math.max(2, ih), [3, 3, 0, 0]); ctx.fill();
      ctx.fillStyle = expC; ctx.beginPath(); ctx.roundRect(cx + 2, padT + plotH - eh, barW, Math.max(2, eh), [3, 3, 0, 0]); ctx.fill();
      ctx.fillStyle = m.ym === selectedMonth ? cssVar('--fg') : muted; ctx.textAlign = 'center'; ctx.fillText(m.label, cx, h - 10);
      trendBarsMeta.push({ x0: padL + i * slotW, x1: padL + (i + 1) * slotW, ...m });
    });
  }

  function attachTooltip(id, getMeta, buildHtml) {
    const canvas = document.getElementById(id);
    const tip = document.getElementById('chartTooltip');
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const hit = getMeta().find(m => e.clientX - r.left >= m.x0 && e.clientX - r.left <= m.x1);
      if (!hit) { tip.classList.remove('visible'); return; }
      tip.innerHTML = buildHtml(hit);
      tip.classList.add('visible');
      tip.style.left = `${Math.min(window.innerWidth - 165, Math.max(12, e.clientX + 10))}px`;
      tip.style.top = `${Math.max(12, e.clientY - 58)}px`;
    });
    canvas.addEventListener('pointerleave', () => tip.classList.remove('visible'));
  }

  function render() {
    renderHeader();
    if (activeTab === 'overview') renderOverview();
    else if (activeTab === 'transactions') renderTransactions();
    else if (activeTab === 'budget') renderBudget();
    else if (activeTab === 'insights') renderInsights();
  }

  function openTxModal(editTx = null, presetType = 'expense') {
    const cfg = CURRENCIES[state.currency] || CURRENCIES.NGN;
    document.getElementById('txCurrencyPrefix').textContent = cfg.symbol.trim();
    if (editTx) {
      document.getElementById('txModalTitle').textContent = 'Edit transaction';
      document.getElementById('txEditId').value = editTx.id;
      modalTxType = editTx.type;
      modalCatId = editTx.categoryId;
      document.getElementById('txAmount').value = editTx.amount;
      document.getElementById('txDate').value = editTx.date;
      document.getElementById('txMethod').value = editTx.method || 'Bank Transfer';
      document.getElementById('txNote').value = editTx.note || '';
      document.getElementById('txDeleteBtn').classList.remove('hidden');
      document.getElementById('txSaveAnotherBtn').classList.add('hidden');
    } else {
      document.getElementById('txModalTitle').textContent = 'Record transaction';
      document.getElementById('txEditId').value = '';
      modalTxType = presetType;
      modalCatId = state.categories.find(c => c.type === presetType)?.id || '';
      document.getElementById('txAmount').value = '';
      document.getElementById('txDate').value = selectedMonth === CURRENT_MONTH ? REAL_TODAY : `${selectedMonth}-01`;
      document.getElementById('txMethod').value = 'Bank Transfer';
      document.getElementById('txNote').value = '';
      document.getElementById('txDeleteBtn').classList.add('hidden');
      document.getElementById('txSaveAnotherBtn').classList.remove('hidden');
    }
    syncTxTypeUI();
    document.getElementById('txModal').classList.remove('hidden');
    setTimeout(() => document.getElementById('txAmount').focus(), 80);
  }

  function syncTxTypeUI() {
    const exp = document.getElementById('txTypeExpense');
    const inc = document.getElementById('txTypeIncome');
    exp.style.background = modalTxType === 'expense' ? 'var(--error)' : 'transparent';
    exp.style.color = modalTxType === 'expense' ? '#fff' : 'var(--muted)';
    inc.style.background = modalTxType === 'income' ? 'var(--success)' : 'transparent';
    inc.style.color = modalTxType === 'income' ? '#fff' : 'var(--muted)';
    const cats = state.categories.filter(c => c.type === modalTxType);
    if (!cats.some(c => c.id === modalCatId)) modalCatId = cats[0]?.id || '';
    document.getElementById('txCategoryGrid').innerHTML = cats.map(c => `
      <button type="button" data-pick-cat="${esc(c.id)}" title="${esc(c.hint || c.name)}" class="cat-pill ${c.id === modalCatId ? 'selected' : ''}">
        <span class="cat-dot" style="background: var(${c.token});"></span>
        <span class="truncate">${esc(c.name)}</span>
      </button>
    `).join('');
    const activeCat = cats.find(c => c.id === modalCatId);
    const hintEl = document.getElementById('txCategoryHint');
    if (hintEl) {
      if (activeCat && activeCat.hint) {
        hintEl.textContent = activeCat.hint;
        hintEl.classList.remove('hidden');
      } else {
        hintEl.classList.add('hidden');
      }
    }
  }

  function saveTx(keepOpen = false) {
    const amt = parseFloat(document.getElementById('txAmount').value);
    const date = document.getElementById('txDate').value;
    if (!amt || amt <= 0 || !date) return;
    const editId = document.getElementById('txEditId').value;
    const payload = { id: editId || uid('tx'), type: modalTxType, amount: amt, categoryId: modalCatId, date, method: document.getElementById('txMethod').value, note: document.getElementById('txNote').value.trim() };
    if (editId) {
      const idx = state.transactions.findIndex(t => t.id === editId);
      if (idx >= 0) state.transactions[idx] = payload;
      showToast('Transaction updated');
    } else {
      state.transactions.push(payload);
      showToast(`Saved ${formatMoney(amt)}`);
    }
    selectedMonth = date.slice(0, 7);
    saveState();
    render();
    if (keepOpen && !editId) {
      document.getElementById('txAmount').value = '';
      document.getElementById('txNote').value = '';
      document.getElementById('txAmount').focus();
    } else document.getElementById('txModal').classList.add('hidden');
  }

  function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(() => {
        deferredInstallPrompt = null;
        updateInstallUI();
        document.getElementById('installModal').classList.add('hidden');
      });
    } else {
      document.getElementById('installModal').classList.remove('hidden');
    }
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    const list = getMonthTransactions(selectedMonth).sort((a, b) => a.date.localeCompare(b.date));
    const rows = [['Date', 'Type', 'Category', 'Amount', 'Currency', 'Method', 'Note']];
    list.forEach(t => rows.push([t.date, t.type, getCategory(t.categoryId).name, t.amount, state.currency, t.method || '', t.note || '']));
    downloadFile(`ledger-${selectedMonth}.csv`, rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
    showToast(`Exported ${list.length} entries`);
  }

  function updateSplitPreview() {
    const inc = Math.max(0, parseFloat(document.getElementById('splitIncomeInput').value) || 0);
    document.getElementById('splitPreview').innerHTML = `
      <div class="stat-mini"><div class="stat-mini-label">Needs 50%</div><div style="font-weight:700;" class="tabular-nums">${formatCompact(inc * 0.5)}</div></div>
      <div class="stat-mini"><div class="stat-mini-label">Wants 30%</div><div style="font-weight:700;" class="tabular-nums">${formatCompact(inc * 0.3)}</div></div>
      <div class="stat-mini"><div class="stat-mini-label">Savings 20%</div><div style="font-weight:700; color:var(--success);" class="tabular-nums">${formatCompact(inc * 0.2)}</div></div>
    `;
  }

  function renderColorPicker() {
    document.getElementById('catColorPicker').innerHTML = CHART_TOKENS.map(t => `<button type="button" data-pick-color="${t}" class="swatch-btn ${catPickerToken === t ? 'selected' : ''}" style="background: var(${t});"></button>`).join('');
  }

  // Event Wiring
  document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => setTab(btn.dataset.tab)));
  const shiftMonth = (d) => { selectedMonth = monthShift(selectedMonth, d); render(); };
  ['prevMonthBtn', 'prevMonthBtnMobile'].forEach(id => document.getElementById(id).addEventListener('click', () => shiftMonth(-1)));
  ['nextMonthBtn', 'nextMonthBtnMobile'].forEach(id => document.getElementById(id).addEventListener('click', () => shiftMonth(1)));
  ['monthLabelBtn', 'monthLabelBtnMobile'].forEach(id => document.getElementById(id).addEventListener('click', () => { selectedMonth = CURRENT_MONTH; render(); }));

  ['headerInstallBtn', 'bannerInstallBtn', 'modalNativeInstallBtn'].forEach(id => {
    document.getElementById(id).addEventListener('click', triggerInstall);
  });
  document.getElementById('bannerInstallDismissBtn').addEventListener('click', () => { state.installBannerDismissed = true; saveState(); updateInstallUI(); });
  document.getElementById('settingsInstallBtn').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.add('hidden');
    document.getElementById('installModal').classList.remove('hidden');
  });
  document.getElementById('closeInstallModalBtn').addEventListener('click', () => document.getElementById('installModal').classList.add('hidden'));

  document.getElementById('bannerDismissBtn').addEventListener('click', () => { state.sampleBannerDismissed = true; saveState(); renderHeader(); });
  document.getElementById('bannerClearBtn').addEventListener('click', () => {
    const backup = JSON.stringify(state);
    state.transactions = []; state.budgets = {}; state.templates = []; state.isSample = false;
    saveState(); render();
    showToast('Started fresh', () => { state = JSON.parse(backup); saveState(); render(); });
  });

  document.body.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]'); if (g) { setTab(g.dataset.goto); return; }
    const ed = e.target.closest('[data-edit-tx]'); if (ed) { const tx = state.transactions.find(t => t.id === ed.dataset.editTx); if (tx) openTxModal(tx); return; }
    const qt = e.target.closest('[data-quick-tpl]'); if (qt) {
      const tpl = state.templates.find(t => t.id === qt.dataset.quickTpl);
      if (tpl) {
        const entry = { id: uid('tx'), type: tpl.type, amount: Number(tpl.amount), categoryId: tpl.categoryId, date: REAL_TODAY, method: tpl.method || 'Cash', note: tpl.label };
        state.transactions.push(entry); selectedMonth = CURRENT_MONTH; saveState(); render();
        showToast(`Logged ${tpl.label}`, () => { state.transactions = state.transactions.filter(t => t.id !== entry.id); saveState(); render(); });
      }
      return;
    }
    const dt = e.target.closest('[data-del-tpl]'); if (dt) {
      const rm = state.templates.find(t => t.id === dt.dataset.delTpl);
      state.templates = state.templates.filter(t => t.id !== dt.dataset.delTpl); saveState(); render();
      if (rm) showToast(`Deleted ${rm.label}`, () => { state.templates.push(rm); saveState(); render(); });
      return;
    }
    const fc = e.target.closest('[data-filter-cat]'); if (fc && fc.dataset.filterCat !== '_other') { txFilters.category = fc.dataset.filterCat; txFilters.type = 'expense'; setTab('transactions'); return; }
    const pc = e.target.closest('[data-pick-cat]'); if (pc) { modalCatId = pc.dataset.pickCat; syncTxTypeUI(); return; }
    const col = e.target.closest('[data-pick-color]'); if (col) { catPickerToken = col.dataset.pickColor; renderColorPicker(); return; }
  });

  document.getElementById('budgetCategoriesGrid').addEventListener('change', (e) => {
    const inp = e.target.closest('[data-budget-input]'); if (!inp) return;
    setCategoryBudget(selectedMonth, inp.dataset.budgetInput, inp.value); renderBudget();
  });

  document.getElementById('txSearch').addEventListener('input', (e) => { txFilters.search = e.target.value; renderTransactions(); });
  document.getElementById('toggleFiltersBtn').addEventListener('click', () => document.getElementById('txFiltersGroup').classList.toggle('open'));
  document.querySelectorAll('[data-typefilter]').forEach(b => b.addEventListener('click', () => { txFilters.type = b.dataset.typefilter; renderTransactions(); }));
  document.getElementById('txCategoryFilter').addEventListener('change', (e) => { txFilters.category = e.target.value; renderTransactions(); });
  document.getElementById('txSort').addEventListener('change', (e) => { txFilters.sort = e.target.value; renderTransactions(); });
  document.getElementById('exportCsvBtn').addEventListener('click', exportCsv);

  document.getElementById('copyPrevBudgetBtn').addEventListener('click', () => {
    const pm = monthShift(selectedMonth, -1);
    if (!state.budgets[pm]) { showToast('No budgets in previous month'); return; }
    state.budgets[selectedMonth] = { ...state.budgets[pm] }; saveState(); renderBudget(); showToast(`Copied from ${formatMonthTitle(pm)}`);
  });
  document.getElementById('autoSplitBtn').addEventListener('click', () => {
    const s = getMonthStats(selectedMonth);
    document.getElementById('splitIncomeInput').value = state.incomeTarget > 0 ? state.incomeTarget : (s.income > 0 ? s.income : 400000);
    updateSplitPreview();
    document.getElementById('splitModal').classList.remove('hidden');
  });
  document.getElementById('splitIncomeInput').addEventListener('input', updateSplitPreview);
  ['closeSplitModalBtn', 'cancelSplitBtn'].forEach(id => document.getElementById(id).addEventListener('click', () => document.getElementById('splitModal').classList.add('hidden')));
  document.getElementById('applySplitBtn').addEventListener('click', () => {
    const inc = Math.max(0, parseFloat(document.getElementById('splitIncomeInput').value) || 0);
    if (!inc) return;
    const roundTo = inc >= 50000 ? 500 : 10, r = v => Math.round(v / roundTo) * roundTo;
    const exps = state.categories.filter(c => c.type === 'expense');
    const needs = exps.filter(c => c.bucket === 'needs'), wants = exps.filter(c => c.bucket === 'wants'), sav = exps.filter(c => c.bucket === 'savings');
    const map = {};
    needs.forEach(c => { map[c.id] = r((inc * 0.5) / needs.length); });
    wants.forEach(c => { map[c.id] = r((inc * 0.3) / wants.length); });
    sav.forEach(c => { map[c.id] = r((inc * 0.2) / sav.length); });
    state.budgets[selectedMonth] = map; state.incomeTarget = inc; saveState();
    document.getElementById('splitModal').classList.add('hidden'); render();
    showToast(sav.length ? '50/30/20 budget applied' : 'Applied 50/30/20 (20% left unallocated as savings)');
  });

  ['addEntryBtn', 'mobileAddBtn'].forEach(id => document.getElementById(id).addEventListener('click', () => openTxModal(null)));
  document.getElementById('closeTxModalBtn').addEventListener('click', () => document.getElementById('txModal').classList.add('hidden'));
  document.getElementById('txTypeExpense').addEventListener('click', () => { modalTxType = 'expense'; syncTxTypeUI(); });
  document.getElementById('txTypeIncome').addEventListener('click', () => { modalTxType = 'income'; syncTxTypeUI(); });
  document.getElementById('txSetToday').addEventListener('click', () => { document.getElementById('txDate').value = REAL_TODAY; });
  document.getElementById('txSetYesterday').addEventListener('click', () => {
    const [y, m, d] = REAL_TODAY.split('-').map(Number);
    const dt = new Date(y, m - 1, d - 1);
    document.getElementById('txDate').value = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  });
  document.getElementById('txForm').addEventListener('submit', (e) => { e.preventDefault(); saveTx(false); });
  document.getElementById('txSaveAnotherBtn').addEventListener('click', () => saveTx(true));
  document.getElementById('txDeleteBtn').addEventListener('click', () => {
    const id = document.getElementById('txEditId').value;
    const rm = state.transactions.find(t => t.id === id);
    if (!rm) return;
    state.transactions = state.transactions.filter(t => t.id !== id); saveState();
    document.getElementById('txModal').classList.add('hidden'); render();
    showToast('Entry deleted', () => { state.transactions.push(rm); saveState(); render(); });
  });

  function openCatModal(type = 'expense') {
    document.getElementById('catType').value = type;
    document.getElementById('catName').value = '';
    document.getElementById('catBudgetDefault').value = '';
    document.getElementById('catBudgetGroup').classList.toggle('hidden', type !== 'expense');
    catPickerToken = CHART_TOKENS[0]; renderColorPicker();
    document.getElementById('catModal').classList.remove('hidden');
  }
  document.getElementById('newCategoryBtn').addEventListener('click', () => openCatModal('expense'));
  document.getElementById('txQuickNewCat').addEventListener('click', () => openCatModal(modalTxType));
  document.getElementById('catType').addEventListener('change', (e) => document.getElementById('catBudgetGroup').classList.toggle('hidden', e.target.value !== 'expense'));
  ['closeCatModalBtn', 'cancelCatBtn'].forEach(id => document.getElementById(id).addEventListener('click', () => document.getElementById('catModal').classList.add('hidden')));
  document.getElementById('catForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('catName').value.trim(), type = document.getElementById('catType').value;
    if (!name) return;
    const c = { id: uid('cat'), name, type, token: catPickerToken, bucket: type === 'income' ? 'income' : 'wants' };
    state.categories.push(c);
    if (type === 'expense') { const b = parseFloat(document.getElementById('catBudgetDefault').value) || 0; if (b > 0) setCategoryBudget(selectedMonth, c.id, b); }
    saveState(); modalCatId = c.id;
    document.getElementById('catModal').classList.add('hidden');
    if (!document.getElementById('txModal').classList.contains('hidden')) { modalTxType = type; syncTxTypeUI(); }
    render(); showToast(`Added ${name}`);
  });

  function syncTplCats() {
    const t = document.getElementById('tplType').value;
    document.getElementById('tplCategory').innerHTML = state.categories.filter(c => c.type === t).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  }
  document.getElementById('addTemplateBtn').addEventListener('click', () => {
    document.getElementById('tplLabel').value = ''; document.getElementById('tplAmount').value = ''; document.getElementById('tplType').value = 'expense'; syncTplCats();
    document.getElementById('tplModal').classList.remove('hidden');
  });
  document.getElementById('tplType').addEventListener('change', syncTplCats);
  ['closeTplModalBtn', 'cancelTplBtn'].forEach(id => document.getElementById(id).addEventListener('click', () => document.getElementById('tplModal').classList.add('hidden')));
  document.getElementById('tplForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const label = document.getElementById('tplLabel').value.trim(), amount = parseFloat(document.getElementById('tplAmount').value);
    if (!label || !amount) return;
    state.templates.push({ id: uid('tpl'), label, type: document.getElementById('tplType').value, amount, categoryId: document.getElementById('tplCategory').value, method: document.getElementById('tplMethod').value });
    saveState(); document.getElementById('tplModal').classList.add('hidden'); render(); showToast(`Saved ${label}`);
  });

  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    document.getElementById('currencySelect').value = state.currency;
    document.getElementById('themeSelect').value = state.theme;
    document.getElementById('incomeTargetInput').value = state.incomeTarget || '';
    updateNetworkUI();
    document.getElementById('settingsModal').classList.remove('hidden');
  });
  document.getElementById('closeSettingsModalBtn').addEventListener('click', () => document.getElementById('settingsModal').classList.add('hidden'));
  document.getElementById('currencySelect').addEventListener('change', (e) => { state.currency = e.target.value; saveState(); render(); showToast(`Currency: ${state.currency}`); });
  document.getElementById('themeSelect').addEventListener('change', (e) => { state.theme = e.target.value; saveState(); applyTheme(); drawDailyChart(); drawTrendChart(); });
  document.getElementById('incomeTargetInput').addEventListener('change', (e) => { state.incomeTarget = Math.max(0, parseFloat(e.target.value) || 0); saveState(); render(); });
  document.getElementById('exportJsonBtn').addEventListener('click', () => { downloadFile(`ledger-backup-${REAL_TODAY}.json`, JSON.stringify(state, null, 2), 'application/json'); showToast('Backup downloaded'); });
  document.getElementById('settingsExportCsvBtn').addEventListener('click', exportCsv);
  document.getElementById('importJsonInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const p = JSON.parse(String(reader.result));
        if (!Array.isArray(p.transactions) || !Array.isArray(p.categories)) throw new Error();
        state = { ...state, ...p, isSample: false, sampleBannerDismissed: true };
        saveState(); applyTheme(); document.getElementById('settingsModal').classList.add('hidden'); render(); showToast('Backup restored');
      } catch { showToast('Invalid backup file'); }
    };
    reader.readAsText(file); e.target.value = '';
  });
  document.getElementById('loadSampleBtn').addEventListener('click', () => { state = buildSeedState(); saveState(); document.getElementById('settingsModal').classList.add('hidden'); render(); showToast('Sample data loaded'); });
  document.getElementById('clearAllBtn').addEventListener('click', () => {
    const backup = JSON.stringify(state);
    state.transactions = []; state.budgets = {}; state.templates = []; state.isSample = false; state.incomeTarget = 0;
    saveState(); document.getElementById('settingsModal').classList.add('hidden'); render();
    showToast('All data cleared', () => { state = JSON.parse(backup); saveState(); render(); });
  });

  document.querySelectorAll('.modal-backdrop').forEach(bd => bd.addEventListener('click', (e) => { if (e.target === bd) bd.classList.add('hidden'); }));
  attachTooltip('dailyChart', () => dailyBarsMeta, m => `<strong>${formatShortMonth(selectedMonth)} ${m.day}</strong><div style="color:var(--success)">+${formatMoney(m.income)}</div><div style="color:var(--error)">-${formatMoney(m.expense)}</div>`);
  attachTooltip('trendChart', () => trendBarsMeta, m => `<strong>${formatMonthTitle(m.ym)}</strong><div style="color:var(--success)">+${formatMoney(m.income)}</div><div style="color:var(--error)">-${formatMoney(m.expense)}</div>`);

  window.addEventListener('resize', () => { if (activeTab === 'overview') drawDailyChart(); if (activeTab === 'insights') drawTrendChart(); });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (state.theme === 'system') { drawDailyChart(); drawTrendChart(); } });
  window.addEventListener('online', () => { updateNetworkUI(); showToast('Back online'); });
  window.addEventListener('offline', () => { updateNetworkUI(); showToast('Offline — entries still save locally'); });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateInstallUI();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    updateInstallUI();
    showToast('Ledger installed on your phone!');
  });

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Handle manifest shortcuts (?action=expense | ?action=income | ?tab=budget)
  const params = new URLSearchParams(window.location.search);
  const startTab = params.get('tab');
  const startAction = params.get('action');

  applyTheme();
  if (startTab && ['overview', 'transactions', 'budget', 'insights'].includes(startTab)) {
    activeTab = startTab;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false'));
    document.querySelectorAll('[role="tabpanel"]').forEach(p => p.classList.toggle('hidden', p.id !== `view-${activeTab}`));
  }
  render();
  if (startAction === 'expense' || startAction === 'income') {
    setTimeout(() => openTxModal(null, startAction), 120);
  }
})();
