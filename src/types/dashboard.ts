export type DashboardSection = 'insights' | 'prices' | 'content' | 'preview';

export type TimeRangeKey = 'today' | '7d' | '30d' | '90d';

export type TrafficChannel = 'all' | 'organic' | 'instagram' | 'whatsapp';

export interface TrafficPoint {
  label: string;
  visitors: number;
  menuClicks: number;
  priceChecks: number;
  whatsappLeads: number;
}

export interface MenuClickItem {
  id: string;
  label: string;
  path: string;
  category: 'Utama' | 'Konversi' | 'Informasi';
  clicks: number;
  prevClicks: number;
  avgDurationSec: number;
  mobileSharePct: number;
  visibleOnWeb: boolean;
  topSubAction: string;
}

export interface GoldKaratPrice {
  id: string;
  karat: string;
  purityLabel: string;
  purityRatio: number; // e.g. 0.9999 for 24K LM, 0.75 for 18K
  category: 'Logam Mulia' | 'Perhiasan';
  sellPrice: number;
  buybackPrice: number;
  previousSellPrice: number;
  showOnWeb: boolean;
  lockedFromBulk: boolean;
  updatedAt: string;
}

export interface PriceHistoryEntry {
  id: string;
  timestamp: string;
  adminName: string;
  karat: string;
  oldSellPrice: number;
  newSellPrice: number;
  oldBuybackPrice: number;
  newBuybackPrice: number;
  note: string;
}

export interface HeroContentConfig {
  announcementEnabled: boolean;
  announcementText: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  heroImage: string;
  showLivePriceStrip: boolean;
}

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string;
  category: 'Cincin' | 'Kalung' | 'Gelang' | 'Logam Mulia';
  karatId: string;
  weightGrams: number;
  makingFee: number;
  stockStatus: 'Tersedia' | 'Stok Terbatas' | 'Habis';
  featured: boolean;
  image: string;
  clicksCount: number;
}

export interface LiveEventLog {
  id: string;
  time: string;
  menuId: string;
  menuLabel: string;
  source: 'Pratinjau Live' | 'Website Publik';
}
