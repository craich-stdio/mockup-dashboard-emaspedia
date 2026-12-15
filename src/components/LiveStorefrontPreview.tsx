import { useState } from 'react';
import { ArrowUpRight, ArrowDownRight, Monitor, Smartphone, CheckCircle2 } from 'lucide-react';
import type {
  CatalogProduct,
  GoldKaratPrice,
  HeroContentConfig,
  MenuClickItem,
} from '../types/dashboard';
import { formatIDR } from '../data/initialData';
import { SafeImage } from './SafeImage';

interface LiveStorefrontPreviewProps {
  heroContent: HeroContentConfig;
  goldPrices: GoldKaratPrice[];
  catalogProducts: CatalogProduct[];
  menuClicks: MenuClickItem[];
  onTrackMenuClick: (menuId: string, menuLabel: string) => void;
  onTrackProductClick: (productId: string) => void;
  onGoToInsights: () => void;
}

export function LiveStorefrontPreview({
  heroContent,
  goldPrices,
  catalogProducts,
  menuClicks,
  onTrackMenuClick,
  onTrackProductClick,
  onGoToInsights,
}: LiveStorefrontPreviewProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [priceTab, setPriceTab] = useState<'all' | 'Logam Mulia' | 'Perhiasan'>('all');
  const [lastTracked, setLastTracked] = useState<string | null>(null);

  const visibleMenus = menuClicks.filter((m) => m.visibleOnWeb);
  const visiblePrices = goldPrices.filter((p) => p.showOnWeb);
  const filteredPrices =
    priceTab === 'all'
      ? visiblePrices
      : visiblePrices.filter((p) => p.category === priceTab);
  const featuredProducts = catalogProducts.filter((p) => p.featured);

  const triggerClick = (menuId: string, label: string) => {
    onTrackMenuClick(menuId, label);
    setLastTracked(`Tercatat +1 klik pada "${label}"`);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Pratinjau Website Live
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Simulasikan tampilan publik toko emas. Setiap klik pada menu navigasi di bawah ini akan langsung tercatat ke data Insight Website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {lastTracked && (
            <div className="inline-flex items-center gap-2 text-xs text-zinc-700 bg-[#FBF8F1] border border-[#E6D2A8] px-3 py-1.5 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#966A1E] shrink-0" />
              <span>{lastTracked}</span>
              <button
                type="button"
                onClick={onGoToInsights}
                className="font-medium text-[#966A1E] underline ml-1 whitespace-nowrap"
              >
                Cek Insight
              </button>
            </div>
          )}

          <div className="inline-flex items-center p-1 bg-zinc-100 border border-zinc-200 rounded-lg">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewport === 'desktop'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewport === 'mobile'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Seluler
            </button>
          </div>
        </div>
      </div>

      {/* Simulated Browser Canvas */}
      <div className="flex justify-center">
        <div
          className={`w-full bg-white border border-zinc-200 rounded-xl overflow-hidden transition-all duration-300 ${
            viewport === 'mobile' ? 'max-w-[410px]' : 'max-w-full'
          }`}
        >
          {/* Minimal Browser Address Bar */}
          <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between gap-4 text-xs text-zinc-500">
            <span className="font-mono text-[11px] text-zinc-600 truncate">
              https://kencanamas.co.id
            </span>
            <span className="text-[11px] text-zinc-400 whitespace-nowrap">
              Sinkron dengan data dashboard
            </span>
          </div>

          {/* Announcement Strip */}
          {heroContent.announcementEnabled && (
            <div className="bg-zinc-900 text-zinc-100 text-xs py-2 px-4 text-center">
              {heroContent.announcementText}
            </div>
          )}

          {/* Storefront Top Bar (3-zone contract) */}
          <header className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-6">
            <span className="font-serif text-lg font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
              Kencana Mas
            </span>

            {viewport === 'desktop' && (
              <nav className="flex items-center gap-5 overflow-x-auto" aria-label="Navigasi pratinjau website">
                {visibleMenus.slice(0, 5).map((menu) => (
                  <button
                    key={menu.id}
                    type="button"
                    onClick={() => triggerClick(menu.id, menu.label)}
                    className="text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {menu.label}
                  </button>
                ))}
              </nav>
            )}

            <button
              type="button"
              onClick={() => triggerClick('menu-wa', 'Konsultasi WhatsApp')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              Hubungi Butik
            </button>
          </header>

          {/* Mobile Menu Strip when in mobile preview */}
          {viewport === 'mobile' && (
            <nav className="px-4 py-2.5 border-b border-zinc-100 flex items-center gap-4 overflow-x-auto">
              {visibleMenus.map((menu) => (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() => triggerClick(menu.id, menu.label)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 whitespace-nowrap shrink-0"
                >
                  {menu.label}
                </button>
              ))}
            </nav>
          )}

          {/* Storefront Hero */}
          <div className="relative aspect-[16/7] min-h-[260px] w-full overflow-hidden">
            <SafeImage
              src={heroContent.heroImage}
              alt="Koleksi Emas Kencana Mas"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15 flex flex-col justify-end p-6 sm:p-10 text-white">
              <div className="max-w-xl">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium leading-tight text-balance">
                  {heroContent.headline}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-200 mt-2.5 leading-relaxed">
                  {heroContent.subheadline}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => triggerClick('menu-harga', heroContent.primaryCtaLabel)}
                    className="px-4 py-2 text-xs font-medium bg-white text-zinc-900 rounded-lg hover:bg-zinc-100 transition-colors"
                  >
                    {heroContent.primaryCtaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerClick('menu-katalog', heroContent.secondaryCtaLabel)}
                    className="px-4 py-2 text-xs font-medium border border-white/60 text-white rounded-lg hover:bg-white/10 transition-colors"
                  >
                    {heroContent.secondaryCtaLabel}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Gold Price Table Section */}
          {heroContent.showLivePriceStrip && (
            <div className="p-6 sm:p-10 border-b border-zinc-200">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-zinc-900">
                    Daftar Harga Emas Hari Ini
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Harga jual dan buyback per gram berdasarkan kadar karat resmi Kencana Mas.
                  </p>
                </div>

                <div className="inline-flex items-center p-1 bg-zinc-100 border border-zinc-200 rounded-lg self-start">
                  {(['all', 'Logam Mulia', 'Perhiasan'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setPriceTab(tab);
                        triggerClick('menu-harga', `Filter Harga (${tab === 'all' ? 'Semua' : tab})`);
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        priceTab === tab
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {tab === 'all' ? 'Semua' : tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto border border-zinc-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-medium">
                      <th className="py-3 px-4">Kadar Karat</th>
                      <th className="py-3 px-4 text-right">Harga Jual / gr</th>
                      <th className="py-3 px-4 text-right">Buyback / gr</th>
                      <th className="py-3 px-4 text-right">Tren</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredPrices.map((row) => {
                      const diff = row.sellPrice - row.previousSellPrice;
                      return (
                        <tr key={row.id} className="hover:bg-[#FBF8F1]/60">
                          <td className="py-3 px-4">
                            <span className="font-semibold text-zinc-900">{row.karat}</span>
                            <span className="text-zinc-400 mx-1.5" aria-hidden="true">·</span>
                            <span className="text-xs text-zinc-500">{row.purityLabel}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-zinc-900">
                            {formatIDR(row.sellPrice)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                            {formatIDR(row.buybackPrice)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                            {diff > 0 ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium">
                                <ArrowUpRight className="w-3.5 h-3.5" />
                                +{formatIDR(diff).replace('Rp', '').trim()}
                              </span>
                            ) : diff < 0 ? (
                              <span className="inline-flex items-center gap-0.5 text-red-600 font-medium">
                                <ArrowDownRight className="w-3.5 h-3.5" />
                                -{formatIDR(Math.abs(diff)).replace('Rp', '').trim()}
                              </span>
                            ) : (
                              <span className="text-zinc-400">Tetap</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Featured Jewelry Catalog Preview */}
          <div className="p-6 sm:p-10">
            <div className="mb-6">
              <h3 className="font-serif text-xl font-semibold text-zinc-900">
                Koleksi Unggulan
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Estimasi harga mengikuti daftar harga karat yang berlaku hari ini.
              </p>
            </div>

            <div
              className={`grid gap-6 ${
                viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {featuredProducts.map((product) => {
                const karatObj = goldPrices.find((p) => p.id === product.karatId);
                const estPrice = Math.round(
                  product.weightGrams * (karatObj?.sellPrice ?? 1400000) + product.makingFee
                );

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      onTrackProductClick(product.id);
                      triggerClick('menu-katalog', `Produk: ${product.name}`);
                    }}
                    className="group text-left flex flex-col border border-zinc-200 rounded-lg overflow-hidden hover:border-[#C69230] transition-colors"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                      <SafeImage
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] text-zinc-500">
                          {karatObj?.karat ?? '-'} · {product.weightGrams} gr · {product.stockStatus}
                        </p>
                        <h4 className="text-sm font-medium text-zinc-900 mt-1 leading-snug">
                          {product.name}
                        </h4>
                      </div>
                      <p className="mt-3 text-sm font-mono tabular-nums font-semibold text-[#966A1E]">
                        {formatIDR(estPrice)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
