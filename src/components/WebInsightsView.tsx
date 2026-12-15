import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  ExternalLink,
  Search,
  Smartphone,
  Monitor,
  Minus,
} from 'lucide-react';
import type {
  LiveEventLog,
  MenuClickItem,
  TimeRangeKey,
  TrafficChannel,
  TrafficPoint,
} from '../types/dashboard';
import { formatDuration, formatNumberID } from '../data/initialData';

interface WebInsightsViewProps {
  trafficByRange: Record<TimeRangeKey, TrafficPoint[]>;
  menuClicks: MenuClickItem[];
  liveEvents: LiveEventLog[];
  onOpenPreview: () => void;
}

const RANGE_OPTIONS: { key: TimeRangeKey; label: string; factor: number; prevDelta: number }[] = [
  { key: 'today', label: 'Hari Ini', factor: 0.12, prevDelta: 11.4 },
  { key: '7d', label: '7 Hari', factor: 1, prevDelta: 14.2 },
  { key: '30d', label: '30 Hari', factor: 3.7, prevDelta: 18.6 },
  { key: '90d', label: '90 Hari', factor: 10.4, prevDelta: 22.1 },
];

const CHANNEL_MULTIPLIER: Record<TrafficChannel, { label: string; ratio: number }> = {
  all: { label: 'Semua Kanal', ratio: 1 },
  organic: { label: 'Pencarian Google', ratio: 0.48 },
  instagram: { label: 'Instagram', ratio: 0.34 },
  whatsapp: { label: 'Broadcast WhatsApp', ratio: 0.18 },
};

export function WebInsightsView({
  trafficByRange,
  menuClicks,
  liveEvents,
  onOpenPreview,
}: WebInsightsViewProps) {
  const [range, setRange] = useState<TimeRangeKey>('7d');
  const [channel, setChannel] = useState<TrafficChannel>('all');
  const [chartMode, setChartMode] = useState<'traffic' | 'conversion'>('traffic');
  const [searchMenu, setSearchMenu] = useState('');
  const [sortBy, setSortBy] = useState<'clicks' | 'growth' | 'duration'>('clicks');
  const [selectedMenuId, setSelectedMenuId] = useState<string>(menuClicks[0]?.id ?? 'menu-harga');

  const rangeMeta = RANGE_OPTIONS.find((r) => r.key === range) ?? RANGE_OPTIONS[1];
  const channelRatio = CHANNEL_MULTIPLIER[channel].ratio;

  // Apply channel filter smoothly onto series
  const chartData = useMemo(() => {
    const raw = trafficByRange[range] || [];
    return raw.map((point) => ({
      label: point.label,
      visitors: Math.round(point.visitors * channelRatio),
      menuClicks: Math.round(point.menuClicks * channelRatio),
      priceChecks: Math.round(point.priceChecks * channelRatio),
      whatsappLeads: Math.round(point.whatsappLeads * channelRatio),
    }));
  }, [trafficByRange, range, channelRatio]);

  // Aggregate KPI totals
  const totals = useMemo(() => {
    const visitors = chartData.reduce((acc, p) => acc + p.visitors, 0);
    const totalClicks = chartData.reduce((acc, p) => acc + p.menuClicks, 0);
    const priceChecks = chartData.reduce((acc, p) => acc + p.priceChecks, 0);
    const whatsappLeads = chartData.reduce((acc, p) => acc + p.whatsappLeads, 0);
    const avgClicksPerVisit = visitors > 0 ? totalClicks / visitors : 0;
    const waConvRate = visitors > 0 ? (whatsappLeads / visitors) * 100 : 0;

    return {
      visitors,
      totalClicks,
      priceChecks,
      whatsappLeads,
      avgClicksPerVisit,
      waConvRate,
    };
  }, [chartData]);

  // Scale menu clicks by selected timeframe & channel while preserving real live clicks added in preview
  const computedMenus = useMemo(() => {
    const liveCountsByMenu = liveEvents.reduce<Record<string, number>>((acc, ev) => {
      acc[ev.menuId] = (acc[ev.menuId] || 0) + 1;
      return acc;
    }, {});

    const scaled = menuClicks.map((item) => {
      const liveBonus = liveCountsByMenu[item.id] || 0;
      const baseClicks = Math.round(item.clicks * rangeMeta.factor * channelRatio) + liveBonus;
      const prevClicks = Math.max(1, Math.round(item.prevClicks * rangeMeta.factor * channelRatio));
      const growthPct = ((baseClicks - prevClicks) / prevClicks) * 100;
      return {
        ...item,
        scaledClicks: baseClicks,
        growthPct,
        liveBonus,
      };
    });

    const grandTotal = scaled.reduce((sum, m) => sum + m.scaledClicks, 0) || 1;

    return scaled
      .map((m) => ({
        ...m,
        sharePct: (m.scaledClicks / grandTotal) * 100,
      }))
      .filter((m) => {
        if (!searchMenu.trim()) return true;
        const q = searchMenu.toLowerCase();
        return (
          m.label.toLowerCase().includes(q) ||
          m.path.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'growth') return b.growthPct - a.growthPct;
        if (sortBy === 'duration') return b.avgDurationSec - a.avgDurationSec;
        return b.scaledClicks - a.scaledClicks;
      });
  }, [menuClicks, rangeMeta.factor, channelRatio, liveEvents, searchMenu, sortBy]);

  const selectedMenu =
    computedMenus.find((m) => m.id === selectedMenuId) ?? computedMenus[0] ?? null;

  const handleExportCSV = () => {
    const header = ['Nama Menu', 'Path URL', 'Kategori', 'Jumlah Klik', 'Proporsi (%)', 'Pertumbuhan (%)', 'Durasi Rata-rata (detik)'];
    const rows = computedMenus.map((m) => [
      `"${m.label}"`,
      m.path,
      m.category,
      m.scaledClicks,
      m.sharePct.toFixed(1),
      m.growthPct.toFixed(1),
      m.avgDurationSec,
    ]);
    const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `insight-website-kencana-mas-${range}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Section Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Ringkasan Insight Website
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Pantau jumlah pengunjung, menu navigasi paling banyak diklik, serta interaksi pengecekan harga emas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Timeframe segmented control */}
          <div
            className="inline-flex items-center p-1 bg-zinc-100 border border-zinc-200 rounded-lg"
            role="group"
            aria-label="Rentang waktu analitik"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  range === opt.key
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Channel filter select */}
          <select
            aria-label="Filter kanal trafik"
            value={channel}
            onChange={(e) => setChannel(e.target.value as TrafficChannel)}
            className="h-9 px-3 text-xs font-medium text-zinc-800 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B4832C]/30 focus:border-[#B4832C]"
          >
            {Object.entries(CHANNEL_MULTIPLIER).map(([key, val]) => (
              <option key={key} value={key}>
                {val.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh CSV
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip — Single elevation, hairline divided */}
      <section
        aria-label="Metrik Utama Pengunjung"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-zinc-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-zinc-200"
      >
        <div className="p-6">
          <p className="text-xs font-medium text-zinc-500">Total Pengunjung Website</p>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-zinc-900 font-mono tabular-nums">
            {formatNumberID(totals.visitors)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-0.5 font-medium text-emerald-700 tabular-nums">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{rangeMeta.prevDelta.toFixed(1).replace('.', ',')}%
            </span>
            <span className="text-zinc-400" aria-hidden="true">·</span>
            <span className="text-zinc-500">vs periode sebelumnya</span>
          </div>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-zinc-500">Total Klik Menu & Navigasi</p>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-zinc-900 font-mono tabular-nums">
            {formatNumberID(totals.totalClicks + liveEvents.length)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500">
            <span className="font-mono tabular-nums font-medium text-zinc-800">
              {totals.avgClicksPerVisit.toFixed(2).replace('.', ',')}
            </span>
            <span>klik rata-rata per kunjungan</span>
          </div>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-zinc-500">Cek Tabel Harga Emas</p>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-zinc-900 font-mono tabular-nums">
            {formatNumberID(totals.priceChecks)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-0.5 font-medium text-[#966A1E] tabular-nums">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {totals.visitors > 0
                ? ((totals.priceChecks / totals.visitors) * 100).toFixed(1).replace('.', ',')
                : '0'}
              %
            </span>
            <span className="text-zinc-400" aria-hidden="true">·</span>
            <span className="text-zinc-500">dari total pengunjung</span>
          </div>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-zinc-500">Klik Konsultasi WhatsApp</p>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-zinc-900 font-mono tabular-nums">
            {formatNumberID(totals.whatsappLeads)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span className="font-mono tabular-nums font-medium text-emerald-700">
              {totals.waConvRate.toFixed(1).replace('.', ',')}%
            </span>
            <span className="text-zinc-400" aria-hidden="true">·</span>
            <span className="text-zinc-500">rasio konversi ke admin</span>
          </div>
        </div>
      </section>

      {/* Main Traffic & Clicks Chart */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-100">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              {chartMode === 'traffic'
                ? 'Tren Pengunjung Website & Klik Menu'
                : 'Perbandingan Cek Harga Emas & Klik WhatsApp'}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Periode {rangeMeta.label} · Kanal {CHANNEL_MULTIPLIER[channel].label}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-4 text-xs text-zinc-600">
              {chartMode === 'traffic' ? (
                <>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-0.5 bg-[#B4832C] inline-block" />
                    Klik Menu
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-0.5 bg-zinc-900 inline-block" />
                    Pengunjung Unik
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-[#B4832C] rounded-[2px] inline-block" />
                    Cek Harga Emas
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-zinc-800 rounded-[2px] inline-block" />
                    Klik WhatsApp
                  </span>
                </>
              )}
            </div>

            <div className="inline-flex items-center p-1 bg-zinc-100 border border-zinc-200 rounded-lg">
              <button
                type="button"
                onClick={() => setChartMode('traffic')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartMode === 'traffic'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Kunjungan & Klik
              </button>
              <button
                type="button"
                onClick={() => setChartMode('conversion')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartMode === 'conversion'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Minat Beli
              </button>
            </div>
          </div>
        </div>

        <div className="h-[300px] w-full pt-6">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'traffic' ? (
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldClicksFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B4832C" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#B4832C" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="inkVisitorsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#18181B" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#18181B" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717A', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717A', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  width={54}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `${(val / 1000).toFixed(1)}rb` : String(val)
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181B',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FAFAFA',
                    fontSize: '12px',
                    padding: '10px 14px',
                  }}
                  itemStyle={{ fontFamily: 'JetBrains Mono', padding: '2px 0' }}
                  labelStyle={{ color: '#A1A1AA', marginBottom: '4px', fontWeight: 500 }}
                  formatter={(value, name) => [
                    formatNumberID(Number(value ?? 0)),
                    name === 'menuClicks' ? 'Klik Menu' : 'Pengunjung Unik',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="menuClicks"
                  stroke="#B4832C"
                  strokeWidth={2}
                  fill="url(#goldClicksFill)"
                  activeDot={{ r: 5, fill: '#B4832C', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  stroke="#18181B"
                  strokeWidth={2}
                  fill="url(#inkVisitorsFill)"
                  activeDot={{ r: 5, fill: '#18181B', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717A', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#71717A', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  width={54}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `${(val / 1000).toFixed(1)}rb` : String(val)
                  }
                />
                <Tooltip
                  cursor={{ fill: '#F4F4F5' }}
                  contentStyle={{
                    backgroundColor: '#18181B',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FAFAFA',
                    fontSize: '12px',
                    padding: '10px 14px',
                  }}
                  itemStyle={{ fontFamily: 'JetBrains Mono', padding: '2px 0' }}
                  labelStyle={{ color: '#A1A1AA', marginBottom: '4px', fontWeight: 500 }}
                  formatter={(value, name) => [
                    formatNumberID(Number(value ?? 0)),
                    name === 'priceChecks' ? 'Cek Harga Emas' : 'Klik WhatsApp',
                  ]}
                />
                <Bar dataKey="priceChecks" fill="#B4832C" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="whatsappLeads" fill="#27272A" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Menu Click Analytics Table + Selected Menu Inspector */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 cols: Ranked Menu Clicks Table */}
        <div className="xl:col-span-8 bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="p-6 pb-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Performa Klik Menu Website
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Pilih salah satu menu untuk melihat distribusi perangkat dan interaksi terpopuler.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchMenu}
                  onChange={(e) => setSearchMenu(e.target.value)}
                  placeholder="Cari menu..."
                  aria-label="Cari menu website"
                  className="h-8 pl-8 pr-3 w-44 text-xs bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-[#B4832C]"
                />
              </div>
              <select
                aria-label="Urutkan performa menu"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'clicks' | 'growth' | 'duration')}
                className="h-8 px-2.5 text-xs text-zinc-700 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#B4832C]"
              >
                <option value="clicks">Klik Tertinggi</option>
                <option value="growth">Pertumbuhan</option>
                <option value="duration">Durasi Terlama</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 text-xs font-medium text-zinc-500 bg-zinc-50/70">
                  <th className="py-3 pl-6 pr-3">Menu Navigasi</th>
                  <th className="py-3 px-3 text-right">Jumlah Klik</th>
                  <th className="py-3 px-3 w-40">Proporsi</th>
                  <th className="py-3 px-3 text-right">Tren</th>
                  <th className="py-3 pl-3 pr-6 text-right">Durasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {computedMenus.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-6 text-center text-sm text-zinc-500">
                      Tidak ada menu yang cocok dengan pencarian &ldquo;{searchMenu}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  computedMenus.map((item) => {
                    const isSelected = selectedMenu?.id === item.id;
                    const isPositive = item.growthPct > 0.5;
                    const isNegative = item.growthPct < -0.5;

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedMenuId(item.id)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#FBF8F1]' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <td className="py-3.5 pl-6 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-zinc-900">{item.label}</span>
                            {item.liveBonus > 0 && (
                              <span className="text-[11px] font-mono text-[#966A1E]">
                                +{item.liveBonus} baru
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5">
                            <span className="font-mono text-[11px]">{item.path}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-zinc-900">
                          {formatNumberID(item.scaledClicks)}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#B4832C] rounded-full transition-all duration-300"
                                style={{ width: `${Math.min(100, item.sharePct * 2.2)}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono tabular-nums text-zinc-600 w-10 text-right">
                              {item.sharePct.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs">
                          <span
                            className={`inline-flex items-center justify-end gap-0.5 font-medium ${
                              isPositive
                                ? 'text-emerald-700'
                                : isNegative
                                  ? 'text-red-600'
                                  : 'text-zinc-500'
                            }`}
                          >
                            {isPositive ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : isNegative ? (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            ) : (
                              <Minus className="w-3 h-3" />
                            )}
                            {item.growthPct > 0 ? '+' : ''}
                            {item.growthPct.toFixed(1)}%
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right font-mono tabular-nums text-xs text-zinc-600">
                          {formatDuration(item.avgDurationSec)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 cols: Selected Menu Detail + Live Preview Event Stream */}
        <div className="xl:col-span-4 bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-200">
          {selectedMenu && (
            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs text-zinc-500">
                  Detail Menu · {selectedMenu.category}
                </p>
                <h3 className="text-lg font-semibold text-zinc-900 mt-1">
                  {selectedMenu.label}
                </h3>
                <p className="text-xs font-mono text-zinc-500 mt-0.5">{selectedMenu.path}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-zinc-100">
                <div>
                  <p className="text-xs text-zinc-500">Total Klik</p>
                  <p className="text-xl font-semibold font-mono tabular-nums text-zinc-900 mt-1">
                    {formatNumberID(selectedMenu.scaledClicks)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Kontribusi Klik</p>
                  <p className="text-xl font-semibold font-mono tabular-nums text-[#966A1E] mt-1">
                    {selectedMenu.sharePct.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* Mobile vs Desktop breakdown */}
              <div className="space-y-2.5 pt-2 border-t border-zinc-100">
                <div className="flex items-center justify-between text-xs text-zinc-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-zinc-500" />
                    Seluler ({selectedMenu.mobileSharePct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-zinc-500" />
                    Desktop ({100 - selectedMenu.mobileSharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-zinc-900"
                    style={{ width: `${selectedMenu.mobileSharePct}%` }}
                  />
                  <div
                    className="h-full bg-[#D4AF6A]"
                    style={{ width: `${100 - selectedMenu.mobileSharePct}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-100">
                <p className="text-xs text-zinc-500">Interaksi Lanjutan Terbanyak</p>
                <p className="text-sm font-medium text-zinc-900 mt-1">
                  {selectedMenu.topSubAction}
                </p>
              </div>
            </div>
          )}

          {/* Live click simulation feed from Storefront Preview */}
          <div className="p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-zinc-900">
                Log Klik Pratinjau Live
              </h4>
              <button
                type="button"
                onClick={onOpenPreview}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#966A1E] hover:text-[#785315] whitespace-nowrap shrink-0"
              >
                Uji di Web
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {liveEvents.length === 0 ? (
              <p className="text-xs text-zinc-500 leading-relaxed">
                Klik menu apa pun di halaman{' '}
                <button
                  type="button"
                  onClick={onOpenPreview}
                  className="underline text-zinc-800 hover:text-[#966A1E]"
                >
                  Pratinjau Website
                </button>{' '}
                untuk melihat perhitungan klik menu bertambah secara langsung di sini.
              </p>
            ) : (
              <ul className="divide-y divide-zinc-100 text-xs">
                {liveEvents.slice(0, 5).map((ev) => (
                  <li key={ev.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-medium text-zinc-800 truncate">{ev.menuLabel}</span>
                    <span className="font-mono tabular-nums text-zinc-500 shrink-0">{ev.time}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
