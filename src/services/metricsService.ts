import type {
  DailyClosing,
  DailyMetrics,
  MartabakDatabase,
  MenuCategory,
  PaymentMethod,
  StoreSettings,
  Transaction,
} from '../types/martabak';
import { escapeHtml, formatLongDate, formatRp, formatShortDate, shiftDate } from '../utils/formatters';

export function computeDailyMetrics(db: MartabakDatabase, dateStr: string): DailyMetrics {
  const txs = db.transactions.filter((t) => t.date === dateStr && t.status !== 'Dibatalkan');
  const exps = db.expenses.filter((e) => e.date === dateStr);

  let grossSales = 0;
  let totalDiscount = 0;
  let netSales = 0;
  let totalQty = 0;
  let estimatedHpp = 0;

  const byMethod: Record<PaymentMethod, number> = {
    Tunai: 0,
    QRIS: 0,
    'Ojol / Transfer': 0,
  };

  const byCategory: Record<MenuCategory, { qty: number; revenue: number }> = {
    'Martabak Manis': { qty: 0, revenue: 0 },
    'Martabak Telur': { qty: 0, revenue: 0 },
    'Topping & Minuman': { qty: 0, revenue: 0 },
  };

  const itemSummary: Record<string, { name: string; qty: number; revenue: number; hpp: number }> = {};

  txs.forEach((t) => {
    grossSales += Number(t.subtotal) || 0;
    totalDiscount += Number(t.discount) || 0;
    netSales += Number(t.total) || 0;
    const methodKey: PaymentMethod = byMethod[t.paymentMethod] !== undefined ? t.paymentMethod : 'Ojol / Transfer';
    byMethod[methodKey] += Number(t.total) || 0;

    (t.items || []).forEach((it) => {
      const qty = Number(it.qty) || 0;
      const sub = Number(it.subtotal) || 0;
      const hpp = (Number(it.hpp) || 0) * qty;
      totalQty += qty;
      estimatedHpp += hpp;

      const catKey: MenuCategory = byCategory[it.category] ? it.category : 'Topping & Minuman';
      byCategory[catKey].qty += qty;
      byCategory[catKey].revenue += sub;

      if (!itemSummary[it.name]) {
        itemSummary[it.name] = { name: it.name, qty: 0, revenue: 0, hpp: 0 };
      }
      itemSummary[it.name].qty += qty;
      itemSummary[it.name].revenue += sub;
      itemSummary[it.name].hpp += hpp;
    });
  });

  let totalExpenses = 0;
  let cashExpenses = 0;
  let nonCashExpenses = 0;
  exps.forEach((e) => {
    const amt = Number(e.amount) || 0;
    totalExpenses += amt;
    if (e.paymentMethod === 'Tunai') cashExpenses += amt;
    else nonCashExpenses += amt;
  });

  const netProfit = netSales - totalExpenses;
  const grossMargin = netSales - estimatedHpp;

  return {
    date: dateStr,
    txCount: txs.length,
    txs,
    exps,
    grossSales,
    totalDiscount,
    netSales,
    totalQty,
    estimatedHpp,
    grossMargin,
    totalExpenses,
    cashExpenses,
    nonCashExpenses,
    netProfit,
    byMethod,
    byCategory,
    itemSummary: Object.values(itemSummary).sort((a, b) => b.qty - a.qty),
  };
}

export interface WeeklyDayPoint {
  date: string;
  label: string;
  fullDate: string;
  rev: number;
  exp: number;
  profit: number;
}

export function computeWeeklyTrend(db: MartabakDatabase, today: string): WeeklyDayPoint[] {
  const days: WeeklyDayPoint[] = [];
  for (let i = -6; i <= 0; i++) {
    const dStr = shiftDate(today, i);
    const m = computeDailyMetrics(db, dStr);
    days.push({
      date: dStr,
      label: i === 0 ? 'Hari Ini' : formatShortDate(dStr).split(',')[0],
      fullDate: formatShortDate(dStr),
      rev: m.netSales,
      exp: m.totalExpenses,
      profit: Math.max(0, m.netProfit),
    });
  }
  return days;
}

export function computeTopMenu7Days(db: MartabakDatabase, today: string) {
  const minDate = shiftDate(today, -6);
  const counts: Record<string, { name: string; qty: number; rev: number }> = {};

  db.transactions
    .filter((t) => t.status !== 'Dibatalkan' && t.date >= minDate && t.date <= today)
    .forEach((t) => {
      (t.items || []).forEach((it) => {
        if (!counts[it.name]) counts[it.name] = { name: it.name, qty: 0, rev: 0 };
        counts[it.name].qty += Number(it.qty) || 0;
        counts[it.name].rev += Number(it.subtotal) || 0;
      });
    });

  return Object.values(counts).sort((a, b) => b.qty - a.qty).slice(0, 5);
}

export function buildReceiptHtml(trx: Transaction, settings: StoreSettings): string {
  const itemsHtml = (trx.items || [])
    .map(
      (it) => `
      <div style="margin-bottom:5px;">
        <div style="font-weight:600;">${escapeHtml(it.name)}</div>
        <div style="display:flex;justify-content:space-between;color:#574B42;font-size:11.5px;">
          <span>${it.qty} x ${formatRp(it.price)}${it.note ? ` (${escapeHtml(it.note)})` : ''}</span>
          <span>${formatRp(it.subtotal)}</span>
        </div>
      </div>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Struk ${escapeHtml(trx.invoiceNo)}</title>
  <style>
    @page { margin: 8px; }
    body {
      font-family: Consolas, 'Courier New', monospace;
      width: 290px;
      margin: 0 auto;
      padding: 12px;
      font-size: 12px;
      color: #111;
      line-height: 1.45;
    }
  </style>
</head>
<body>
  <div style="text-align:center;">
    <div style="font-weight:700;font-size:15px;">${escapeHtml(settings.storeName)}</div>
    <div style="font-size:11px;">${escapeHtml(settings.address)}</div>
    <div style="font-size:11px;">Telp: ${escapeHtml(settings.phone)}</div>
  </div>
  <div style="border-top:1px dashed #888;margin:8px 0;"></div>
  <div style="display:flex;justify-content:space-between;font-size:11.5px;">
    <span>No: ${escapeHtml(trx.invoiceNo)}</span>
    <span>${escapeHtml(trx.date)} ${escapeHtml(trx.time)}</span>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11.5px;">
    <span>Pelanggan: ${escapeHtml(trx.customerName)}</span>
    <span>Kasir: ${escapeHtml(trx.cashier)}</span>
  </div>
  <div style="border-top:1px dashed #888;margin:8px 0;"></div>
  ${itemsHtml}
  <div style="border-top:1px dashed #888;margin:8px 0;"></div>
  <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${formatRp(trx.subtotal)}</span></div>
  ${trx.discount > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Diskon</span><span>-${formatRp(trx.discount)}</span></div>` : ''}
  <div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-top:3px;">
    <span>TOTAL</span><span>${formatRp(trx.total)}</span>
  </div>
  <div style="display:flex;justify-content:space-between;margin-top:4px;">
    <span>Bayar (${escapeHtml(trx.paymentMethod)})</span><span>${formatRp(trx.paidAmount)}</span>
  </div>
  ${trx.paymentMethod === 'Tunai' ? `<div style="display:flex;justify-content:space-between;"><span>Kembalian</span><span>${formatRp(trx.changeAmount)}</span></div>` : ''}
  <div style="border-top:1px dashed #888;margin:8px 0;"></div>
  <div style="text-align:center;font-size:11px;">
    Terima kasih atas kunjungan Anda!<br/>
    ${escapeHtml(settings.tagline || '')}
  </div>
</body>
</html>`;
}

export function buildPrintableDailyReportHtml(db: MartabakDatabase, dateStr: string): string {
  const { settings } = db;
  const m = computeDailyMetrics(db, dateStr);
  const closing: DailyClosing = db.dailyClosings[dateStr] || {
    date: dateStr,
    openingCash: settings.defaultOpeningCash || 300000,
    actualCash: null,
    isClosed: false,
    closedAt: null,
    notes: '',
  };
  const expectedCash = (Number(closing.openingCash) || 0) + m.byMethod.Tunai - m.cashExpenses;
  const variance = closing.actualCash !== null ? Number(closing.actualCash) - expectedCash : null;

  const itemRows = m.itemSummary.length
    ? m.itemSummary
        .map(
          (it) =>
            `<tr><td>${escapeHtml(it.name)}</td><td style="text-align:center">${it.qty}</td><td style="text-align:right">${formatRp(it.revenue)}</td><td style="text-align:right">${formatRp(it.revenue - it.hpp)}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="4" style="text-align:center;color:#777;">Tidak ada penjualan.</td></tr>';

  const expRows = m.exps.length
    ? m.exps
        .map(
          (e) =>
            `<tr><td>${escapeHtml(e.time)}</td><td>${escapeHtml(e.category)}</td><td>${escapeHtml(e.title)} (${escapeHtml(e.paymentMethod)})</td><td style="text-align:right">${formatRp(e.amount)}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="4" style="text-align:center;color:#777;">Tidak ada pengeluaran.</td></tr>';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Keuangan Harian - ${escapeHtml(dateStr)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #241913; padding: 16px 20px; font-size: 12.5px; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #D97706; padding-bottom: 12px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 20px; color: #92400E; }
    .sub { color: #6B5B51; font-size: 12px; margin-top: 3px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px; }
    .box { border: 1px solid #E5DCCB; border-radius: 8px; padding: 12px 14px; background: #FFFDF9; }
    .box h3 { margin: 0 0 10px; font-size: 13.5px; color: #241913; border-bottom: 1px solid #EEE4D4; padding-bottom: 5px; }
    .row { display: flex; justify-content: space-between; padding: 4px 0; }
    .row.bold { font-weight: 700; border-top: 1px dashed #CBBBA5; margin-top: 5px; padding-top: 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th, td { border: 1px solid #E5DCCB; padding: 7px 9px; font-size: 12px; }
    th { background: #FAF3E6; text-align: left; }
    .section-title { font-size: 13.5px; font-weight: 700; margin: 14px 0 6px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(settings.storeName)}</h1>
      <div class="sub">${escapeHtml(settings.address)} • Telp: ${escapeHtml(settings.phone)}</div>
    </div>
    <div style="text-align:right;">
      <strong>LAPORAN KEUANGAN HARIAN</strong>
      <div class="sub">${escapeHtml(formatLongDate(dateStr))}</div>
      <div class="sub">Status: ${closing.isClosed ? 'Tutup Buku' : 'Draft / Berjalan'}</div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <h3>Ringkasan Penjualan &amp; Laba Rugi</h3>
      <div class="row"><span>Penjualan Kotor (${m.txCount} Nota / ${m.totalQty} Porsi)</span><span>${formatRp(m.grossSales)}</span></div>
      <div class="row"><span>Total Diskon</span><span>- ${formatRp(m.totalDiscount)}</span></div>
      <div class="row bold"><span>Omzet Bersih</span><span>${formatRp(m.netSales)}</span></div>
      <div class="row"><span>Tunai: ${formatRp(m.byMethod.Tunai)} | QRIS: ${formatRp(m.byMethod.QRIS)}</span><span>Ojol/Trf: ${formatRp(m.byMethod['Ojol / Transfer'])}</span></div>
      <div class="row"><span>Total Pengeluaran Hari Ini</span><span>- ${formatRp(m.totalExpenses)}</span></div>
      <div class="row bold"><span>Laba Bersih Kas Harian</span><span>${formatRp(m.netProfit)}</span></div>
    </div>

    <div class="box">
      <h3>Rekonsiliasi Laci Kas Tunai</h3>
      <div class="row"><span>Modal Awal Laci</span><span>${formatRp(closing.openingCash)}</span></div>
      <div class="row"><span>+ Penjualan Tunai</span><span>+ ${formatRp(m.byMethod.Tunai)}</span></div>
      <div class="row"><span>- Pengeluaran Tunai</span><span>- ${formatRp(m.cashExpenses)}</span></div>
      <div class="row bold"><span>Uang Tunai Seharusnya</span><span>${formatRp(expectedCash)}</span></div>
      <div class="row"><span>Uang Fisik Aktual</span><span>${closing.actualCash !== null ? formatRp(closing.actualCash) : 'Belum dihitung'}</span></div>
      <div class="row"><span>Selisih Kas</span><span>${variance !== null ? formatRp(variance) : '-'}</span></div>
    </div>
  </div>

  <div class="section-title">Rincian Penjualan Per Menu</div>
  <table>
    <thead><tr><th>Menu Martabak</th><th style="text-align:center;">Porsi</th><th style="text-align:right;">Omzet</th><th style="text-align:right;">Est. Laba Kotor</th></tr></thead>
    <tbody>${itemRows}</tbody>
  </table>

  <div class="section-title">Rincian Pengeluaran Harian</div>
  <table>
    <thead><tr><th>Jam</th><th>Kategori</th><th>Keterangan</th><th style="text-align:right;">Nominal</th></tr></thead>
    <tbody>${expRows}</tbody>
  </table>

  ${closing.notes ? `<div class="box"><strong>Catatan Shift:</strong> ${escapeHtml(closing.notes)}</div>` : ''}
</body>
</html>`;
}
