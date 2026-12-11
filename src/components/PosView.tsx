import { useMemo, useState } from 'react';
import { Search, ShoppingBag, X } from 'lucide-react';
import type { MenuCategory, MenuItem, OrderItem, PaymentMethod } from '../types/martabak';
import { formatRp } from '../utils/formatters';

interface PosViewProps {
  menu: MenuItem[];
  cart: OrderItem[];
  onAddToCart: (item: MenuItem) => void;
  onUpdateQty: (idx: number, delta: number) => void;
  onRemoveItem: (idx: number) => void;
  onEditNote: (idx: number) => void;
  onClearCart: () => void;
  onCheckout: (payload: {
    customerName: string;
    paymentMethod: PaymentMethod;
    discount: number;
    paidAmount: number;
    changeAmount: number;
    subtotal: number;
    total: number;
  }) => Promise<boolean>;
}

const CATEGORIES: Array<'Semua' | MenuCategory> = [
  'Semua',
  'Martabak Manis',
  'Martabak Telur',
  'Topping & Minuman',
];

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Ojol / Transfer'];

export function PosView({
  menu,
  cart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onEditNote,
  onClearCart,
  onCheckout,
}: PosViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Semua' | MenuCategory>('Semua');
  const [customerName, setCustomerName] = useState('');
  const [discountInput, setDiscountInput] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [paidInput, setPaidInput] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filteredMenu = useMemo(() => {
    const q = search.toLowerCase().trim();
    return menu.filter((m) => {
      if (!m.active) return false;
      if (category !== 'Semua' && m.category !== category) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu, search, category]);

  const totalQty = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((s, c) => s + c.subtotal, 0), [cart]);
  const discount = Math.min(subtotal, Math.max(0, Number(discountInput) || 0));
  const total = Math.max(0, subtotal - discount);

  const paidNum = Number(paidInput) || 0;
  const change = paidNum - total;

  async function handleCheckoutSubmit() {
    if (submitting) return;
    let paidAmount = total;
    let changeAmount = 0;

    if (paymentMethod === 'Tunai') {
      paidAmount = paidInput.trim() === '' ? total : Number(paidInput) || 0;
      changeAmount = paidAmount - total;
    }

    setSubmitting(true);
    try {
      const ok = await onCheckout({
        customerName,
        paymentMethod,
        discount,
        paidAmount,
        changeAmount,
        subtotal,
        total,
      });
      if (ok) {
        setCustomerName('');
        setDiscountInput('0');
        setPaidInput('');
        setMobileCartOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const cartPanelContent = (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between pb-2.5 border-b border-[#EAE1D3] shrink-0">
        <div>
          <h3 className="text-base font-bold text-[#241913]">Keranjang Pesanan</h3>
          <span className="text-xs text-[#76675D]">{totalQty} porsi dipilih</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClearCart();
              setDiscountInput('0');
              setPaidInput('');
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            Kosongkan
          </button>
          <button
            type="button"
            onClick={() => setMobileCartOpen(false)}
            className="lg:hidden w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#76675D] hover:bg-[#F3EDE2]"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-col gap-1 shrink-0">
        <label htmlFor="posCustomerName" className="text-[11.5px] font-bold text-[#76675D]">
          Nama Pelanggan / Order
        </label>
        <input
          id="posCustomerName"
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Contoh: Budi / GoFood #12"
          className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
        />
      </div>

      <div className="flex-1 overflow-y-auto my-3 flex flex-col gap-2 min-h-[120px]">
        {!cart.length ? (
          <div className="m-auto text-center text-[#76675D] py-6 px-3">
            <p className="font-bold text-sm mb-1">Belum ada pesanan dipilih.</p>
            <span className="text-xs">Ketuk varian martabak di daftar menu untuk menambahkan.</span>
          </div>
        ) : (
          cart.map((item, idx) => (
            <div
              key={`${item.menuId}-${idx}`}
              className="bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl p-2.5 flex flex-col gap-1.5"
            >
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-[13px] text-[#241913] leading-snug">{item.name}</div>
                  {item.note ? (
                    <div className="text-[11.5px] text-amber-800 italic mt-0.5">"{item.note}"</div>
                  ) : null}
                </div>
                <strong className="text-[13px] font-bold tabular-nums shrink-0">{formatRp(item.subtotal)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 bg-white border border-[#D9CCBA] rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(idx, -1)}
                    className="w-7 h-7 rounded-md font-bold hover:bg-[#F3EDE2] cursor-pointer"
                  >
                    -
                  </button>
                  <span className="min-w-5 text-center font-bold text-xs tabular-nums">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(idx, 1)}
                    className="w-7 h-7 rounded-md font-bold hover:bg-[#F3EDE2] cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onEditNote(idx)}
                    className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    {item.note ? 'Ubah Catatan' : '+ Catatan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(idx)}
                    className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-[#EAE1D3] pt-2.5 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between text-[13px]">
          <span>Subtotal</span>
          <strong className="tabular-nums">{formatRp(subtotal)}</strong>
        </div>

        <div className="flex items-center justify-between text-[13px]">
          <label htmlFor="posDiscountInput">Diskon (Rp)</label>
          <input
            id="posDiscountInput"
            type="number"
            min={0}
            step={500}
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            className="w-28 px-2.5 py-1 text-right border border-[#D9CCBA] rounded-lg tabular-nums outline-none focus:border-amber-600"
          />
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-dashed border-[#D9CCBA]">
          <span className="text-sm font-bold">Total Tagihan</span>
          <strong className="text-lg font-extrabold text-amber-800 tabular-nums">{formatRp(total)}</strong>
        </div>

        <div>
          <span className="block text-[11.5px] font-bold text-[#76675D] mb-1">Metode Pembayaran</span>
          <div className="grid grid-cols-3 gap-1.5">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`py-2 px-1 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                  paymentMethod === m
                    ? 'bg-amber-100 border-amber-600 text-amber-900'
                    : 'bg-white border-[#D9CCBA] text-[#241913] hover:bg-[#FAF7F2]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {paymentMethod === 'Tunai' ? (
          <div className="bg-[#FAF7F2] border border-[#EAE1D3] rounded-xl p-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="posPaidInput" className="text-xs font-semibold">
                Uang Diterima
              </label>
              <input
                id="posPaidInput"
                type="number"
                min={0}
                step={1000}
                placeholder="0"
                value={paidInput}
                onChange={(e) => setPaidInput(e.target.value)}
                className="w-32 px-2.5 py-1 text-right font-bold border border-[#D9CCBA] rounded-lg bg-white tabular-nums outline-none focus:border-amber-600"
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: 'Uang Pas', val: total },
                { label: '20rb', val: 20000 },
                { label: '50rb', val: 50000 },
                { label: '100rb', val: 100000 },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setPaidInput(String(chip.val))}
                  className="py-1.5 px-1 border border-[#D9CCBA] bg-white rounded-md text-[11px] font-semibold hover:bg-amber-50 hover:border-amber-500 cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <span>Kembalian</span>
              <strong
                className={`tabular-nums ${
                  paidNum === 0 && total > 0
                    ? 'text-[#241913]'
                    : change < 0
                      ? 'text-red-600'
                      : 'text-emerald-600'
                }`}
              >
                {paidNum === 0 && total > 0
                  ? 'Rp 0'
                  : change < 0
                    ? `Kurang ${formatRp(Math.abs(change))}`
                    : formatRp(change)}
              </strong>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          disabled={submitting}
          onClick={handleCheckoutSubmit}
          className="w-full py-3 px-4 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold text-sm shadow-sm active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Menyimpan...' : 'Simpan & Cetak Struk'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 lg:h-[calc(100vh-116px)]">
      {/* LEFT: MENU CATALOG */}
      <div className="flex flex-col gap-3 min-h-0">
        <div className="flex flex-col gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#76675D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari martabak manis, telur, atau topping..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D9CCBA] bg-white text-sm outline-none focus:border-amber-600 focus:ring-3 focus:ring-amber-500/15"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-full border text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  category === cat
                    ? 'bg-[#1D1511] text-amber-100 border-[#1D1511]'
                    : 'bg-white text-[#76675D] border-[#D9CCBA] hover:bg-[#F3EDE2] hover:text-[#241913]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3 content-start pb-24 lg:pb-2">
          {!filteredMenu.length ? (
            <div className="col-span-full bg-white border border-[#EAE1D3] rounded-2xl p-8 text-center text-sm text-[#76675D]">
              Menu tidak ditemukan.
            </div>
          ) : (
            filteredMenu.map((m) => {
              const tagClass =
                m.category === 'Martabak Manis'
                  ? 'bg-amber-100 text-amber-800'
                  : m.category === 'Martabak Telur'
                    ? 'bg-orange-100 text-orange-800'
                    : 'bg-sky-100 text-sky-800';
              const tagLabel =
                m.category === 'Martabak Manis'
                  ? 'Manis'
                  : m.category === 'Martabak Telur'
                    ? 'Telur'
                    : 'Extra';
              const inCartQty = cart.filter((c) => c.menuId === m.id).reduce((s, c) => s + c.qty, 0);

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onAddToCart(m)}
                  className="group bg-white border border-[#EAE1D3] hover:border-amber-500 hover:shadow-md rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 text-left transition active:scale-[0.98] cursor-pointer relative"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md ${tagClass}`}>
                      {tagLabel}
                    </span>
                    {m.badge ? (
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {m.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[13px] sm:text-[13.5px] font-bold text-[#241913] leading-snug line-clamp-2">
                    {m.name}
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-sm font-extrabold text-amber-800 tabular-nums">{formatRp(m.price)}</span>
                    <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 group-hover:bg-amber-600 group-hover:text-white inline-flex items-center justify-center font-extrabold text-base transition">
                      {inCartQty > 0 ? inCartQty : '+'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* DESKTOP RIGHT CART */}
      <aside className="hidden lg:flex flex-col bg-white border border-[#EAE1D3] rounded-2xl p-4 shadow-xs h-full min-h-0">
        {cartPanelContent}
      </aside>

      {/* MOBILE FLOATING CART BAR */}
      <div className="lg:hidden fixed bottom-[68px] inset-x-3 z-30 pb-safe">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#1D1511] text-white shadow-xl border border-amber-500/30 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-amber-500 text-[#1D1511] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <div className="text-left">
              <div className="text-xs text-amber-200 font-semibold">Keranjang Kasir</div>
              <div className="text-sm font-bold">{totalQty} porsi dipilih</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-extrabold text-amber-400 tabular-nums">{formatRp(total)}</div>
            <div className="text-[11px] text-[#EAE2DA]">Ketuk untuk bayar →</div>
          </div>
        </button>
      </div>

      {/* MOBILE CART DRAWER */}
      {mobileCartOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#18100C]/60 backdrop-blur-[2px] flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileCartOpen(false);
          }}
        >
          <div className="w-full bg-white rounded-t-3xl p-4 max-h-[90vh] flex flex-col pb-safe">
            {cartPanelContent}
          </div>
        </div>
      ) : null}
    </div>
  );
}
