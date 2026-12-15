import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  Check,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { GoldKaratPrice, PriceHistoryEntry } from '../types/dashboard';
import { formatIDR } from '../data/initialData';

interface GoldPriceManagerViewProps {
  publishedPrices: GoldKaratPrice[];
  priceHistory: PriceHistoryEntry[];
  onPublishPrices: (updatedPrices: GoldKaratPrice[], note: string) => void;
  onRevertHistory: (entry: PriceHistoryEntry) => void;
}

const DEFAULT_CUSTOM_KARAT = {
  karat: '',
  purityLabel: '',
  purityPercent: 75,
  category: 'Perhiasan' as 'Logam Mulia' | 'Perhiasan',
  sellPrice: 1225000,
  buybackPrice: 1120000,
};

export function GoldPriceManagerView({
  publishedPrices,
  priceHistory,
  onPublishPrices,
  onRevertHistory,
}: GoldPriceManagerViewProps) {
  const [draftPrices, setDraftPrices] = useState<GoldKaratPrice[]>(publishedPrices);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Logam Mulia' | 'Perhiasan'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [customBulkDelta, setCustomBulkDelta] = useState('10000');
  const [publishNote, setPublishNote] = useState('');
  const [justPublishedMsg, setJustPublishedMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraftPrices(publishedPrices);
  }, [publishedPrices]);

  // Add Karat modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKaratForm, setNewKaratForm] = useState(DEFAULT_CUSTOM_KARAT);

  // Simulator state
  const [simKaratId, setSimKaratId] = useState<string>(publishedPrices[0]?.id ?? 'karat-24lm');
  const [simMode, setSimMode] = useState<'buy' | 'buyback'>('buy');
  const [simGrams, setSimGrams] = useState<string>('5');
  const [simMakingFee, setSimMakingFee] = useState<string>('150000');

  // Detect unsaved changes compared to publishedPrices
  const dirtyCount = useMemo(() => {
    if (draftPrices.length !== publishedPrices.length) {
      return Math.abs(draftPrices.length - publishedPrices.length) + 1;
    }
    return draftPrices.reduce((count, draft) => {
      const pub = publishedPrices.find((p) => p.id === draft.id);
      if (!pub) return count + 1;
      const changed =
        pub.sellPrice !== draft.sellPrice ||
        pub.buybackPrice !== draft.buybackPrice ||
        pub.showOnWeb !== draft.showOnWeb ||
        pub.lockedFromBulk !== draft.lockedFromBulk;
      return changed ? count + 1 : count;
    }, 0);
  }, [draftPrices, publishedPrices]);

  const base24K = draftPrices.find((p) => p.id === 'karat-24lm') ?? draftPrices[0];

  const updateRowField = (
    id: string,
    field: 'sellPrice' | 'buybackPrice' | 'showOnWeb' | 'lockedFromBulk',
    value: number | boolean
  ) => {
    setDraftPrices((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  // Bulk adjustment on 24K base + proportional recalculation for unlocked karats
  const applyBulkAdjustment = (deltaPerGram24K: number) => {
    if (!base24K) return;
    const newBaseSell = Math.max(100000, base24K.sellPrice + deltaPerGram24K);
    const newBaseBuyback = Math.max(50000, base24K.buybackPrice + deltaPerGram24K);

    setDraftPrices((prev) =>
      prev.map((row) => {
        if (row.id === base24K.id) {
          return {
            ...row,
            sellPrice: newBaseSell,
            buybackPrice: newBaseBuyback,
          };
        }
        if (row.lockedFromBulk) return row;
        const proportionalDelta = Math.round((deltaPerGram24K * row.purityRatio) / 1000) * 1000;
        return {
          ...row,
          sellPrice: Math.max(50000, row.sellPrice + proportionalDelta),
          buybackPrice: Math.max(25000, row.buybackPrice + proportionalDelta),
        };
      })
    );
  };

  // Recalculate all unlocked karats strictly from 24K base purity ratio
  const syncFromBase24K = () => {
    if (!base24K) return;
    setDraftPrices((prev) =>
      prev.map((row) => {
        if (row.id === base24K.id || row.lockedFromBulk) return row;
        const computedSell = Math.round((base24K.sellPrice * row.purityRatio) / 1000) * 1000;
        const computedBuyback = Math.round((base24K.buybackPrice * row.purityRatio) / 1000) * 1000;
        return {
          ...row,
          sellPrice: computedSell,
          buybackPrice: computedBuyback,
        };
      })
    );
  };

  const handlePublish = () => {
    const noteToUse =
      publishNote.trim() || 'Pembaruan daftar harga emas harian oleh admin';
    onPublishPrices(draftPrices, noteToUse);
    setPublishNote('');
    setJustPublishedMsg('Harga emas berhasil dipublikasikan ke website.');
    window.setTimeout(() => setJustPublishedMsg(null), 4000);
  };

  const handleDiscard = () => {
    setDraftPrices(publishedPrices);
  };

  const handleAddKarat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKaratForm.karat.trim()) return;
    const purityRatio = Math.min(1, Math.max(0.1, newKaratForm.purityPercent / 100));
    const nowStr = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    const created: GoldKaratPrice = {
      id: `karat-custom-${Date.now()}`,
      karat: newKaratForm.karat.trim(),
      purityLabel:
        newKaratForm.purityLabel.trim() || `${newKaratForm.purityPercent}% Kadar`,
      purityRatio,
      category: newKaratForm.category,
      sellPrice: Math.max(50000, Number(newKaratForm.sellPrice) || 0),
      buybackPrice: Math.max(25000, Number(newKaratForm.buybackPrice) || 0),
      previousSellPrice: Math.max(50000, Number(newKaratForm.sellPrice) || 0),
      showOnWeb: true,
      lockedFromBulk: false,
      updatedAt: nowStr,
    };

    setDraftPrices((prev) => [...prev, created]);
    setNewKaratForm(DEFAULT_CUSTOM_KARAT);
    setShowAddModal(false);
  };

  const handleDeleteCustomKarat = (id: string) => {
    setDraftPrices((prev) => prev.filter((p) => p.id !== id));
  };

  const handleRevert = (entry: PriceHistoryEntry) => {
    onRevertHistory(entry);
    setDraftPrices((prev) =>
      prev.map((row) =>
        row.karat === entry.karat
          ? {
              ...row,
              sellPrice: entry.oldSellPrice,
              buybackPrice: entry.oldBuybackPrice,
            }
          : row
      )
    );
    setJustPublishedMsg(`Harga ${entry.karat} dipulihkan ke ${formatIDR(entry.oldSellPrice)}.`);
    window.setTimeout(() => setJustPublishedMsg(null), 4000);
  };

  const filteredPrices = useMemo(() => {
    return draftPrices.filter((row) => {
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        row.karat.toLowerCase().includes(q) ||
        row.purityLabel.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q)
      );
    });
  }, [draftPrices, categoryFilter, searchQuery]);

  // Simulator calculation
  const simSelectedRow = draftPrices.find((p) => p.id === simKaratId) ?? draftPrices[0];
  const simWeightVal = Math.max(0, parseFloat(simGrams) || 0);
  const simFeeVal = simMode === 'buy' ? Math.max(0, parseInt(simMakingFee, 10) || 0) : 0;
  const simUnitRate = simSelectedRow
    ? simMode === 'buy'
      ? simSelectedRow.sellPrice
      : simSelectedRow.buybackPrice
    : 0;
  const simGoldSubtotal = simWeightVal * simUnitRate;
  const simGrandTotal = simGoldSubtotal + simFeeVal;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Kelola Harga Emas Berdasarkan Karat
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Atur harga jual dan buyback per gram untuk setiap kadar karat. Perubahan yang dipublikasikan langsung tampil di website dan katalog.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Karat
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={dirtyCount === 0}
            className={`inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              dirtyCount > 0
                ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                : 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            {dirtyCount > 0 ? `Publikasikan (${dirtyCount} perubahan)` : 'Semua Tersimpan'}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {justPublishedMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 bg-[#FBF8F1] border border-[#E6D2A8] rounded-lg text-sm text-zinc-900"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-[#966A1E]" />
            {justPublishedMsg}
          </span>
          <button
            type="button"
            onClick={() => setJustPublishedMsg(null)}
            className="text-zinc-500 hover:text-zinc-800"
            aria-label="Tutup pemberitahuan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Benchmark & Bulk Adjustment Strip */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-zinc-500">
              Harga Acuan Utama · 24K (LM 99,99%)
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-semibold font-mono tabular-nums text-zinc-900">
                {base24K ? formatIDR(base24K.sellPrice) : '-'}
              </span>
              <span className="text-xs text-zinc-500">/ gram jual</span>
              <span className="text-zinc-300" aria-hidden="true">|</span>
              <span className="text-sm font-mono tabular-nums text-zinc-700">
                Buyback {base24K ? formatIDR(base24K.buybackPrice) : '-'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500 mr-1">Sesuaikan serentak:</span>
            {[-10000, -5000, 5000, 10000, 25000].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => applyBulkAdjustment(delta)}
                className="h-8 px-2.5 text-xs font-mono tabular-nums font-medium text-zinc-800 bg-zinc-50 border border-zinc-200 rounded-md hover:bg-[#FBF8F1] hover:border-[#D4AF6A] transition-colors whitespace-nowrap shrink-0"
              >
                {delta > 0 ? `+${delta / 1000}rb` : `${delta / 1000}rb`}
              </button>
            ))}

            <div className="flex items-center gap-1.5 ml-1">
              <input
                type="number"
                step={1000}
                value={customBulkDelta}
                onChange={(e) => setCustomBulkDelta(e.target.value)}
                aria-label="Nominal penyesuaian massal rupiah"
                className="h-8 w-24 px-2.5 text-xs font-mono tabular-nums bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#B4832C]"
              />
              <button
                type="button"
                onClick={() => {
                  const n = parseInt(customBulkDelta, 10);
                  if (!Number.isNaN(n) && n !== 0) applyBulkAdjustment(n);
                }}
                className="h-8 px-3 text-xs font-medium text-white bg-[#966A1E] rounded-md hover:bg-[#785315] transition-colors whitespace-nowrap shrink-0"
              >
                Terapkan
              </button>
            </div>

            <button
              type="button"
              onClick={syncFromBase24K}
              title="Hitung ulang seluruh karat yang tidak dikunci secara proporsional dari harga 24K"
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-md hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Hitung Proporsional
            </button>
          </div>
        </div>

        {/* Unsaved Draft Action Bar */}
        {dirtyCount > 0 && (
          <div className="mt-5 pt-4 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-xs font-medium text-[#966A1E] whitespace-nowrap">
                {dirtyCount} perubahan belum dipublikasikan
              </span>
              <input
                type="text"
                value={publishNote}
                onChange={(e) => setPublishNote(e.target.value)}
                placeholder="Catatan pembaruan (misal: Penyesuaian harga sesi siang)..."
                aria-label="Catatan riwayat perubahan harga"
                className="flex-1 max-w-md h-8 px-3 text-xs bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:bg-white focus:border-[#B4832C]"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDiscard}
                className="h-8 px-3 text-xs font-medium text-zinc-600 hover:text-zinc-900 whitespace-nowrap"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={handlePublish}
                className="h-8 px-3.5 text-xs font-medium text-white bg-zinc-900 rounded-md hover:bg-zinc-800 whitespace-nowrap"
              >
                Simpan & Publikasikan
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main Editable Karat Price Table */}
      <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 border border-zinc-200 rounded-lg self-start">
            {(['all', 'Logam Mulia', 'Perhiasan'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {cat === 'all' ? 'Semua Kadar' : cat}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari karat (misal 24K, 18K)..."
              aria-label="Cari kadar karat emas"
              className="h-8 pl-8 pr-3 w-56 text-xs bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-[#B4832C]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                <th className="py-3 pl-6 pr-3">Karat & Kemurnian</th>
                <th className="py-3 px-3 text-right">Harga Jual / gram (Rp)</th>
                <th className="py-3 px-3 text-right">Harga Buyback / gram (Rp)</th>
                <th className="py-3 px-3 text-right">Selisih Spread</th>
                <th className="py-3 px-3 text-right">Perubahan</th>
                <th className="py-3 px-3 text-center">Kunci</th>
                <th className="py-3 pl-3 pr-6 text-right">Tampil di Web</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-sm">
              {filteredPrices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-6 text-center text-sm text-zinc-500">
                    Tidak ada kadar karat yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredPrices.map((row) => {
                  const spread = row.sellPrice - row.buybackPrice;
                  const spreadPct = row.sellPrice > 0 ? (spread / row.sellPrice) * 100 : 0;
                  const diff = row.sellPrice - row.previousSellPrice;
                  const pub = publishedPrices.find((p) => p.id === row.id);
                  const isRowModified =
                    !pub ||
                    pub.sellPrice !== row.sellPrice ||
                    pub.buybackPrice !== row.buybackPrice ||
                    pub.showOnWeb !== row.showOnWeb;
                  const isCustom = row.id.startsWith('karat-custom-');

                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        isRowModified ? 'bg-[#FBF8F1]/70' : 'hover:bg-zinc-50/70'
                      }`}
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-900">{row.karat}</span>
                          {isRowModified && (
                            <span className="text-[11px] font-medium text-[#966A1E]">
                              · Diubah
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5">
                          <span>{row.purityLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{row.category}</span>
                        </div>
                      </td>

                      {/* Editable Sell Price */}
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateRowField(row.id, 'sellPrice', Math.max(50000, row.sellPrice - 1000))
                            }
                            aria-label={`Kurangi harga jual ${row.karat} sebesar Rp 1.000`}
                            className="w-7 h-8 inline-flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            step={1000}
                            value={row.sellPrice}
                            onChange={(e) =>
                              updateRowField(
                                row.id,
                                'sellPrice',
                                Math.max(0, parseInt(e.target.value, 10) || 0)
                              )
                            }
                            aria-label={`Harga jual per gram ${row.karat}`}
                            className="h-8 w-32 px-2.5 text-right font-mono tabular-nums text-sm font-medium text-zinc-900 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#B4832C] focus:ring-2 focus:ring-[#B4832C]/20"
                          />
                          <button
                            type="button"
                            onClick={() => updateRowField(row.id, 'sellPrice', row.sellPrice + 1000)}
                            aria-label={`Tambah harga jual ${row.karat} sebesar Rp 1.000`}
                            className="w-7 h-8 inline-flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Editable Buyback Price */}
                      <td className="py-3.5 px-3 text-right">
                        <input
                          type="number"
                          step={1000}
                          value={row.buybackPrice}
                          onChange={(e) =>
                            updateRowField(
                              row.id,
                              'buybackPrice',
                              Math.max(0, parseInt(e.target.value, 10) || 0)
                            )
                          }
                          aria-label={`Harga buyback per gram ${row.karat}`}
                          className="h-8 w-32 px-2.5 text-right font-mono tabular-nums text-sm text-zinc-700 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#B4832C] focus:ring-2 focus:ring-[#B4832C]/20"
                        />
                      </td>

                      {/* Spread */}
                      <td className="py-3.5 px-3 text-right">
                        <div className="font-mono tabular-nums text-xs font-medium text-zinc-800">
                          {formatIDR(spread)}
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-zinc-500">
                          {spreadPct.toFixed(1)}%
                        </div>
                      </td>

                      {/* Delta vs previous published */}
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs">
                        {diff > 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            Naik {formatIDR(diff).replace('Rp', '').trim()}
                          </span>
                        ) : diff < 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-medium text-red-600">
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            Turun {formatIDR(Math.abs(diff)).replace('Rp', '').trim()}
                          </span>
                        ) : (
                          <span className="text-zinc-400">Tetap</span>
                        )}
                      </td>

                      {/* Lock from bulk adjustment */}
                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateRowField(row.id, 'lockedFromBulk', !row.lockedFromBulk)
                          }
                          title={
                            row.lockedFromBulk
                              ? 'Terkunci dari penyesuaian massal'
                              : 'Ikut penyesuaian massal'
                          }
                          aria-label={`Kunci penyesuaian massal untuk ${row.karat}`}
                          className={`p-1.5 rounded-md transition-colors ${
                            row.lockedFromBulk
                              ? 'text-[#966A1E] bg-[#FBF8F1]'
                              : 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
                          }`}
                        >
                          {row.lockedFromBulk ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>

                      {/* Web Visibility Toggle + Delete for custom */}
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center justify-end gap-3">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={row.showOnWeb}
                            aria-label={`Tampilkan ${row.karat} di website`}
                            onClick={() => updateRowField(row.id, 'showOnWeb', !row.showOnWeb)}
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                              row.showOnWeb ? 'bg-zinc-900' : 'bg-zinc-200'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                row.showOnWeb ? 'translate-x-4.5' : 'translate-x-1'
                              }`}
                            />
                          </button>
                          <span className="text-xs text-zinc-600 w-12 text-left">
                            {row.showOnWeb ? 'Tampil' : 'Sembunyi'}
                          </span>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomKarat(row.id)}
                              aria-label={`Hapus varian ${row.karat}`}
                              className="p-1 text-zinc-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2-Column Utility Section: Live Calculator + Price Audit Log */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Price Margin / Transaction Simulator */}
        <div className="xl:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#966A1E]" />
              <h2 className="text-base font-semibold text-zinc-900">
                Simulasi Harga Pelanggan
              </h2>
            </div>

            <div className="inline-flex items-center p-0.5 bg-zinc-100 border border-zinc-200 rounded-md">
              <button
                type="button"
                onClick={() => setSimMode('buy')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  simMode === 'buy' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                }`}
              >
                Beli
              </button>
              <button
                type="button"
                onClick={() => setSimMode('buyback')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  simMode === 'buyback' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
                }`}
              >
                Buyback
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                Pilih Kadar Karat
              </label>
              <select
                value={simKaratId}
                onChange={(e) => setSimKaratId(e.target.value)}
                className="w-full h-9 px-3 text-sm text-zinc-900 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
              >
                {draftPrices.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.karat} — {p.purityLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                Berat Emas (gram)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={simGrams}
                onChange={(e) => setSimGrams(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums text-zinc-900 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
              />
            </div>

            {simMode === 'buy' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                  Ongkos Pembuatan / Sertifikat (Rp)
                </label>
                <input
                  type="number"
                  step="10000"
                  min="0"
                  value={simMakingFee}
                  onChange={(e) => setSimMakingFee(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums text-zinc-900 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                />
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-200 space-y-2 text-xs">
            <div className="flex justify-between text-zinc-600">
              <span>Harga per gram ({simSelectedRow?.karat})</span>
              <span className="font-mono tabular-nums">{formatIDR(simUnitRate)}</span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Nilai emas ({simWeightVal} gr)</span>
              <span className="font-mono tabular-nums">{formatIDR(simGoldSubtotal)}</span>
            </div>
            {simMode === 'buy' && (
              <div className="flex justify-between text-zinc-600">
                <span>Ongkos pembuatan</span>
                <span className="font-mono tabular-nums">{formatIDR(simFeeVal)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-3 mt-2 border-t border-zinc-100">
              <span className="text-sm font-medium text-zinc-900">
                {simMode === 'buy' ? 'Estimasi Total Bayar' : 'Estimasi Terima Buyback'}
              </span>
              <span className="text-xl font-semibold font-mono tabular-nums text-[#966A1E]">
                {formatIDR(simGrandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Audit History Log */}
        <div className="xl:col-span-7 bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="p-6 pb-4 border-b border-zinc-200">
            <h2 className="text-base font-semibold text-zinc-900">
              Riwayat Pembaruan Harga
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Catatan publikasi perubahan harga emas beserta opsi pemulihan cepat.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                  <th className="py-2.5 pl-6 pr-3">Waktu & Admin</th>
                  <th className="py-2.5 px-3">Karat</th>
                  <th className="py-2.5 px-3 text-right">Harga Lama → Baru</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {priceHistory.slice(0, 7).map((entry) => (
                  <tr key={entry.id} className="hover:bg-zinc-50/70">
                    <td className="py-3 pl-6 pr-3">
                      <div className="font-medium text-zinc-900">{entry.adminName}</div>
                      <div className="text-zinc-500 font-mono text-[11px] mt-0.5">
                        {entry.timestamp}
                      </div>
                      {entry.note && (
                        <div className="text-zinc-500 mt-0.5 line-clamp-1">{entry.note}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-semibold text-zinc-900 whitespace-nowrap">
                      {entry.karat}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span className="text-zinc-400 line-through mr-1.5">
                        {formatIDR(entry.oldSellPrice).replace('Rp', '').trim()}
                      </span>
                      <span className="font-medium text-zinc-900">
                        {formatIDR(entry.newSellPrice)}
                      </span>
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleRevert(entry)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-[#966A1E] whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Pulihkan
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Modal: Add Custom Karat */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-karat-title"
        >
          <div className="bg-white border border-zinc-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 id="add-karat-title" className="text-base font-semibold text-zinc-900">
                Tambah Varian Karat Emas
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-700"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddKarat} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Nama Karat
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 23K"
                    value={newKaratForm.karat}
                    onChange={(e) =>
                      setNewKaratForm((f) => ({ ...f, karat: e.target.value }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Kemurnian (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="10"
                    max="99.99"
                    required
                    value={newKaratForm.purityPercent}
                    onChange={(e) =>
                      setNewKaratForm((f) => ({
                        ...f,
                        purityPercent: parseFloat(e.target.value) || 75,
                      }))
                    }
                    className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Label Kadar
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 95,8% Kadar 958"
                    value={newKaratForm.purityLabel}
                    onChange={(e) =>
                      setNewKaratForm((f) => ({ ...f, purityLabel: e.target.value }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={newKaratForm.category}
                    onChange={(e) =>
                      setNewKaratForm((f) => ({
                        ...f,
                        category: e.target.value as 'Logam Mulia' | 'Perhiasan',
                      }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  >
                    <option value="Perhiasan">Perhiasan</option>
                    <option value="Logam Mulia">Logam Mulia</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Harga Jual / gr (Rp)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    required
                    value={newKaratForm.sellPrice}
                    onChange={(e) =>
                      setNewKaratForm((f) => ({
                        ...f,
                        sellPrice: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Harga Buyback / gr (Rp)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    required
                    value={newKaratForm.buybackPrice}
                    onChange={(e) =>
                      setNewKaratForm((f) => ({
                        ...f,
                        buybackPrice: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-9 px-4 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800"
                >
                  Tambahkan ke Daftar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
