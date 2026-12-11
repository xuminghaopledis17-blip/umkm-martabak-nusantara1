import { useMemo, useState } from 'react';
import type { Expense } from '../types/martabak';
import { formatRp } from '../utils/formatters';

interface ExpensesViewProps {
  expenses: Expense[];
  onOpenNew: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export function ExpensesView({ expenses, onOpenNew, onEdit, onDelete }: ExpensesViewProps) {
  const [dateFilter, setDateFilter] = useState('');
  const [catFilter, setCatFilter] = useState('Semua');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return expenses.filter((e) => {
      if (dateFilter && e.date !== dateFilter) return false;
      if (catFilter !== 'Semua' && e.category !== catFilter) return false;
      if (q && !e.title.toLowerCase().includes(q) && !(e.note || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [expenses, dateFilter, catFilter, search]);

  const cashTotal = useMemo(
    () => filtered.filter((e) => e.paymentMethod === 'Tunai').reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [filtered]
  );
  const nonCashTotal = useMemo(
    () => filtered.filter((e) => e.paymentMethod !== 'Tunai').reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [filtered]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* FILTER BAR */}
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1 min-w-[150px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Tanggal</label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex flex-col gap-1 min-w-[150px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Kategori</label>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          >
            <option value="Semua">Semua Kategori</option>
            <option value="Bahan Baku">Bahan Baku</option>
            <option value="Kemasan">Kemasan</option>
            <option value="Operasional">Operasional</option>
            <option value="Karyawan">Karyawan</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>
        <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Cari Keterangan Belanja</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari telur, tepung, wisman, gas LPG..."
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Semua Tanggal
          </button>
          <button
            type="button"
            onClick={onOpenNew}
            className="px-4 py-2 rounded-lg bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold shadow-xs hover:from-amber-500 hover:to-amber-600 cursor-pointer"
          >
            + Catat Pengeluaran
          </button>
        </div>
      </div>

      {/* MINI STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Jumlah Catatan</span>
          <strong className="text-lg font-extrabold tabular-nums">{filtered.length}</strong>
        </div>
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Pengeluaran Tunai Laci</span>
          <strong className="text-lg font-extrabold tabular-nums">{formatRp(cashTotal)}</strong>
        </div>
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Pengeluaran Transfer/Rek</span>
          <strong className="text-lg font-extrabold tabular-nums">{formatRp(nonCashTotal)}</strong>
        </div>
        <div className="bg-white border border-[#EAE1D3] rounded-xl p-3.5">
          <span className="block text-xs text-[#76675D] mb-0.5">Total Pengeluaran</span>
          <strong className="text-lg font-extrabold text-red-600 tabular-nums">
            {formatRp(cashTotal + nonCashTotal)}
          </strong>
        </div>
      </div>

      {/* LIST */}
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs">
        {!filtered.length ? (
          <div className="py-10 text-center text-sm text-[#76675D]">
            Belum ada catatan pengeluaran untuk filter ini.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase tracking-wider border-b border-[#EAE1D3]">
                    <th className="py-2.5 px-3 text-left font-bold">Tanggal &amp; Jam</th>
                    <th className="py-2.5 px-3 text-left font-bold">Kategori</th>
                    <th className="py-2.5 px-3 text-left font-bold">Keterangan Belanja</th>
                    <th className="py-2.5 px-3 text-left font-bold">Sumber Dana</th>
                    <th className="py-2.5 px-3 text-left font-bold">Catatan</th>
                    <th className="py-2.5 px-3 text-right font-bold">Nominal</th>
                    <th className="py-2.5 px-3 text-center font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr key={e.id} className="border-b border-[#EAE1D3] hover:bg-[#FDFBF7]">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {e.date} <span className="text-[#76675D]">{e.time}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 whitespace-nowrap">
                          {e.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold">{e.title}</td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EDE2] text-[#76675D]">
                          {e.paymentMethod}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[#76675D]">{e.note || '-'}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-red-600 tabular-nums whitespace-nowrap">
                        {formatRp(e.amount)}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEdit(e)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(e.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden flex flex-col gap-2.5">
              {filtered.map((e) => (
                <div key={e.id} className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-800 mb-1">
                        {e.category}
                      </span>
                      <div className="font-bold text-sm text-[#241913]">{e.title}</div>
                      <div className="text-xs text-[#76675D]">
                        {e.date} • {e.time} • {e.paymentMethod}
                      </div>
                    </div>
                    <strong className="text-sm font-extrabold text-red-600 tabular-nums shrink-0">
                      {formatRp(e.amount)}
                    </strong>
                  </div>
                  {e.note ? <p className="text-xs text-[#76675D]">{e.note}</p> : null}
                  <div className="flex justify-end gap-2 pt-1 border-t border-[#EAE1D3]">
                    <button
                      type="button"
                      onClick={() => onEdit(e)}
                      className="px-3 py-1 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(e.id)}
                      className="px-3 py-1 rounded-lg text-xs font-semibold text-red-600 bg-red-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
