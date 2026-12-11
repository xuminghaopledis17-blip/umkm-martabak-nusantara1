import { useEffect, useState, type FormEvent } from 'react';
import { buildReceiptHtml } from '../services/metricsService';
import type {
  Expense,
  ExpenseCategory,
  ExpensePaymentMethod,
  MenuBadge,
  MenuCategory,
  MenuItem,
  StoreSettings,
  Transaction,
} from '../types/martabak';
import { printHtmlDocument } from '../utils/exportFile';
import { formatRp, getTodayStr } from '../utils/formatters';
import { Modal } from './Modal';

/* 1. RECEIPT MODAL */
export function ReceiptModal({
  trx,
  settings,
  onClose,
}: {
  trx: Transaction | null;
  settings: StoreSettings;
  onClose: () => void;
}) {
  if (!trx) return null;

  return (
    <Modal
      open={Boolean(trx)}
      onClose={onClose}
      title="Struk Pembayaran"
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={() => printHtmlDocument(buildReceiptHtml(trx, settings))}
            className="px-4 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Cetak Struk
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Selesai
          </button>
        </>
      }
    >
      <div className="font-mono bg-[#FFFDF9] border border-dashed border-[#D9CCBA] rounded-xl p-4 text-[#1F1712] text-xs leading-relaxed">
        <div className="text-center">
          <div className="font-bold text-[15px]">{settings.storeName}</div>
          <div className="text-[11px]">{settings.address}</div>
          <div className="text-[11px]">Telp: {settings.phone}</div>
        </div>
        <div className="border-t border-dashed border-[#B5A798] my-2.5" />
        <div className="flex justify-between text-[11px]">
          <span>No: {trx.invoiceNo}</span>
          <span>
            {trx.date} {trx.time}
          </span>
        </div>
        <div className="flex justify-between text-[11px]">
          <span>Pelanggan: {trx.customerName}</span>
          <span>Kasir: {trx.cashier}</span>
        </div>
        <div className="border-t border-dashed border-[#B5A798] my-2.5" />
        <div className="flex flex-col gap-1.5">
          {trx.items.map((it, idx) => (
            <div key={`${it.menuId}-${idx}`}>
              <div className="font-semibold">{it.name}</div>
              <div className="flex justify-between text-[#574B42] text-[11px]">
                <span>
                  {it.qty} x {formatRp(it.price)}
                  {it.note ? ` (${it.note})` : ''}
                </span>
                <span className="tabular-nums">{formatRp(it.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-[#B5A798] my-2.5" />
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatRp(trx.subtotal)}</span>
        </div>
        {trx.discount > 0 ? (
          <div className="flex justify-between">
            <span>Diskon</span>
            <span className="tabular-nums">-{formatRp(trx.discount)}</span>
          </div>
        ) : null}
        <div className="flex justify-between font-bold text-sm mt-1">
          <span>TOTAL</span>
          <span className="tabular-nums">{formatRp(trx.total)}</span>
        </div>
        <div className="flex justify-between mt-1">
          <span>Bayar ({trx.paymentMethod})</span>
          <span className="tabular-nums">{formatRp(trx.paidAmount)}</span>
        </div>
        {trx.paymentMethod === 'Tunai' ? (
          <div className="flex justify-between">
            <span>Kembalian</span>
            <span className="tabular-nums">{formatRp(trx.changeAmount)}</span>
          </div>
        ) : null}
        <div className="border-t border-dashed border-[#B5A798] my-2.5" />
        <div className="text-center text-[11px]">
          Terima kasih atas kunjungan Anda!
          <br />
          {settings.tagline}
        </div>
      </div>
    </Modal>
  );
}

/* 2. TRANSACTION DETAIL MODAL */
export function TxDetailModal({
  trx,
  onClose,
  onDelete,
  onToggleCancel,
  onReprint,
}: {
  trx: Transaction | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onToggleCancel: (id: string) => void;
  onReprint: (trx: Transaction) => void;
}) {
  if (!trx) return null;

  return (
    <Modal
      open={Boolean(trx)}
      onClose={onClose}
      title="Detail Transaksi"
      footer={
        <>
          <button
            type="button"
            onClick={() => onDelete(trx.id)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
          >
            Hapus Permanen
          </button>
          <button
            type="button"
            onClick={() => onToggleCancel(trx.id)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            {trx.status === 'Dibatalkan' ? 'Pulihkan Transaksi' : 'Batalkan Transaksi'}
          </button>
          <button
            type="button"
            onClick={() => onReprint(trx)}
            className="px-4 py-2 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Lihat &amp; Cetak Struk
          </button>
        </>
      }
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <strong className="text-sm">{trx.invoiceNo}</strong>
          <div className="text-xs text-[#76675D]">
            {trx.date} pukul {trx.time} • Kasir: {trx.cashier}
          </div>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
            trx.status === 'Dibatalkan' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {trx.status}
        </span>
      </div>
      <div className="mb-3 text-[13px]">
        Pelanggan: <strong>{trx.customerName}</strong> • Metode: <strong>{trx.paymentMethod}</strong>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px] border-collapse">
          <thead>
            <tr className="bg-[#FCF9F4] text-[#76675D] text-[11px] uppercase border-b border-[#EAE1D3]">
              <th className="py-2 px-2 text-left">Menu</th>
              <th className="py-2 px-2 text-center">Qty</th>
              <th className="py-2 px-2 text-right">Harga</th>
              <th className="py-2 px-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {trx.items.map((it, idx) => (
              <tr key={`${it.menuId}-${idx}`} className="border-b border-[#EAE1D3]">
                <td className="py-2 px-2">
                  {it.name}
                  {it.note ? <div className="text-[11px] text-[#76675D]">Catatan: {it.note}</div> : null}
                </td>
                <td className="py-2 px-2 text-center tabular-nums">{it.qty}</td>
                <td className="py-2 px-2 text-right tabular-nums">{formatRp(it.price)}</td>
                <td className="py-2 px-2 text-right font-bold tabular-nums">{formatRp(it.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-col items-end gap-1 text-sm tabular-nums">
        <div>
          Subtotal: <strong>{formatRp(trx.subtotal)}</strong>
        </div>
        <div>
          Diskon: <strong>{formatRp(trx.discount)}</strong>
        </div>
        <div className="text-base">
          Total: <strong>{formatRp(trx.total)}</strong>
        </div>
      </div>
    </Modal>
  );
}

/* 3. EXPENSE MODAL */
export function ExpenseModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: Expense | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    date: string;
    category: ExpenseCategory;
    title: string;
    amount: number;
    paymentMethod: ExpensePaymentMethod;
    note: string;
  }) => Promise<void>;
}) {
  const [date, setDate] = useState(getTodayStr());
  const [category, setCategory] = useState<ExpenseCategory>('Bahan Baku');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod>('Tunai');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(initial ? initial.date : getTodayStr());
    setCategory(initial ? initial.category : 'Bahan Baku');
    setTitle(initial ? initial.title : '');
    setAmount(initial ? String(initial.amount) : '');
    setPaymentMethod(initial ? initial.paymentMethod : 'Tunai');
    setNote(initial ? initial.note : '');
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onSave({
      id: initial?.id,
      date,
      category,
      title,
      amount: Number(amount) || 0,
      paymentMethod,
      note,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Pengeluaran' : 'Catat Pengeluaran Baru'}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="expenseFormReact"
            className="px-4 py-2 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Simpan Pengeluaran
          </button>
        </>
      }
    >
      <form id="expenseFormReact" onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
            >
              <option value="Bahan Baku">Bahan Baku</option>
              <option value="Kemasan">Kemasan</option>
              <option value="Operasional">Operasional</option>
              <option value="Karyawan">Karyawan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold">Keterangan Belanja</label>
          <input
            type="text"
            required
            placeholder="Contoh: Beli Telur Bebek 2 Rak & Mentega Wisman"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Nominal (Rp)</label>
            <input
              type="number"
              min={0}
              step={500}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600 tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Sumber Dana</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as ExpensePaymentMethod)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
            >
              <option value="Tunai">Tunai (Laci Kasir)</option>
              <option value="Transfer">Transfer / Rekening</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold">Catatan Tambahan (Opsional)</label>
          <input
            type="text"
            placeholder="Nama supplier atau keterangan singkat..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
          />
        </div>
      </form>
    </Modal>
  );
}

/* 4. MENU MODAL */
export function MenuModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: MenuItem | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    category: MenuCategory;
    badge: MenuBadge;
    hpp: number;
    price: number;
    active: boolean;
  }) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('Martabak Manis');
  const [badge, setBadge] = useState<MenuBadge>('');
  const [hpp, setHpp] = useState('12000');
  const [price, setPrice] = useState('32000');
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName(initial ? initial.name : '');
    setCategory(initial ? initial.category : 'Martabak Manis');
    setBadge(initial ? initial.badge : '');
    setHpp(initial ? String(initial.hpp) : '12000');
    setPrice(initial ? String(initial.price) : '32000');
    setActive(initial ? initial.active : true);
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onSave({
      id: initial?.id,
      name,
      category,
      badge,
      hpp: Number(hpp) || 0,
      price: Number(price) || 0,
      active,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Menu Martabak' : 'Tambah Menu Martabak'}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="menuFormReact"
            className="px-4 py-2 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Simpan Menu
          </button>
        </>
      }
    >
      <form id="menuFormReact" onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold">Nama Varian Menu</label>
          <input
            type="text"
            required
            placeholder="Contoh: Martabak Pandan Keju Susu"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MenuCategory)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
            >
              <option value="Martabak Manis">Martabak Manis</option>
              <option value="Martabak Telur">Martabak Telur</option>
              <option value="Topping & Minuman">Topping &amp; Minuman</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Label Promo (Opsional)</label>
            <select
              value={badge}
              onChange={(e) => setBadge(e.target.value as MenuBadge)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
            >
              <option value="">Tidak Ada</option>
              <option value="Terlaris">Terlaris</option>
              <option value="Favorit">Favorit</option>
              <option value="Premium">Premium</option>
              <option value="Baru">Baru</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Estimasi Modal / HPP (Rp)</label>
            <input
              type="number"
              min={0}
              step={500}
              required
              value={hpp}
              onChange={(e) => setHpp(e.target.value)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600 tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold">Harga Jual (Rp)</label>
            <input
              type="number"
              min={0}
              step={500}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600 tabular-nums"
            />
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 accent-amber-600"
          />
          <span>Menu aktif &amp; tampil di Kasir (POS)</span>
        </label>
      </form>
    </Modal>
  );
}

/* 5. ITEM NOTE MODAL */
export function ItemNoteModal({
  itemName,
  initialNote,
  open,
  onClose,
  onSave,
}: {
  itemName: string;
  initialNote: string;
  open: boolean;
  onClose: () => void;
  onSave: (note: string) => void;
}) {
  const [note, setNote] = useState(initialNote);

  useEffect(() => {
    if (open) setNote(initialNote);
  }, [open, initialNote]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSave(note.trim());
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Catatan Pesanan Item"
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="itemNoteFormReact"
            className="px-4 py-2 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Simpan Catatan
          </button>
        </>
      }
    >
      <form id="itemNoteFormReact" onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label className="text-xs font-bold text-[#241913]">Catatan untuk {itemName}</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: Potong 8, adonan garing, tanpa wijen"
          className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg outline-none focus:border-amber-600"
        />
      </form>
    </Modal>
  );
}
