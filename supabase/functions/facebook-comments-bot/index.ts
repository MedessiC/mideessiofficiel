// Edge Function officielle MIDEESSI — Automatisation des commentaires Facebook (Page + Pubs)
// - Webhook temps réel Meta Graph API (champ `feed` / commentaires)
// - Réponse publique personnalisée IA (Gemini + base MIDEESSI) + Réponse privée Messenger (Private Reply)
// - Garde-fous stricts : anti-boucle, déduplication comment_id, blocage des commentaires négatifs/spam
//   en file d'attente humaine, zéro mention interdite (« sans frais » / « 0 intérêt »)
// - Pilotage Admin sécurisé (ON/OFF, consignes dynamiques, scan manuel des commentaires récents, réponse manuelle)

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { DEFAULT_MIDEESSI_KNOWLEDGE } from "../_shared/whatsappKnowledge.ts";

const GRAPH_VERSION = (Deno.env.get("WHATSAPP_GRAPH_VERSION") ?? "v22.0").trim();
const DEFAULT_PAGE_ID = "760653047112760";
const WEBHOOK_URL = "https://beaqfyatkondgbmwnvvx.supabase.co/functions/v1/facebook-comments-bot";

const ALLOWED_ORIGINS = new Set([
  "https://mideessi.com",
  "https://www.mideessi.com",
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
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
}

function jsonResponse(body: Record<string, unknown>, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
  });
}

function clean(value: unknown, maxLen = 600): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

async function verifyMetaSignature(rawBody: string, sigHeader: string, appSecret: string): Promise<boolean> {
  if (!appSecret) return false;
  if (!sigHeader.startsWith("sha256=")) return false;
  const provided = sigHeader.slice(7).trim().toLowerCase();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(rawBody));
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return timingSafeEqualStr(expected, provided);
}

interface BotSettings {
  id: string;
  enabled: boolean;
  public_reply_enabled: boolean;
  private_reply_enabled: boolean;
  page_id: string;
  page_name: string;
  custom_instructions: string;
  updated_at: string;
}

type Classification = "prospect" | "question" | "praise" | "negative" | "spam" | "self" | "ignored";

interface AiCommentDecision {
  classification: Classification;
  should_reply_public: boolean;
  public_reply: string;
  should_reply_private: boolean;
  private_reply: string;
  reason: string;
}

const VALID_CLASSES = new Set<Classification>([
  "prospect",
  "question",
  "praise",
  "negative",
  "spam",
  "self",
  "ignored",
]);

function sanitizeMideessiCopy(text: string): string {
  return text
    .replace(/sans\s+frais/gi, "en paiement fractionné")
    .replace(/0\s*(FCFA\s*)?d['’]intérêt/gi, "encadré par contrat")
    .replace(/0\s*intérêt/gi, "encadré par contrat")
    .trim();
}

function parseAiDecision(rawText: string): AiCommentDecision | null {
  try {
    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/i, "")
      .trim();
    const obj = JSON.parse(cleaned) as Record<string, unknown>;
    const cls = typeof obj.classification === "string" && VALID_CLASSES.has(obj.classification as Classification)
      ? (obj.classification as Classification)
      : "ignored";
    return {
      classification: cls,
      should_reply_public: obj.should_reply_public === true,
      public_reply: sanitizeMideessiCopy(clean(obj.public_reply, 650)),
      should_reply_private: obj.should_reply_private === true,
      private_reply: sanitizeMideessiCopy(clean(obj.private_reply, 650)),
      reason: clean(obj.reason, 220),
    };
  } catch {
    return null;
  }
}

async function classifyAndDraftReply(
  geminiKey: string,
  settings: BotSettings,
  authorName: string,
  commentText: string,
  postCaption: string,
): Promise<AiCommentDecision | null> {
  const firstName = authorName.split(/\s+/)[0] || "";
  const extraBlock = settings.custom_instructions.trim()
    ? `\n\n=== CONSIGNES SUPPLÉMENTAIRES ADMIN ===\n${settings.custom_instructions.trim()}`
    : "";

  const systemPrompt = `Tu es le gestionnaire communautaire & commercial officiel de la Page Facebook Mideessi (MIDEESSI TECH S.A.R.L., Cotonou, Bénin).
Tu analyses un commentaire laissé sur une publication ou une publicité Facebook de Mideessi, puis tu décides s'il faut y répondre automatiquement.

${DEFAULT_MIDEESSI_KNOWLEDGE}${extraBlock}

=== RÈGLES STRICTES ===
1. NE DIS JAMAIS « sans frais », « 0 intérêt » ni « 0 FCFA d'intérêt ».
2. Classe le commentaire dans UNE seule catégorie :
   - "prospect" : demande de prix, d'infos, d'achat, "intéressé", "comment faire", "numéro", "je veux un site", etc.
   - "question" : question légitime sur les services, délais, formations MICODE, ESSOR ou MIDEESSI.
   - "praise" : compliment, félicitation, encouragement sincère (ex. "Bravo", "Super travail").
   - "negative" : plainte, critique, accusation, mécontentement, problème client, commentaire sarcastique ou conflictuel -> NE JAMAIS répondre automatiquement (should_reply_public=false, should_reply_private=false) pour laisser un humain gérer.
   - "spam" : pub concurrente, arnaque, lien douteux, hors-sujet promotionnel -> NE PAS répondre (should_reply_public=false, should_reply_private=false).
   - "ignored" : simple emoji isolé sans question, simple mention d'un ami, ou texte incompréhensible -> NE PAS répondre automatiquement.
3. Si classification vaut "prospect" ou "question" :
   - public_reply : 2 à 4 phrases courtes, chaleureuses, professionnelles en français. Si un prénom réel est connu (${firstName ? `prénom : "${firstName}"` : "aucun prénom disponible — salue simplement par « Bonjour » sans jamais écrire « Utilisateur Facebook »"}), utilise-le naturellement, réponds directement à la question (Site vitrine dès 125 000 FCFA, E-Commerce dès 150 000 FCFA, projets sur mesure sur devis ; paiement comptant ou échelonné en 3 tranches dès 50 000 FCFA avec l'Offre MIDEESSI ACCÈS) et donne le lien https://mideessi.com/acces et/ou WhatsApp +229 90 11 84 43. Maximum 450 caractères, 0 à 1 emoji.
   - private_reply : court message privé Messenger chaleureux (2 à 3 phrases) pour poursuivre directement la discussion et demander son type de projet ou lui donner le lien https://mideessi.com/acces/contrat. Maximum 380 caractères.
4. Si classification vaut "praise" :
   - should_reply_public=true avec un court remerciement chaleureux (1 à 2 phrases), should_reply_private=false.
5. Si classification vaut "negative", "spam" ou "ignored" :
   - should_reply_public=false, should_reply_private=false.

=== FORMAT DE SORTIE (JSON UNIQUEMENT) ===
{
  "classification": "prospect",
  "should_reply_public": true,
  "public_reply": "texte exact de la réponse publique",
  "should_reply_private": true,
  "private_reply": "texte exact du message privé Messenger",
  "reason": "courte justification en français"
}`;

  const userMessage = `Auteur du commentaire : ${authorName || "(Non communiqué par Meta — saluer simplement par Bonjour)"}
Publication commentée : ${postCaption || "(Publication / Publicité MIDEESSI)"}
Commentaire reçu : "${commentText}"`;

  const configuredModel = (Deno.env.get("GEMINI_MODEL") ?? "").trim();
  const models = Array.from(
    new Set(
      [
        configuredModel,
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
        "gemini-2.5-flash",
      ].filter(Boolean),
    ),
  );

  for (const model of models) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey,
          },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userMessage }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 520,
              responseMimeType: "application/json",
            },
          }),
        },
      );
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      if (!resp.ok) continue;
      const cands = data.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
      const text = cands?.[0]?.content?.parts?.[0]?.text ?? "";
      const parsed = parseAiDecision(text);
      if (parsed) return parsed;
    } catch {
      // try next model
    }
  }
  return null;
}

async function fetchPostCaption(postId: string, pageToken: string): Promise<string> {
  if (!postId || !pageToken) return "";
  try {
    const resp = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(postId)}?fields=message,story&access_token=${encodeURIComponent(pageToken)}`,
      { signal: AbortSignal.timeout(6000) },
    );
    if (!resp.ok) return "";
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    return clean(data.message ?? data.story ?? "", 400);
  } catch {
    return "";
  }
}

async function postPublicReply(
  commentId: string,
  message: string,
  pageToken: string,
): Promise<{ ok: boolean; replyId?: string; error?: string }> {
  const resp = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(commentId)}/comments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, access_token: pageToken }),
      signal: AbortSignal.timeout(12000),
    },
  );
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    const errObj = data.error as { message?: string } | undefined;
    return { ok: false, error: errObj?.message || `HTTP ${resp.status}` };
  }
  return { ok: true, replyId: clean(data.id, 120) || undefined };
}

async function sendPrivateReply(
  pageId: string,
  commentId: string,
  text: string,
  pageToken: string,
): Promise<{ ok: boolean; error?: string }> {
  const resp = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pageId)}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { comment_id: commentId },
        message: { text },
        access_token: pageToken,
      }),
      signal: AbortSignal.timeout(12000),
    },
  );
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    const errObj = data.error as { message?: string } | undefined;
    return { ok: false, error: errObj?.message || `HTTP ${resp.status}` };
  }
  return { ok: true };
}

async function getSettings(supabaseAdmin: SupabaseClient): Promise<BotSettings> {
  const { data } = await supabaseAdmin
    .from("facebook_bot_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();
  if (data) return data as BotSettings;
  return {
    id: "default",
    enabled: true,
    public_reply_enabled: true,
    private_reply_enabled: true,
    page_id: DEFAULT_PAGE_ID,
    page_name: "Mideessi",
    custom_instructions: "",
    updated_at: new Date().toISOString(),
  };
}

async function isActiveAdmin(supabaseAdmin: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("role, is_active, is_banned")
    .eq("id", userId)
    .maybeSingle();
  return Boolean(data && data.role === "admin" && data.is_active && !data.is_banned);
}

interface IncomingComment {
  commentId: string;
  postId: string;
  parentId: string;
  authorId: string;
  authorName: string;
  commentText: string;
  postCaption?: string;
  rawPayload?: Record<string, unknown>;
}

async function processIncomingComment(
  supabaseAdmin: SupabaseClient,
  settings: BotSettings,
  pageToken: string,
  geminiKey: string,
  item: IncomingComment,
  dryRun = false,
): Promise<{ action: string; status: string; commentId: string }> {
  if (!item.commentId || !item.commentText.trim()) {
    return { action: "skip_empty", status: "ignored", commentId: item.commentId };
  }

  // Anti-boucle : ignorer les commentaires de la Page Mideessi elle-même
  if (item.authorId && item.authorId === settings.page_id) {
    return { action: "skip_self", status: "ignored", commentId: item.commentId };
  }

  // Déduplication stricte
  const { data: existing } = await supabaseAdmin
    .from("facebook_comment_replies")
    .select("comment_id, status")
    .eq("comment_id", item.commentId)
    .maybeSingle();
  if (existing) {
    return { action: "already_processed", status: String(existing.status), commentId: item.commentId };
  }

  const caption = item.postCaption || (await fetchPostCaption(item.postId, pageToken));

  let decision: AiCommentDecision | null = null;
  if (geminiKey) {
    decision = await classifyAndDraftReply(
      geminiKey,
      settings,
      item.authorName,
      item.commentText,
      caption,
    );
  }

  if (!decision) {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      comment_id: item.commentId,
      post_id: item.postId || null,
      parent_id: item.parentId || null,
      author_id: item.authorId || null,
      author_name: item.authorName || null,
      comment_text: item.commentText,
      post_caption: caption || null,
      classification: "question",
      status: "needs_review",
      reason: "IA indisponible : mis en attente humaine.",
      raw_payload: item.rawPayload ?? null,
    });
    return { action: "queued_no_ai", status: "needs_review", commentId: item.commentId };
  }

  // Commentaires négatifs -> toujours en révision humaine (zéro réponse auto publique)
  if (decision.classification === "negative") {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      comment_id: item.commentId,
      post_id: item.postId || null,
      parent_id: item.parentId || null,
      author_id: item.authorId || null,
      author_name: item.authorName || null,
      comment_text: item.commentText,
      post_caption: caption || null,
      classification: "negative",
      status: "needs_review",
      reason: decision.reason || "Commentaire sensible nécessitant une réponse humaine.",
      raw_payload: item.rawPayload ?? null,
    });
    return { action: "flagged_negative", status: "needs_review", commentId: item.commentId };
  }

  if (decision.classification === "spam" || decision.classification === "ignored" || !decision.should_reply_public) {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      comment_id: item.commentId,
      post_id: item.postId || null,
      parent_id: item.parentId || null,
      author_id: item.authorId || null,
      author_name: item.authorName || null,
      comment_text: item.commentText,
      post_caption: caption || null,
      classification: decision.classification,
      status: "ignored",
      reason: decision.reason || "Aucune réponse automatique nécessaire.",
      raw_payload: item.rawPayload ?? null,
    });
    return { action: "ignored", status: "ignored", commentId: item.commentId };
  }

  // Si bot désactivé globalement ou en mode dry_run -> enregistrer comme brouillon en attente
  if (!settings.enabled || dryRun || !pageToken) {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      comment_id: item.commentId,
      post_id: item.postId || null,
      parent_id: item.parentId || null,
      author_id: item.authorId || null,
      author_name: item.authorName || null,
      comment_text: item.commentText,
      post_caption: caption || null,
      classification: decision.classification,
      status: "needs_review",
      reason: !pageToken
        ? "Jeton Page Meta (FB_PAGE_ACCESS_TOKEN) non configuré."
        : !settings.enabled
        ? "Bot actuellement en pause (brouillon prêt)."
        : "Aperçu manuel (brouillon prêt).",
      public_reply_text: decision.public_reply || null,
      private_reply_text: decision.private_reply || null,
      raw_payload: item.rawPayload ?? null,
    });
    return { action: "drafted", status: "needs_review", commentId: item.commentId };
  }

  let publicReplyId: string | undefined;
  let privateSent = false;
  const errors: string[] = [];

  if (settings.public_reply_enabled && decision.public_reply) {
    const pub = await postPublicReply(item.commentId, decision.public_reply, pageToken);
    if (pub.ok) publicReplyId = pub.replyId;
    else errors.push(`Public: ${pub.error}`);
  }

  if (
    settings.private_reply_enabled &&
    decision.should_reply_private &&
    decision.private_reply &&
    (decision.classification === "prospect" || decision.classification === "question")
  ) {
    const priv = await sendPrivateReply(settings.page_id, item.commentId, decision.private_reply, pageToken);
    if (priv.ok) privateSent = true;
    else errors.push(`DM: ${priv.error}`);
  }

  const finalStatus = publicReplyId || privateSent ? "replied" : "error";
  await supabaseAdmin.from("facebook_comment_replies").insert({
    comment_id: item.commentId,
    post_id: item.postId || null,
    parent_id: item.parentId || null,
    author_id: item.authorId || null,
    author_name: item.authorName || null,
    comment_text: item.commentText,
    post_caption: caption || null,
    classification: decision.classification,
    status: finalStatus,
    reason: decision.reason || null,
    public_reply_text: decision.public_reply || null,
    public_reply_id: publicReplyId ?? null,
    private_reply_text: decision.private_reply || null,
    private_reply_sent: privateSent,
    error_message: errors.length > 0 ? errors.join(" | ") : null,
    raw_payload: item.rawPayload ?? null,
  });

  return { action: finalStatus, status: finalStatus, commentId: item.commentId };
}

async function scanRecentPageComments(
  supabaseAdmin: SupabaseClient,
  settings: BotSettings,
  pageToken: string,
  geminiKey: string,
  options: { dryRun: boolean; maxAgeHours: number },
): Promise<{ ok: true; scanned_posts: number; processed: Array<{ action: string; status: string; commentId: string }> } | { ok: false; error: string }> {
  const sources: Array<{ edge: string; fields: string; captionField: string }> = [
    {
      edge: "published_posts",
      fields: "id,message,story,comments.limit(20){id,message,from,created_time,comments.limit(5){id,from}}",
      captionField: "message",
    },
    {
      edge: "video_reels",
      fields: "id,description,comments.limit(20){id,message,from,created_time,comments.limit(5){id,from}}",
      captionField: "description",
    },
  ];

  const seenComments = new Set<string>();
  const cutoffMs = Date.now() - options.maxAgeHours * 3600 * 1000;
  let scannedPosts = 0;
  let lastError = "";
  const results: Array<{ action: string; status: string; commentId: string }> = [];

  for (const src of sources) {
    const graphUrl = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(settings.page_id)}/${src.edge}?fields=${encodeURIComponent(src.fields)}&limit=10&access_token=${encodeURIComponent(pageToken)}`;
    const resp = await fetch(graphUrl, { signal: AbortSignal.timeout(15000) });
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (!resp.ok) {
      const errObj = data.error as { message?: string } | undefined;
      lastError = errObj?.message || `HTTP ${resp.status}`;
      continue;
    }

    const posts = (data.data as Array<Record<string, unknown>> | undefined) ?? [];
    scannedPosts += posts.length;

    for (const post of posts) {
      const postId = clean(post.id, 120);
      const postCaption = clean(post[src.captionField] ?? post.story ?? "", 400);
      const commentsWrap = post.comments as { data?: Array<Record<string, unknown>> } | undefined;
      const comments = commentsWrap?.data ?? [];

      for (const c of comments) {
        const cid = clean(c.id, 120);
        if (!cid || seenComments.has(cid)) continue;
        seenComments.add(cid);

        // Ignorer les anciens commentaires au-delà de la fenêtre temporelle
        const createdRaw = typeof c.created_time === "string" ? Date.parse(c.created_time) : NaN;
        if (!Number.isNaN(createdRaw) && createdRaw < cutoffMs) continue;

        const text = clean(c.message, 1000);
        const from = c.from as { id?: string; name?: string } | undefined;
        const authorId = clean(from?.id, 64);
        const authorName = clean(from?.name, 120);

        // Sauter si déjà répondu par la Page Mideessi sur Facebook
        const subWrap = c.comments as { data?: Array<{ from?: { id?: string } }> } | undefined;
        const alreadyAnsweredByPage = (subWrap?.data ?? []).some((sub) => sub.from?.id === settings.page_id);
        if (alreadyAnsweredByPage) continue;

        const res = await processIncomingComment(
          supabaseAdmin,
          settings,
          pageToken,
          geminiKey,
          {
            commentId: cid,
            postId,
            parentId: postId,
            authorId,
            authorName,
            commentText: text,
            postCaption,
            rawPayload: c,
          },
          options.dryRun,
        );
        results.push(res);
      }
    }
  }

  if (scannedPosts === 0 && lastError) {
    return { ok: false, error: `Graph API : ${lastError}` };
  }
  return { ok: true, scanned_posts: scannedPosts, processed: results };
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  // 1. Vérification Webhook Meta (GET)
  if (req.method === "GET") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token") ?? "";
    const challenge = url.searchParams.get("hub.challenge") ?? "";
    const expected = (Deno.env.get("FB_VERIFY_TOKEN") ?? Deno.env.get("WHATSAPP_VERIFY_TOKEN") ?? "").trim();

    if (mode === "subscribe" && expected && timingSafeEqualStr(token, expected)) {
      return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Méthode non autorisée." }, 405, cors);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Configuration Supabase manquante." }, 503, cors);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const rawBody = await req.text();
  let body: Record<string, unknown> = {};
  try {
    body = (JSON.parse(rawBody) ?? {}) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Corps JSON invalide." }, 400, cors);
  }

  const pageToken = (Deno.env.get("FB_PAGE_ACCESS_TOKEN") ?? "").trim();
  const geminiKey = (Deno.env.get("GEMINI_API_KEY") ?? "").trim();
  const appSecret = (Deno.env.get("META_APP_SECRET") ?? "").trim();
  const cronSecret = (Deno.env.get("FB_CRON_SECRET") ?? "").trim();

  // 1b. Relève automatique planifiée (pg_cron toutes les 3 min, authentifiée par secret interne)
  if (body.action === "cron_sync_recent") {
    const provided = (req.headers.get("x-mideessi-cron-secret") ?? "").trim();
    if (!cronSecret || !provided || !timingSafeEqualStr(provided, cronSecret)) {
      return jsonResponse({ error: "Accès cron non autorisé." }, 401, cors);
    }
    const settings = await getSettings(supabaseAdmin);
    if (!settings.enabled) {
      return jsonResponse({ skipped: true, reason: "bot_disabled" }, 200, cors);
    }
    if (!pageToken) {
      return jsonResponse({ skipped: true, reason: "missing_page_token" }, 200, cors);
    }
    const maxAgeHours = typeof body.max_age_hours === "number" && body.max_age_hours > 0
      ? Math.min(body.max_age_hours, 168)
      : 72;
    const scan = await scanRecentPageComments(supabaseAdmin, settings, pageToken, geminiKey, {
      dryRun: body.dry_run === true,
      maxAgeHours,
    });
    if (!scan.ok) {
      return jsonResponse({ error: scan.error }, 502, cors);
    }
    return jsonResponse({ scanned_posts: scan.scanned_posts, processed: scan.processed }, 200, cors);
  }

  // 2. Actions Admin sécurisées (Bearer JWT + profiles.role = 'admin')
  if (typeof body.action === "string" && body.action.startsWith("admin_")) {
    const authHeader = req.headers.get("authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!jwt) {
      return jsonResponse({ error: "Authentification administrateur requise." }, 401, cors);
    }
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !userData?.user || !(await isActiveAdmin(supabaseAdmin, userData.user.id))) {
      return jsonResponse({ error: "Accès réservé aux administrateurs MIDEESSI." }, 403, cors);
    }

    const action = body.action;
    const settings = await getSettings(supabaseAdmin);

    if (action === "admin_get_state") {
      const { data: replies } = await supabaseAdmin
        .from("facebook_comment_replies")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60);

      const list = replies ?? [];
      return jsonResponse(
        {
          settings,
          replies: list,
          readiness: {
            has_page_token: Boolean(pageToken),
            has_gemini_key: Boolean(geminiKey),
            has_app_secret: Boolean(appSecret),
            webhook_url: WEBHOOK_URL,
          },
          stats: {
            total: list.length,
            replied: list.filter((r) => r.status === "replied" || r.status === "manual_replied").length,
            needs_review: list.filter((r) => r.status === "needs_review").length,
            private_sent: list.filter((r) => r.private_reply_sent).length,
          },
        },
        200,
        cors,
      );
    }

    if (action === "admin_update_settings") {
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.enabled === "boolean") updates.enabled = body.enabled;
      if (typeof body.public_reply_enabled === "boolean") updates.public_reply_enabled = body.public_reply_enabled;
      if (typeof body.private_reply_enabled === "boolean") updates.private_reply_enabled = body.private_reply_enabled;
      if (typeof body.custom_instructions === "string") updates.custom_instructions = body.custom_instructions.slice(0, 2000);
      if (typeof body.page_id === "string" && body.page_id.trim()) updates.page_id = body.page_id.trim().slice(0, 64);

      const { data: updated, error: updErr } = await supabaseAdmin
        .from("facebook_bot_settings")
        .update(updates)
        .eq("id", "default")
        .select("*")
        .single();
      if (updErr) return jsonResponse({ error: "Mise à jour impossible." }, 500, cors);
      return jsonResponse({ settings: updated }, 200, cors);
    }

    if (action === "admin_manual_reply") {
      const commentId = clean(body.comment_id, 120);
      const replyText = sanitizeMideessiCopy(clean(body.reply_text, 650));
      const sendDm = body.send_private === true;
      const dmText = sanitizeMideessiCopy(clean(body.private_text || replyText, 650));
      if (!commentId || replyText.length < 2) {
        return jsonResponse({ error: "Commentaire ou texte de réponse manquant." }, 400, cors);
      }
      if (!pageToken) {
        return jsonResponse({ error: "Jeton Page Meta (FB_PAGE_ACCESS_TOKEN) manquant dans Supabase." }, 503, cors);
      }

      const pub = await postPublicReply(commentId, replyText, pageToken);
      if (!pub.ok) {
        return jsonResponse({ error: `Échec publication Facebook : ${pub.error}` }, 502, cors);
      }
      let privSent = false;
      if (sendDm && dmText) {
        const priv = await sendPrivateReply(settings.page_id, commentId, dmText, pageToken);
        privSent = priv.ok;
      }

      const { data: updated } = await supabaseAdmin
        .from("facebook_comment_replies")
        .update({
          status: "manual_replied",
          public_reply_text: replyText,
          public_reply_id: pub.replyId ?? null,
          private_reply_text: sendDm ? dmText : null,
          private_reply_sent: privSent,
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq("comment_id", commentId)
        .select("*")
        .single();

      return jsonResponse({ reply: updated }, 200, cors);
    }

    if (action === "admin_ignore_comment") {
      const commentId = clean(body.comment_id, 120);
      if (!commentId) return jsonResponse({ error: "comment_id manquant." }, 400, cors);
      const { data: updated } = await supabaseAdmin
        .from("facebook_comment_replies")
        .update({ status: "ignored", updated_at: new Date().toISOString() })
        .eq("comment_id", commentId)
        .select("*")
        .single();
      return jsonResponse({ reply: updated }, 200, cors);
    }

    if (action === "admin_sync_recent") {
      if (!pageToken) {
        return jsonResponse({ error: "Configurez d’abord le jeton Page Meta (FB_PAGE_ACCESS_TOKEN)." }, 400, cors);
      }
      const dryRun = body.dry_run === true;
      const maxAgeHours = typeof body.max_age_hours === "number" && body.max_age_hours > 0
        ? Math.min(body.max_age_hours, 720)
        : 168;
      const scan = await scanRecentPageComments(supabaseAdmin, settings, pageToken, geminiKey, {
        dryRun,
        maxAgeHours,
      });
      if (!scan.ok) {
        return jsonResponse({ error: scan.error }, 502, cors);
      }
      return jsonResponse({ scanned_posts: scan.scanned_posts, processed: scan.processed }, 200, cors);
    }

    return jsonResponse({ error: "Action administrateur inconnue." }, 400, cors);
  }

  // 3. Webhook temps réel Meta (POST object === 'page')
  const sigHeader = req.headers.get("x-hub-signature-256") ?? "";
  if (!appSecret || !(await verifyMetaSignature(rawBody, sigHeader, appSecret))) {
    return jsonResponse({ error: "Signature Meta invalide." }, 403, cors);
  }

  if (body.object !== "page") {
    return jsonResponse({ received: true, ignored: true }, 200, cors);
  }

  const settings = await getSettings(supabaseAdmin);
  const entries = (body.entry as Array<Record<string, unknown>> | undefined) ?? [];
  const summary: Array<{ action: string; status: string; commentId: string }> = [];

  for (const entry of entries) {
    const changes = (entry.changes as Array<Record<string, unknown>> | undefined) ?? [];
    for (const change of changes) {
      if (change.field !== "feed") continue;
      const val = (change.value ?? {}) as Record<string, unknown>;
      if (val.item !== "comment" || val.verb !== "add") continue;

      const commentId = clean(val.comment_id, 120);
      const postId = clean(val.post_id, 120);
      const parentId = clean(val.parent_id, 120);
      const from = (val.from ?? {}) as { id?: string; name?: string };
      const authorId = clean(from.id, 64);
      const authorName = clean(from.name, 120);
      const commentText = clean(val.message, 1000);

      const res = await processIncomingComment(supabaseAdmin, settings, pageToken, geminiKey, {
        commentId,
        postId,
        parentId,
        authorId,
        authorName,
        commentText,
        rawPayload: val,
      });
      summary.push(res);
    }
  }

  return jsonResponse({ received: true, processed: summary }, 200, cors);
});
