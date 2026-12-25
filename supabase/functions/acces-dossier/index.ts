// Edge Function officielle MIDEESSI ACCÈS :
// - Validation serveur des tarifs (anti-altération client)
// - Empreinte cryptographique SHA-256 du contrat accepté + horodatage UTC + IP
// - Gestion sécurisée des pièces KYC (bucket privé acces-kyc-documents, images filigranées uniquement, URLs signées 60 s)
// - Journal d'audit APDP (`acces_kyc_access_logs`) + purge automatisée cron-ready (`cron_purge_due_kyc`)
// - Tracking Meta Conversions API (CAPI) dédupliqué par `event_id` (ViewContent, InitiateCheckout, Lead, Contact)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  extractMetaClientContext,
  sendMetaCapiWebEvent,
  type MetaCapiWebEventName,
} from "../_shared/metaCapi.ts";

const ALLOWED_ORIGINS = new Set([
  "https://mideessi.com",
  "https://www.mideessi.com",
]);

const ALLOWED_CLIENT_META_EVENTS = new Set<MetaCapiWebEventName>([
  "ViewContent",
  "InitiateCheckout",
  "Contact",
]);

function isAllowedOrigin(origin: string): boolean {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+--mideessi[a-z0-9-]*\.netlify\.app$/.test(origin)) return true;
  return false;
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = (req.headers.get("origin") ?? "").trim();
  const allowOrigin = isAllowedOrigin(origin) ? origin : "https://mideessi.com";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: Record<string, unknown>, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i += 1) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function isDisallowedKycPath(path: string | null): boolean {
  if (!path) return false;
  const lower = path.toLowerCase();
  return lower.endsWith(".pdf") || !/\.(jpg|jpeg|png|webp)$/.test(lower);
}

const PACK_CATALOG: Record<
  string,
  { name: string; totalPrice: number; upfrontAmount: number; monthlyAmount: number; installmentsCount: number; estimatedDays: string; isCustomBase?: boolean }
> = {
  vitrine: {
    name: "Site Vitrine Entreprise",
    totalPrice: 125000,
    upfrontAmount: 50000,
    monthlyAmount: 37500,
    installmentsCount: 3,
    estimatedDays: "3 à 5 jours ouvrés",
  },
  portfolio: {
    name: "Site Portfolio",
    totalPrice: 125000,
    upfrontAmount: 50000,
    monthlyAmount: 37500,
    installmentsCount: 3,
    estimatedDays: "3 à 5 jours ouvrés",
  },
  "e-commerce": {
    name: "Site E-Commerce",
    totalPrice: 150000,
    upfrontAmount: 50000,
    monthlyAmount: 50000,
    installmentsCount: 3,
    estimatedDays: "7 à 10 jours ouvrés",
  },
  "application-web": {
    name: "Application Web sur mesure",
    totalPrice: 250000,
    upfrontAmount: 100000,
    monthlyAmount: 75000,
    installmentsCount: 3,
    estimatedDays: "14 à 21 jours ouvrés",
  },
  "sur-mesure": {
    name: "Site spécifique / Sur mesure",
    totalPrice: 250000,
    upfrontAmount: 100000,
    monthlyAmount: 75000,
    installmentsCount: 3,
    estimatedDays: "10 à 30 jours ouvrés selon périmètre",
    isCustomBase: true,
  },
};

const FEATURE_CATALOG: Record<string, { label: string; priceDelta: number | null; includedIn?: string[] }> = {
  "paiement-en-ligne": { label: "Paiement Mobile Money / Carte", priceDelta: 25000, includedIn: ["e-commerce"] },
  "reservation-rdv": { label: "Réservation / Prise de RDV", priceDelta: 35000 },
  multilingue: { label: "Multilingue (FR / EN)", priceDelta: 30000 },
  "espace-membres": { label: "Espace membres / Comptes", priceDelta: 45000, includedIn: ["application-web"] },
  "blog-catalogue": { label: "Blog / Catalogue étendu", priceDelta: 20000 },
  "assistant-ia-whatsapp": { label: "Assistant IA / WhatsApp", priceDelta: 40000 },
  "redaction-identite": { label: "Rédaction & Identité visuelle", priceDelta: 25000 },
  "integration-specifique": { label: "Fonctionnalité spécifique (sur devis)", priceDelta: null },
};

function clean(value: unknown, maxLen = 160): string {
  if (typeof value !== "string") return "";
  return value.replace(/[<>]/g, "").trim().slice(0, maxLen);
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateReference(prefix = "MA"): string {
  const year = new Date().getFullYear();
  const num = crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000;
  return `${prefix}-${year}-${num}`;
}

function getClientIp(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim().slice(0, 64);
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  return "unknown";
}

async function isActiveAdmin(supabaseAdmin: ReturnType<typeof createClient>, userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("role, is_active, is_banned")
    .eq("id", userId)
    .maybeSingle();
  return Boolean(data && data.role === "admin" && data.is_active && !data.is_banned);
}

async function recordKycAuditLog(
  supabaseAdmin: ReturnType<typeof createClient>,
  entry: {
    dossierId: string;
    dossierReference: string;
    adminUserId: string | null;
    action: "admin_sign_kyc" | "admin_purge_kyc" | "cron_auto_purge_kyc";
    signedSides?: string[];
    expiresInSeconds?: number | null;
    actorIp?: string | null;
    actorUserAgent?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  const { error } = await supabaseAdmin.from("acces_kyc_access_logs").insert({
    dossier_id: entry.dossierId,
    dossier_reference: entry.dossierReference,
    admin_user_id: entry.adminUserId,
    action: entry.action,
    signed_sides: entry.signedSides ?? [],
    expires_in_seconds: entry.expiresInSeconds ?? null,
    actor_ip: entry.actorIp ?? null,
    actor_user_agent: entry.actorUserAgent ?? null,
    metadata: entry.metadata ?? {},
  });
  if (error) {
    console.error("[acces-dossier] KYC audit log insert warning:", error.message);
  }
}

async function executeDueKycPurgeBatch(
  supabaseAdmin: ReturnType<typeof createClient>,
  params: {
    action: "cron_auto_purge_kyc" | "admin_purge_kyc";
    adminUserId: string | null;
    actorIp: string;
    actorUserAgent: string;
    limit?: number;
  },
): Promise<{ checkedCount: number; purgedCount: number; purgedReferences: string[] }> {
  // 1. Planifier aussi les dossiers annulés/abandonnés > 30 jours (non bloquant si RPC absente)
  try {
    await supabaseAdmin.rpc("schedule_abandoned_acces_kyc_purges");
  } catch {
    // fallback direct query below
  }

  const batchLimit = Math.max(1, Math.min(params.limit ?? 100, 500));
  const nowIso = new Date().toISOString();

  const { data: dueRows, error: queryErr } = await supabaseAdmin
    .from("acces_dossiers")
    .select("id, reference, id_doc_front_path, id_doc_back_path, kyc_purge_due_at")
    .not("kyc_purge_due_at", "is", null)
    .lte("kyc_purge_due_at", nowIso)
    .is("kyc_purged_at", null)
    .or("id_doc_front_path.not.is.null,id_doc_back_path.not.is.null")
    .order("kyc_purge_due_at", { ascending: true })
    .limit(batchLimit);

  if (queryErr) {
    throw new Error(`Erreur sélection dossiers à purger : ${queryErr.message}`);
  }

  const rows = dueRows ?? [];
  const purgedReferences: string[] = [];

  for (const row of rows) {
    const toRemove = [row.id_doc_front_path, row.id_doc_back_path].filter(Boolean) as string[];
    if (toRemove.length > 0) {
      const { error: removeErr } = await supabaseAdmin.storage
        .from("acces-kyc-documents")
        .remove(toRemove);
      if (removeErr) {
        console.error("[acces-dossier] Storage remove error for", row.reference, removeErr.message);
        continue;
      }
    }

    const purgeIso = new Date().toISOString();
    const { error: updErr } = await supabaseAdmin
      .from("acces_dossiers")
      .update({
        id_doc_front_path: null,
        id_doc_back_path: null,
        kyc_purged_at: purgeIso,
        updated_at: purgeIso,
      })
      .eq("id", row.id);

    if (updErr) {
      console.error("[acces-dossier] DB purge update error for", row.reference, updErr.message);
      continue;
    }

    await recordKycAuditLog(supabaseAdmin, {
      dossierId: row.id,
      dossierReference: row.reference,
      adminUserId: params.adminUserId,
      action: params.action,
      actorIp: params.actorIp,
      actorUserAgent: params.actorUserAgent,
      metadata: {
        removed_paths_count: toRemove.length,
        kyc_purge_due_at: row.kyc_purge_due_at,
      },
    });

    purgedReferences.push(row.reference);
  }

  return {
    checkedCount: rows.length,
    purgedCount: purgedReferences.length,
    purgedReferences,
  };
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") {
    return json({ error: "Méthode non autorisée." }, 405, cors);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Configuration Supabase manquante." }, 503, cors);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  const action = clean(body.action, 40) || "submit";

  // ── Endpoint Cron APDP : Purge automatique des pièces échues (kyc_purge_due_at <= now()) ──
  if (action === "cron_purge_due_kyc") {
    const expectedSecret = (
      Deno.env.get("ACCES_KYC_CRON_SECRET") ??
      Deno.env.get("CRON_SECRET") ??
      ""
    ).trim();
    const providedSecret = (req.headers.get("x-cron-secret") ?? "").trim();

    if (!expectedSecret || !timingSafeEqualString(providedSecret, expectedSecret)) {
      return json({ error: "Accès cron non autorisé." }, 401, cors);
    }

    try {
      const requestedLimit = typeof body.limit === "number" ? body.limit : 100;
      const result = await executeDueKycPurgeBatch(supabaseAdmin, {
        action: "cron_auto_purge_kyc",
        adminUserId: null,
        actorIp: getClientIp(req),
        actorUserAgent: (req.headers.get("user-agent") ?? "cron").slice(0, 260),
        limit: requestedLimit,
      });
      return json({ ok: true, ...result }, 200, cors);
    } catch (err) {
      console.error("[acces-dossier] cron_purge_due_kyc error:", err);
      return json({ error: "Erreur lors de la purge automatique APDP." }, 500, cors);
    }
  }

  // ── Signal Meta CAPI dédupliqué par event_id (ViewContent, InitiateCheckout, Contact) ──
  if (action === "track_meta_event") {
    const rawEventName = clean(body.eventName, 32) as MetaCapiWebEventName;
    const eventId = clean(body.eventId, 120);
    if (!ALLOWED_CLIENT_META_EVENTS.has(rawEventName) || eventId.length < 4) {
      return json({ ok: false, error: "Événement Meta non valide." }, 400, cors);
    }

    const metaCtx = extractMetaClientContext(req, body.metaTracking);
    const valueNum = typeof body.value === "number" && Number.isFinite(body.value) ? body.value : undefined;

    const capiRes = await sendMetaCapiWebEvent({
      eventName: rawEventName,
      eventId,
      contentId: clean(body.contentId, 100) || undefined,
      contentName: clean(body.contentName, 160) || "MIDEESSI ACCES",
      contentCategory: clean(body.contentCategory, 80) || "site_web",
      value: valueNum,
      currency: clean(body.currency, 8) || "XOF",
      paymentMode: clean(body.paymentMode, 40) || undefined,
      source: clean(body.source, 80) || undefined,
      fbp: metaCtx.fbp,
      fbc: metaCtx.fbc,
      sourceUrl: metaCtx.sourceUrl,
      clientIp: metaCtx.clientIp,
      userAgent: metaCtx.userAgent,
    });

    return json({ ok: capiRes.ok, skipped: Boolean(capiRes.skipped) }, 200, cors);
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  // Parcours rapide Comptant : sans compte obligatoire ni pièce d'identité
  if (action === "submit_cash") {
    try {
      const trap = clean(body.website_trap, 80);
      if (trap) {
        return json({ error: "Requête refusée." }, 400, cors);
      }

      const packSlug = clean(body.pack_slug, 32).toLowerCase();
      const pack = PACK_CATALOG[packSlug];
      if (!pack) {
        return json({ error: "Type de site non reconnu." }, 400, cors);
      }

      const fullName = clean(body.full_name, 140);
      const companyName = clean(body.company_name, 140) || null;
      const whatsappPhone = clean(body.whatsapp_phone, 36);
      const email = clean(body.email, 160).toLowerCase();
      const cityNeighborhood = clean(body.city_neighborhood, 140) || null;
      const desiredDomain = clean(body.desired_domain, 120) || null;
      const customSiteType = clean(body.custom_site_type, 160) || null;
      const projectBrief = clean(body.project_brief, 1400);
      const acceptedCashTerms = body.accepted_cash_terms === true;
      const leadEventId = clean(body.leadEventId, 120);
      const metaCtx = extractMetaClientContext(req, body.metaTracking);

      if (fullName.length < 3) {
        return json({ error: "Indiquez votre nom et prénoms complets." }, 400, cors);
      }
      if (whatsappPhone.replace(/\D/g, "").length < 8) {
        return json({ error: "Indiquez un numéro WhatsApp valide." }, 400, cors);
      }
      if (!email || !email.includes("@")) {
        return json({ error: "Indiquez une adresse email valide." }, 400, cors);
      }
      if (packSlug === "sur-mesure" && (!customSiteType || customSiteType.length < 3)) {
        return json({ error: "Précisez le type de site spécifique souhaité." }, 400, cors);
      }
      if (projectBrief.length < 10) {
        return json({ error: "Décrivez brièvement votre projet et les fonctionnalités attendues (10 caractères min.)." }, 400, cors);
      }
      if (!acceptedCashTerms) {
        return json({ error: "Veuillez cocher l’acceptation des conditions de commande MIDEESSI." }, 400, cors);
      }

      let linkedUserId: string | null = null;
      if (token) {
        const { data: optUser } = await supabaseAdmin.auth.getUser(token);
        if (optUser?.user?.id) linkedUserId = optUser.user.id;
      }

      const nowIso = new Date().toISOString();
      const clientIp = getClientIp(req);
      const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 260);
      const reference = generateReference("MC");
      const upfrontAmount = Math.round(pack.totalPrice * 0.5);
      const remainingAmount = pack.totalPrice - upfrontAmount;
      const isCustomQuote = Boolean(pack.isCustomBase || customSiteType);
      const pricingNote =
        "Commande comptant rapide (50 % au démarrage + 50 % à la livraison, ou intégral) — montant confirmé par écrit selon fonctionnalités. Aucune pièce d'identité requise.";

      const canonicalPayload = [
        reference,
        "cash-v1.0",
        linkedUserId ?? "guest",
        fullName,
        email,
        packSlug,
        customSiteType ?? "",
        String(pack.totalPrice),
        nowIso,
      ].join("|");
      const orderHash = await sha256Hex(canonicalPayload);

      const { data: inserted, error: insertErr } = await supabaseAdmin
        .from("acces_dossiers")
        .insert({
          reference,
          user_id: linkedUserId,
          pack_slug: packSlug,
          pack_name: customSiteType ? `${pack.name} (${customSiteType})` : pack.name,
          custom_site_type: customSiteType,
          selected_features: [],
          is_custom_quote: isCustomQuote,
          pricing_note: pricingNote,
          payment_mode: "cash",
          total_price: pack.totalPrice,
          upfront_amount: upfrontAmount,
          monthly_amount: remainingAmount,
          installments_count: 2,
          estimated_days: pack.estimatedDays,
          full_name: fullName,
          company_name: companyName,
          whatsapp_phone: whatsappPhone,
          email,
          city_neighborhood: cityNeighborhood,
          desired_domain: desiredDomain,
          project_brief: projectBrief,
          id_doc_type: null,
          id_doc_number: null,
          id_doc_front_path: null,
          id_doc_back_path: null,
          id_doc_deferred: false,
          contract_version: "cash-v1.0",
          contract_hash_sha256: orderHash,
          contract_accepted_at: nowIso,
          contract_accepted_ip: clientIp,
          contract_user_agent: userAgent,
          accepted_terms_ownership: true,
          accepted_apdp: true,
          signature_typed_name: fullName,
          signature_data_url: null,
          status: "commande_comptant",
        })
        .select("*")
        .single();

      if (insertErr) {
        console.error("[acces-dossier] cash insert error:", insertErr);
        return json({ error: "Impossible d’enregistrer votre commande pour le moment." }, 500, cors);
      }

      // Envoi CAPI Lead dédupliqué (non bloquant)
      await sendMetaCapiWebEvent({
        eventName: "Lead",
        eventId: leadEventId || `LEAD-${reference}`,
        contentId: packSlug,
        contentName: `${inserted.pack_name} — Comptant`,
        contentCategory: "site_web",
        value: pack.totalPrice,
        currency: "XOF",
        paymentMode: "cash",
        source: "acces_contrat_cash",
        orderId: reference,
        email,
        phone: whatsappPhone,
        fullName,
        fbp: metaCtx.fbp,
        fbc: metaCtx.fbc,
        sourceUrl: metaCtx.sourceUrl || "https://mideessi.com/acces/contrat?step=comptant",
        clientIp: metaCtx.clientIp || clientIp,
        userAgent: metaCtx.userAgent || userAgent,
      }).catch(() => {});

      return json({ dossier: inserted }, 201, cors);
    } catch (err) {
      console.error("[acces-dossier] submit_cash error:", err);
      return json({ error: "Erreur interne du serveur." }, 500, cors);
    }
  }

  if (!token) {
    return json({ error: "Authentification requise." }, 401, cors);
  }

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return json({ error: "Session expirée ou invalide. Merci de vous reconnecter." }, 401, cors);
  }
  const user = userData.user;

  try {
    if (action === "submit") {
      const packSlug = clean(body.pack_slug, 32).toLowerCase();
      const pack = PACK_CATALOG[packSlug];
      if (!pack) {
        return json({ error: "Type de site non reconnu." }, 400, cors);
      }

      const paymentMode = clean(body.payment_mode, 20) === "cash" ? "cash" : "installment";
      const fullName = clean(body.full_name, 140);
      const companyName = clean(body.company_name, 140) || null;
      const whatsappPhone = clean(body.whatsapp_phone, 36);
      const email = clean(body.email, 160).toLowerCase() || (user.email ?? "").toLowerCase();
      const cityNeighborhood = clean(body.city_neighborhood, 140) || null;
      const desiredDomain = clean(body.desired_domain, 120) || null;
      const customSiteType = clean(body.custom_site_type, 160) || null;
      const projectBrief = clean(body.project_brief, 1200);
      const contractVersion = clean(body.contract_version, 40) || "v1.2-2026-12";
      const contractText = typeof body.contract_text === "string" ? body.contract_text.slice(0, 24000) : "";
      const leadEventId = clean(body.leadEventId, 120);
      const metaCtx = extractMetaClientContext(req, body.metaTracking);

      const rawFeatures = Array.isArray(body.selected_features) ? body.selected_features : [];
      const selectedFeatureIds: string[] = [];
      const selectedFeatureLabels: string[] = [];
      let addonsTotal = 0;
      let hasOnQuoteAddon = false;
      for (const item of rawFeatures) {
        if (typeof item !== "string") continue;
        const key = item.trim();
        const meta = FEATURE_CATALOG[key];
        if (!meta || selectedFeatureIds.includes(key)) continue;
        selectedFeatureIds.push(key);
        selectedFeatureLabels.push(meta.label);
        if (meta.includedIn?.includes(packSlug)) continue;
        if (meta.priceDelta === null) {
          hasOnQuoteAddon = true;
        } else {
          addonsTotal += meta.priceDelta;
        }
      }

      const acceptedTerms = body.accepted_terms_ownership === true;
      const acceptedApdp = body.accepted_apdp === true;
      const signatureTypedName = clean(body.signature_typed_name, 140);
      const signatureDataUrl =
        typeof body.signature_data_url === "string" &&
        body.signature_data_url.startsWith("data:image/png;base64,") &&
        body.signature_data_url.length <= 260000
          ? body.signature_data_url
          : null;

      const idDocDeferred = body.id_doc_deferred === true;
      const rawDocType = clean(body.id_doc_type, 24);
      const idDocType = rawDocType === "CIP" || rawDocType === "CNI" || rawDocType === "Passeport" ? rawDocType : null;
      const idDocNumber = clean(body.id_doc_number, 64) || null;
      const idDocFrontPath = clean(body.id_doc_front_path, 260) || null;
      const idDocBackPath = clean(body.id_doc_back_path, 260) || null;

      if (fullName.length < 3) {
        return json({ error: "Indiquez votre nom et prénoms complets (tels que sur votre pièce)." }, 400, cors);
      }
      if (whatsappPhone.replace(/\D/g, "").length < 8) {
        return json({ error: "Indiquez un numéro WhatsApp valide." }, 400, cors);
      }
      if (projectBrief.length < 10) {
        return json({ error: "Décrivez brièvement votre activité et l’objectif du site (au moins 10 caractères)." }, 400, cors);
      }
      if (!acceptedTerms || !acceptedApdp) {
        return json({ error: "Vous devez cocher les deux cases d’acceptation (conditions et traitement APDP)." }, 400, cors);
      }
      if (signatureTypedName.length < 3) {
        return json({ error: "Confirmez votre signature avec votre nom complet." }, 400, cors);
      }

      // Sécurité anti-IDOR : le chemin du fichier uploadé doit impérativement appartenir à l'utilisateur connecté
      const expectedPrefix = `${user.id}/`;
      if (idDocFrontPath && !idDocFrontPath.startsWith(expectedPrefix)) {
        return json({ error: "Chemin de pièce d’identité non autorisé." }, 403, cors);
      }
      if (idDocBackPath && !idDocBackPath.startsWith(expectedPrefix)) {
        return json({ error: "Chemin de pièce verso non autorisé." }, 403, cors);
      }
      // Garantie APDP : uniquement des images filigranées (aucun PDF brut)
      if (isDisallowedKycPath(idDocFrontPath) || isDisallowedKycPath(idDocBackPath)) {
        return json(
          { error: "Seules les photos filigranées (JPG, PNG, WebP) sont autorisées pour la pièce d’identité." },
          400,
          cors,
        );
      }
      if (!idDocDeferred && (!idDocType || !idDocNumber || !idDocFrontPath)) {
        return json(
          { error: "Téléversez votre pièce d’identité (type, numéro et recto) ou choisissez l’option de dépôt ultérieur." },
          400,
          cors,
        );
      }

      const nowIso = new Date().toISOString();
      const clientIp = getClientIp(req);
      const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 260);
      const reference = generateReference();

      const computedTotal = pack.totalPrice + addonsTotal;
      const isCustomQuote = Boolean(pack.isCustomBase || hasOnQuoteAddon || customSiteType || selectedFeatureIds.length > 0);
      const pricingNote = isCustomQuote
        ? "Tarif estimatif selon fonctionnalités/spécificités — montant définitif confirmé par écrit avant le 1er versement."
        : "Tarif de base standard — susceptible d'ajustement uniquement en cas d'ajout de fonctionnalités hors périmètre.";

      const canonicalPayload = [
        reference,
        contractVersion,
        user.id,
        fullName,
        packSlug,
        customSiteType ?? "",
        selectedFeatureIds.join(","),
        paymentMode,
        String(computedTotal),
        nowIso,
        contractText,
      ].join("|");
      const contractHash = await sha256Hex(canonicalPayload);

      let upfrontAmount = pack.upfrontAmount;
      let monthlyAmount = pack.monthlyAmount;
      let installmentsCount = pack.installmentsCount;
      if (paymentMode === "cash") {
        upfrontAmount = computedTotal;
        monthlyAmount = 0;
        installmentsCount = 1;
      } else if (addonsTotal > 0) {
        upfrontAmount = Math.max(pack.upfrontAmount, Math.round((computedTotal * 0.4) / 5000) * 5000);
        monthlyAmount = Math.round((computedTotal - upfrontAmount) / 2);
        installmentsCount = 3;
      }
      const initialStatus = idDocDeferred || !idDocFrontPath ? "attente_piece" : "soumis_attente_paiement";

      const { data: inserted, error: insertErr } = await supabaseAdmin
        .from("acces_dossiers")
        .insert({
          reference,
          user_id: user.id,
          pack_slug: packSlug,
          pack_name: customSiteType ? `${pack.name} (${customSiteType})` : pack.name,
          custom_site_type: customSiteType,
          selected_features: selectedFeatureLabels,
          is_custom_quote: isCustomQuote,
          pricing_note: pricingNote,
          payment_mode: paymentMode,
          total_price: computedTotal,
          upfront_amount: upfrontAmount,
          monthly_amount: monthlyAmount,
          installments_count: installmentsCount,
          estimated_days: pack.estimatedDays,
          full_name: fullName,
          company_name: companyName,
          whatsapp_phone: whatsappPhone,
          email,
          city_neighborhood: cityNeighborhood,
          desired_domain: desiredDomain,
          project_brief: projectBrief,
          id_doc_type: idDocType,
          id_doc_number: idDocNumber,
          id_doc_front_path: idDocFrontPath,
          id_doc_back_path: idDocBackPath,
          id_doc_deferred: idDocDeferred,
          contract_version: contractVersion,
          contract_hash_sha256: contractHash,
          contract_accepted_at: nowIso,
          contract_accepted_ip: clientIp,
          contract_user_agent: userAgent,
          accepted_terms_ownership: true,
          accepted_apdp: true,
          signature_typed_name: signatureTypedName,
          signature_data_url: signatureDataUrl,
          status: initialStatus,
        })
        .select("*")
        .single();

      if (insertErr) {
        console.error("[acces-dossier] insert error:", insertErr);
        return json({ error: "Impossible d’enregistrer le dossier pour le moment." }, 500, cors);
      }

      // Envoi CAPI Lead dédupliqué (non bloquant)
      await sendMetaCapiWebEvent({
        eventName: "Lead",
        eventId: leadEventId || `LEAD-${reference}`,
        contentId: packSlug,
        contentName: `${inserted.pack_name} — ACCÈS 3 tranches`,
        contentCategory: "site_web",
        value: computedTotal,
        currency: "XOF",
        paymentMode,
        source: "acces_contrat_installment",
        orderId: reference,
        email,
        phone: whatsappPhone,
        fullName,
        fbp: metaCtx.fbp,
        fbc: metaCtx.fbc,
        sourceUrl: metaCtx.sourceUrl || "https://mideessi.com/acces/contrat?step=dossier",
        clientIp: metaCtx.clientIp || clientIp,
        userAgent: metaCtx.userAgent || userAgent,
      }).catch(() => {});

      return json({ dossier: inserted }, 201, cors);
    }

    if (action === "attach_kyc") {
      const dossierId = clean(body.dossier_id, 64);
      const rawDocType = clean(body.id_doc_type, 24);
      const idDocType = rawDocType === "CIP" || rawDocType === "CNI" || rawDocType === "Passeport" ? rawDocType : null;
      const idDocNumber = clean(body.id_doc_number, 64);
      const idDocFrontPath = clean(body.id_doc_front_path, 260);
      const idDocBackPath = clean(body.id_doc_back_path, 260) || null;

      if (!dossierId || !idDocType || !idDocNumber || !idDocFrontPath) {
        return json({ error: "Informations de pièce incomplètes." }, 400, cors);
      }
      if (!idDocFrontPath.startsWith(`${user.id}/`) || (idDocBackPath && !idDocBackPath.startsWith(`${user.id}/`))) {
        return json({ error: "Chemin de pièce non autorisé." }, 403, cors);
      }
      if (isDisallowedKycPath(idDocFrontPath) || isDisallowedKycPath(idDocBackPath)) {
        return json(
          { error: "Seules les photos filigranées (JPG, PNG, WebP) sont autorisées pour la pièce d’identité." },
          400,
          cors,
        );
      }

      const { data: updated, error: updErr } = await supabaseAdmin
        .from("acces_dossiers")
        .update({
          id_doc_type: idDocType,
          id_doc_number: idDocNumber,
          id_doc_front_path: idDocFrontPath,
          id_doc_back_path: idDocBackPath,
          id_doc_deferred: false,
          status: "soumis_attente_paiement",
          updated_at: new Date().toISOString(),
        })
        .eq("id", dossierId)
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (updErr || !updated) {
        return json({ error: "Dossier introuvable ou non autorisé." }, 404, cors);
      }
      return json({ dossier: updated }, 200, cors);
    }

    if (action === "list_mine") {
      const { data, error } = await supabaseAdmin
        .from("acces_dossiers")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) return json({ error: "Erreur lecture dossiers." }, 500, cors);
      return json({ dossiers: data ?? [] }, 200, cors);
    }

    // ── Actions réservées Admin MIDEESSI ────────────────────────────────
    if (action.startsWith("admin_")) {
      const adminOk = await isActiveAdmin(supabaseAdmin, user.id);
      if (!adminOk) {
        return json({ error: "Accès réservé aux administrateurs MIDEESSI." }, 403, cors);
      }

      if (action === "admin_list") {
        const { data, error } = await supabaseAdmin
          .from("acces_dossiers")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);
        if (error) return json({ error: "Erreur chargement dossiers." }, 500, cors);
        return json({ dossiers: data ?? [] }, 200, cors);
      }

      if (action === "admin_sign_kyc") {
        const dossierId = clean(body.dossier_id, 64);
        const { data: row } = await supabaseAdmin
          .from("acces_dossiers")
          .select("id, reference, id_doc_front_path, id_doc_back_path")
          .eq("id", dossierId)
          .maybeSingle();

        if (!row) return json({ error: "Dossier introuvable." }, 404, cors);

        let frontUrl: string | null = null;
        let backUrl: string | null = null;
        const signedSides: string[] = [];

        if (row.id_doc_front_path) {
          const res = await supabaseAdmin.storage
            .from("acces-kyc-documents")
            .createSignedUrl(row.id_doc_front_path, 60);
          frontUrl = res.data?.signedUrl ?? null;
          if (frontUrl) signedSides.push("front");
        }
        if (row.id_doc_back_path) {
          const res = await supabaseAdmin.storage
            .from("acces-kyc-documents")
            .createSignedUrl(row.id_doc_back_path, 60);
          backUrl = res.data?.signedUrl ?? null;
          if (backUrl) signedSides.push("back");
        }

        // Journalisation obligatoire APDP de chaque consultation admin
        await recordKycAuditLog(supabaseAdmin, {
          dossierId: row.id,
          dossierReference: row.reference,
          adminUserId: user.id,
          action: "admin_sign_kyc",
          signedSides,
          expiresInSeconds: 60,
          actorIp: getClientIp(req),
          actorUserAgent: (req.headers.get("user-agent") ?? "").slice(0, 260),
        });

        return json({ frontUrl, backUrl, expiresInSeconds: 60 }, 200, cors);
      }

      if (action === "admin_update_status") {
        const dossierId = clean(body.dossier_id, 64);
        const nextStatus = clean(body.status, 40);
        const paidInstallments = typeof body.paid_installments === "number" ? Math.max(0, Math.floor(body.paid_installments)) : undefined;
        const adminNotes = typeof body.admin_notes === "string" ? clean(body.admin_notes, 1000) : undefined;

        const patch: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (nextStatus) patch.status = nextStatus;
        if (paidInstallments !== undefined) patch.paid_installments = paidInstallments;
        if (adminNotes !== undefined) patch.admin_notes = adminNotes;
        if (nextStatus === "solde_complet") {
          const purgeDate = new Date();
          purgeDate.setMonth(purgeDate.getMonth() + 6);
          patch.kyc_purge_due_at = purgeDate.toISOString();
        } else if (nextStatus === "annule") {
          patch.kyc_purge_due_at = new Date().toISOString();
        }

        const { data: updated, error } = await supabaseAdmin
          .from("acces_dossiers")
          .update(patch)
          .eq("id", dossierId)
          .select("*")
          .single();

        if (error) return json({ error: "Mise à jour impossible." }, 400, cors);
        return json({ dossier: updated }, 200, cors);
      }

      if (action === "admin_purge_kyc") {
        const dossierId = clean(body.dossier_id, 64);
        const { data: row } = await supabaseAdmin
          .from("acces_dossiers")
          .select("id, reference, id_doc_front_path, id_doc_back_path, kyc_purge_due_at")
          .eq("id", dossierId)
          .maybeSingle();

        if (!row) return json({ error: "Dossier introuvable." }, 404, cors);

        const toRemove = [row.id_doc_front_path, row.id_doc_back_path].filter(Boolean) as string[];
        if (toRemove.length > 0) {
          await supabaseAdmin.storage.from("acces-kyc-documents").remove(toRemove);
        }

        const nowIso = new Date().toISOString();
        const { data: updated, error } = await supabaseAdmin
          .from("acces_dossiers")
          .update({
            id_doc_front_path: null,
            id_doc_back_path: null,
            kyc_purged_at: nowIso,
            updated_at: nowIso,
          })
          .eq("id", dossierId)
          .select("*")
          .single();

        if (error) return json({ error: "Erreur lors de la purge APDP." }, 500, cors);

        await recordKycAuditLog(supabaseAdmin, {
          dossierId: row.id,
          dossierReference: row.reference,
          adminUserId: user.id,
          action: "admin_purge_kyc",
          actorIp: getClientIp(req),
          actorUserAgent: (req.headers.get("user-agent") ?? "").slice(0, 260),
          metadata: {
            removed_paths_count: toRemove.length,
            kyc_purge_due_at: row.kyc_purge_due_at,
          },
        });

        return json({ dossier: updated }, 200, cors);
      }

      if (action === "admin_purge_due_kyc") {
        const requestedLimit = typeof body.limit === "number" ? body.limit : 100;
        const result = await executeDueKycPurgeBatch(supabaseAdmin, {
          action: "admin_purge_kyc",
          adminUserId: user.id,
          actorIp: getClientIp(req),
          actorUserAgent: (req.headers.get("user-agent") ?? "").slice(0, 260),
          limit: requestedLimit,
        });
        return json({ ok: true, ...result }, 200, cors);
      }
    }

    return json({ error: "Action inconnue." }, 400, cors);
  } catch (err) {
    console.error("[acces-dossier] unexpected error:", err);
    return json({ error: "Erreur interne serveur." }, 500, cors);
  }
});
