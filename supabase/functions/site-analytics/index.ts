// Edge Function officielle MIDEESSI — Analytics First-Party (sans PII)
// - `action: "ingest"` : enregistre un événement anonyme dans `site_analytics_events` (hors /admin, zéro PII)
// - `action: "admin_summary"` : réservé aux administrateurs MIDEESSI (Bearer JWT + profiles.role = 'admin' actif)
//   Agrège KPIs, tunnel de conversion, courbe journalière, top pages, sources/UTM, appareils et clics WhatsApp récents.

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set([
  "https://mideessi.com",
  "https://www.mideessi.com",
]);

const ALLOWED_EVENT_TYPES = new Set([
  "page_view",
  "scroll_depth",
  "whatsapp_click",
  "cta_click",
  "acces_mode_select",
  "acces_lead",
] as const);

const ALLOWED_DEVICES = new Set(["mobile", "tablet", "desktop"] as const);
const ALLOWED_PERIOD_DAYS = new Set([7, 30, 90]);

const INTERNAL_HOSTS = new Set([
  "mideessi.com",
  "www.mideessi.com",
  "localhost",
  "127.0.0.1",
]);

const WAT_OFFSET_MS = 60 * 60 * 1000; // Cotonou / Porto-Novo (UTC+1 permanent)
const BATCH_SIZE = 1000;
const MAX_EVENTS = 15000;

type EventType =
  | "page_view"
  | "scroll_depth"
  | "whatsapp_click"
  | "cta_click"
  | "acces_mode_select"
  | "acces_lead";

type DeviceType = "mobile" | "tablet" | "desktop";

interface AnalyticsEventRow {
  session_id: string;
  event_type: EventType;
  path: string;
  referrer_host: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device_type: DeviceType;
  scroll_pct: number | null;
  label: string | null;
  created_at: string;
}

function isAllowedOrigin(origin: string): boolean {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+(?:--[a-z0-9-]+)*\.netlify\.app$/.test(origin)) return true;
  return false;
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = (req.headers.get("origin") ?? "").trim();
  const allowOrigin = isAllowedOrigin(origin) ? origin : "https://mideessi.com";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  cors: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
  });
}

function looksLikePii(value: string): boolean {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value)) return true;
  const digitRuns = value.replace(/[^0-9]/g, "");
  if (digitRuns.length >= 8 && /(?:\+?\d[\d\s().-]{6,}\d)/.test(value)) return true;
  return false;
}

function cleanSafeText(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  if (!cleaned) return null;
  if (looksLikePii(cleaned)) return null;
  return cleaned;
}

function normalizePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let pathname = trimmed;
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return null;
    }
  }

  pathname = pathname.split("?")[0].split("#")[0].trim();
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  pathname = pathname.replace(/\/{2,}/g, "/");
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }
  pathname = pathname.replace(/[\u0000-\u001F\u007F<>]/g, "").slice(0, 180);
  if (!pathname || looksLikePii(pathname)) return null;
  return pathname;
}

function isAdminPath(path: string): boolean {
  const lower = path.toLowerCase();
  return lower === "/admin" || lower.startsWith("/admin/");
}

function normalizeReferrerHost(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let value = raw.trim().toLowerCase();
  if (!value) return null;
  if (value.includes("://")) {
    try {
      value = new URL(value).hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  value = value.split("/")[0].split(":")[0].replace(/[^a-z0-9.-]/g, "").slice(0, 120);
  if (!value || !value.includes(".") || INTERNAL_HOSTS.has(value)) return null;
  return value;
}

function normalizeSessionId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim();
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleaned)) return null;
  return cleaned;
}

function normalizeDeviceType(raw: unknown): DeviceType {
  if (typeof raw === "string") {
    const lower = raw.trim().toLowerCase();
    if (ALLOWED_DEVICES.has(lower as DeviceType)) {
      return lower as DeviceType;
    }
  }
  return "mobile";
}

function formatWatDate(isoOrMs: string | number): string {
  const ms = typeof isoOrMs === "number" ? isoOrMs : Date.parse(isoOrMs);
  const shifted = new Date(ms + WAT_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function classifySource(
  utmSource: string | null,
  utmMedium: string | null,
  utmCampaign: string | null,
  referrerHost: string | null,
): string {
  const src = (utmSource ?? "").toLowerCase().trim();
  const med = (utmMedium ?? "").toLowerCase().trim();
  const host = (referrerHost ?? "").toLowerCase().trim().replace(/^www\./, "");
  const campaign = (utmCampaign ?? "").trim();

  let channel = "";

  if (
    src === "fb" ||
    src === "facebook" ||
    src === "ig" ||
    src === "instagram" ||
    src === "meta" ||
    src === "fbads" ||
    src.includes("facebook") ||
    src.includes("instagram") ||
    src.includes("meta") ||
    host.includes("facebook.com") ||
    host.includes("fb.com") ||
    host.includes("instagram.com") ||
    host === "fb.me"
  ) {
    channel = "Facebook / Meta";
  } else if (
    src === "google" ||
    src === "gmb" ||
    src === "google_maps" ||
    src === "maps" ||
    src === "google_ads" ||
    src === "gads" ||
    src.includes("google") ||
    host.includes("google.") ||
    host.includes("g.page") ||
    host.includes("goo.gl")
  ) {
    channel = "Google / Maps";
  } else if (
    src === "whatsapp" ||
    src === "wa" ||
    src.includes("whatsapp") ||
    host.includes("whatsapp.com") ||
    host === "wa.me"
  ) {
    channel = "WhatsApp";
  } else if (
    src === "linkedin" ||
    src === "lnkd" ||
    src.includes("linkedin") ||
    host.includes("linkedin.com") ||
    host === "lnkd.in"
  ) {
    channel = "LinkedIn";
  } else if (src.includes("tiktok") || host.includes("tiktok.com")) {
    channel = "TikTok";
  } else if (src.includes("youtube") || host.includes("youtube.com") || host === "youtu.be") {
    channel = "YouTube";
  } else if (src) {
    channel = med ? `${src} / ${med}` : src;
  } else if (host) {
    channel = host;
  } else {
    channel = "Direct";
  }

  return campaign ? `${channel} · ${campaign}` : channel;
}

function roundRatePct(count: number, base: number): number {
  if (base <= 0 || count <= 0) return 0;
  return Math.min(100, Math.round((count / base) * 1000) / 10);
}

async function isActiveAdmin(
  supabaseAdmin: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("role, is_active, is_banned")
    .eq("id", userId)
    .maybeSingle();

  return Boolean(data && data.role === "admin" && data.is_active === true && data.is_banned !== true);
}

async function fetchEventsWindow(
  supabaseAdmin: SupabaseClient,
  sinceIso: string,
): Promise<AnalyticsEventRow[]> {
  const rows: AnalyticsEventRow[] = [];

  for (let offset = 0; offset < MAX_EVENTS; offset += BATCH_SIZE) {
    const { data, error } = await supabaseAdmin
      .from("site_analytics_events")
      .select(
        "session_id, event_type, path, referrer_host, utm_source, utm_medium, utm_campaign, device_type, scroll_pct, label, created_at",
      )
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      throw new Error(`Erreur lecture événements analytiques : ${error.message}`);
    }

    const batch = (data ?? []) as AnalyticsEventRow[];
    rows.push(...batch);
    if (batch.length < BATCH_SIZE) break;
  }

  return rows;
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Méthode non autorisée." }, 405, cors);
  }

  const origin = (req.headers.get("origin") ?? "").trim();
  if (origin && !isAllowedOrigin(origin)) {
    return jsonResponse({ error: "Origine non autorisée." }, 403, cors);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Configuration Supabase manquante." }, 503, cors);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  const action = typeof body.action === "string" ? body.action.trim() : "";

  // ── 1. Ingestion First-Party (sans PII, hors /admin) ────────────────────
  if (action === "ingest") {
    const sessionId = normalizeSessionId(body.session_id);
    const rawEventType = typeof body.event_type === "string" ? body.event_type.trim() : "";
    const path = normalizePath(body.path);

    if (!sessionId || !path || !ALLOWED_EVENT_TYPES.has(rawEventType as EventType)) {
      return jsonResponse({ ok: false, error: "Événement analytique invalide." }, 400, cors);
    }

    if (isAdminPath(path)) {
      return jsonResponse({ ok: true, ignored: true }, 200, cors);
    }

    const eventType = rawEventType as EventType;
    const deviceType = normalizeDeviceType(body.device_type);

    let scrollPct: number | null = null;
    if (eventType === "scroll_depth" && typeof body.scroll_pct === "number" && Number.isFinite(body.scroll_pct)) {
      const rounded = Math.round(body.scroll_pct);
      if (rounded >= 0 && rounded <= 100) {
        scrollPct = rounded;
      }
    }

    const { error } = await supabaseAdmin.from("site_analytics_events").insert({
      session_id: sessionId,
      event_type: eventType,
      path,
      page_title: cleanSafeText(body.page_title, 140),
      referrer_host: normalizeReferrerHost(body.referrer_host),
      utm_source: cleanSafeText(body.utm_source, 80)?.toLowerCase() ?? null,
      utm_medium: cleanSafeText(body.utm_medium, 80)?.toLowerCase() ?? null,
      utm_campaign: cleanSafeText(body.utm_campaign, 100),
      device_type: deviceType,
      scroll_pct: scrollPct,
      label: cleanSafeText(body.label, 120),
    });

    if (error) {
      console.error("[site-analytics] ingest error:", error.message);
      return jsonResponse({ ok: false, error: "Impossible d’enregistrer l’événement." }, 500, cors);
    }

    return jsonResponse({ ok: true }, 200, cors);
  }

  // ── 2. Tableau de bord Admin (`admin_summary`) ──────────────────────────
  if (action === "admin_summary") {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return jsonResponse({ error: "Authentification requise." }, 401, cors);
    }

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return jsonResponse({ error: "Session administrateur invalide ou expirée." }, 401, cors);
    }

    const adminOk = await isActiveAdmin(supabaseAdmin, userData.user.id);
    if (!adminOk) {
      return jsonResponse({ error: "Accès réservé aux administrateurs MIDEESSI." }, 403, cors);
    }

    const requestedDays = typeof body.days === "number" ? Math.floor(body.days) : 30;
    const periodDays = ALLOWED_PERIOD_DAYS.has(requestedDays) ? requestedDays : 30;

    // Calcul de la fenêtre exacte sur `periodDays` jours calendaires (heure Cotonou UTC+1)
    const nowMs = Date.now();
    const todayWat = new Date(nowMs + WAT_OFFSET_MS);
    const startOfTodayWatMs =
      Date.UTC(todayWat.getUTCFullYear(), todayWat.getUTCMonth(), todayWat.getUTCDate()) -
      WAT_OFFSET_MS;
    const sinceMs = startOfTodayWatMs - (periodDays - 1) * 24 * 60 * 60 * 1000;
    const sinceIso = new Date(sinceMs).toISOString();

    try {
      const [events, dossiersRes] = await Promise.all([
        fetchEventsWindow(supabaseAdmin, sinceIso),
        supabaseAdmin
          .from("acces_dossiers")
          .select("id", { count: "exact", head: true })
          .gte("created_at", sinceIso),
      ]);

      const dbDossiersCount =
        !dossiersRes.error && typeof dossiersRes.count === "number" ? dossiersRes.count : 0;

      // Pré-remplir chaque jour de la période pour un graphique continu
      const dailyBuckets = new Map<
        string,
        { date: string; views: number; sessions: Set<string>; whatsapp: number }
      >();
      for (let i = 0; i < periodDays; i += 1) {
        const dayKey = formatWatDate(sinceMs + i * 24 * 60 * 60 * 1000);
        dailyBuckets.set(dayKey, {
          date: dayKey,
          views: 0,
          sessions: new Set<string>(),
          whatsapp: 0,
        });
      }

      // First-touch attribution par session (parcours chronologique ascendant)
      const sessionMeta = new Map<
        string,
        { source: string; device: DeviceType; hasExplicitAttribution: boolean }
      >();
      for (let i = events.length - 1; i >= 0; i -= 1) {
        const ev = events[i];
        const hasAttr = Boolean(ev.utm_source || ev.utm_campaign || ev.referrer_host);
        const existing = sessionMeta.get(ev.session_id);
        if (!existing) {
          sessionMeta.set(ev.session_id, {
            source: classifySource(ev.utm_source, ev.utm_medium, ev.utm_campaign, ev.referrer_host),
            device: ev.device_type,
            hasExplicitAttribution: hasAttr,
          });
        } else if (!existing.hasExplicitAttribution && hasAttr) {
          existing.source = classifySource(
            ev.utm_source,
            ev.utm_medium,
            ev.utm_campaign,
            ev.referrer_host,
          );
          existing.hasExplicitAttribution = true;
        }
      }

      let pageViews = 0;
      let whatsappClicks = 0;
      let accesViews = 0;
      let contratViews = 0;
      let leadEvents = 0;

      const pageStats = new Map<string, { views: number; sessions: Set<string> }>();
      const maxScrollBySessionPath = new Map<string, number>();
      const sourceWhatsapp = new Map<string, number>();
      const recentWhatsapp: Array<{
        path: string;
        label: string;
        source: string;
        device_type: DeviceType;
        created_at: string;
      }> = [];

      // Parcours descendant (du plus récent au plus ancien)
      for (const ev of events) {
        const dayKey = formatWatDate(ev.created_at);
        const bucket = dailyBuckets.get(dayKey);
        if (bucket) {
          bucket.sessions.add(ev.session_id);
        }

        if (ev.event_type === "page_view") {
          pageViews += 1;
          if (bucket) bucket.views += 1;

          const lowerPath = ev.path.toLowerCase();
          if (lowerPath === "/acces") {
            accesViews += 1;
          } else if (lowerPath === "/acces/contrat" || lowerPath.startsWith("/acces/contrat/")) {
            contratViews += 1;
          }

          let pStat = pageStats.get(ev.path);
          if (!pStat) {
            pStat = { views: 0, sessions: new Set<string>() };
            pageStats.set(ev.path, pStat);
          }
          pStat.views += 1;
          pStat.sessions.add(ev.session_id);
        } else if (ev.event_type === "whatsapp_click") {
          whatsappClicks += 1;
          if (bucket) bucket.whatsapp += 1;

          const sessionSource =
            sessionMeta.get(ev.session_id)?.source ??
            classifySource(ev.utm_source, ev.utm_medium, ev.utm_campaign, ev.referrer_host);

          sourceWhatsapp.set(sessionSource, (sourceWhatsapp.get(sessionSource) ?? 0) + 1);

          if (recentWhatsapp.length < 10) {
            recentWhatsapp.push({
              path: ev.path,
              label: ev.label || "WhatsApp",
              source: sessionSource,
              device_type: ev.device_type,
              created_at: ev.created_at,
            });
          }
        } else if (ev.event_type === "scroll_depth" && typeof ev.scroll_pct === "number") {
          const key = `${ev.session_id}::${ev.path}`;
          const prev = maxScrollBySessionPath.get(key) ?? 0;
          if (ev.scroll_pct > prev) {
            maxScrollBySessionPath.set(key, ev.scroll_pct);
          }
        } else if (ev.event_type === "acces_lead") {
          leadEvents += 1;
        }
      }

      // Répartition appareils & sources par session unique
      const devices: Record<DeviceType, number> = { mobile: 0, tablet: 0, desktop: 0 };
      const sourceSessions = new Map<string, number>();
      for (const meta of sessionMeta.values()) {
        devices[meta.device] += 1;
        sourceSessions.set(meta.source, (sourceSessions.get(meta.source) ?? 0) + 1);
      }

      const uniqueSessions = sessionMeta.size;
      const leads = Math.max(leadEvents, dbDossiersCount);
      const mobileSharePct =
        uniqueSessions > 0 ? Math.round((devices.mobile / uniqueSessions) * 100) : 0;

      let scrollSum = 0;
      for (const pct of maxScrollBySessionPath.values()) {
        scrollSum += pct;
      }
      const avgMaxScrollPct =
        maxScrollBySessionPath.size > 0
          ? Math.round(scrollSum / maxScrollBySessionPath.size)
          : 0;

      const funnel = [
        {
          step: "unique_sessions",
          label: "Visiteurs uniques",
          count: uniqueSessions,
          rate_pct: uniqueSessions > 0 ? 100 : 0,
        },
        {
          step: "acces_views",
          label: "Vues /acces",
          count: accesViews,
          rate_pct: roundRatePct(accesViews, uniqueSessions),
        },
        {
          step: "whatsapp_clicks",
          label: "Clics WhatsApp",
          count: whatsappClicks,
          rate_pct: roundRatePct(whatsappClicks, uniqueSessions),
        },
        {
          step: "contrat_views",
          label: "Vues /acces/contrat",
          count: contratViews,
          rate_pct: roundRatePct(contratViews, uniqueSessions),
        },
        {
          step: "leads",
          label: "Dossiers soumis",
          count: leads,
          rate_pct: roundRatePct(leads, uniqueSessions),
        },
      ];

      const daily = Array.from(dailyBuckets.values()).map((b) => ({
        date: b.date,
        views: b.views,
        sessions: b.sessions.size,
        whatsapp: b.whatsapp,
      }));

      const topPages = Array.from(pageStats.entries())
        .map(([path, stat]) => ({
          path,
          views: stat.views,
          sessions: stat.sessions.size,
        }))
        .sort((a, b) => b.views - a.views || b.sessions - a.sessions)
        .slice(0, 10);

      const allSources = Array.from(sourceSessions.entries())
        .map(([source, sessions]) => ({
          source,
          sessions,
          whatsapp_clicks: sourceWhatsapp.get(source) ?? 0,
        }))
        .sort((a, b) => b.sessions - a.sessions || b.whatsapp_clicks - a.whatsapp_clicks);

      const sources =
        allSources.length <= 12
          ? allSources
          : [
              ...allSources.slice(0, 11),
              allSources.slice(11).reduce(
                (acc, item) => ({
                  source: "Autres sources",
                  sessions: acc.sessions + item.sessions,
                  whatsapp_clicks: acc.whatsapp_clicks + item.whatsapp_clicks,
                }),
                { source: "Autres sources", sessions: 0, whatsapp_clicks: 0 },
              ),
            ];

      return jsonResponse(
        {
          period_days: periodDays,
          kpis: {
            page_views: pageViews,
            unique_sessions: uniqueSessions,
            whatsapp_clicks: whatsappClicks,
            acces_views: accesViews,
            contrat_views: contratViews,
            leads,
            mobile_share_pct: mobileSharePct,
            avg_max_scroll_pct: avgMaxScrollPct,
          },
          funnel,
          daily,
          top_pages: topPages,
          sources,
          devices,
          recent_whatsapp: recentWhatsapp,
        },
        200,
        cors,
      );
    } catch (err) {
      console.error("[site-analytics] admin_summary error:", err);
      return jsonResponse(
        { error: "Impossible d’agréger les statistiques visiteurs." },
        500,
        cors,
      );
    }
  }

  return jsonResponse({ error: "Action inconnue." }, 400, cors);
});
