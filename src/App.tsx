/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  BarChart3,
  Coins,
  ExternalLink,
  FileEdit,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  CatalogProduct,
  DashboardSection,
  GoldKaratPrice,
  HeroContentConfig,
  LiveEventLog,
  MenuClickItem,
  PriceHistoryEntry,
} from './types/dashboard';
import {
  INITIAL_CATALOG_PRODUCTS,
  INITIAL_GOLD_PRICES,
  INITIAL_HERO_CONTENT,
  INITIAL_MENU_CLICKS,
  INITIAL_PRICE_HISTORY,
  INITIAL_TRAFFIC_BY_RANGE,
  formatIDR,
} from './data/initialData';
import { WebInsightsView } from './components/WebInsightsView';
import { GoldPriceManagerView } from './components/GoldPriceManagerView';
import { ContentManagerView } from './components/ContentManagerView';
import { LiveStorefrontPreview } from './components/LiveStorefrontPreview';

const STORAGE_KEY = 'kencana_mas_dashboard_v1';

interface PersistedState {
  goldPrices: GoldKaratPrice[];
  priceHistory: PriceHistoryEntry[];
  heroContent: HeroContentConfig;
  catalogProducts: CatalogProduct[];
  menuClicks: MenuClickItem[];
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        goldPrices: parsed.goldPrices?.length ? parsed.goldPrices : INITIAL_GOLD_PRICES,
        priceHistory: parsed.priceHistory?.length ? parsed.priceHistory : INITIAL_PRICE_HISTORY,
        heroContent: parsed.heroContent ?? INITIAL_HERO_CONTENT,
        catalogProducts: parsed.catalogProducts?.length
          ? parsed.catalogProducts
          : INITIAL_CATALOG_PRODUCTS,
        menuClicks: parsed.menuClicks?.length ? parsed.menuClicks : INITIAL_MENU_CLICKS,
      };
    }
  } catch {
    // Fallback to defaults if storage unavailable
  }
  return {
    goldPrices: INITIAL_GOLD_PRICES,
    priceHistory: INITIAL_PRICE_HISTORY,
    heroContent: INITIAL_HERO_CONTENT,
    catalogProducts: INITIAL_CATALOG_PRODUCTS,
    menuClicks: INITIAL_MENU_CLICKS,
  };
}

const NAV_ITEMS: {
  id: DashboardSection;
  label: string;
  breadcrumb: string;
  icon: typeof BarChart3;
}[] = [
  {
    id: 'insights',
    label: 'Insight Website',
    breadcrumb: 'Insight Website',
    icon: BarChart3,
  },
  {
    id: 'prices',
    label: 'Harga Emas & Karat',
    breadcrumb: 'Harga Emas & Karat',
    icon: Coins,
  },
  {
    id: 'content',
    label: 'Kelola Konten Web',
    breadcrumb: 'Kelola Konten Web',
    icon: FileEdit,
  },
  {
    id: 'preview',
    label: 'Pratinjau Website',
    breadcrumb: 'Pratinjau Website Live',
    icon: ExternalLink,
  },
];

export default function App() {
  const initial = loadPersistedState();

  const [activeSection, setActiveSection] = useState<DashboardSection>('insights');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [goldPrices, setGoldPrices] = useState<GoldKaratPrice[]>(initial.goldPrices);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>(initial.priceHistory);
  const [heroContent, setHeroContent] = useState<HeroContentConfig>(initial.heroContent);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>(initial.catalogProducts);
  const [menuClicks, setMenuClicks] = useState<MenuClickItem[]>(initial.menuClicks);
  const [liveEvents, setLiveEvents] = useState<LiveEventLog[]>([]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        goldPrices,
        priceHistory,
        heroContent,
        catalogProducts,
        menuClicks,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [goldPrices, priceHistory, heroContent, catalogProducts, menuClicks]);

  const handlePublishPrices = (updatedPrices: GoldKaratPrice[], note: string) => {
    const nowStr = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    const newHistoryEntries: PriceHistoryEntry[] = [];

    const normalized = updatedPrices.map((next) => {
      const prev = goldPrices.find((p) => p.id === next.id);
      if (prev && (prev.sellPrice !== next.sellPrice || prev.buybackPrice !== next.buybackPrice)) {
        newHistoryEntries.push({
          id: `hist-${Date.now()}-${next.id}`,
          timestamp: nowStr,
          adminName: 'Raka Pratama',
          karat: next.karat,
          oldSellPrice: prev.sellPrice,
          newSellPrice: next.sellPrice,
          oldBuybackPrice: prev.buybackPrice,
          newBuybackPrice: next.buybackPrice,
          note,
        });
        return {
          ...next,
          previousSellPrice: prev.sellPrice,
          updatedAt: nowStr,
        };
      }
      return {
        ...next,
        updatedAt: prev ? prev.updatedAt : nowStr,
      };
    });

    setGoldPrices(normalized);
    if (newHistoryEntries.length > 0) {
      setPriceHistory((prev) => [...newHistoryEntries, ...prev].slice(0, 30));
    }
  };

  const handleRevertHistory = (entry: PriceHistoryEntry) => {
    const nowStr = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    setGoldPrices((prev) =>
      prev.map((row) =>
        row.karat === entry.karat
          ? {
              ...row,
              previousSellPrice: row.sellPrice,
              sellPrice: entry.oldSellPrice,
              buybackPrice: entry.oldBuybackPrice,
              updatedAt: nowStr,
            }
          : row
      )
    );
  };

  const handleTrackMenuClick = (menuId: string, menuLabel: string) => {
    const timeStr = new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());

    setLiveEvents((prev) => [
      {
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: timeStr,
        menuId,
        menuLabel,
        source: 'Pratinjau Live',
      },
      ...prev.slice(0, 29),
    ]);
  };

  const handleTrackProductClick = (productId: string) => {
    setCatalogProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, clicksCount: p.clicksCount + 1 } : p))
    );
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setGoldPrices(INITIAL_GOLD_PRICES);
    setPriceHistory(INITIAL_PRICE_HISTORY);
    setHeroContent(INITIAL_HERO_CONTENT);
    setCatalogProducts(INITIAL_CATALOG_PRODUCTS);
    setMenuClicks(INITIAL_MENU_CLICKS);
    setLiveEvents([]);
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];
  const base24K = goldPrices.find((p) => p.id === 'karat-24lm') ?? goldPrices[0];

  const selectSection = (section: DashboardSection) => {
    setActiveSection(section);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#FAFAF9] text-zinc-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (256px) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-zinc-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Wordmark */}
          <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-200">
            <span className="font-serif text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap">
              Emaspedia
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1 text-zinc-500 hover:text-zinc-900"
              aria-label="Tutup navigasi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Navigation */}
          <nav className="p-4 space-y-1" aria-label="Menu utama dashboard">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FBF8F1] text-[#785315]'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#966A1E]' : 'text-zinc-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Reference Price Summary */}
          <div className="mx-4 mt-4 pt-4 border-t border-zinc-200">
            <p className="px-3 text-xs text-zinc-500">Acuan 24K (LM) Aktif</p>
            <p className="px-3 mt-1 text-base font-semibold font-mono tabular-nums text-zinc-900">
              {base24K ? formatIDR(base24K.sellPrice) : '-'}
              <span className="text-xs font-sans font-normal text-zinc-500"> /gr</span>
            </p>
            <p className="px-3 mt-0.5 text-[11px] font-mono text-zinc-500">
              Diperbarui {base24K?.updatedAt ?? '-'}
            </p>
          </div>
        </div>

        {/* Footer Account & Reset Action */}
        <div className="p-4 border-t border-zinc-200 space-y-3">
          <div className="px-2">
            <p className="text-xs font-semibold text-zinc-900">Raka Pratama</p>
            <p className="text-xs text-zinc-500">Admin Pengelola Konten</p>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Atur Ulang Data Awal
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Single Primary Action on Right */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-zinc-200 px-6 lg:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-zinc-600 hover:text-zinc-900 rounded-md"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-zinc-500 hidden sm:inline">Emaspedia</span>
              <span className="text-zinc-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-zinc-900 truncate">
                {currentNav.breadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            {activeSection === 'prices' ? (
              <button
                type="button"
                onClick={() => setActiveSection('preview')}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                Pratinjau Harga di Web
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection('prices')}
                className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                Kelola Harga Emas
              </button>
            )}
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {activeSection === 'insights' && (
            <WebInsightsView
              trafficByRange={INITIAL_TRAFFIC_BY_RANGE}
              menuClicks={menuClicks}
              liveEvents={liveEvents}
              onOpenPreview={() => setActiveSection('preview')}
            />
          )}

          {activeSection === 'prices' && (
            <GoldPriceManagerView
              publishedPrices={goldPrices}
              priceHistory={priceHistory}
              onPublishPrices={handlePublishPrices}
              onRevertHistory={handleRevertHistory}
            />
          )}

          {activeSection === 'content' && (
            <ContentManagerView
              heroContent={heroContent}
              catalogProducts={catalogProducts}
              goldPrices={goldPrices}
              menuClicks={menuClicks}
              onSaveHero={setHeroContent}
              onUpdateCatalog={setCatalogProducts}
              onUpdateMenus={setMenuClicks}
              onOpenPreview={() => setActiveSection('preview')}
            />
          )}

          {activeSection === 'preview' && (
            <LiveStorefrontPreview
              heroContent={heroContent}
              goldPrices={goldPrices}
              catalogProducts={catalogProducts}
              menuClicks={menuClicks}
              onTrackMenuClick={handleTrackMenuClick}
              onTrackProductClick={handleTrackProductClick}
              onGoToInsights={() => setActiveSection('insights')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
