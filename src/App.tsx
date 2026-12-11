import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CreditCard,
  Download,
  FileText,
  LayoutDashboard,
  Menu,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { MartabakLogo } from './components/MartabakLogo';
import { MenuView } from './components/MenuView';
import { ExpenseModal, ItemNoteModal, MenuModal, ReceiptModal, TxDetailModal } from './components/Modals';
import { PosView } from './components/PosView';
import { ReportsView } from './components/ReportsView';
import { SalesView } from './components/SalesView';
import { SettingsView } from './components/SettingsView';
import { computeDailyMetrics } from './services/metricsService';
import { storageService } from './services/storageService';
import type {
  Expense,
  MartabakDatabase,
  MenuItem,
  OrderItem,
  PaymentMethod,
  StorageStatus,
  StoreSettings,
  Transaction,
  ViewName,
} from './types/martabak';
import { formatRp, getTodayStr } from './utils/formatters';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToastItem {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}

const VIEW_TITLES: Record<ViewName, string> = {
  dashboard: 'Dashboard Kedai',
  pos: 'Kasir & Input Penjualan',
  sales: 'Pengolahan Data Penjualan',
  expenses: 'Pengeluaran & Modal Harian',
  reports: 'Laporan Keuangan Harian',
  menu: 'Kelola Menu & Harga',
  settings: 'Pengaturan Kedai',
};

export default function App() {
  const [db, setDb] = useState<MartabakDatabase | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(() => storageService.getStatus());
  const [currentView, setCurrentView] = useState<ViewName>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cart, setCart] = useState<OrderItem[]>([]);
  const [noteModalIdx, setNoteModalIdx] = useState<number | null>(null);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [clockText, setClockText] = useState('Memuat waktu...');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const notify = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const dateText = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const timeText = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setClockText(`${dateText} • ${timeText} WIB`);
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    storageService.init().then(({ data, status }) => {
      if (!mounted) return;
      setDb(data);
      setStorageStatus(status);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const todayStats = useMemo(() => {
    if (!db) return null;
    return computeDailyMetrics(db, getTodayStr());
  }, [db]);

  const totalCartQty = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);

  function navigateTo(view: ViewName) {
    setCurrentView(view);
    setMobileMenuOpen(false);
  }

  function handleAddToCart(menuItem: MenuItem) {
    setCart((prev) => {
      const existingIdx = prev.findIndex((c) => c.menuId === menuItem.id && !c.note);
      if (existingIdx !== -1) {
        return prev.map((c, idx) =>
          idx === existingIdx ? { ...c, qty: c.qty + 1, subtotal: (c.qty + 1) * c.price } : c
        );
      }
      return [
        ...prev,
        {
          menuId: menuItem.id,
          name: menuItem.name,
          category: menuItem.category,
          price: menuItem.price,
          hpp: menuItem.hpp,
          qty: 1,
          note: '',
          subtotal: menuItem.price,
        },
      ];
    });
  }

  function handleUpdateQty(idx: number, delta: number) {
    setCart((prev) => {
      const item = prev[idx];
      if (!item) return prev;
      const nextQty = item.qty + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
      return prev.map((c, i) => (i === idx ? { ...c, qty: nextQty, subtotal: nextQty * c.price } : c));
    });
  }

  async function handleCheckout(payload: {
    customerName: string;
    paymentMethod: PaymentMethod;
    discount: number;
    paidAmount: number;
    changeAmount: number;
    subtotal: number;
    total: number;
  }): Promise<boolean> {
    if (!db) return false;
    if (!cart.length) {
      notify('Keranjang masih kosong. Pilih menu martabak terlebih dahulu.', 'error');
      return false;
    }
    if (payload.paymentMethod === 'Tunai' && payload.paidAmount < payload.total) {
      notify('Uang tunai diterima masih kurang dari total tagihan.', 'error');
      return false;
    }

    const res = await storageService.addTransaction(db, {
      customerName: payload.customerName,
      paymentMethod: payload.paymentMethod,
      items: cart,
      subtotal: payload.subtotal,
      discount: payload.discount,
      total: payload.total,
      paidAmount: payload.paidAmount,
      changeAmount: Math.max(0, payload.changeAmount),
    });

    setDb(res.db);
    setStorageStatus(res.status);
    setCart([]);
    notify(`Transaksi ${res.trx.invoiceNo} berhasil disimpan!`, 'success');
    setReceiptTx(res.trx);
    return true;
  }

  if (!db) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FAF7F2] text-[#241913] p-6">
        <MartabakLogo className="w-12 h-12 animate-pulse" />
        <p className="text-sm font-bold">Memuat UMKM Martabak Nusantara...</p>
      </div>
    );
  }

  const navGroups: Array<{
    label: string;
    items: Array<{ id: ViewName; label: string; icon: typeof LayoutDashboard; badge?: number }>;
  }> = [
    {
      label: 'Utama',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'pos', label: 'Kasir (POS)', icon: ShoppingBag, badge: totalCartQty },
      ],
    },
    {
      label: 'Pengolahan & Keuangan',
      items: [
        { id: 'sales', label: 'Data Penjualan', icon: FileText },
        { id: 'expenses', label: 'Pengeluaran & Modal', icon: CreditCard },
        { id: 'reports', label: 'Laporan Harian', icon: BarChart3 },
      ],
    },
    {
      label: 'Manajemen',
      items: [
        { id: 'menu', label: 'Kelola Menu', icon: BookOpen },
        { id: 'settings', label: 'Pengaturan', icon: Settings },
      ],
    },
  ];

  const mobileTabs: Array<{ id: ViewName; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'pos', label: 'Kasir', icon: ShoppingBag, badge: totalCartQty },
    { id: 'sales', label: 'Penjualan', icon: FileText },
    { id: 'expenses', label: 'Belanja', icon: CreditCard },
    { id: 'reports', label: 'Laporan', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#241913]">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-[252px] shrink-0 bg-[#1D1511] text-[#EAE2DA] flex-col p-3.5 border-r border-[#2E221B] select-none h-screen sticky top-0">
        <div className="flex items-center gap-3 px-2 pb-4 border-b border-white/10">
          <MartabakLogo className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[14.5px] font-bold text-[#FFFDF9] leading-tight truncate">
              {db.settings.storeName}
            </h1>
            <span className="text-[11px] font-medium text-amber-400">POS &amp; Keuangan Harian</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto pt-3 flex flex-col gap-0.5">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-1">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#9D8F85] px-2.5 pt-3 pb-1">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-linear-to-r from-amber-600 to-amber-700 text-white font-semibold shadow-md shadow-amber-900/30'
                        : 'text-[#EAE2DA] hover:bg-[#2B201A] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.badge && item.badge > 0 ? (
                      <span className="ml-auto bg-[#FFFDF9] text-amber-800 text-[11px] font-extrabold px-2 py-0.5 rounded-full tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
          {installPrompt ? (
            <button
              type="button"
              onClick={async () => {
                await installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-bold hover:bg-amber-500/30 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Install Aplikasi (PWA)
            </button>
          ) : null}

          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-100 mb-1">
              <span
                className={`w-2 h-2 rounded-full ${
                  storageStatus.mode === 'supabase' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span>{storageStatus.mode === 'supabase' ? 'Supabase Terhubung' : 'Mode Lokal (Offline)'}</span>
            </div>
            <div className="flex justify-between text-[11.5px] text-[#9D8F85] tabular-nums">
              <span className="truncate mr-2">{db.settings.cashierName}</span>
              <span className="shrink-0">Laba: {formatRp(todayStats?.netProfit ?? 0)}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#18100C]/60 backdrop-blur-[2px] flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[82vw] bg-[#1D1511] text-[#EAE2DA] h-full flex flex-col p-4 pt-safe">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <MartabakLogo className="w-9 h-9" />
                <div>
                  <div className="text-sm font-bold text-white leading-tight">{db.settings.storeName}</div>
                  <div className="text-[11px] text-amber-400">POS &amp; Keuangan</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#EAE2DA] hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto pt-3 flex flex-col gap-1">
              {navGroups.map((group) => (
                <div key={group.label} className="mb-1">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#9D8F85] px-2 pt-2 pb-1">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = currentView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium ${
                          active
                            ? 'bg-linear-to-r from-amber-600 to-amber-700 text-white font-semibold'
                            : 'text-[#EAE2DA] hover:bg-[#2B201A]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                        {item.badge && item.badge > 0 ? (
                          <span className="ml-auto bg-white text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="pt-3 border-t border-white/10 text-xs text-[#9D8F85]">
              <div className="flex items-center gap-2 text-amber-100 font-semibold mb-1">
                <span
                  className={`w-2 h-2 rounded-full ${
                    storageStatus.mode === 'supabase' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>{storageStatus.mode === 'supabase' ? 'Supabase Cloud' : 'Mode Lokal (Offline)'}</span>
              </div>
              <div>
                {db.settings.cashierName} • Laba hari ini: {formatRp(todayStats?.netProfit ?? 0)}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* MAIN WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* TOPBAR */}
        <header className="sticky top-0 z-20 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#EAE1D3] px-4 sm:px-6 py-3 pt-safe flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white border border-[#D9CCBA] text-[#241913] shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#241913] tracking-tight truncate">
                {VIEW_TITLES[currentView]}
              </h2>
              <div className="text-[11px] sm:text-xs text-[#76675D] font-medium truncate">{clockText}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {installPrompt ? (
              <button
                type="button"
                onClick={async () => {
                  await installPrompt.prompt();
                  await installPrompt.userChoice;
                  setInstallPrompt(null);
                }}
                className="lg:hidden px-2.5 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Install
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
            >
              + Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => navigateTo('pos')}
              className="px-3.5 py-2 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              + Transaksi Baru
            </button>
          </div>
        </header>

        {/* VIEWPORT */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-[1600px] w-full mx-auto">
          {currentView === 'dashboard' ? <DashboardView db={db} onNavigate={navigateTo} /> : null}

          {currentView === 'pos' ? (
            <PosView
              menu={db.menu}
              cart={cart}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={(idx) => setCart((prev) => prev.filter((_, i) => i !== idx))}
              onEditNote={(idx) => setNoteModalIdx(idx)}
              onClearCart={() => setCart([])}
              onCheckout={handleCheckout}
            />
          ) : null}

          {currentView === 'sales' ? (
            <SalesView
              transactions={db.transactions}
              onOpenDetail={(tx) => setDetailTx(tx)}
              onNotify={notify}
            />
          ) : null}

          {currentView === 'expenses' ? (
            <ExpensesView
              expenses={db.expenses}
              onOpenNew={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              onEdit={(exp) => {
                setEditingExpense(exp);
                setExpenseModalOpen(true);
              }}
              onDelete={async (id) => {
                if (!window.confirm('Hapus catatan pengeluaran ini?')) return;
                const res = await storageService.deleteExpense(db, id);
                setDb(res.db);
                setStorageStatus(res.status);
                notify('Catatan pengeluaran dihapus.', 'info');
              }}
            />
          ) : null}

          {currentView === 'reports' ? (
            <ReportsView
              db={db}
              onSaveDailyClosing={async (payload) => {
                const res = await storageService.saveDailyClosing(db, payload);
                setDb(res.db);
                setStorageStatus(res.status);
              }}
              onNotify={notify}
            />
          ) : null}

          {currentView === 'menu' ? (
            <MenuView
              menu={db.menu}
              onOpenNew={() => {
                setEditingMenu(null);
                setMenuModalOpen(true);
              }}
              onEdit={(item) => {
                setEditingMenu(item);
                setMenuModalOpen(true);
              }}
              onDelete={async (id) => {
                if (!window.confirm('Hapus menu ini dari daftar?')) return;
                const res = await storageService.deleteMenuItem(db, id);
                setDb(res.db);
                setStorageStatus(res.status);
                notify('Menu dihapus.', 'info');
              }}
            />
          ) : null}

          {currentView === 'settings' ? (
            <SettingsView
              db={db}
              storageStatus={storageStatus}
              onUpdateSettings={async (newSettings: StoreSettings) => {
                const res = await storageService.updateSettings(db, newSettings);
                setDb(res.db);
                setStorageStatus(res.status);
              }}
              onSyncCloud={async () => {
                const status = await storageService.syncLocalToSupabase(db);
                setStorageStatus(status);
                notify(status.message, status.mode === 'supabase' ? 'success' : 'info');
              }}
              onResetDemo={async () => {
                const res = await storageService.resetDemoData();
                setDb(res.db);
                setStorageStatus(res.status);
              }}
              onClearRecords={async () => {
                const res = await storageService.clearRecords(db);
                setDb(res.db);
                setStorageStatus(res.status);
              }}
              onImportBackup={async (parsed) => {
                const res = await storageService.importFullBackup(parsed);
                setDb(res.db);
                setStorageStatus(res.status);
              }}
              onNotify={notify}
            />
          ) : null}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE1D3] pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = currentView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateTo(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                  active ? 'text-amber-700' : 'text-[#76675D]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 bg-amber-600 text-white text-[10px] font-bold px-1.5 rounded-full min-w-4 text-center tabular-nums">
                      {tab.badge}
                    </span>
                  ) : null}
                </div>
                <span>{tab.label}</span>
                {active ? <span className="w-6 h-0.5 rounded-full bg-amber-600 mt-0.5" /> : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODALS */}
      <ReceiptModal trx={receiptTx} settings={db.settings} onClose={() => setReceiptTx(null)} />

      <TxDetailModal
        trx={detailTx}
        onClose={() => setDetailTx(null)}
        onDelete={async (id) => {
          if (!window.confirm('Hapus permanen transaksi ini?')) return;
          const res = await storageService.deleteTransaction(db, id);
          setDb(res.db);
          setStorageStatus(res.status);
          setDetailTx(null);
          notify('Transaksi dihapus.', 'info');
        }}
        onToggleCancel={async (id) => {
          const res = await storageService.toggleCancelTransaction(db, id);
          setDb(res.db);
          setStorageStatus(res.status);
          setDetailTx(null);
          notify('Status transaksi diperbarui.', 'success');
        }}
        onReprint={(trx) => {
          setDetailTx(null);
          setReceiptTx(trx);
        }}
      />

      <ExpenseModal
        open={expenseModalOpen}
        initial={editingExpense}
        onClose={() => setExpenseModalOpen(false)}
        onSave={async (payload) => {
          const res = await storageService.saveExpense(db, payload);
          setDb(res.db);
          setStorageStatus(res.status);
          setExpenseModalOpen(false);
          notify(res.isUpdate ? 'Pengeluaran berhasil diperbarui!' : 'Pengeluaran berhasil dicatat!', 'success');
        }}
      />

      <MenuModal
        open={menuModalOpen}
        initial={editingMenu}
        onClose={() => setMenuModalOpen(false)}
        onSave={async (payload) => {
          const res = await storageService.saveMenuItem(db, payload);
          setDb(res.db);
          setStorageStatus(res.status);
          setMenuModalOpen(false);
          notify('Data menu berhasil disimpan!', 'success');
        }}
      />

      <ItemNoteModal
        open={noteModalIdx !== null}
        itemName={noteModalIdx !== null && cart[noteModalIdx] ? cart[noteModalIdx].name : ''}
        initialNote={noteModalIdx !== null && cart[noteModalIdx] ? cart[noteModalIdx].note : ''}
        onClose={() => setNoteModalIdx(null)}
        onSave={(note) => {
          if (noteModalIdx !== null) {
            setCart((prev) => prev.map((c, idx) => (idx === noteModalIdx ? { ...c, note } : c)));
          }
          setNoteModalIdx(null);
        }}
      />

      {/* TOAST CONTAINER */}
      <div className="fixed right-4 bottom-20 lg:bottom-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl bg-[#1D1511] text-[#FFFDF9] shadow-xl text-xs sm:text-[13px] font-semibold border-l-4 pointer-events-auto ${
              t.type === 'success'
                ? 'border-l-emerald-500'
                : t.type === 'error'
                  ? 'border-l-red-500'
                  : 'border-l-amber-400'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
