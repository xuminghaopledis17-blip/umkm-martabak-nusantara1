import { useEffect, useState, type FormEvent } from 'react';
import { Cloud, Database, RefreshCw } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import type { MartabakDatabase, StorageStatus, StoreSettings } from '../types/martabak';
import { pickJsonFile, saveTextFile } from '../utils/exportFile';
import { getTodayStr } from '../utils/formatters';

interface SettingsViewProps {
  db: MartabakDatabase;
  storageStatus: StorageStatus;
  onUpdateSettings: (settings: StoreSettings) => Promise<void>;
  onSyncCloud: () => Promise<void>;
  onResetDemo: () => Promise<void>;
  onClearRecords: () => Promise<void>;
  onImportBackup: (parsed: unknown) => Promise<void>;
  onNotify: (message: string, type?: 'info' | 'success' | 'error') => void;
}

export function SettingsView({
  db,
  storageStatus,
  onUpdateSettings,
  onSyncCloud,
  onResetDemo,
  onClearRecords,
  onImportBackup,
  onNotify,
}: SettingsViewProps) {
  const [form, setForm] = useState<StoreSettings>(db.settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(db.settings);
  }, [db.settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateSettings(form);
      onNotify('Pengaturan kedai berhasil disimpan!', 'success');
    } finally {
      setSaving(false);
    }
  }

  async function handleExportBackup() {
    const res = await saveTextFile(
      `backup-martabak-${getTodayStr()}.json`,
      JSON.stringify(db, null, 2),
      'application/json',
      [{ name: 'JSON Backup', extensions: ['json'] }]
    );
    if (!res.canceled) onNotify('Backup database berhasil disimpan!', 'success');
  }

  async function handleImportBackup() {
    try {
      const res = await pickJsonFile();
      if (res.canceled || !res.content) return;
      const parsed = JSON.parse(res.content);
      await onImportBackup(parsed);
      onNotify('Database berhasil dipulihkan!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Format tidak valid';
      onNotify(`Gagal memulihkan backup: ${message}`, 'error');
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* PROFIL KEDAI */}
      <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-[15.5px] font-bold text-[#241913]">Profil Kedai Martabak</h3>
          <p className="text-xs text-[#76675D] mt-0.5">
            Informasi ini muncul pada struk dan header laporan PDF
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="settingStoreName" className="text-xs font-bold text-[#241913]">
              Nama Kedai
            </label>
            <input
              id="settingStoreName"
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="settingTagline" className="text-xs font-bold text-[#241913]">
              Slogan / Tagline
            </label>
            <input
              id="settingTagline"
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="settingAddress" className="text-xs font-bold text-[#241913]">
              Alamat Kedai
            </label>
            <input
              id="settingAddress"
              type="text"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="settingPhone" className="text-xs font-bold text-[#241913]">
                Nomor Telepon / WhatsApp
              </label>
              <input
                id="settingPhone"
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="settingCashier" className="text-xs font-bold text-[#241913]">
                Nama Kasir Default
              </label>
              <input
                id="settingCashier"
                type="text"
                value={form.cashierName}
                onChange={(e) => setForm((f) => ({ ...f, cashierName: e.target.value }))}
                className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="settingOpeningCash" className="text-xs font-bold text-[#241913]">
              Modal Awal Laci Default (Rp)
            </label>
            <input
              id="settingOpeningCash"
              type="number"
              min={0}
              step={10000}
              value={form.defaultOpeningCash}
              onChange={(e) => setForm((f) => ({ ...f, defaultOpeningCash: Number(e.target.value) || 0 }))}
              className="px-3 py-2 text-sm border border-[#D9CCBA] rounded-lg bg-white outline-none focus:border-amber-600 tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-1 py-2.5 px-4 rounded-xl bg-linear-to-r from-amber-600 to-amber-700 text-white text-sm font-bold shadow-xs hover:from-amber-500 hover:to-amber-600 cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </form>
      </div>

      {/* DATABASE & BACKUP */}
      <div className="flex flex-col gap-4">
        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="text-[15.5px] font-bold text-[#241913]">Koneksi Penyimpanan (Supabase / Lokal)</h3>
              <p className="text-xs text-[#76675D] mt-0.5">
                Fallback otomatis ke localStorage jika env Supabase belum diisi
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                storageStatus.mode === 'supabase'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {storageStatus.mode === 'supabase' ? <Cloud className="w-3.5 h-3.5" /> : <Database className="w-3.5 h-3.5" />}
              {storageStatus.mode === 'supabase' ? 'Supabase Cloud' : 'Mode Lokal'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE1D3] text-xs text-[#574B42] flex flex-col gap-2">
            <p>{storageStatus.message}</p>
            {!isSupabaseConfigured ? (
              <p className="text-[11.5px] text-[#76675D]">
                Untuk mengaktifkan sinkronisasi cloud, isi <code className="px-1 py-0.5 bg-[#EAE1D3] rounded">VITE_SUPABASE_URL</code> dan{' '}
                <code className="px-1 py-0.5 bg-[#EAE1D3] rounded">VITE_SUPABASE_ANON_KEY</code> pada file{' '}
                <code className="px-1 py-0.5 bg-[#EAE1D3] rounded">.env</code> lalu jalankan SQL pada{' '}
                <code className="px-1 py-0.5 bg-[#EAE1D3] rounded">supabase/schema.sql</code>.
              </p>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onSyncCloud}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sinkronkan ke Supabase
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#EAE1D3] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-bold text-[#241913]">Manajemen Database &amp; Backup</h3>
            <p className="text-xs text-[#76675D] mt-0.5">Cadangkan dan pulihkan data kedai kapan saja</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]">
              <div>
                <strong className="text-sm text-[#241913]">Cadangkan Data (Export JSON)</strong>
                <p className="text-xs text-[#76675D]">Simpan salinan seluruh menu, transaksi penjualan, dan pengeluaran.</p>
              </div>
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] shrink-0 cursor-pointer"
              >
                Backup Data
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]">
              <div>
                <strong className="text-sm text-[#241913]">Pulihkan Data (Import JSON)</strong>
                <p className="text-xs text-[#76675D]">Muat kembali data dari file backup sebelumnya.</p>
              </div>
              <button
                type="button"
                onClick={handleImportBackup}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] shrink-0 cursor-pointer"
              >
                Restore Backup
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#EAE1D3] bg-[#FAF7F2]">
              <div>
                <strong className="text-sm text-[#241913]">Muat Ulang Data Contoh (Demo 7 Hari)</strong>
                <p className="text-xs text-[#76675D]">Kembalikan contoh data penjualan &amp; pengeluaran martabak 7 hari.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Muat ulang data contoh 7 hari? Data saat ini akan diganti dengan data demo.')) return;
                  await onResetDemo();
                  onNotify('Data demo 7 hari dimuat ulang.', 'success');
                }}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#D9CCBA] text-xs font-semibold hover:bg-[#F3EDE2] shrink-0 cursor-pointer"
              >
                Reset Demo
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-red-200 bg-red-50/70">
              <div>
                <strong className="text-sm text-red-900">Kosongkan Transaksi &amp; Pengeluaran</strong>
                <p className="text-xs text-red-700">Hapus semua riwayat transaksi untuk mulai dari nol (menu tetap aman).</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Yakin ingin menghapus SEMUA transaksi dan pengeluaran untuk mulai dari nol?')) return;
                  await onClearRecords();
                  onNotify('Semua catatan transaksi & pengeluaran telah dikosongkan.', 'info');
                }}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 shrink-0 cursor-pointer"
              >
                Kosongkan Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
