import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Globe,
  MessageCircle,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { supabase, supabaseConfig } from '../../lib/supabase';
import { isClarityConfigured, isGa4Configured } from '../../utils/analytics';
import { META_PIXEL_ID } from '../../utils/metaPixel';

type PeriodDays = 7 | 30 | 90;

interface AnalyticsKpis {
  page_views: number;
  unique_sessions: number;
  whatsapp_clicks: number;
  acces_views: number;
  contrat_views: number;
  leads: number;
  mobile_share_pct: number;
  avg_max_scroll_pct: number;
}

interface FunnelStep {
  step: string;
  label: string;
  count: number;
  rate_pct: number;
}

interface DailyPoint {
  date: string;
  views: number;
  sessions: number;
  whatsapp: number;
}

interface TopPageRow {
  path: string;
  views: number;
  sessions: number;
}

interface SourceRow {
  source: string;
  sessions: number;
  whatsapp_clicks: number;
}

interface RecentWhatsappRow {
  path: string;
  label: string;
  source: string;
  device_type: 'mobile' | 'tablet' | 'desktop';
  created_at: string;
}

interface AnalyticsSummaryResponse {
  period_days: PeriodDays;
  kpis: AnalyticsKpis;
  funnel: FunnelStep[];
  daily: DailyPoint[];
  top_pages: TopPageRow[];
  sources: SourceRow[];
  devices: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  recent_whatsapp: RecentWhatsappRow[];
}

const PERIOD_OPTIONS: Array<{ value: PeriodDays; label: string }> = [
  { value: 7, label: '7 j' },
  { value: 30, label: '30 j' },
  { value: 90, label: '90 j' },
];

const NUMBER_FMT = new Intl.NumberFormat('fr-FR');

function formatShortDate(isoDay: string): string {
  const parts = isoDay.split('-');
  if (parts.length !== 3) return isoDay;
  return `${parts[2]}/${parts[1]}`;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function fetchAnalyticsSummary(days: PeriodDays): Promise<AnalyticsSummaryResponse> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error('Session administrateur expirée.');
  }
  if (!supabaseConfig.url || !supabaseConfig.anonKey) {
    throw new Error('Configuration Supabase indisponible.');
  }

  const res = await fetch(`${supabaseConfig.url}/functions/v1/site-analytics`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseConfig.anonKey,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      action: 'admin_summary',
      days,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof payload.error === 'string'
        ? payload.error
        : 'Impossible de charger les statistiques visiteurs.',
    );
  }

  return payload as AnalyticsSummaryResponse;
}

export default function AdminAnalytics() {
  const [days, setDays] = useState<PeriodDays>(30);
  const [summary, setSummary] = useState<AnalyticsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const loadSummary = useCallback(async (selectedDays: PeriodDays) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAnalyticsSummary(selectedDays);
      setSummary(data);
      setHoveredIdx(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement analytique.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(days);
  }, [days, loadSummary]);

  const ga4Ready = isGa4Configured();
  const clarityReady = isClarityConfigured();

  // Préparation du graphique SVG journalier
  const chartModel = useMemo(() => {
    const daily = summary?.daily ?? [];
    const width = 760;
    const height = 220;
    const padLeft = 38;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxViews = Math.max(1, ...daily.map((d) => d.views));
    const maxWhatsapp = Math.max(1, ...daily.map((d) => d.whatsapp));
    const stepX = daily.length > 0 ? plotW / daily.length : plotW;
    const barW = Math.max(3, Math.min(26, stepX * 0.62));

    const points = daily.map((d, idx) => {
      const cx = padLeft + idx * stepX + stepX / 2;
      const viewH = (d.views / maxViews) * plotH;
      const barY = padTop + plotH - viewH;
      const waY = padTop + plotH - (d.whatsapp / maxWhatsapp) * (plotH * 0.85);
      return {
        ...d,
        idx,
        cx,
        barX: cx - barW / 2,
        barY,
        barH: Math.max(d.views > 0 ? 2 : 0, viewH),
        waY,
      };
    });

    const waPolyline = points.map((p) => `${p.cx.toFixed(1)},${p.waY.toFixed(1)}`).join(' ');
    const labelEvery = daily.length <= 10 ? 1 : daily.length <= 35 ? 5 : 14;

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      maxViews,
      maxWhatsapp,
      stepX,
      barW,
      points,
      waPolyline,
      labelEvery,
    };
  }, [summary?.daily]);

  const activePoint =
    hoveredIdx !== null && chartModel.points[hoveredIdx]
      ? chartModel.points[hoveredIdx]
      : chartModel.points.length > 0
        ? chartModel.points[chartModel.points.length - 1]
        : null;

  const kpis = summary?.kpis;
  const whatsappVisitorRate =
    kpis && kpis.unique_sessions > 0
      ? Math.min(100, Math.round((kpis.whatsapp_clicks / kpis.unique_sessions) * 1000) / 10)
      : 0;

  const maxSourceSessions = Math.max(1, ...(summary?.sources.map((s) => s.sessions) ?? [1]));
  const maxPageViews = Math.max(1, ...(summary?.top_pages.map((p) => p.views) ?? [1]));

  const tracers = [
    {
      name: 'First-Party Supabase',
      active: !error,
      detail: error ? 'Vérification requise' : 'Actif · sans PII',
    },
    {
      name: `Meta Pixel / CAPI`,
      active: true,
      detail: `ID ${META_PIXEL_ID}`,
    },
    {
      name: 'Google Analytics 4',
      active: ga4Ready,
      detail: ga4Ready ? 'Actif (Consent Mode v2)' : 'À configurer (VITE_GA4_MEASUREMENT_ID)',
    },
    {
      name: 'Microsoft Clarity',
      active: clarityReady,
      detail: clarityReady ? 'Actif · masqué APDP' : 'À configurer (VITE_CLARITY_PROJECT_ID)',
    },
    {
      name: 'Bandeau APDP / RGPD',
      active: true,
      detail: 'Actif · Loi n° 2017-20',
    },
  ];

  return (
    <div className="space-y-8">
      {/* En-tête + sélecteur période 1 ligne mobile */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111111]">
            Audience &amp; conversions
          </h2>
          <p className="text-sm text-[#4B5563]">
            Mesure first-party MIDEESSI (sans PII) · Parcours visiteurs, sources UTM et clics WhatsApp.
          </p>
        </div>

        <div className="flex flex-nowrap items-center gap-2 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Période d'analyse"
            className="inline-flex flex-nowrap items-center rounded-full border border-[#E5E7EB] bg-white p-1"
          >
            {PERIOD_OPTIONS.map((option) => {
              const active = days === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDays(option.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#191970] text-white'
                      : 'text-[#4B5563] hover:text-[#111111]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void loadSummary(days)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#4B5563] ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl p-4 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Bandeau chiffré unifié (4 KPIs) */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-[#E5E7EB]">
        {[
          {
            label: 'Visiteurs uniques',
            value: loading && !kpis ? '—' : NUMBER_FMT.format(kpis?.unique_sessions ?? 0),
            sub: kpis
              ? `${NUMBER_FMT.format(kpis.leads)} dossier${kpis.leads > 1 ? 's' : ''} soumis`
              : `Sur ${days} jours`,
          },
          {
            label: 'Pages vues',
            value: loading && !kpis ? '—' : NUMBER_FMT.format(kpis?.page_views ?? 0),
            sub: kpis
              ? `Scroll moyen ${kpis.avg_max_scroll_pct} %`
              : 'Hors espace admin',
          },
          {
            label: 'Clics WhatsApp',
            value: loading && !kpis ? '—' : NUMBER_FMT.format(kpis?.whatsapp_clicks ?? 0),
            sub: kpis
              ? `${whatsappVisitorRate} % des visiteurs`
              : 'Intention commerciale',
          },
          {
            label: 'Part Mobile',
            value: loading && !kpis ? '—' : `${kpis?.mobile_share_pct ?? 0} %`,
            sub: summary
              ? `Mobile ${NUMBER_FMT.format(summary.devices.mobile)} · Desktop ${NUMBER_FMT.format(summary.devices.desktop)}`
              : 'Répartition appareils',
          },
        ].map((metric) => (
          <div key={metric.label} className="px-5 py-5 sm:px-6">
            <p className="text-xs font-medium text-[#6B7280]">{metric.label}</p>
            <p className="mt-1.5 text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-[#111111] tabular-nums">
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] truncate">{metric.sub}</p>
          </div>
        ))}
      </div>

      {/* Tunnel de conversion visuel horizontal */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 sm:px-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
              Tunnel de conversion
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Visiteurs uniques → Vues /acces → Clics WhatsApp → Vues /acces/contrat → Dossiers soumis
            </p>
          </div>
          {kpis && (
            <span className="text-xs font-medium text-[#4B5563] whitespace-nowrap">
              Fenêtre : {summary?.period_days ?? days} derniers jours
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
          {(summary?.funnel ?? [
            { step: 'unique_sessions', label: 'Visiteurs uniques', count: 0, rate_pct: 0 },
            { step: 'acces_views', label: 'Vues /acces', count: 0, rate_pct: 0 },
            { step: 'whatsapp_clicks', label: 'Clics WhatsApp', count: 0, rate_pct: 0 },
            { step: 'contrat_views', label: 'Vues /acces/contrat', count: 0, rate_pct: 0 },
            { step: 'leads', label: 'Dossiers soumis', count: 0, rate_pct: 0 },
          ]).map((item, idx, arr) => {
            const fillPct = item.count > 0 ? Math.max(6, Math.min(100, item.rate_pct)) : 0;
            return (
              <div key={item.step} className="px-5 py-4 sm:px-5 sm:py-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wider text-[#6B7280] tabular-nums">
                    0{idx + 1}
                  </span>
                  {idx < arr.length - 1 && (
                    <ChevronRight
                      className="hidden sm:block w-3.5 h-3.5 text-[#D1D5DB] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div>
                  <p className="text-xs font-medium text-[#4B5563] line-clamp-1">{item.label}</p>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="text-xl sm:text-2xl font-bold text-[#111111] tabular-nums">
                      {NUMBER_FMT.format(item.count)}
                    </span>
                    <span className="text-xs font-medium text-[#191970] tabular-nums">
                      {item.rate_pct} %
                    </span>
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#191970] transition-all duration-300"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Courbe / barres journalières SVG propres */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 sm:px-6 border-b border-[#E5E7EB] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
              Activité journalière
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {activePoint
                ? `${formatShortDate(activePoint.date)} · ${NUMBER_FMT.format(activePoint.views)} vues · ${NUMBER_FMT.format(activePoint.sessions)} visiteurs · ${NUMBER_FMT.format(activePoint.whatsapp)} clics WhatsApp`
                : 'Barres de pages vues et courbe des clics WhatsApp.'}
            </p>
          </div>

          <div className="flex flex-nowrap items-center gap-4 text-xs text-[#4B5563]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#191970]/25 border border-[#191970]/40" />
              Pages vues
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-0.5 rounded-full bg-[#191970]" />
              Clics WhatsApp
            </span>
          </div>
        </div>

        <div className="px-4 py-5 sm:px-6">
          {chartModel.points.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Activity className="w-8 h-8 text-[#9CA3AF] mx-auto" />
              <p className="text-sm font-medium text-[#111111]">
                Aucune visite enregistrée sur cette période
              </p>
              <p className="text-xs text-[#6B7280]">
                Les données apparaissent dès qu’un visiteur accepte la mesure d’audience sur mideessi.com.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
                className="w-full min-w-[460px] h-auto select-none"
                role="img"
                aria-label="Graphique journalier des pages vues et clics WhatsApp"
              >
                {/* Lignes repères horizontales */}
                {[0, 0.5, 1].map((ratio) => {
                  const y = chartModel.padTop + chartModel.plotH * (1 - ratio);
                  const val = Math.round(chartModel.maxViews * ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1={chartModel.padLeft}
                        x2={chartModel.width - chartModel.padRight}
                        y1={y}
                        y2={y}
                        stroke="#E5E7EB"
                        strokeDasharray={ratio === 0 ? undefined : '3 4'}
                        strokeWidth={1}
                      />
                      <text
                        x={chartModel.padLeft - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#6B7280"
                        fontSize="10"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Barres pages vues */}
                {chartModel.points.map((pt) => {
                  const isHovered = hoveredIdx === pt.idx;
                  return (
                    <rect
                      key={`bar-${pt.date}`}
                      x={pt.barX}
                      y={pt.barY}
                      width={chartModel.barW}
                      height={pt.barH}
                      rx={3}
                      fill="#191970"
                      fillOpacity={isHovered ? 0.42 : 0.18}
                    />
                  );
                })}

                {/* Courbe clics WhatsApp */}
                {chartModel.points.some((p) => p.whatsapp > 0) && (
                  <polyline
                    fill="none"
                    stroke="#191970"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={chartModel.waPolyline}
                  />
                )}

                {/* Points clics WhatsApp + zones de survol + étiquettes X */}
                {chartModel.points.map((pt) => {
                  const isHovered = hoveredIdx === pt.idx;
                  const showLabel =
                    pt.idx === 0 ||
                    pt.idx === chartModel.points.length - 1 ||
                    pt.idx % chartModel.labelEvery === 0;

                  return (
                    <g key={`day-${pt.date}`}>
                      {(pt.whatsapp > 0 || isHovered) && (
                        <circle
                          cx={pt.cx}
                          cy={pt.waY}
                          r={isHovered ? 4.5 : 3}
                          fill="#191970"
                          stroke="#FFFFFF"
                          strokeWidth={1.5}
                        />
                      )}

                      {showLabel && (
                        <text
                          x={pt.cx}
                          y={chartModel.height - 8}
                          textAnchor="middle"
                          fill={isHovered ? '#111111' : '#6B7280'}
                          fontSize="10"
                          fontWeight={isHovered ? 600 : 400}
                        >
                          {formatShortDate(pt.date)}
                        </text>
                      )}

                      <rect
                        x={chartModel.padLeft + pt.idx * chartModel.stepX}
                        y={chartModel.padTop}
                        width={chartModel.stepX}
                        height={chartModel.plotH}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(pt.idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      >
                        <title>
                          {`${formatShortDate(pt.date)} — ${pt.views} vue(s), ${pt.sessions} visiteur(s), ${pt.whatsapp} clic(s) WhatsApp`}
                        </title>
                      </rect>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      </section>

      {/* 2 colonnes : Sources & Campagnes UTM + Top Pages consultées */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sources & Campagnes UTM */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 sm:px-6 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
                Sources &amp; campagnes UTM
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Attribution first-touch par session visiteur.
              </p>
            </div>
            <Globe className="w-4 h-4 text-[#9CA3AF] shrink-0" aria-hidden="true" />
          </div>

          {!summary || summary.sources.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280]">
              Aucune source enregistrée sur cette période.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {summary.sources.map((row) => {
                const widthPct = Math.max(4, Math.round((row.sessions / maxSourceSessions) * 100));
                return (
                  <div key={row.source} className="px-5 py-3.5 sm:px-6 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs sm:text-sm font-medium text-[#111111] truncate">
                        {row.source}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                        {row.whatsapp_clicks > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] font-medium">
                            {NUMBER_FMT.format(row.whatsapp_clicks)} WA
                          </span>
                        )}
                        <span className="font-semibold text-[#111111]">
                          {NUMBER_FMT.format(row.sessions)}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F3F4F6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#191970]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Pages consultées */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 sm:px-6 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
                Top pages consultées
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Les 10 pages publiques les plus lues.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5" />
                {summary?.devices.mobile ?? 0}
              </span>
              <span className="inline-flex items-center gap-1">
                <Tablet className="w-3.5 h-3.5" />
                {summary?.devices.tablet ?? 0}
              </span>
              <span className="inline-flex items-center gap-1">
                <Monitor className="w-3.5 h-3.5" />
                {summary?.devices.desktop ?? 0}
              </span>
            </div>
          </div>

          {!summary || summary.top_pages.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280]">
              Aucune page vue enregistrée sur cette période.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {summary.top_pages.map((page) => {
                const widthPct = Math.max(4, Math.round((page.views / maxPageViews) * 100));
                return (
                  <div key={page.path} className="px-5 py-3.5 sm:px-6 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <code className="text-xs font-medium text-[#111111] truncate">
                        {page.path}
                      </code>
                      <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                        <span className="text-[#6B7280]">
                          {NUMBER_FMT.format(page.sessions)} vis.
                        </span>
                        <span className="font-semibold text-[#111111]">
                          {NUMBER_FMT.format(page.views)} vues
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F3F4F6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#191970]/75"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Derniers clics WhatsApp */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 sm:px-6 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
              Derniers clics WhatsApp
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Les 10 derniers départs vers WhatsApp Business (+229 90 11 84 43).
            </p>
          </div>
          <MessageCircle className="w-4 h-4 text-[#191970] shrink-0" aria-hidden="true" />
        </div>

        {!summary || summary.recent_whatsapp.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6B7280]">
            Aucun clic WhatsApp enregistré sur cette période.
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {summary.recent_whatsapp.map((item, idx) => (
              <div
                key={`${item.created_at}-${idx}`}
                className="px-5 py-3 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs"
              >
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <code className="font-medium text-[#111111]">{item.path}</code>
                  <span className="text-[#D1D5DB]">/</span>
                  <span className="text-[#4B5563] truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#6B7280] shrink-0">
                  <span className="font-medium text-[#191970]">{item.source}</span>
                  <span className="text-[#D1D5DB]">·</span>
                  <span className="capitalize">{item.device_type}</span>
                  <span className="text-[#D1D5DB]">·</span>
                  <span className="tabular-nums">{formatDateTime(item.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Barre d'état des traceurs actifs */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:px-6">
        <div className="flex items-center gap-2 mb-3.5">
          <ShieldCheck className="w-4 h-4 text-[#191970] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#111111]">
            État des traceurs &amp; conformité APDP
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {tracers.map((tracer) => (
            <div
              key={tracer.name}
              className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-3 space-y-1"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    tracer.active ? 'bg-[#15803D]' : 'bg-[#D97706]'
                  }`}
                />
                <span className="text-xs font-semibold text-[#111111] truncate">
                  {tracer.name}
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280] leading-snug break-words">
                {tracer.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
