import { useState } from 'react';
import { Check, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import type {
  CatalogProduct,
  GoldKaratPrice,
  HeroContentConfig,
  MenuClickItem,
} from '../types/dashboard';
import { ASSET_IMAGES, formatIDR, formatNumberID } from '../data/initialData';
import { SafeImage } from './SafeImage';

interface ContentManagerViewProps {
  heroContent: HeroContentConfig;
  catalogProducts: CatalogProduct[];
  goldPrices: GoldKaratPrice[];
  menuClicks: MenuClickItem[];
  onSaveHero: (next: HeroContentConfig) => void;
  onUpdateCatalog: (next: CatalogProduct[]) => void;
  onUpdateMenus: (next: MenuClickItem[]) => void;
  onOpenPreview: () => void;
}

const IMAGE_PRESETS = [
  { label: 'Cincin Emas 22K', url: ASSET_IMAGES.ring22k },
  { label: 'Kalung Liontin 18K', url: ASSET_IMAGES.necklace18k },
  { label: 'Gelang Bangle 24K', url: ASSET_IMAGES.bangle24k },
  { label: 'Logam Mulia 24K', url: ASSET_IMAGES.goldbarLm },
  { label: 'Koleksi Atelier', url: ASSET_IMAGES.hero },
];

export function ContentManagerView({
  heroContent,
  catalogProducts,
  goldPrices,
  menuClicks,
  onSaveHero,
  onUpdateCatalog,
  onUpdateMenus,
  onOpenPreview,
}: ContentManagerViewProps) {
  const [activeTab, setActiveTab] = useState<'banner' | 'catalog' | 'menus'>('banner');
  const [heroDraft, setHeroDraft] = useState<HeroContentConfig>(heroContent);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Add Product modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    category: 'Cincin' as CatalogProduct['category'],
    karatId: goldPrices[2]?.id ?? goldPrices[0]?.id ?? 'karat-22k',
    weightGrams: 3.5,
    makingFee: 280000,
    stockStatus: 'Tersedia' as CatalogProduct['stockStatus'],
    image: ASSET_IMAGES.ring22k,
  });

  const showToast = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(null), 3500);
  };

  const handleSaveHero = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveHero(heroDraft);
    showToast('Konten banner dan pengumuman website berhasil diperbarui.');
  };

  const getProductEstimate = (product: CatalogProduct) => {
    const karatObj = goldPrices.find((p) => p.id === product.karatId);
    const rate = karatObj ? karatObj.sellPrice : 1400000;
    return {
      karatLabel: karatObj?.karat ?? '-',
      totalPrice: Math.round(product.weightGrams * rate + product.makingFee),
    };
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name.trim()) return;
    const item: CatalogProduct = {
      id: `prod-${Date.now()}`,
      name: newProduct.name.trim(),
      sku: newProduct.sku.trim() || `KM-${Math.floor(1000 + Math.random() * 9000)}`,
      category: newProduct.category,
      karatId: newProduct.karatId,
      weightGrams: Math.max(0.1, Number(newProduct.weightGrams) || 1),
      makingFee: Math.max(0, Number(newProduct.makingFee) || 0),
      stockStatus: newProduct.stockStatus,
      featured: true,
      image: newProduct.image,
      clicksCount: 0,
    };
    onUpdateCatalog([item, ...catalogProducts]);
    setShowAddProduct(false);
    setNewProduct({
      name: '',
      sku: '',
      category: 'Cincin',
      karatId: goldPrices[2]?.id ?? goldPrices[0]?.id ?? 'karat-22k',
      weightGrams: 3.5,
      makingFee: 280000,
      stockStatus: 'Tersedia',
      image: ASSET_IMAGES.ring22k,
    });
    showToast(`Produk "${item.name}" ditambahkan ke katalog website.`);
  };

  const toggleProductFeatured = (id: string) => {
    onUpdateCatalog(
      catalogProducts.map((p) => (p.id === id ? { ...p, featured: !p.featured } : p))
    );
  };

  const updateProductStock = (id: string, stockStatus: CatalogProduct['stockStatus']) => {
    onUpdateCatalog(
      catalogProducts.map((p) => (p.id === id ? { ...p, stockStatus } : p))
    );
  };

  const deleteProduct = (id: string) => {
    onUpdateCatalog(catalogProducts.filter((p) => p.id !== id));
    showToast('Produk dihapus dari katalog.');
  };

  const toggleMenuVisibility = (id: string) => {
    onUpdateMenus(
      menuClicks.map((m) => (m.id === id ? { ...m, visibleOnWeb: !m.visibleOnWeb } : m))
    );
  };

  const updateMenuLabel = (id: string, label: string) => {
    onUpdateMenus(menuClicks.map((m) => (m.id === id ? { ...m, label } : m)));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Kelola Konten Website
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Atur tampilan beranda, katalog perhiasan dengan harga otomatis mengikuti karat, serta susunan menu navigasi website.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center p-1 bg-zinc-100 border border-zinc-200 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('banner')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'banner'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Banner & Beranda
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'catalog'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Katalog ({catalogProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('menus')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'menus'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Menu Navigasi
            </button>
          </div>
        </div>
      </div>

      {savedToast && (
        <div
          role="status"
          className="flex items-center justify-between px-4 py-3 bg-[#FBF8F1] border border-[#E6D2A8] rounded-lg text-sm text-zinc-900"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-[#966A1E]" />
            {savedToast}
          </span>
          <button
            type="button"
            onClick={onOpenPreview}
            className="text-xs font-medium text-[#966A1E] underline hover:text-[#785315]"
          >
            Lihat di Pratinjau Website
          </button>
        </div>
      )}

      {/* TAB 1: Banner & Hero */}
      {activeTab === 'banner' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveHero}
            className="xl:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
          >
            <div className="pb-4 border-b border-zinc-100">
              <h2 className="text-base font-semibold text-zinc-900">
                Pengaturan Hero & Pita Informasi
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Perubahan teks akan langsung diterapkan pada halaman depan website toko.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label className="text-sm font-medium text-zinc-900">
                    Pita Pengumuman Atas
                  </label>
                  <p className="text-xs text-zinc-500">
                    Tampilkan informasi jam pembaruan harga atau promo di bagian paling atas.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={heroDraft.announcementEnabled}
                  onClick={() =>
                    setHeroDraft((h) => ({ ...h, announcementEnabled: !h.announcementEnabled }))
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    heroDraft.announcementEnabled ? 'bg-zinc-900' : 'bg-zinc-200'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      heroDraft.announcementEnabled ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {heroDraft.announcementEnabled && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Teks Pita Pengumuman
                  </label>
                  <input
                    type="text"
                    value={heroDraft.announcementText}
                    onChange={(e) =>
                      setHeroDraft((h) => ({ ...h, announcementText: e.target.value }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Judul Utama Banner (Headline)
                </label>
                <input
                  type="text"
                  value={heroDraft.headline}
                  onChange={(e) => setHeroDraft((h) => ({ ...h, headline: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Deskripsi Pendukung
                </label>
                <textarea
                  rows={3}
                  value={heroDraft.subheadline}
                  onChange={(e) => setHeroDraft((h) => ({ ...h, subheadline: e.target.value }))}
                  className="w-full p-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Tombol Utama (CTA)
                  </label>
                  <input
                    type="text"
                    value={heroDraft.primaryCtaLabel}
                    onChange={(e) =>
                      setHeroDraft((h) => ({ ...h, primaryCtaLabel: e.target.value }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Tombol Sekunder
                  </label>
                  <input
                    type="text"
                    value={heroDraft.secondaryCtaLabel}
                    onChange={(e) =>
                      setHeroDraft((h) => ({ ...h, secondaryCtaLabel: e.target.value }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-zinc-100">
                <div>
                  <label className="text-sm font-medium text-zinc-900">
                    Tampilkan Ringkasan Harga Emas di Bawah Hero
                  </label>
                  <p className="text-xs text-zinc-500">
                    Menampilkan harga jual 24K, 22K, dan 18K secara otomatis pada halaman utama.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={heroDraft.showLivePriceStrip}
                  onClick={() =>
                    setHeroDraft((h) => ({ ...h, showLivePriceStrip: !h.showLivePriceStrip }))
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    heroDraft.showLivePriceStrip ? 'bg-zinc-900' : 'bg-zinc-200'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      heroDraft.showLivePriceStrip ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setHeroDraft(heroContent)}
                className="h-9 px-4 text-xs font-medium text-zinc-600 hover:text-zinc-900"
              >
                Reset
              </button>
              <button
                type="submit"
                className="h-9 px-4 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
              >
                Simpan Perubahan Banner
              </button>
            </div>
          </form>

          {/* Compact Visual Preview */}
          <div className="xl:col-span-5 bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-zinc-900">Pratinjau Ringkas Banner</span>
              <button
                type="button"
                onClick={onOpenPreview}
                className="text-xs font-medium text-[#966A1E] hover:text-[#785315]"
              >
                Buka Pratinjau Penuh
              </button>
            </div>

            {heroDraft.announcementEnabled && (
              <div className="bg-zinc-900 text-zinc-200 text-[11px] px-4 py-2 text-center truncate">
                {heroDraft.announcementText}
              </div>
            )}

            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <SafeImage
                src={heroDraft.heroImage}
                alt="Pratinjau banner utama Kencana Mas"
                className="w-full h-full object-cover"
                fallbackLabel="Banner Koleksi Emas Kencana Mas"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15 flex flex-col justify-end p-6 text-white">
                <h3 className="font-serif text-xl font-medium leading-snug text-balance">
                  {heroDraft.headline}
                </h3>
                <p className="text-xs text-zinc-200 mt-2 line-clamp-2 leading-relaxed">
                  {heroDraft.subheadline}
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  <span className="px-3.5 py-1.5 text-xs font-medium bg-white text-zinc-900 rounded-md">
                    {heroDraft.primaryCtaLabel}
                  </span>
                  <span className="px-3.5 py-1.5 text-xs font-medium border border-white/50 text-white rounded-md">
                    {heroDraft.secondaryCtaLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Catalog Products */}
      {activeTab === 'catalog' && (
        <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="p-6 pb-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Katalog Produk Website
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Harga estimasi setiap produk dihitung otomatis dari berat dan harga jual karat terbaru.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddProduct(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Produk
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                  <th className="py-3 pl-6 pr-3">Produk</th>
                  <th className="py-3 px-3">Karat & Berat</th>
                  <th className="py-3 px-3 text-right">Estimasi Harga Web</th>
                  <th className="py-3 px-3 text-right">Klik Produk</th>
                  <th className="py-3 px-3">Ketersediaan</th>
                  <th className="py-3 pl-3 pr-6 text-right">Tampil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {catalogProducts.map((product) => {
                  const est = getProductEstimate(product);
                  return (
                    <tr key={product.id} className="hover:bg-zinc-50/60">
                      <td className="py-3.5 pl-6 pr-3">
                        <div className="flex items-center gap-3.5">
                          <div className="w-14 h-11 rounded-md overflow-hidden border border-zinc-200 shrink-0">
                            <SafeImage
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-medium text-zinc-900">{product.name}</div>
                            <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5">
                              <span className="font-mono text-[11px]">{product.sku}</span>
                              <span aria-hidden="true">·</span>
                              <span>{product.category}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-zinc-900">{est.karatLabel}</div>
                        <div className="text-xs font-mono tabular-nums text-zinc-500 mt-0.5">
                          {product.weightGrams} gr · Ongkos {formatIDR(product.makingFee)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-zinc-900">
                        {formatIDR(est.totalPrice)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-zinc-600">
                        {formatNumberID(product.clicksCount)}
                      </td>
                      <td className="py-3.5 px-3">
                        <select
                          aria-label={`Status stok ${product.name}`}
                          value={product.stockStatus}
                          onChange={(e) =>
                            updateProductStock(
                              product.id,
                              e.target.value as CatalogProduct['stockStatus']
                            )
                          }
                          className="h-8 px-2.5 text-xs bg-white border border-zinc-200 rounded-md text-zinc-800 focus:outline-none focus:border-[#B4832C]"
                        >
                          <option value="Tersedia">Tersedia</option>
                          <option value="Stok Terbatas">Stok Terbatas</option>
                          <option value="Habis">Habis</option>
                        </select>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleProductFeatured(product.id)}
                            aria-label={`Ubah visibilitas ${product.name}`}
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              product.featured ? 'text-zinc-900' : 'text-zinc-400'
                            }`}
                          >
                            {product.featured ? (
                              <>
                                <Eye className="w-3.5 h-3.5 text-[#966A1E]" />
                                Aktif
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                Disembunyikan
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(product.id)}
                            aria-label={`Hapus ${product.name}`}
                            className="p-1 text-zinc-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Website Navigation Menus */}
      {activeTab === 'menus' && (
        <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="p-6 pb-4 border-b border-zinc-200">
            <h2 className="text-base font-semibold text-zinc-900">
              Susunan Menu Navigasi Website
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Ubah label menu atau atur kemunculannya pada navigasi utama website sambil membandingkan jumlah kliknya.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                  <th className="py-3 pl-6 pr-3">Label Menu di Website</th>
                  <th className="py-3 px-3">Path Tujuan</th>
                  <th className="py-3 px-3">Kelompok</th>
                  <th className="py-3 px-3 text-right">Klik (7 Hari)</th>
                  <th className="py-3 pl-3 pr-6 text-right">Tampilkan di Navigasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {menuClicks.map((menu) => (
                  <tr key={menu.id} className="hover:bg-zinc-50/60">
                    <td className="py-3 pl-6 pr-3">
                      <input
                        type="text"
                        value={menu.label}
                        onChange={(e) => updateMenuLabel(menu.id, e.target.value)}
                        aria-label={`Ubah label menu ${menu.path}`}
                        className="h-8 px-2.5 w-56 text-sm font-medium text-zinc-900 bg-white border border-zinc-200 rounded-md focus:outline-none focus:border-[#B4832C]"
                      />
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-zinc-500">{menu.path}</td>
                    <td className="py-3 px-3 text-xs text-zinc-600">{menu.category}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-medium text-zinc-900">
                      {formatNumberID(menu.clicks)}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={menu.visibleOnWeb}
                        aria-label={`Tampilkan menu ${menu.label}`}
                        onClick={() => toggleMenuVisibility(menu.id)}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          menu.visibleOnWeb ? 'bg-zinc-900' : 'bg-zinc-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            menu.visibleOnWeb ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal: Add Catalog Product */}
      {showAddProduct && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-product-title"
        >
          <div className="bg-white border border-zinc-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 id="add-product-title" className="text-base font-semibold text-zinc-900">
                Tambah Produk Katalog
              </h3>
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
                className="text-zinc-400 hover:text-zinc-700"
                aria-label="Tutup modal produk"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Nama Produk
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Cincin Solitaire Maharani"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={newProduct.category}
                    onChange={(e) =>
                      setNewProduct((p) => ({
                        ...p,
                        category: e.target.value as CatalogProduct['category'],
                      }))
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  >
                    <option value="Cincin">Cincin</option>
                    <option value="Kalung">Kalung</option>
                    <option value="Gelang">Gelang</option>
                    <option value="Logam Mulia">Logam Mulia</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Kadar Karat
                  </label>
                  <select
                    value={newProduct.karatId}
                    onChange={(e) => setNewProduct((p) => ({ ...p, karatId: e.target.value }))}
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  >
                    {goldPrices.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.karat} ({formatIDR(g.sellPrice)}/gr)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Berat (gram)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={newProduct.weightGrams}
                    onChange={(e) =>
                      setNewProduct((p) => ({
                        ...p,
                        weightGrams: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Ongkos Pembuatan (Rp)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    min="0"
                    required
                    value={newProduct.makingFee}
                    onChange={(e) =>
                      setNewProduct((p) => ({
                        ...p,
                        makingFee: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Pilih Foto Katalog Studio
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setNewProduct((p) => ({ ...p, image: preset.url }))}
                      className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                        newProduct.image === preset.url
                          ? 'border-[#966A1E]'
                          : 'border-transparent hover:border-zinc-300'
                      }`}
                      title={preset.label}
                    >
                      <SafeImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowAddProduct(false)}
                  className="h-9 px-4 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800"
                >
                  Simpan ke Katalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
