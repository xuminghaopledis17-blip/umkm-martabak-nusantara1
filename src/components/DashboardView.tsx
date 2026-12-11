import { useMemo, useState } from 'react';
import { computeDailyMetrics, computeTopMenu7Days, computeWeeklyTrend } from '../services/metricsService';
import type { MartabakDatabase, MenuCategory, PaymentMethod, ViewName } from '../types/martabak';
import { formatRp, getTodayStr, shiftDate } from '../utils/formatters';

interface DashboardViewProps {
  db: MartabakDatabase;
  onNavigate: (view: ViewName) => void;
}

const PAYMENT_COLORS: Record<PaymentMethod, string> = {
  Tunai: '#059669',
  QRIS: '#2563EB',
  'Ojol / Transfer': '#D97706',
};

export function DashboardView({ db, onNavigate }: DashboardViewProps) {
  const today = getTodayStr();
  const yesterday = shiftDate(today, -1);

  const mToday = useMemo(() => computeDailyMetrics(db, today), [db, today]);
  const mYest = useMemo(() => computeDailyMetrics(db, yesterday), [db, yesterday]);
  const weekly = useMemo(() => computeWeeklyTrend(db, today), [db, today]);
  const topMenus = useMemo(() => computeTopMenu7Days(db, today), [db, today]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const revDiff = mToday.netSales - mYest.netSales;
  const revDiffText =
    mYest.netSales > 0
      ? `${revDiff >= 0 ? '+' : ''}${formatRp(revDiff)} vs kemarin`
      : `${mToday.txCount} transaksi selesai`;

  const marginPct = mToday.netSales > 0 ? Math.round((mToday.netProfit / mToday.netSales) * 100) : 0;
  const avgBasket = mToday.txCount > 0 ? mToday.netSales / mToday.txCount : 0;

  const maxVal = Math.max(100000, ...weekly.flatMap((d) => [d.rev, d.exp, d.profit]));
  const width = 620;
  const height = 225;
  const padLeft = 56;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / weekly.length;
  const barW = 14;

  const totalCatRev = (Object.values(mToday.byCategory) as Array<{ qty: number; revenue: number }>).reduce(
    (s, c) => s + c.revenue,
    0
  );

  const activePoint = hoveredIdx !== null ? weekly[hoveredIdx] : weekly[weekly.length - 1];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {/* KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <article className="relative overflow-hidden bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-amber-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#76675D]">Omzet Hari Ini</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Rp</span>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#241913] tabular-nums mb-1">
            {formatRp(mToday.netSales)}
          </div>
          <div className="text-[11.5px] text-[#76675D] truncate">
            {mToday.txCount} transaksi • {revDiffText}
          </div>
        </article>

        <article className="relative overflow-hidden bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-red-600">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#76675D]">Pengeluaran Hari Ini</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Out</span>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#241913] tabular-nums mb-1">
            {formatRp(mToday.totalExpenses)}
          </div>
          <div className="text-[11.5px] text-[#76675D]">{mToday.exps.length} catatan belanja</div>
        </article>

        <article className="relative overflow-hidden bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-emerald-600">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#76675D]">Laba Bersih Harian</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">+%</span>
          </div>
          <div
            className={`text-lg sm:text-2xl font-extrabold tracking-tight tabular-nums mb-1 ${
              mToday.netProfit < 0 ? 'text-red-600' : 'text-[#241913]'
            }`}
          >
            {formatRp(mToday.netProfit)}
          </div>
          <div className="text-[11.5px] text-[#76675D]">Margin bersih kas {marginPct}%</div>
        </article>

        <article className="relative overflow-hidden bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[#5C4033]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#76675D]">Porsi Terjual Hari Ini</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F3EDE2] text-[#241913]">Qty</span>
          </div>
          <div className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#241913] tabular-nums mb-1">
            {mToday.totalQty} Porsi
          </div>
          <div className="text-[11.5px] text-[#76675D] truncate">Rata-rata nota {formatRp(avgBasket)}</div>
        </article>
      </div>

      {/* TREND CHART & PAYMENT BREAKDOWN */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-4">
        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[15.5px] font-bold text-[#241913]">Tren Keuangan 7 Hari Terakhir</h3>
              <p className="text-xs text-[#76675D] mt-0.5">
                Perbandingan Omzet, Pengeluaran, dan Laba Bersih
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#76675D]">
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-[3px] bg-amber-500 inline-block" />
                Omzet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-[3px] bg-red-500 inline-block" />
                Pengeluaran
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500 inline-block" />
                Laba
              </span>
            </div>
          </div>

          {activePoint ? (
            <div className="mb-2 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#EAE1D3] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#241913]">{activePoint.fullDate}</span>
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                <span className="text-amber-700 font-semibold">Omzet: {formatRp(activePoint.rev)}</span>
                <span className="text-red-600 font-semibold">Keluar: {formatRp(activePoint.exp)}</span>
                <span className="text-emerald-700 font-semibold">Laba: {formatRp(activePoint.profit)}</span>
              </div>
            </div>
          ) : null}

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-[225px]">
              {[0, 1, 2, 3, 4].map((step) => {
                const val = (maxVal / 4) * step;
                const y = padTop + plotH - (plotH * step) / 4;
                const label = val >= 1000000 ? `${(val / 1000000).toFixed(1)}jt` : `${Math.round(val / 1000)}rb`;
                return (
                  <g key={step}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#EAE1D3"
                      strokeDasharray="3 3"
                    />
                    <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="#76675D">
                      {label}
                    </text>
                  </g>
                );
              })}

              {weekly.map((d, idx) => {
                const cx = padLeft + idx * groupW + groupW / 2;
                const hRev = (d.rev / maxVal) * plotH;
                const hExp = (d.exp / maxVal) * plotH;
                const hProf = (d.profit / maxVal) * plotH;
                const x1 = cx - barW * 1.6;
                const x2 = cx - barW * 0.5;
                const x3 = cx + barW * 0.6;
                const isToday = idx === weekly.length - 1;

                return (
                  <g
                    key={d.date}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  >
                    <rect
                      x={cx - groupW / 2 + 4}
                      y={padTop}
                      width={groupW - 8}
                      height={plotH}
                      rx={6}
                      fill={hoveredIdx === idx ? '#FAF3E6' : 'transparent'}
                    />
                    <rect
                      x={x1}
                      y={padTop + plotH - hRev}
                      width={barW}
                      height={Math.max(2, hRev)}
                      rx={4}
                      fill="#F59E0B"
                    />
                    <rect
                      x={x2}
                      y={padTop + plotH - hExp}
                      width={barW}
                      height={Math.max(2, hExp)}
                      rx={4}
                      fill="#EF4444"
                    />
                    <rect
                      x={x3}
                      y={padTop + plotH - hProf}
                      width={barW}
                      height={Math.max(2, hProf)}
                      rx={4}
                      fill="#10B981"
                    />
                    <text
                      x={cx}
                      y={height - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isToday ? '700' : '500'}
                      fill={isToday ? '#92400E' : '#76675D'}
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="mb-3">
              <h3 className="text-[15.5px] font-bold text-[#241913]">Komposisi Pembayaran Hari Ini</h3>
              <p className="text-xs text-[#76675D] mt-0.5">Rekonsiliasi tunai &amp; non-tunai</p>
            </div>
            <div className="flex flex-col gap-2.5">
              {(Object.entries(mToday.byMethod) as Array<[PaymentMethod, number]>).map(([method, amount]) => {
                const pct = mToday.netSales > 0 ? Math.round((amount / mToday.netSales) * 100) : 0;
                return (
                  <div
                    key={method}
                    className="flex items-center justify-between px-3 py-2.5 bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl"
                  >
                    <div className="flex items-center gap-2.5 font-semibold text-sm">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PAYMENT_COLORS[method] }}
                      />
                      <span>{method}</span>
                    </div>
                    <div className="text-right tabular-nums">
                      <strong className="text-sm">{formatRp(amount)}</strong>
                      <span className="text-xs text-[#76675D] ml-1.5">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-[#EAE1D3] my-4" />

          <div>
            <h3 className="text-[14.5px] font-bold text-[#241913] mb-2.5">Kategori Terjual Hari Ini</h3>
            <div className="flex flex-col gap-2.5">
              {(Object.entries(mToday.byCategory) as Array<[MenuCategory, { qty: number; revenue: number }]>).map(
                ([cat, info]) => {
                  const pct = totalCatRev > 0 ? Math.round((info.revenue / totalCatRev) * 100) : 0;
                  return (
                    <div key={cat} className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>
                          {cat} ({info.qty} porsi)
                        </span>
                        <span className="tabular-nums">{formatRp(info.revenue)}</span>
                      </div>
                      <div className="h-2 bg-[#F3EDE2] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-amber-500 to-amber-700 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.45fr] gap-4">
        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-bold text-[#241913]">Menu Martabak Terlaris (7 Hari)</h3>
            <p className="text-xs text-[#76675D] mt-0.5">Berdasarkan jumlah porsi terjual</p>
          </div>
          {!topMenus.length ? (
            <p className="text-sm text-[#76675D]">Belum ada data penjualan dalam 7 hari terakhir.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {topMenus.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3]"
                >
                  <div
                    className={`w-7 h-7 rounded-lg font-extrabold text-xs flex items-center justify-center shrink-0 ${
                      idx === 0 ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <strong className="block text-[13px] text-[#241913] truncate">{item.name}</strong>
                    <span className="text-[11.5px] text-[#76675D] tabular-nums">Omzet {formatRp(item.rev)}</span>
                  </div>
                  <div className="font-bold text-[13px] text-amber-800 tabular-nums shrink-0">{item.qty} porsi</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[15.5px] font-bold text-[#241913]">Transaksi Terbaru Hari Ini</h3>
              <p className="text-xs text-[#76675D] mt-0.5">5 pesanan terakhir masuk</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#76675D] hover:bg-[#F3EDE2] hover:text-[#241913] transition cursor-pointer"
            >
              Lihat Semua
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase tracking-wider border-b border-[#EAE1D3]">
                  <th className="py-2.5 px-3 text-left font-bold">No. Nota</th>
                  <th className="py-2.5 px-3 text-left font-bold">Jam</th>
                  <th className="py-2.5 px-3 text-left font-bold">Pelanggan</th>
                  <th className="py-2.5 px-3 text-left font-bold">Metode</th>
                  <th className="py-2.5 px-3 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {!mToday.txs.length ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#76675D]">
                      Belum ada transaksi hari ini.
                    </td>
                  </tr>
                ) : (
                  mToday.txs.slice(0, 5).map((t) => (
                    <tr key={t.id} className="border-b border-[#EAE1D3] hover:bg-[#FDFBF7]">
                      <td className="py-2.5 px-3 font-bold whitespace-nowrap">{t.invoiceNo}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{t.time}</td>
                      <td className="py-2.5 px-3">{t.customerName}</td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EDE2] text-[#76675D] whitespace-nowrap">
                          {t.paymentMethod}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap">
                        {formatRp(t.total)}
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
