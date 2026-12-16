export type Batch = {
  id: string;
  tripId: string;
  variety: string;
  purchasedAt: number; // ms
  shelfLifeDays: number;
  expiresAt: number; // ms
  qty: number; // kg bought
  rawCostPerKg: number; // harbor price
  costPerKg: number; // landed cost (harbor price + share of trip costs)
};

export type Trip = {
  id: string;
  date: number;
  harbor: string;
  extraCost: number; // transport, ice, labour, tolls
};

export type Allocation = { batchId: string; qty: number; costPerKg: number };

export type PayMode = 'cash' | 'upi' | 'credit';

export type Sale = {
  id: string;
  date: number;
  variety: string;
  qty: number;
  pricePerKg: number;
  allocations: Allocation[];
  /** How the customer paid. Missing on sales recorded before v1.1: treated as cash. */
  payment?: PayMode;
  /** Set when payment is 'credit'. */
  customerId?: string;
  /** Cleaning / cutting charge for this sale, in money (not per kg). */
  cleaning?: number;
};

export type WasteReason = 'expired' | 'spoiled' | 'unsold' | 'free' | 'other';

export type Waste = {
  id: string;
  date: number;
  batchId: string;
  variety: string;
  qty: number;
  costPerKg: number;
  reason: string;
};

export type Customer = { id: string; name: string; phone?: string; createdAt: number };

/** Money a credit customer paid back. */
export type Payment = {
  id: string;
  date: number;
  customerId: string;
  amount: number;
  mode: 'cash' | 'upi';
};

export type ExpenseCategory = 'ice' | 'covers' | 'wages' | 'rent' | 'power' | 'other';

/** Shop running costs paid at the shop (not harbor trip costs, which go into landed cost). */
export type Expense = {
  id: string;
  date: number;
  category: ExpenseCategory;
  amount: number;
  note?: string;
};

export type Lang = 'en' | 'ta';

export type Settings = {
  currency: string;
  targetMarginPct: number;
  defaultShelfLife: Record<string, number>; // variety -> days
  language: Lang;
  /** Show cost, break-even and margin numbers on the Sell screen. Off = colour only (safe with customers nearby). */
  showCost: boolean;
  /** Last time a backup file was made (ms), or 0. */
  lastBackupAt: number;
};

export type State = {
  trips: Trip[];
  batches: Batch[];
  sales: Sale[];
  wastes: Waste[];
  customers: Customer[];
  payments: Payment[];
  expenses: Expense[];
  settings: Settings;
};

export const defaultSettings = (): Settings => ({
  currency: '₹',
  targetMarginPct: 25,
  defaultShelfLife: {},
  language: 'en',
  showCost: false,
  lastBackupAt: 0,
});

export const emptyState = (): State => ({
  trips: [],
  batches: [],
  sales: [],
  wastes: [],
  customers: [],
  payments: [],
  expenses: [],
  settings: defaultSettings(),
});
