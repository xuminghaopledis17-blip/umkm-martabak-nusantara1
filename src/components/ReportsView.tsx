import { useEffect, useMemo, useState } from 'react';
import { buildPrintableDailyReportHtml, computeDailyMetrics } from '../services/metricsService';
import type { MartabakDatabase } from '../types/martabak';
import { printHtmlDocument, saveTextFile } from '../utils/exportFile';
import { formatLongDate, formatRp, getTodayStr } from '../utils/formatters';

interface ReportsViewProps {
  db: MartabakDatabase;
  onSaveDailyClosing: (payload: {
    date: string;
    openingCash: number;
    actualCash: number | null;
    notes: string;
    isClosed: boolean;
  }) => Promise<void>;
  onNotify: (message: string, type?: 'info' | 'success' | 'error') => void;
}

export function ReportsView({ db, onSaveDailyClosing, onNotify }: ReportsViewProps) {
  const [selectedDate, setSelectedDate] = useState(() => getTodayStr());

  const closing = db.dailyClosings[selectedDate] || {
    date: selectedDate,
    openingCash: db.settings.defaultOpeningCash || 300000,
    actualCash: null,
    isClosed: false,
    closedAt: null,
    notes: '',
  };

  const [openingCashInput, setOpeningCashInput] = useState(String(closing.openingCash));
  const [actualCashInput, setActualCashInput] = useState(
    closing.actualCash !== null && closing.actualCash !== undefined ? String(closing.actualCash) : ''
  );
  const [notesInput, setNotesInput] = useState(closing.notes || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const c = db.dailyClosings[selectedDate] || {
      date: selectedDate,
      openingCash: db.settings.defaultOpeningCash || 300000,
      actualCash: null,
      isClosed: false,
      closedAt: null,
      notes: '',
    };
    setOpeningCashInput(String(c.openingCash));
    setActualCashInput(c.actualCash !== null && c.actualCash !== undefined ? String(c.actualCash) : '');
    setNotesInput(c.notes || '');
  }, [selectedDate, db.dailyClosings, db.settings.defaultOpeningCash]);

  const m = useMemo(() => computeDailyMetrics(db, selectedDate), [db, selectedDate]);

  const openingCash = Number(openingCashInput) || 0;
  const expectedCash = openingCash + m.byMethod.Tunai - m.cashExpenses;
  const hasActual = actualCashInput.trim() !== '';
  const actualCash = hasActual ? Number(actualCashInput) || 0 : null;
  const variance = actualCash !== null ? actualCash - expectedCash : null;

  async function handleSaveClosing(toggleClose: boolean) {
    setSaving(true);
    try {
      const nextClosed = toggleClose ? !closing.isClosed : closing.isClosed;
      await onSaveDailyClosing({
        date: selectedDate,
        openingCash,
        actualCash,
        notes: notesInput,
        isClosed: nextClosed,
      });
      onNotify(
        toggleClose
          ? nextClosed
            ? `Tutup buku tanggal ${selectedDate} berhasil dikunci!`
            : `Tutup buku tanggal ${selectedDate} dibuka kembali.`
          : 'Hitungan laci kas berhasil disimpan.',
        'success'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleExportCsv() {
    const lines = [
      `Laporan Keuangan Harian,${db.settings.storeName},${selectedDate}`,
      '',
      'Ringkasan Keuangan,Nominal',
      `Penjualan Kotor,${m.grossSales}`,
      `Total Diskon,${m.totalDiscount}`,
      `Omzet Bersih,${m.netSales}`,
      `Penjualan Tunai,${m.byMethod.Tunai}`,
      `Penjualan QRIS,${m.byMethod.QRIS}`,
      `Penjualan Ojol / Transfer,${m.byMethod['Ojol / Transfer']}`,
      `Total Pengeluaran,${m.totalExpenses}`,
      `Laba Bersih Operasional,${m.netProfit}`,
      '',
      'Rincian Menu Terjual,Qty,Omzet,Est Laba Kotor',
      ...m.itemSummary.map((i) => `"${i.name.replace(/"/g, '""')}",${i.qty},${i.revenue},${i.revenue - i.hpp}`),
      '',
      'Rincian Pengeluaran,Jam,Kategori,Keterangan,Nominal',
      ...m.exps.map((e) => `${e.time},"${e.category}","${e.title.replace(/"/g, '""')}",${e.amount}`),
    ];
    const bom = '\uFEFF';
    const res = await saveTextFile(`laporan-harian-${selectedDate}.csv`, bom + lines.join('\n'), 'text/csv', [
      { name: 'CSV (Excel)', extensions: ['csv'] },
    ]);
    if (!res.canceled) onNotify('Laporan harian CSV berhasil diekspor!', 'success');
  }

  function handlePrintOrPdf(asPdfHint: boolean) {
    const html = buildPrintableDailyReportHtml(db, selectedDate);
    printHtmlDocument(html);
    if (asPdfHint) {
      onNotify('Pilih "Simpan sebagai PDF" pada dialog cetak untuk menyimpan dokumen PDF.', 'info');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* FILTER BAR */}
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="reportDateInput" className="text-[11.5px] font-bold text-[#76675D]">
            Pilih Tanggal Laporan
          </label>
          <input
            id="reportDateInput"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[11.5px] font-bold text-[#76675D]">Status Tutup Buku</span>
          <div
            className={`inline-flex items-center px-3 py-2 rounded-lg text-xs font-bold ${
              closing.isClosed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {closing.isClosed ? 'Sudah Tutup Buku' : 'Belum Tutup Buku'}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <button
            type="button"
            onClick={() => handlePrintOrPdf(false)}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Cetak Laporan
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Ekspor CSV (Excel)
          </button>
          <button
            type="button"
            onClick={() => handlePrintOrPdf(true)}
            className="px-4 py-2 rounded-lg bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold shadow-xs hover:from-amber-500 hover:to-amber-600 cursor-pointer"
          >
            Ekspor PDF
          </button>
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.05fr_1fr] gap-4">
        {/* PROFIT & LOSS LEDGER */}
        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-bold text-[#241913]">Ringkasan Laba / Rugi Harian</h3>
            <p className="text-xs text-[#76675D] mt-0.5">{formatLongDate(selectedDate)}</p>
          </div>

          <div className="flex flex-col gap-1.5 text-[13.5px]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#76675D] mt-2">
              Pendapatan Penjualan
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>
                Penjualan Kotor ({m.txCount} Nota / {m.totalQty} Porsi)
              </span>
              <strong className="tabular-nums">{formatRp(m.grossSales)}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>Total Potongan / Diskon</span>
              <strong className="tabular-nums text-red-600">- {formatRp(m.totalDiscount)}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <strong>Omzet Penjualan Bersih</strong>
              <strong className="tabular-nums">{formatRp(m.netSales)}</strong>
            </div>

            <div className="text-[11px] font-bold uppercase tracking-wider text-[#76675D] mt-3">
              Rincian Metode Pembayaran
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>Pembayaran Tunai</span>
              <strong className="tabular-nums">{formatRp(m.byMethod.Tunai)}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>Pembayaran QRIS</span>
              <strong className="tabular-nums">{formatRp(m.byMethod.QRIS)}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>Ojol / Transfer Rekening</span>
              <strong className="tabular-nums">{formatRp(m.byMethod['Ojol / Transfer'])}</strong>
            </div>

            <div className="text-[11px] font-bold uppercase tracking-wider text-[#76675D] mt-3">
              Pengeluaran &amp; Laba Harian
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>Belanja &amp; Pengeluaran Tunai</span>
              <strong className="tabular-nums text-red-600">- {formatRp(m.cashExpenses)}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3]">
              <span>Belanja &amp; Pengeluaran Non-Tunai</span>
              <strong className="tabular-nums text-red-600">- {formatRp(m.nonCashExpenses)}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-dashed border-[#EAE1D3] gap-2">
              <span>Estimasi HPP Bahan Terpakai</span>
              <span className="tabular-nums text-xs text-[#76675D] text-right">
                {formatRp(m.estimatedHpp)} (Laba Kotor Menu: {formatRp(m.grossMargin)})
              </span>
            </div>

            <div
              className={`flex justify-between items-center p-3 mt-2 rounded-xl font-extrabold text-[14.5px] ${
                m.netProfit >= 0 ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'
              }`}
            >
              <span>Laba Bersih Operasional (Omzet - Pengeluaran)</span>
              <span className="tabular-nums shrink-0 ml-2">{formatRp(m.netProfit)}</span>
            </div>
          </div>
        </div>

        {/* CASH RECONCILIATION */}
        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-bold text-[#241913]">Rekonsiliasi Laci Kas &amp; Tutup Buku</h3>
            <p className="text-xs text-[#76675D] mt-0.5">Cocokkan uang fisik tunai di laci kasir</p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="closingOpeningCash" className="text-xs font-bold text-[#241913]">
                Modal Awal Laci Kasir (Rp)
              </label>
              <input
                id="closingOpeningCash"
                type="number"
                min={0}
                step={5000}
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(e.target.value)}
                className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600 tabular-nums"
              />
            </div>

            <div className="bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl p-3 flex flex-col gap-1.5 text-[13px]">
              <div className="flex justify-between">
                <span>Modal Awal Laci</span>
                <strong className="tabular-nums">{formatRp(openingCash)}</strong>
              </div>
              <div className="flex justify-between">
                <span>+ Penjualan Tunai</span>
                <strong className="tabular-nums text-emerald-600">+ {formatRp(m.byMethod.Tunai)}</strong>
              </div>
              <div className="flex justify-between">
                <span>- Pengeluaran Tunai Laci</span>
                <strong className="tabular-nums text-red-600">- {formatRp(m.cashExpenses)}</strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-dashed border-[#D9CCBA] font-extrabold text-sm">
                <span>Uang Tunai Seharusnya di Laci</span>
                <span className="tabular-nums">{formatRp(expectedCash)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="closingActualCash" className="text-xs font-bold text-[#241913]">
                Uang Tunai Fisik Aktual di Laci (Rp)
              </label>
              <input
                id="closingActualCash"
                type="number"
                min={0}
                step={1000}
                placeholder="Hitung uang fisik saat tutup kedai..."
                value={actualCashInput}
                onChange={(e) => setActualCashInput(e.target.value)}
                className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600 tabular-nums"
              />
            </div>

            <div
              className={`px-3 py-2.5 rounded-xl text-[13px] font-bold ${
                variance === null
                  ? 'bg-[#F3EDE2] text-[#76675D]'
                  : variance === 0
                    ? 'bg-emerald-100 text-emerald-900'
                    : variance > 0
                      ? 'bg-blue-100 text-blue-900'
                      : 'bg-red-100 text-red-900'
              }`}
            >
              {variance === null
                ? 'Masukkan jumlah uang tunai fisik di laci untuk menghitung selisih kas.'
                : variance === 0
                  ? 'Kas Cocok! Selisih Rp 0 (Sesuai catatan sistem).'
                  : variance > 0
                    ? `Kas Lebih +${formatRp(variance)} dari hitungan sistem.`
                    : `Kas Kurang ${formatRp(variance)} dari hitungan sistem.`}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="closingNotes" className="text-xs font-bold text-[#241913]">
                Catatan Tutup Buku / Shift
              </label>
              <textarea
                id="closingNotes"
                rows={2}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Contoh: Stok adonan sisa 2 loyang, kas cocok..."
                className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveClosing(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
              >
                Simpan Hitungan
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveClosing(true)}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  closing.isClosed
                    ? 'bg-white border border-[#D9CCBA] text-[#241913] hover:bg-[#F3EDE2]'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {closing.isClosed ? 'Buka Kembali Tutup Buku' : 'Tutup Buku Harian'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ITEM & EXPENSE BREAKDOWN TABLES */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-bold text-[#241913]">Rincian Menu Terjual (Tanggal Terpilih)</h3>
            <p className="text-xs text-[#76675D] mt-0.5">Kontribusi omzet &amp; estimasi margin per item</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase tracking-wider border-b border-[#EAE1D3]">
                  <th className="py-2 px-3 text-left font-bold">Menu Martabak</th>
                  <th className="py-2 px-3 text-center font-bold">Qty</th>
                  <th className="py-2 px-3 text-right font-bold">Omzet</th>
                  <th className="py-2 px-3 text-right font-bold">Est. Laba Kotor</th>
                </tr>
              </thead>
              <tbody>
                {!m.itemSummary.length ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[#76675D]">
                      Belum ada menu terjual di tanggal ini.
                    </td>
                  </tr>
                ) : (
                  m.itemSummary.map((it) => (
                    <tr key={it.name} className="border-b border-[#EAE1D3]">
                      <td className="py-2 px-3 font-bold">{it.name}</td>
                      <td className="py-2 px-3 text-center tabular-nums">{it.qty}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{formatRp(it.revenue)}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-emerald-600 font-semibold">
                        {formatRp(it.revenue - it.hpp)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-bold text-[#241913]">Rincian Pengeluaran (Tanggal Terpilih)</h3>
            <p className="text-xs text-[#76675D] mt-0.5">Biaya bahan baku &amp; operasional harian</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase tracking-wider border-b border-[#EAE1D3]">
                  <th className="py-2 px-3 text-left font-bold">Jam</th>
                  <th className="py-2 px-3 text-left font-bold">Kategori</th>
                  <th className="py-2 px-3 text-left font-bold">Keterangan</th>
                  <th className="py-2 px-3 text-right font-bold">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {!m.exps.length ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[#76675D]">
                      Tidak ada pengeluaran di tanggal ini.
                    </td>
                  </tr>
                ) : (
                  m.exps.map((e) => (
                    <tr key={e.id} className="border-b border-[#EAE1D3]">
                      <td className="py-2 px-3 whitespace-nowrap">{e.time}</td>
                      <td className="py-2 px-3">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 whitespace-nowrap">
                          {e.category}
                        </span>
                      </td>
                      <td className="py-2 px-3">{e.title}</td>
                      <td className="py-2 px-3 text-right font-bold text-red-600 tabular-nums whitespace-nowrap">
                        {formatRp(e.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
