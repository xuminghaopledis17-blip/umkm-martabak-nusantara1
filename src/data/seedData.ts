import type {
  DailyClosing,
  Expense,
  ExpenseCategory,
  ExpensePaymentMethod,
  MartabakDatabase,
  MenuItem,
  OrderItem,
  PaymentMethod,
  Transaction,
} from '../types/martabak';
import { getTodayStr, shiftDate } from '../utils/formatters';

export function createInitialSeedData(): MartabakDatabase {
  const menu: MenuItem[] = [
    { id: 'm1', name: 'Martabak Manis Original', category: 'Martabak Manis', price: 22000, hpp: 9000, badge: '', active: true },
    { id: 'm2', name: 'Martabak Cokelat Kacang Wijen', category: 'Martabak Manis', price: 30000, hpp: 12500, badge: 'Favorit', active: true },
    { id: 'm3', name: 'Martabak Cokelat Keju Susu', category: 'Martabak Manis', price: 35000, hpp: 15000, badge: 'Terlaris', active: true },
    { id: 'm4', name: 'Martabak Keju Spesial', category: 'Martabak Manis', price: 36000, hpp: 15500, badge: '', active: true },
    { id: 'm5', name: 'Martabak Pandan Cokelat Keju', category: 'Martabak Manis', price: 38000, hpp: 16500, badge: 'Favorit', active: true },
    { id: 'm6', name: 'Martabak Red Velvet Oreo Cheese', category: 'Martabak Manis', price: 42000, hpp: 18000, badge: 'Baru', active: true },
    { id: 'm7', name: 'Martabak Tipker Cokelat Keju', category: 'Martabak Manis', price: 28000, hpp: 11000, badge: '', active: true },
    { id: 'm8', name: 'Martabak Nutella Keju Wisman', category: 'Martabak Manis', price: 48000, hpp: 21000, badge: 'Premium', active: true },

    { id: 't1', name: 'Martabak Telur Ayam Biasa (2 Telur)', category: 'Martabak Telur', price: 28000, hpp: 12000, badge: '', active: true },
    { id: 't2', name: 'Martabak Telur Bebek Spesial (3 Telur)', category: 'Martabak Telur', price: 38000, hpp: 16500, badge: 'Terlaris', active: true },
    { id: 't3', name: 'Martabak Telur Bebek Istimewa (4 Telur)', category: 'Martabak Telur', price: 48000, hpp: 21000, badge: 'Premium', active: true },
    { id: 't4', name: 'Martabak Telur Mozzarella Sapi', category: 'Martabak Telur', price: 45000, hpp: 19500, badge: 'Favorit', active: true },
    { id: 't5', name: 'Martabak Telur Mini', category: 'Martabak Telur', price: 18000, hpp: 8000, badge: '', active: true },

    { id: 'e1', name: 'Extra Olesan Mentega Wisman', category: 'Topping & Minuman', price: 8000, hpp: 4000, badge: '', active: true },
    { id: 'e2', name: 'Extra Keju Cheddar Parut', category: 'Topping & Minuman', price: 7000, hpp: 3500, badge: '', active: true },
    { id: 'e3', name: 'Kuah Cuko & Acar Tambahan', category: 'Topping & Minuman', price: 3000, hpp: 1000, badge: '', active: true },
    { id: 'e4', name: 'Es Teh Manis Jumbo', category: 'Topping & Minuman', price: 6000, hpp: 2000, badge: '', active: true },
    { id: 'e5', name: 'Es Jeruk Peras Segar', category: 'Topping & Minuman', price: 8000, hpp: 3000, badge: '', active: true },
  ];

  const menuMap = Object.fromEntries(menu.map((m) => [m.id, m]));
  const mkItem = (id: string, qty: number, note = ''): OrderItem => {
    const m = menuMap[id];
    return {
      menuId: m.id,
      name: m.name,
      category: m.category,
      price: m.price,
      hpp: m.hpp,
      qty,
      note,
      subtotal: m.price * qty,
    };
  };

  interface SampleDay {
    offset: number;
    txs: Array<{ time: string; method: PaymentMethod; customer: string; items: OrderItem[]; discount: number }>;
    exps: Array<{ time: string; category: ExpenseCategory; title: string; amount: number; method: ExpensePaymentMethod; note: string }>;
    closing: { openingCash: number; actualCash: number | null; isClosed: boolean; notes: string };
  }

  const sampleDays: SampleDay[] = [
    {
      offset: -6,
      txs: [
        { time: '17:15', method: 'Tunai', customer: 'Budi', items: [mkItem('m3', 1), mkItem('e4', 2)], discount: 0 },
        { time: '18:20', method: 'QRIS', customer: 'Siti', items: [mkItem('t2', 1), mkItem('m2', 1)], discount: 0 },
        { time: '19:40', method: 'Ojol / Transfer', customer: 'GoFood #412', items: [mkItem('m5', 1), mkItem('t3', 1)], discount: 5000 },
        { time: '20:30', method: 'Tunai', customer: 'Randi', items: [mkItem('t1', 2), mkItem('e4', 1)], discount: 0 },
        { time: '21:15', method: 'QRIS', customer: 'Dina', items: [mkItem('m8', 1)], discount: 0 },
      ],
      exps: [
        { time: '14:30', category: 'Bahan Baku', title: 'Tepung Terigu, Gula & Ragi', amount: 115000, method: 'Tunai', note: 'Belanja pasar sore' },
        { time: '15:00', category: 'Bahan Baku', title: 'Telur Bebek & Ayam (2 Rak)', amount: 128000, method: 'Tunai', note: 'Supplier Pak Hendra' },
      ],
      closing: { openingCash: 250000, actualCash: 109000, isClosed: true, notes: 'Kas cocok' },
    },
    {
      offset: -5,
      txs: [
        { time: '17:05', method: 'Tunai', customer: 'Umum', items: [mkItem('m2', 1)], discount: 0 },
        { time: '18:45', method: 'QRIS', customer: 'Nadia', items: [mkItem('m3', 2), mkItem('t2', 1)], discount: 0 },
        { time: '19:30', method: 'Tunai', customer: 'Hendra', items: [mkItem('t3', 1), mkItem('e1', 1)], discount: 0 },
        { time: '20:50', method: 'Ojol / Transfer', customer: 'GrabFood #198', items: [mkItem('m6', 1), mkItem('m7', 1)], discount: 0 },
        { time: '21:40', method: 'Tunai', customer: 'Tari', items: [mkItem('t1', 1), mkItem('e5', 2)], discount: 0 },
      ],
      exps: [
        { time: '14:45', category: 'Bahan Baku', title: 'Keju Cheddar, Cokelat Meses & SKM', amount: 165000, method: 'Tunai', note: 'Toko bahan kue' },
        { time: '16:00', category: 'Operasional', title: 'Tabung Gas LPG 3kg (2x)', amount: 44000, method: 'Tunai', note: '' },
      ],
      closing: { openingCash: 250000, actualCash: 171000, isClosed: true, notes: 'Lancar' },
    },
    {
      offset: -4,
      txs: [
        { time: '17:30', method: 'QRIS', customer: 'Fajar', items: [mkItem('m3', 1), mkItem('t2', 1)], discount: 0 },
        { time: '18:10', method: 'Tunai', customer: 'Ibu Rina', items: [mkItem('m4', 1), mkItem('m1', 1)], discount: 0 },
        { time: '19:22', method: 'Tunai', customer: 'Agus', items: [mkItem('t4', 1), mkItem('e4', 2)], discount: 0 },
        { time: '20:15', method: 'QRIS', customer: 'Lia', items: [mkItem('m5', 2)], discount: 5000 },
        { time: '21:05', method: 'Ojol / Transfer', customer: 'ShopeeFood #77', items: [mkItem('m8', 1), mkItem('t2', 1)], discount: 0 },
        { time: '22:00', method: 'Tunai', customer: 'Riko', items: [mkItem('t1', 1)], discount: 0 },
      ],
      exps: [
        { time: '14:20', category: 'Bahan Baku', title: 'Daging Sapi Giling & Daun Bawang', amount: 135000, method: 'Tunai', note: '' },
        { time: '15:30', category: 'Kemasan', title: 'Dus Martabak Cetak Logo (100 pcs)', amount: 95000, method: 'Transfer', note: 'Bayar via rekening' },
      ],
      closing: { openingCash: 250000, actualCash: 258000, isClosed: true, notes: '' },
    },
    {
      offset: -3,
      txs: [
        { time: '16:50', method: 'Tunai', customer: 'Pak Dedi', items: [mkItem('m2', 2)], discount: 0 },
        { time: '18:05', method: 'QRIS', customer: 'Wulan', items: [mkItem('m3', 1), mkItem('t3', 1), mkItem('e4', 2)], discount: 0 },
        { time: '19:15', method: 'Tunai', customer: 'Yoga', items: [mkItem('t2', 2)], discount: 0 },
        { time: '20:40', method: 'Ojol / Transfer', customer: 'GoFood #509', items: [mkItem('m6', 1), mkItem('t4', 1)], discount: 0 },
        { time: '21:35', method: 'QRIS', customer: 'Cindy', items: [mkItem('m7', 2), mkItem('e2', 1)], discount: 0 },
      ],
      exps: [
        { time: '15:10', category: 'Bahan Baku', title: 'Mentega Wisman & Margarin', amount: 145000, method: 'Tunai', note: '' },
        { time: '22:30', category: 'Karyawan', title: 'Uang Makan & Lembur 2 Karyawan', amount: 60000, method: 'Tunai', note: '' },
      ],
      closing: { openingCash: 250000, actualCash: 181000, isClosed: true, notes: '' },
    },
    {
      offset: -2,
      txs: [
        { time: '17:12', method: 'QRIS', customer: 'Andi', items: [mkItem('m3', 1), mkItem('e1', 1)], discount: 0 },
        { time: '18:25', method: 'Tunai', customer: 'Mega', items: [mkItem('t2', 1), mkItem('m4', 1)], discount: 0 },
        { time: '19:18', method: 'Tunai', customer: 'Bambang', items: [mkItem('t3', 2)], discount: 0 },
        { time: '19:55', method: 'Ojol / Transfer', customer: 'GrabFood #332', items: [mkItem('m5', 1), mkItem('m3', 1), mkItem('e5', 2)], discount: 0 },
        { time: '20:45', method: 'QRIS', customer: 'Sari', items: [mkItem('m8', 1), mkItem('t1', 1)], discount: 5000 },
        { time: '21:50', method: 'Tunai', customer: 'Dimas', items: [mkItem('m2', 1), mkItem('t5', 2)], discount: 0 },
      ],
      exps: [
        { time: '14:15', category: 'Bahan Baku', title: 'Telur Bebek, Kacang Tanah & Wijen', amount: 158000, method: 'Tunai', note: '' },
        { time: '16:10', category: 'Operasional', title: 'Plastik Kresek, Tisu & Minyak Goreng', amount: 52000, method: 'Tunai', note: '' },
      ],
      closing: { openingCash: 250000, actualCash: 276000, isClosed: true, notes: 'Ramai malam minggu' },
    },
    {
      offset: -1,
      txs: [
        { time: '17:00', method: 'Tunai', customer: 'Ibu Ani', items: [mkItem('m3', 1), mkItem('t2', 1)], discount: 0 },
        { time: '18:15', method: 'QRIS', customer: 'Reza', items: [mkItem('m6', 1), mkItem('e4', 2)], discount: 0 },
        { time: '19:05', method: 'Tunai', customer: 'Keluarga Pak Joko', items: [mkItem('t3', 1), mkItem('m5', 1), mkItem('e1', 1)], discount: 0 },
        { time: '19:48', method: 'Ojol / Transfer', customer: 'GoFood #881', items: [mkItem('m3', 2), mkItem('t4', 1)], discount: 10000 },
        { time: '20:30', method: 'QRIS', customer: 'Vina', items: [mkItem('m7', 1), mkItem('t1', 1)], discount: 0 },
        { time: '21:20', method: 'Tunai', customer: 'Bayu', items: [mkItem('m2', 1), mkItem('e5', 1)], discount: 0 },
      ],
      exps: [
        { time: '14:30', category: 'Bahan Baku', title: 'Tepung, Cokelat Batang, Keju & Susu', amount: 185000, method: 'Tunai', note: '' },
        { time: '15:40', category: 'Operasional', title: 'Token Listrik & Air Galon', amount: 55000, method: 'Tunai', note: '' },
      ],
      closing: { openingCash: 250000, actualCash: 215000, isClosed: true, notes: '' },
    },
    {
      offset: 0,
      txs: [
        { time: '16:45', method: 'Tunai', customer: 'Pak RT Slamet', items: [mkItem('m3', 1, 'Potong 8, manis sedang'), mkItem('t2', 1)], discount: 0 },
        { time: '17:35', method: 'QRIS', customer: 'Novi', items: [mkItem('m5', 1), mkItem('e4', 2)], discount: 0 },
        { time: '18:22', method: 'Tunai', customer: 'Hendra', items: [mkItem('t3', 1), mkItem('e1', 1)], discount: 0 },
        { time: '19:10', method: 'Ojol / Transfer', customer: 'GoFood #904', items: [mkItem('m3', 1), mkItem('m6', 1), mkItem('t2', 1)], discount: 5000 },
        { time: '19:55', method: 'QRIS', customer: 'Rama', items: [mkItem('t4', 1), mkItem('m7', 1), mkItem('e5', 2)], discount: 0 },
      ],
      exps: [
        { time: '13:30', category: 'Bahan Baku', title: 'Telur Bebek (1 Rak) & Ayam (1 Rak)', amount: 122000, method: 'Tunai', note: 'Stok segar hari ini' },
        { time: '14:40', category: 'Bahan Baku', title: 'Tepung, Gula, Keju & Susu Kental Manis', amount: 140000, method: 'Tunai', note: '' },
        { time: '15:20', category: 'Operasional', title: 'Gas LPG 3kg & Plastik Kemasan', amount: 35000, method: 'Tunai', note: '' },
      ],
      closing: { openingCash: 300000, actualCash: null, isClosed: false, notes: '' },
    },
  ];

  const today = getTodayStr();
  const transactions: Transaction[] = [];
  const expenses: Expense[] = [];
  const dailyClosings: Record<string, DailyClosing> = {};

  sampleDays.forEach((day) => {
    const dateStr = shiftDate(today, day.offset);
    const compactDate = dateStr.replace(/-/g, '');
    day.txs.forEach((t, idx) => {
      const subtotal = t.items.reduce((sum, it) => sum + it.subtotal, 0);
      const discount = t.discount || 0;
      const total = Math.max(0, subtotal - discount);
      const paidAmount = t.method === 'Tunai' ? Math.ceil(total / 10000) * 10000 : total;
      transactions.push({
        id: `trx_${compactDate}_${idx + 1}`,
        invoiceNo: `INV-${compactDate}-${String(idx + 1).padStart(3, '0')}`,
        date: dateStr,
        time: t.time,
        createdAt: `${dateStr}T${t.time}:00`,
        customerName: t.customer,
        paymentMethod: t.method,
        items: t.items,
        subtotal,
        discount,
        total,
        paidAmount,
        changeAmount: Math.max(0, paidAmount - total),
        status: 'Selesai',
        cashier: 'Kasir Utama',
      });
    });

    day.exps.forEach((e, idx) => {
      expenses.push({
        id: `exp_${compactDate}_${idx + 1}`,
        date: dateStr,
        time: e.time,
        category: e.category,
        title: e.title,
        amount: e.amount,
        paymentMethod: e.method,
        note: e.note,
      });
    });

    dailyClosings[dateStr] = {
      date: dateStr,
      openingCash: day.closing.openingCash,
      actualCash: day.closing.actualCash,
      isClosed: day.closing.isClosed,
      closedAt: day.closing.isClosed ? `${dateStr}T22:45:00` : null,
      notes: day.closing.notes,
    };
  });

  // Sort newest first just like runtime unshift behavior
  transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  expenses.sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));

  return {
    settings: {
      storeName: 'UMKM Martabak Nusantara',
      tagline: 'Hangat, Legit & Renyah Setiap Malam',
      address: 'Jl. Merdeka Raya No. 88, Kota Bandung',
      phone: '0812-3456-7890',
      cashierName: 'Kasir Utama',
      defaultOpeningCash: 300000,
    },
    menu,
    transactions,
    expenses,
    dailyClosings,
  };
}
