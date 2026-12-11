import { createInitialSeedData } from '../data/seedData';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type {
  DailyClosing,
  Expense,
  ExpenseCategory,
  ExpensePaymentMethod,
  MartabakDatabase,
  MenuBadge,
  MenuCategory,
  MenuItem,
  OrderItem,
  PaymentMethod,
  StorageStatus,
  StoreSettings,
  Transaction,
  TransactionStatus,
} from '../types/martabak';
import { getTimeStr, getTodayStr } from '../utils/formatters';

const LOCAL_STORAGE_KEY = 'umkm_martabak_nusantara_db_v1';

function safeClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function readFromLocalStorage(): MartabakDatabase | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MartabakDatabase;
    if (!parsed || !Array.isArray(parsed.menu) || !Array.isArray(parsed.transactions)) {
      return null;
    }
    return {
      settings: parsed.settings ?? createInitialSeedData().settings,
      menu: parsed.menu,
      transactions: parsed.transactions,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      dailyClosings: parsed.dailyClosings ?? {},
    };
  } catch {
    return null;
  }
}

function writeToLocalStorage(data: MartabakDatabase): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Gagal menulis ke localStorage:', err);
  }
}

export interface AddTransactionPayload {
  date?: string;
  time?: string;
  customerName?: string;
  paymentMethod?: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
}

export interface SaveExpensePayload {
  id?: string;
  date: string;
  time?: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  paymentMethod: ExpensePaymentMethod;
  note?: string;
}

export interface SaveMenuPayload {
  id?: string;
  name: string;
  category: MenuCategory;
  badge?: MenuBadge;
  hpp: number;
  price: number;
  active: boolean;
}

export interface SaveDailyClosingPayload {
  date: string;
  openingCash: number;
  actualCash: number | null;
  notes: string;
  isClosed: boolean;
}

class MartabakStorageService {
  private status: StorageStatus = {
    mode: isSupabaseConfigured ? 'supabase' : 'local',
    message: isSupabaseConfigured
      ? 'Menghubungkan ke Supabase...'
      : 'Mode Lokal (localStorage) aktif — Env Supabase belum diisi.',
    lastSyncedAt: null,
  };

  getStatus(): StorageStatus {
    return { ...this.status };
  }

  private setStatus(mode: StorageStatus['mode'], message: string) {
    this.status = {
      mode,
      message,
      lastSyncedAt: mode === 'supabase' ? new Date().toISOString() : this.status.lastSyncedAt,
    };
  }

  async init(): Promise<{ data: MartabakDatabase; status: StorageStatus }> {
    let localData = readFromLocalStorage();
    if (!localData) {
      localData = createInitialSeedData();
      writeToLocalStorage(localData);
    }

    if (!isSupabaseConfigured || !supabase) {
      this.setStatus('local', 'Mode Lokal (localStorage) — siap offline tanpa konfigurasi Supabase.');
      return { data: safeClone(localData), status: this.getStatus() };
    }

    try {
      const [settingsRes, menuRes, txRes, expRes, closingRes] = await Promise.all([
        supabase.from('store_settings').select('*').eq('id', 'default').maybeSingle(),
        supabase.from('menu_items').select('*').order('name', { ascending: true }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('date', { ascending: false }),
        supabase.from('daily_closings').select('*'),
      ]);

      const firstError =
        settingsRes.error || menuRes.error || txRes.error || expRes.error || closingRes.error;
      if (firstError) {
        throw firstError;
      }

      const hasCloudData =
        Boolean(settingsRes.data) ||
        (menuRes.data?.length ?? 0) > 0 ||
        (txRes.data?.length ?? 0) > 0;

      if (!hasCloudData) {
        // Seed initial local data up to Supabase on first connection
        await this.pushFullDatabaseToSupabase(localData);
        this.setStatus('supabase', 'Terhubung ke Supabase Cloud (Data awal disinkronkan).');
        return { data: safeClone(localData), status: this.getStatus() };
      }

      const settings: StoreSettings = settingsRes.data
        ? {
            storeName: settingsRes.data.store_name ?? localData.settings.storeName,
            tagline: settingsRes.data.tagline ?? localData.settings.tagline,
            address: settingsRes.data.address ?? localData.settings.address,
            phone: settingsRes.data.phone ?? localData.settings.phone,
            cashierName: settingsRes.data.cashier_name ?? localData.settings.cashierName,
            defaultOpeningCash: Number(settingsRes.data.default_opening_cash ?? 300000),
          }
        : localData.settings;

      const menu: MenuItem[] = (menuRes.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        category: row.category as MenuCategory,
        price: Number(row.price) || 0,
        hpp: Number(row.hpp) || 0,
        badge: (row.badge ?? '') as MenuBadge,
        active: Boolean(row.active),
      }));

      const transactions: Transaction[] = (txRes.data ?? []).map((row) => ({
        id: String(row.id),
        invoiceNo: String(row.invoice_no),
        date: String(row.date),
        time: String(row.time),
        createdAt: String(row.created_at),
        customerName: String(row.customer_name || 'Pelanggan Umum'),
        paymentMethod: row.payment_method as PaymentMethod,
        items: Array.isArray(row.items) ? (row.items as OrderItem[]) : [],
        subtotal: Number(row.subtotal) || 0,
        discount: Number(row.discount) || 0,
        total: Number(row.total) || 0,
        paidAmount: Number(row.paid_amount) || 0,
        changeAmount: Number(row.change_amount) || 0,
        status: (row.status || 'Selesai') as TransactionStatus,
        cashier: String(row.cashier || settings.cashierName || 'Kasir Utama'),
      }));

      const expenses: Expense[] = (expRes.data ?? []).map((row) => ({
        id: String(row.id),
        date: String(row.date),
        time: String(row.time),
        category: row.category as ExpenseCategory,
        title: String(row.title),
        amount: Number(row.amount) || 0,
        paymentMethod: (row.payment_method || 'Tunai') as ExpensePaymentMethod,
        note: String(row.note || ''),
      }));

      const dailyClosings: Record<string, DailyClosing> = {};
      (closingRes.data ?? []).forEach((row) => {
        const d = String(row.date);
        dailyClosings[d] = {
          date: d,
          openingCash: Number(row.opening_cash) || 0,
          actualCash: row.actual_cash === null || row.actual_cash === undefined ? null : Number(row.actual_cash),
          isClosed: Boolean(row.is_closed),
          closedAt: row.closed_at ? String(row.closed_at) : null,
          notes: String(row.notes || ''),
        };
      });

      const merged: MartabakDatabase = {
        settings,
        menu,
        transactions,
        expenses,
        dailyClosings,
      };
      writeToLocalStorage(merged);
      this.setStatus('supabase', 'Terhubung ke Supabase Cloud (Cache lokal aktif).');
      return { data: merged, status: this.getStatus() };
    } catch (err) {
      console.warn('Supabase tidak dapat dijangkau, fallback ke localStorage:', err);
      this.setStatus(
        'fallback',
        'Supabase tidak terjangkau — berjalan otomatis di localStorage (offline).'
      );
      return { data: safeClone(localData), status: this.getStatus() };
    }
  }

  async syncLocalToSupabase(db: MartabakDatabase): Promise<StorageStatus> {
    if (!isSupabaseConfigured || !supabase) {
      this.setStatus('local', 'Env Supabase belum diisi. Data tetap aman di localStorage.');
      return this.getStatus();
    }
    try {
      await this.pushFullDatabaseToSupabase(db);
      this.setStatus('supabase', 'Seluruh data lokal berhasil disinkronkan ke Supabase.');
    } catch (err) {
      console.warn('Sinkronisasi Supabase gagal:', err);
      this.setStatus('fallback', 'Gagal sinkronisasi ke Supabase — data lokal tetap aman.');
    }
    return this.getStatus();
  }

  private async pushFullDatabaseToSupabase(db: MartabakDatabase): Promise<void> {
    if (!supabase) return;

    await supabase.from('store_settings').upsert({
      id: 'default',
      store_name: db.settings.storeName,
      tagline: db.settings.tagline,
      address: db.settings.address,
      phone: db.settings.phone,
      cashier_name: db.settings.cashierName,
      default_opening_cash: db.settings.defaultOpeningCash,
      updated_at: new Date().toISOString(),
    });

    if (db.menu.length) {
      await supabase.from('menu_items').upsert(
        db.menu.map((m) => ({
          id: m.id,
          name: m.name,
          category: m.category,
          price: m.price,
          hpp: m.hpp,
          badge: m.badge,
          active: m.active,
        }))
      );
    }

    if (db.transactions.length) {
      await supabase.from('transactions').upsert(
        db.transactions.map((t) => ({
          id: t.id,
          invoice_no: t.invoiceNo,
          date: t.date,
          time: t.time,
          created_at: t.createdAt,
          customer_name: t.customerName,
          payment_method: t.paymentMethod,
          items: t.items,
          subtotal: t.subtotal,
          discount: t.discount,
          total: t.total,
          paid_amount: t.paidAmount,
          change_amount: t.changeAmount,
          status: t.status,
          cashier: t.cashier,
        }))
      );
    }

    if (db.expenses.length) {
      await supabase.from('expenses').upsert(
        db.expenses.map((e) => ({
          id: e.id,
          date: e.date,
          time: e.time,
          category: e.category,
          title: e.title,
          amount: e.amount,
          payment_method: e.paymentMethod,
          note: e.note,
        }))
      );
    }

    const closingsList = Object.values(db.dailyClosings);
    if (closingsList.length) {
      await supabase.from('daily_closings').upsert(
        closingsList.map((c) => ({
          date: c.date,
          opening_cash: c.openingCash,
          actual_cash: c.actualCash,
          is_closed: c.isClosed,
          closed_at: c.closedAt,
          notes: c.notes,
        }))
      );
    }
  }

  private async tryCloudOp(op: () => Promise<void>): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      await op();
      this.setStatus('supabase', 'Tersinkron ke Supabase Cloud.');
    } catch (err) {
      console.warn('Operasi cloud gagal, perubahan tersimpan di localStorage:', err);
      this.setStatus('fallback', 'Perubahan tersimpan lokal (sinkronisasi cloud tertunda).');
    }
  }

  async addTransaction(
    current: MartabakDatabase,
    payload: AddTransactionPayload
  ): Promise<{ db: MartabakDatabase; trx: Transaction; status: StorageStatus }> {
    const now = new Date();
    const dateStr = payload.date || getTodayStr(now);
    const timeStr = payload.time || getTimeStr(now);
    const compactDate = dateStr.replace(/-/g, '');
    const sameDayCount = current.transactions.filter((t) => t.date === dateStr).length + 1;
    const invoiceNo = `INV-${compactDate}-${String(sameDayCount).padStart(3, '0')}`;

    const trx: Transaction = {
      id: `trx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      invoiceNo,
      date: dateStr,
      time: timeStr,
      createdAt: now.toISOString(),
      customerName: (payload.customerName || '').trim() || 'Pelanggan Umum',
      paymentMethod: payload.paymentMethod || 'Tunai',
      items: payload.items || [],
      subtotal: Number(payload.subtotal) || 0,
      discount: Number(payload.discount) || 0,
      total: Number(payload.total) || 0,
      paidAmount: Number(payload.paidAmount) || 0,
      changeAmount: Number(payload.changeAmount) || 0,
      status: 'Selesai',
      cashier: current.settings.cashierName || 'Kasir Utama',
    };

    const next: MartabakDatabase = {
      ...current,
      transactions: [trx, ...current.transactions],
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('transactions').insert({
        id: trx.id,
        invoice_no: trx.invoiceNo,
        date: trx.date,
        time: trx.time,
        created_at: trx.createdAt,
        customer_name: trx.customerName,
        payment_method: trx.paymentMethod,
        items: trx.items,
        subtotal: trx.subtotal,
        discount: trx.discount,
        total: trx.total,
        paid_amount: trx.paidAmount,
        change_amount: trx.changeAmount,
        status: trx.status,
        cashier: trx.cashier,
      });
      if (error) throw error;
    });

    return { db: next, trx, status: this.getStatus() };
  }

  async toggleCancelTransaction(
    current: MartabakDatabase,
    id: string
  ): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const target = current.transactions.find((t) => t.id === id);
    if (!target) return { db: current, status: this.getStatus() };
    const newStatus: TransactionStatus = target.status === 'Dibatalkan' ? 'Selesai' : 'Dibatalkan';

    const next: MartabakDatabase = {
      ...current,
      transactions: current.transactions.map((t) => (t.id === id ? { ...t, status: newStatus } : t)),
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('transactions').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
    });

    return { db: next, status: this.getStatus() };
  }

  async deleteTransaction(
    current: MartabakDatabase,
    id: string
  ): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const next: MartabakDatabase = {
      ...current,
      transactions: current.transactions.filter((t) => t.id !== id),
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
    });

    return { db: next, status: this.getStatus() };
  }

  async saveExpense(
    current: MartabakDatabase,
    payload: SaveExpensePayload
  ): Promise<{ db: MartabakDatabase; isUpdate: boolean; status: StorageStatus }> {
    const now = new Date();
    const isUpdate = Boolean(payload.id);
    let saved: Expense;

    if (isUpdate && payload.id) {
      const existing = current.expenses.find((e) => e.id === payload.id);
      saved = {
        id: payload.id,
        date: payload.date,
        time: payload.time || existing?.time || getTimeStr(now),
        category: payload.category,
        title: payload.title.trim(),
        amount: Number(payload.amount) || 0,
        paymentMethod: payload.paymentMethod,
        note: (payload.note || '').trim(),
      };
    } else {
      saved = {
        id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: payload.date || getTodayStr(now),
        time: payload.time || getTimeStr(now),
        category: payload.category || 'Bahan Baku',
        title: payload.title.trim(),
        amount: Number(payload.amount) || 0,
        paymentMethod: payload.paymentMethod || 'Tunai',
        note: (payload.note || '').trim(),
      };
    }

    const nextExpenses = isUpdate
      ? current.expenses.map((e) => (e.id === saved.id ? saved : e))
      : [saved, ...current.expenses];

    const next: MartabakDatabase = { ...current, expenses: nextExpenses };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('expenses').upsert({
        id: saved.id,
        date: saved.date,
        time: saved.time,
        category: saved.category,
        title: saved.title,
        amount: saved.amount,
        payment_method: saved.paymentMethod,
        note: saved.note,
      });
      if (error) throw error;
    });

    return { db: next, isUpdate, status: this.getStatus() };
  }

  async deleteExpense(
    current: MartabakDatabase,
    id: string
  ): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const next: MartabakDatabase = {
      ...current,
      expenses: current.expenses.filter((e) => e.id !== id),
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) throw error;
    });

    return { db: next, status: this.getStatus() };
  }

  async saveMenuItem(
    current: MartabakDatabase,
    payload: SaveMenuPayload
  ): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const isUpdate = Boolean(payload.id && current.menu.some((m) => m.id === payload.id));
    const saved: MenuItem = {
      id: isUpdate && payload.id ? payload.id : `menu_${Date.now()}`,
      name: payload.name.trim(),
      category: payload.category,
      badge: payload.badge ?? '',
      hpp: Number(payload.hpp) || 0,
      price: Number(payload.price) || 0,
      active: Boolean(payload.active),
    };

    const nextMenu = isUpdate
      ? current.menu.map((m) => (m.id === saved.id ? saved : m))
      : [...current.menu, saved];

    const next: MartabakDatabase = { ...current, menu: nextMenu };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('menu_items').upsert({
        id: saved.id,
        name: saved.name,
        category: saved.category,
        badge: saved.badge,
        hpp: saved.hpp,
        price: saved.price,
        active: saved.active,
      });
      if (error) throw error;
    });

    return { db: next, status: this.getStatus() };
  }

  async deleteMenuItem(
    current: MartabakDatabase,
    id: string
  ): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const next: MartabakDatabase = {
      ...current,
      menu: current.menu.filter((m) => m.id !== id),
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('menu_items').delete().eq('id', id);
      if (error) throw error;
    });

    return { db: next, status: this.getStatus() };
  }

  async saveDailyClosing(
    current: MartabakDatabase,
    payload: SaveDailyClosingPayload
  ): Promise<{ db: MartabakDatabase; closing: DailyClosing; status: StorageStatus }> {
    const date = payload.date || getTodayStr();
    const existing = current.dailyClosings[date];
    const closing: DailyClosing = {
      date,
      openingCash: Number(payload.openingCash) || 0,
      actualCash: payload.actualCash === null || Number.isNaN(payload.actualCash) ? null : Number(payload.actualCash),
      isClosed: Boolean(payload.isClosed),
      closedAt: payload.isClosed ? existing?.closedAt || new Date().toISOString() : null,
      notes: payload.notes || '',
    };

    const next: MartabakDatabase = {
      ...current,
      dailyClosings: {
        ...current.dailyClosings,
        [date]: closing,
      },
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('daily_closings').upsert({
        date: closing.date,
        opening_cash: closing.openingCash,
        actual_cash: closing.actualCash,
        is_closed: closing.isClosed,
        closed_at: closing.closedAt,
        notes: closing.notes,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    });

    return { db: next, closing, status: this.getStatus() };
  }

  async updateSettings(
    current: MartabakDatabase,
    newSettings: StoreSettings
  ): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const settings: StoreSettings = {
      ...current.settings,
      ...newSettings,
      defaultOpeningCash: Number(newSettings.defaultOpeningCash) || 0,
    };
    const next: MartabakDatabase = { ...current, settings };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      const { error } = await supabase.from('store_settings').upsert({
        id: 'default',
        store_name: settings.storeName,
        tagline: settings.tagline,
        address: settings.address,
        phone: settings.phone,
        cashier_name: settings.cashierName,
        default_opening_cash: settings.defaultOpeningCash,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    });

    return { db: next, status: this.getStatus() };
  }

  async resetDemoData(): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const seed = createInitialSeedData();
    writeToLocalStorage(seed);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      await Promise.all([
        supabase.from('transactions').delete().neq('id', ''),
        supabase.from('expenses').delete().neq('id', ''),
        supabase.from('daily_closings').delete().neq('date', ''),
        supabase.from('menu_items').delete().neq('id', ''),
      ]);
      await this.pushFullDatabaseToSupabase(seed);
    });

    return { db: seed, status: this.getStatus() };
  }

  async clearRecords(current: MartabakDatabase): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const next: MartabakDatabase = {
      ...current,
      transactions: [],
      expenses: [],
      dailyClosings: {},
    };
    writeToLocalStorage(next);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      await Promise.all([
        supabase.from('transactions').delete().neq('id', ''),
        supabase.from('expenses').delete().neq('id', ''),
        supabase.from('daily_closings').delete().neq('date', ''),
      ]);
    });

    return { db: next, status: this.getStatus() };
  }

  async importFullBackup(jsonData: unknown): Promise<{ db: MartabakDatabase; status: StorageStatus }> {
    const parsed = jsonData as MartabakDatabase;
    if (!parsed || !Array.isArray(parsed.menu) || !Array.isArray(parsed.transactions)) {
      throw new Error('Format file backup JSON tidak valid.');
    }
    const normalized: MartabakDatabase = {
      settings: parsed.settings ?? createInitialSeedData().settings,
      menu: parsed.menu,
      transactions: parsed.transactions,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      dailyClosings: parsed.dailyClosings ?? {},
    };
    writeToLocalStorage(normalized);

    await this.tryCloudOp(async () => {
      if (!supabase) return;
      await Promise.all([
        supabase.from('transactions').delete().neq('id', ''),
        supabase.from('expenses').delete().neq('id', ''),
        supabase.from('daily_closings').delete().neq('date', ''),
        supabase.from('menu_items').delete().neq('id', ''),
      ]);
      await this.pushFullDatabaseToSupabase(normalized);
    });

    return { db: normalized, status: this.getStatus() };
  }
}

export const storageService = new MartabakStorageService();
