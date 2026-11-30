// src/config/api.config.ts

const API_CONFIG = {
  BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000',
  TIMEOUT: 30000,

  ENDPOINTS: {
    AUTH: {
      SIGNUP: '/api/auth/signup',
      LOGIN: '/api/auth/login',
      LOGOUT: '/api/auth/logout',
      VERIFY_EMAIL: '/api/auth/verify-email',
      RESEND_OTP: '/api/auth/resend-otp',
      FORGOT_PASSWORD: '/api/auth/forgot-password',
      VERIFY_RESET_TOKEN: '/api/auth/verify-reset-token',
      CHANGE_PASSWORD: '/api/auth/change-password',
      REFRESH_TOKEN: '/api/auth/refresh-token',
    },
    USERS: {
      PROFILE: '/api/users/profile',
      SUBSCRIPTION: '/api/users/subscription',
      BILLING: '/api/users/billing',
      DELETE_ACCOUNT: '/api/users/delete-account',
      DELETE_ACCOUNT_INFO: '/api/users/delete-account/info',
    },
    STRIPE: {
      CREATE_CHECKOUT: '/api/stripe/create-checkout-session',
      SESSION_DETAILS: '/api/stripe/session',
      CANCEL_SUBSCRIPTION: '/api/stripe/cancel-subscription',
      REACTIVATE_SUBSCRIPTION: '/api/stripe/reactivate-subscription',
      CUSTOMER_PORTAL: '/api/stripe/customer-portal',
      CHANGE_PLAN: '/api/stripe/change-plan',
    },
    CALCULATORS: {
      // Premium
      STOCK_ANALYZER: '/api/calculators/stock-analyzer',
      PORTFOLIO_OPTIMIZER: '/api/calculators/portfolio-optimizer',
      HISTORY: '/api/calculators/history',
      // Free
      BOND_PRICE: '/api/calculators/bond-price',
      BOND_YTM: '/api/calculators/bond-ytm',
      BREAK_EVEN: '/api/calculators/break-even',
      BUDGET: '/api/calculators/budget',
      CD: '/api/calculators/cd',
      COMPOUND_INTEREST: '/api/calculators/compound-interest',
      CREDIT_PAYOFF: '/api/calculators/credit-payoff',
      CURRENCY_CONVERTER: '/api/calculators/currency-converter',
      DEBT_TO_INCOME: '/api/calculators/debt-to-income',
      DIVIDEND: '/api/calculators/dividend',
      INVESTMENT_RETURN: '/api/calculators/investment-return',
      LOAN_AMORTIZATION: '/api/calculators/loan-amortization',
      MODIFIED_DURATION: '/api/calculators/modified-duration',
      MORTGAGE: '/api/calculators/mortgage',
      NET_WORTH: '/api/calculators/net-worth',
      RETIREMENT: '/api/calculators/retirement',
      RULE_OF_72: '/api/calculators/rule-of-72',
      SAVINGS_GOAL: '/api/calculators/savings-goal',
    },
    LEGAL: {
      TERMS_OF_SERVICE: '/api/legal/terms-of-service',
      PRIVACY_POLICY: '/api/legal/privacy-policy',
    },
    MARKETS: {
      // ── Tradier (Stocks + ETFs) ───────────────────────────────────────────
      QUOTES: '/api/markets/quotes',
      HISTORY: '/api/markets/history',
      TIMESALES: '/api/markets/timesales',
      SEARCH: '/api/markets/search',

      // ── Alpha Vantage — Crypto ────────────────────────────────────────────
      CRYPTO_QUOTE: '/api/markets/crypto/quote',
      CRYPTO_INTRADAY: '/api/markets/crypto/intraday',
      CRYPTO_HISTORY: '/api/markets/crypto/history',

      // ── Alpha Vantage — Forex ─────────────────────────────────────────────
      FOREX_RATE: '/api/markets/forex/rate',
      FOREX_INTRADAY: '/api/markets/forex/intraday',
      FOREX_HISTORY: '/api/markets/forex/history',

      // ── Alpha Vantage — Mutual Funds ──────────────────────────────────────
      MUTUAL_FUND_QUOTE: '/api/markets/mutual-fund/quote',
      MUTUAL_FUND_HISTORY: '/api/markets/mutual-fund/history',

      // ── Alpha Vantage — Market Intelligence ───────────────────────────────
      TOP_GAINERS_LOSERS: '/api/markets/top-gainers-losers',
      MARKET_STATUS: '/api/markets/market-status',
    },
    NEWS: {
      LATEST: '/api/news/latest',
      STOCKS: '/api/news/stocks',
      CRYPTO: '/api/news/crypto',
      FOREX: '/api/news/forex',
      ETFS: '/api/news/etfs',
      MUTUAL_FUNDS: '/api/news/mutual-funds',
    },
    EDUCATION: {
      LEVELS: '/api/education/levels',
      MODULES: '/api/education/modules',
      LESSONS: '/api/education/lessons',
      PROGRESS: '/api/education/progress',
      LEADERBOARD: '/api/education/leaderboard',
      BADGES: '/api/education/badges',
      DAILY_CHALLENGE: '/api/education/daily-challenge',
    },
    FINLEY: {
      CHAT: '/api/finley/chat',
      CHAT_STREAM: '/api/finley/chat/stream',
      DISCLOSURE: '/api/finley/disclosure',
      DISCLOSURE_STATUS: '/api/finley/disclosure/status',
      DISCLOSURE_ACCEPT: '/api/finley/disclosure/accept',
    },
  },
} as const;

export { API_CONFIG };