import { useMemo, useState } from 'react';
import type { Transaction } from '../types/martabak';
import { saveTextFile } from '../utils/exportFile';
import { formatRp, getTodayStr, shiftDate } from '../utils/formatters';

interface SalesViewProps {
  transactions: Transaction[];
  onOpenDetail: (tx: Transaction) => void;
  onNotify: (message: string, type?: 'info' | 'success' | 'error') => void;
}

export function SalesView({ transactions, onOpenDetail, onNotify }: SalesViewProps) {
  const today = getTodayStr();
  const [startDate, setStartDate] = useState(() => shiftDate(today, -6));
  const [endDate, setEndDate] = useState(today);
  const [methodFilter, setMethodFilter] = useState('Semua');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return transactions.filter((t) => {
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      if (methodFilter !== 'Semua' && t.paymentMethod !== methodFilter) return false;
      if (q) {
        const itemsText = (t.items || []).map((i) => i.name).join(' ').toLowerCase();
        const hit =
          t.invoiceNo.toLowerCase().includes(q) ||
          (t.customerName || '').toLowerCase().includes(q) ||
          itemsText.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [transactions, startDate, endDate, methodFilter, search]);

  const validList = useMemo(() => filtered.filter((t) => t.status !== 'Dibatalkan'), [filtered]);
  const totalQty = useMemo(
    () => validList.reduce((s, t) => s + (t.items || []).reduce((qs, i) => qs + i.qty, 0), 0),
    [validList]
  );
  const totalDiscount = useMemo(
    () => validList.reduce((s, t) => s + (Number(t.discount) || 0), 0),
    [validList]
  );
  const totalRevenue = useMemo(
    () => validList.reduce((s, t) => s + (Number(t.total) || 0), 0),
    [validList]
  );

  async function handleExportCsv() {
    const header = [
      'No Nota',
      'Tanggal',
      'Jam',
      'Pelanggan',
      'Metode',
      'Status',
      'Subtotal',
      'Diskon',
      'Total',
      'Rincian Item',
    ];
    const rows = filtered.map((t) => [
      t.invoiceNo,
      t.date,
      t.time,
      `"${(t.customerName || '').replace(/"/g, '""')}"`,
      t.paymentMethod,
      t.status,
      t.subtotal,
      t.discount,
      t.total,
      `"${(t.items || [])
        .map((i) => `${i.qty}x ${i.name}`)
        .join('; ')
        .replace(/"/g, '""')}"`,
    ]);
    const bom = '\uFEFF';
    const csv = bom + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const res = await saveTextFile(`penjualan-martabak-${getTodayStr()}.csv`, csv, 'text/csv', [
      { name: 'CSV (Excel)', extensions: ['csv'] },
    ]);
    if (!res.canceled) onNotify('Data penjualan berhasil diekspor ke CSV!', 'success');
  }

  return (
    <div className="flex flex-col gap-4">
      {/* FILTER BAR */}
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Dari Tanggal</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Sampai Tanggal</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex flex-col gap-1 min-w-[150px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Metode</label>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          >
            <option value="Semua">Semua Metode</option>
            <option value="Tunai">Tunai</option>
            <option value="QRIS">QRIS</option>
            <option value="Ojol / Transfer">Ojol / Transfer</option>
          </select>
        </div>
        <div className="flex flex-col gap-1 flex-[2] min-w-[210px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Cari Nota / Pelanggan / Menu</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ketik INV-, nama pelanggan, atau varian martabak..."
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const t = getTodayStr();
              setStartDate(t);
              setEndDate(t);
            }}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* MINI STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Total Transaksi Sah</span>
          <strong className="text-lg font-extrabold tabular-nums">{validList.length}</strong>
        </div>
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Total Porsi Terjual</span>
          <strong className="text-lg font-extrabold tabular-nums">{totalQty} Porsi</strong>
        </div>
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Total Diskon</span>
          <strong className="text-lg font-extrabold tabular-nums">{formatRp(totalDiscount)}</strong>
        </div>
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Total Omzet Bersih</span>
          <strong className="text-lg font-extrabold text-emerald-600 tabular-nums">{formatRp(totalRevenue)}</strong>
        </div>
      </div>

      {/* DATA TABLE (DESKTOP) & CARDS (MOBILE) */}
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs">
        {!filtered.length ? (
          <div className="py-10 text-center text-sm text-[#76675D]">Tidak ada transaksi sesuai filter.</div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase tracking-wider border-b border-[#EAE1D3]">
                    <th className="py-2.5 px-3 text-left font-bold">No. Nota</th>
                    <th className="py-2.5 px-3 text-left font-bold">Tanggal &amp; Jam</th>
                    <th className="py-2.5 px-3 text-left font-bold">Pelanggan</th>
                    <th className="py-2.5 px-3 text-left font-bold">Rincian Pesanan</th>
                    <th className="py-2.5 px-3 text-left font-bold">Metode</th>
                    <th className="py-2.5 px-3 text-left font-bold">Status</th>
                    <th className="py-2.5 px-3 text-right font-bold">Total</th>
                    <th className="py-2.5 px-3 text-center font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => {
                    const summary = (t.items || []).map((i) => `${i.qty}x ${i.name}`).join(', ');
                    return (
                      <tr key={t.id} className="border-b border-[#EAE1D3] hover:bg-[#FDFBF7]">
                        <td className="py-2.5 px-3 font-bold whitespace-nowrap">{t.invoiceNo}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {t.date} <span className="text-[#76675D]">{t.time}</span>
                        </td>
                        <td className="py-2.5 px-3">{t.customerName}</td>
                        <td className="py-2.5 px-3 max-w-[260px] text-[#574B42]">{summary}</td>
                        <td className="py-2.5 px-3">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EDE2] text-[#76675D] whitespace-nowrap">
                            {t.paymentMethod}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              t.status === 'Dibatalkan'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap">
                          {formatRp(t.total)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(t)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden flex flex-col gap-2.5">
              {filtered.map((t) => {
                const summary = (t.items || []).map((i) => `${i.qty}x ${i.name}`).join(', ');
                return (
                  <div
                    key={t.id}
                    onClick={() => onOpenDetail(t)}
                    className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] flex flex-col gap-2 active:scale-[0.99] transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="text-sm text-[#241913]">{t.invoiceNo}</strong>
                        <div className="text-xs text-[#76675D]">
                          {t.date} • {t.time} • {t.customerName}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          t.status === 'Dibatalkan'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#574B42] line-clamp-2">{summary}</p>
                    <div className="flex items-center justify-between pt-1 border-t border-[#EAE1D3]">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EDE2] text-[#76675D]">
                        {t.paymentMethod}
                      </span>
                      <strong className="text-sm font-extrabold text-[#241913] tabular-nums">
                        {formatRp(t.total)}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
