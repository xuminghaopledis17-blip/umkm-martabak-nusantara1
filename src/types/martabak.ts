export type MenuCategory = 'Martabak Manis' | 'Martabak Telur' | 'Topping & Minuman';

export type MenuBadge = '' | 'Terlaris' | 'Favorit' | 'Premium' | 'Baru';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Ojol / Transfer';

export type TransactionStatus = 'Selesai' | 'Dibatalkan';

export type ExpenseCategory = 'Bahan Baku' | 'Kemasan' | 'Operasional' | 'Karyawan' | 'Lainnya';

export type ExpensePaymentMethod = 'Tunai' | 'Transfer';

export type ViewName = 'dashboard' | 'pos' | 'sales' | 'expenses' | 'reports' | 'menu' | 'settings';

export interface StoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  phone: string;
  cashierName: string;
  defaultOpeningCash: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  hpp: number;
  badge: MenuBadge;
  active: boolean;
}

export interface OrderItem {
  menuId: string;
  name: string;
  category: MenuCategory;
  price: number;
  hpp: number;
  qty: number;
  note: string;
  subtotal: number;
}

export interface Transaction {
  id: string;
  invoiceNo: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  createdAt: string;
  customerName: string;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  status: TransactionStatus;
  cashier: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  category: ExpenseCategory;
  title: string;
  amount: number;
  paymentMethod: ExpensePaymentMethod;
  note: string;
}

export interface DailyClosing {
  date: string; // YYYY-MM-DD
  openingCash: number;
  actualCash: number | null;
  isClosed: boolean;
  closedAt: string | null;
  notes: string;
}

export interface MartabakDatabase {
  settings: StoreSettings;
  menu: MenuItem[];
  transactions: Transaction[];
  expenses: Expense[];
  dailyClosings: Record<string, DailyClosing>;
}

export interface ItemSummaryRow {
  name: string;
  qty: number;
  revenue: number;
  hpp: number;
}

export interface DailyMetrics {
  date: string;
  txCount: number;
  txs: Transaction[];
  exps: Expense[];
  grossSales: number;
  totalDiscount: number;
  netSales: number;
  totalQty: number;
  estimatedHpp: number;
  grossMargin: number;
  totalExpenses: number;
  cashExpenses: number;
  nonCashExpenses: number;
  netProfit: number;
  byMethod: Record<PaymentMethod, number>;
  byCategory: Record<MenuCategory, { qty: number; revenue: number }>;
  itemSummary: ItemSummaryRow[];
}

export interface StorageStatus {
  mode: 'supabase' | 'local' | 'fallback';
  message: string;
  lastSyncedAt: string | null;
}
