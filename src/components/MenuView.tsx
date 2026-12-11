import { useMemo, useState } from 'react';
import type { MenuItem } from '../types/martabak';
import { formatRp } from '../utils/formatters';

interface MenuViewProps {
  menu: MenuItem[];
  onOpenNew: () => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string) => void;
}

export function MenuView({ menu, onOpenNew, onEdit, onDelete }: MenuViewProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Semua');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return menu.filter((m) => {
      if (catFilter !== 'Semua' && m.category !== catFilter) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, search, catFilter]);

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Cari Nama Menu</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari varian martabak..."
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          />
        </div>
        <div className="flex flex-col gap-1 min-w-[170px]">
          <label className="text-[11.5px] font-bold text-[#76675D]">Kategori</label>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
          >
            <option value="Semua">Semua Kategori</option>
            <option value="Martabak Manis">Martabak Manis</option>
            <option value="Martabak Telur">Martabak Telur</option>
            <option value="Topping & Minuman">Topping &amp; Minuman</option>
          </select>
        </div>
        <button
          type="button"
          onClick={onOpenNew}
          className="px-4 py-2 rounded-lg bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold shadow-xs hover:from-amber-500 hover:to-amber-600 cursor-pointer"
        >
          + Tambah Menu Baru
        </button>
      </div>

      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs">
        {!filtered.length ? (
          <div className="py-10 text-center text-sm text-[#76675D]">Menu tidak ditemukan.</div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-[13px] border-collapse">
                <thead>
                  <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase tracking-wider border-b border-[#EAE1D3]">
                    <th className="py-2.5 px-3 text-left font-bold">Nama Menu</th>
                    <th className="py-2.5 px-3 text-left font-bold">Kategori</th>
                    <th className="py-2.5 px-3 text-left font-bold">Label</th>
                    <th className="py-2.5 px-3 text-right font-bold">Modal (HPP)</th>
                    <th className="py-2.5 px-3 text-right font-bold">Harga Jual</th>
                    <th className="py-2.5 px-3 text-right font-bold">Margin / Porsi</th>
                    <th className="py-2.5 px-3 text-center font-bold">Status</th>
                    <th className="py-2.5 px-3 text-center font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => {
                    const margin = m.price - m.hpp;
                    const pct = m.price > 0 ? Math.round((margin / m.price) * 100) : 0;
                    return (
                      <tr key={m.id} className="border-b border-[#EAE1D3] hover:bg-[#FDFBF7]">
                        <td className="py-2.5 px-3 font-bold">{m.name}</td>
                        <td className="py-2.5 px-3">{m.category}</td>
                        <td className="py-2.5 px-3">
                          {m.badge ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                              {m.badge}
                            </span>
                          ) : (
                            <span className="text-[#76675D]">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{formatRp(m.hpp)}</td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums">{formatRp(m.price)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-emerald-600 tabular-nums">
                          {formatRp(margin)} ({pct}%)
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              m.active ? 'bg-emerald-100 text-emerald-800' : 'bg-[#F3EDE2] text-[#76675D]'
                            }`}
                          >
                            {m.active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEdit(m)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(m.id)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden flex flex-col gap-2.5">
              {filtered.map((m) => {
                const margin = m.price - m.hpp;
                const pct = m.price > 0 ? Math.round((margin / m.price) * 100) : 0;
                return (
                  <div key={m.id} className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[11px] font-semibold text-[#76675D]">{m.category}</span>
                          {m.badge ? (
                            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-800">
                              {m.badge}
                            </span>
                          ) : null}
                        </div>
                        <strong className="text-sm text-[#241913]">{m.name}</strong>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                          m.active ? 'bg-emerald-100 text-emerald-800' : 'bg-[#F3EDE2] text-[#76675D]'
                        }`}
                      >
                        {m.active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#76675D]">HPP: {formatRp(m.hpp)}</span>
                      <span className="text-emerald-700 font-semibold">
                        Margin: {formatRp(margin)} ({pct}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#EAE1D3]">
                      <strong className="text-sm font-extrabold text-amber-800 tabular-nums">
                        {formatRp(m.price)}
                      </strong>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(m)}
                          className="px-3 py-1 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(m.id)}
                          className="px-3 py-1 rounded-lg text-xs font-semibold text-red-600 bg-red-50"
                        >
                          Hapus
                        </button>
                      </div>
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
