// Edge Function officielle MIDEESSI — Automatisation des commentaires Facebook & Instagram (Page + Pubs + Reels)
// - Webhook temps réel Meta Graph API (Page `feed` + Instagram `comments`)
// - Relève planifiée toutes les 3 min (pg_cron) sur Facebook (`published_posts`, `video_reels`) et Instagram (`/{ig_id}/media`)
// - Réponse publique personnalisée IA (Gemini + base MIDEESSI) + Réponse privée Messenger / DM Instagram (Private Reply)
// - Garde-fous stricts : anti-boucle, déduplication comment_id, blocage des commentaires négatifs/spam
//   en file d'attente humaine, zéro mention interdite (« sans frais » / « 0 intérêt » / « crédit » / « prêt »)
// - Pilotage Admin sécurisé (ON/OFF global & Instagram, consignes dynamiques, scan manuel, réponse manuelle)

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { DEFAULT_MIDEESSI_KNOWLEDGE } from "../_shared/whatsappKnowledge.ts";

const GRAPH_VERSION = (Deno.env.get("WHATSAPP_GRAPH_VERSION") ?? "v22.0").trim();
const DEFAULT_PAGE_ID = "760653047112760";
const DEFAULT_IG_ACCOUNT_ID = (Deno.env.get("IG_BUSINESS_ACCOUNT_ID") ?? "17841480214394399").trim();
const DEFAULT_IG_USERNAME = (Deno.env.get("IG_USERNAME") ?? "mideessiofficiel_").trim();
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

type Platform = "facebook" | "instagram";

interface BotSettings {
  id: string;
  enabled: boolean;
  instagram_enabled: boolean;
  public_reply_enabled: boolean;
  private_reply_enabled: boolean;
  page_id: string;
  page_name: string;
  ig_account_id: string;
  ig_username: string;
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
    .replace(/crédit\s+gratuit/gi, "paiement fractionné en 3 tranches")
    .replace(/prêt\s+gratuit/gi, "paiement fractionné en 3 tranches")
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
  platform: Platform,
  authorName: string,
  commentText: string,
  postCaption: string,
): Promise<AiCommentDecision | null> {
  const isInstagram = platform === "instagram";
  const firstName = isInstagram
    ? (authorName ? `@${authorName.replace(/^@/, "")}` : "")
    : (authorName.split(/\s+/)[0] || "");
  const channelLabel = isInstagram
    ? `du compte Instagram officiel @${settings.ig_username}`
    : `de la Page Facebook officielle ${settings.page_name}`;
  const dmChannel = isInstagram ? "DM Instagram" : "message privé Messenger";
  const linkHint = isInstagram
    ? "indique le lien en bio (mideessi.com/acces) et/ou WhatsApp direct https://wa.me/2290190118443 (+229 01 90 11 84 43)"
    : "donne le lien direct WhatsApp https://wa.me/2290190118443 (+229 01 90 11 84 43) et/ou https://mideessi.com/acces";

  const extraBlock = settings.custom_instructions.trim()
    ? `\n\n=== CONSIGNES SUPPLÉMENTAIRES ADMIN ===\n${settings.custom_instructions.trim()}`
    : "";

  const systemPrompt = `Tu es le gestionnaire communautaire & commercial officiel ${channelLabel} (MIDEESSI TECH S.A.R.L., Cotonou, Bénin).
Tu analyses un commentaire laissé sur une publication, un Reel ou une publicité ${isInstagram ? "Instagram" : "Facebook"} de MIDEESSI, puis tu décides s'il faut y répondre automatiquement.

${DEFAULT_MIDEESSI_KNOWLEDGE}${extraBlock}

=== RÈGLES STRICTES ===
1. NE DIS JAMAIS « sans frais », « 0 intérêt », « 0 FCFA d'intérêt », « crédit » ni « prêt » pour parler de MIDEESSI ACCÈS (dis toujours « paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS »).
2. Classe le commentaire dans UNE seule catégorie :
   - "prospect" : demande de prix, d'infos, d'achat, "intéressé", "comment faire", "numéro", "je veux un site", demande de formation MICODÉ, etc.
   - "question" : question légitime sur les services, délais, formations MICODÉ, ESSOR ou MIDEESSI.
   - "praise" : compliment, félicitation, encouragement sincère (ex. "Bravo", "Super travail").
   - "negative" : plainte, critique, accusation, mécontentement, problème client, commentaire sarcastique ou conflictuel -> NE JAMAIS répondre automatiquement (should_reply_public=false, should_reply_private=false) pour laisser un humain gérer.
   - "spam" : pub concurrente, arnaque, lien douteux, hors-sujet promotionnel -> NE PAS répondre (should_reply_public=false, should_reply_private=false).
   - "ignored" : simple emoji isolé sans question, simple mention d'un ami, ou texte incompréhensible -> NE PAS répondre automatiquement.
3. Si classification vaut "prospect" ou "question" :
   - public_reply : 2 à 4 phrases courtes, chaleureuses, professionnelles en français. Si un nom/pseudo réel est connu (${firstName ? `interlocuteur : "${firstName}"` : "aucun nom disponible — salue simplement par « Bonjour »"}), utilise-le naturellement, réponds directement à la question (Site vitrine dès 125 000 FCFA, E-Commerce dès 150 000 FCFA, projets sur mesure sur devis, formations tech MICODÉ ; paiement comptant ou paiement fractionné en 3 tranches dès 50 000 FCFA encadré par contrat MIDEESSI ACCÈS) et ${linkHint}. Maximum 430 caractères, 0 à 1 emoji.
   - private_reply : court ${dmChannel} chaleureux (2 à 3 phrases) pour poursuivre directement la discussion et demander son type de projet ou lui envoyer le lien direct WhatsApp https://wa.me/2290190118443 (+229 01 90 11 84 43) et https://mideessi.com/acces/contrat. Maximum 380 caractères.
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
  "private_reply": "texte exact du message privé",
  "reason": "courte justification en français"
}`;

  const userMessage = `Plateforme : ${isInstagram ? "Instagram (@" + settings.ig_username + ")" : "Facebook (Page " + settings.page_name + ")"}
Auteur du commentaire : ${authorName || "(Non communiqué par Meta — saluer simplement par Bonjour)"}
Publication commentée : ${postCaption || "(Publication / Reel / Publicité MIDEESSI)"}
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

async function fetchPostCaption(postId: string, pageToken: string, platform: Platform): Promise<string> {
  if (!postId || !pageToken) return "";
  try {
    const fields = platform === "instagram" ? "caption,permalink" : "message,story";
    const resp = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(postId)}?fields=${fields}&access_token=${encodeURIComponent(pageToken)}`,
      { signal: AbortSignal.timeout(6000) },
    );
    if (!resp.ok) return "";
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    return clean(data.caption ?? data.message ?? data.story ?? "", 400);
  } catch {
    return "";
  }
}

async function postPublicReply(
  commentId: string,
  message: string,
  pageToken: string,
  platform: Platform,
): Promise<{ ok: boolean; replyId?: string; error?: string }> {
  const edge = platform === "instagram" ? "replies" : "comments";
  const resp = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(commentId)}/${edge}`,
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
  settings: BotSettings,
  commentId: string,
  text: string,
  pageToken: string,
  platform: Platform,
): Promise<{ ok: boolean; error?: string }> {
  const targets = platform === "instagram"
    ? Array.from(new Set([settings.ig_account_id, settings.page_id].filter(Boolean)))
    : [settings.page_id];

  let lastError = "";
  for (const targetId of targets) {
    const resp = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(targetId)}/messages`,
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
    if (resp.ok) {
      return { ok: true };
    }
    const errObj = data.error as { message?: string } | undefined;
    lastError = errObj?.message || `HTTP ${resp.status}`;
  }
  return { ok: false, error: lastError || "Envoi DM impossible" };
}

async function getSettings(supabaseAdmin: SupabaseClient): Promise<BotSettings> {
  const { data } = await supabaseAdmin
    .from("facebook_bot_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();
  if (data) {
    const row = data as Partial<BotSettings>;
    return {
      id: row.id ?? "default",
      enabled: row.enabled ?? true,
      instagram_enabled: row.instagram_enabled ?? true,
      public_reply_enabled: row.public_reply_enabled ?? true,
      private_reply_enabled: row.private_reply_enabled ?? true,
      page_id: row.page_id || DEFAULT_PAGE_ID,
      page_name: row.page_name || "Mideessi",
      ig_account_id: row.ig_account_id || DEFAULT_IG_ACCOUNT_ID,
      ig_username: row.ig_username || DEFAULT_IG_USERNAME,
      custom_instructions: row.custom_instructions ?? "",
      updated_at: row.updated_at ?? new Date().toISOString(),
    };
  }
  return {
    id: "default",
    enabled: true,
    instagram_enabled: true,
    public_reply_enabled: true,
    private_reply_enabled: true,
    page_id: DEFAULT_PAGE_ID,
    page_name: "Mideessi",
    ig_account_id: DEFAULT_IG_ACCOUNT_ID,
    ig_username: DEFAULT_IG_USERNAME,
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
  platform: Platform;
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
): Promise<{ action: string; status: string; commentId: string; platform: Platform }> {
  const platform: Platform = item.platform === "instagram" ? "instagram" : "facebook";

  if (!item.commentId || !item.commentText.trim()) {
    return { action: "skip_empty", status: "ignored", commentId: item.commentId, platform };
  }

  // Anti-boucle : ignorer les commentaires de la Page Facebook Mideessi ou du compte Instagram @mideessiofficiel_
  if (platform === "facebook" && item.authorId && item.authorId === settings.page_id) {
    return { action: "skip_self", status: "ignored", commentId: item.commentId, platform };
  }
  if (
    platform === "instagram" &&
    ((item.authorId && item.authorId === settings.ig_account_id) ||
      (item.authorName && item.authorName.replace(/^@/, "").toLowerCase() === settings.ig_username.toLowerCase()))
  ) {
    return { action: "skip_self", status: "ignored", commentId: item.commentId, platform };
  }

  // Déduplication stricte
  const { data: existing } = await supabaseAdmin
    .from("facebook_comment_replies")
    .select("comment_id, status")
    .eq("comment_id", item.commentId)
    .maybeSingle();
  if (existing) {
    return { action: "already_processed", status: String(existing.status), commentId: item.commentId, platform };
  }

  const caption = item.postCaption || (await fetchPostCaption(item.postId, pageToken, platform));

  let decision: AiCommentDecision | null = null;
  if (geminiKey) {
    decision = await classifyAndDraftReply(
      geminiKey,
      settings,
      platform,
      item.authorName,
      item.commentText,
      caption,
    );
  }

  if (!decision) {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      platform,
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
    return { action: "queued_no_ai", status: "needs_review", commentId: item.commentId, platform };
  }

  // Commentaires négatifs -> toujours en révision humaine (zéro réponse auto publique)
  if (decision.classification === "negative") {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      platform,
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
    return { action: "flagged_negative", status: "needs_review", commentId: item.commentId, platform };
  }

  if (decision.classification === "spam" || decision.classification === "ignored" || !decision.should_reply_public) {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      platform,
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
    return { action: "ignored", status: "ignored", commentId: item.commentId, platform };
  }

  const channelPaused = !settings.enabled || (platform === "instagram" && !settings.instagram_enabled);

  // Si bot désactivé ou mode dry_run -> enregistrer comme brouillon en attente
  if (channelPaused || dryRun || !pageToken) {
    await supabaseAdmin.from("facebook_comment_replies").insert({
      platform,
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
        ? "Jeton Meta (FB_PAGE_ACCESS_TOKEN) non configuré."
        : channelPaused
        ? `Bot ${platform === "instagram" ? "Instagram" : "Meta"} actuellement en pause (brouillon prêt).`
        : "Aperçu manuel (brouillon prêt).",
      public_reply_text: decision.public_reply || null,
      private_reply_text: decision.private_reply || null,
      raw_payload: item.rawPayload ?? null,
    });
    return { action: "drafted", status: "needs_review", commentId: item.commentId, platform };
  }

  let publicReplyId: string | undefined;
  let privateSent = false;
  const errors: string[] = [];

  if (settings.public_reply_enabled && decision.public_reply) {
    const pub = await postPublicReply(item.commentId, decision.public_reply, pageToken, platform);
    if (pub.ok) publicReplyId = pub.replyId;
    else errors.push(`Public: ${pub.error}`);
  }

  if (
    settings.private_reply_enabled &&
    decision.should_reply_private &&
    decision.private_reply &&
    (decision.classification === "prospect" || decision.classification === "question")
  ) {
    const priv = await sendPrivateReply(settings, item.commentId, decision.private_reply, pageToken, platform);
    if (priv.ok) privateSent = true;
    else errors.push(`DM: ${priv.error}`);
  }

  const finalStatus = publicReplyId || privateSent ? "replied" : "error";
  await supabaseAdmin.from("facebook_comment_replies").insert({
    platform,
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

  return { action: finalStatus, status: finalStatus, commentId: item.commentId, platform };
}

async function scanRecentPageComments(
  supabaseAdmin: SupabaseClient,
  settings: BotSettings,
  pageToken: string,
  geminiKey: string,
  options: { dryRun: boolean; maxAgeHours: number },
): Promise<
  | {
    ok: true;
    scanned_posts: number;
    scanned_fb_posts: number;
    scanned_ig_media: number;
    processed: Array<{ action: string; status: string; commentId: string; platform: Platform }>;
  }
  | { ok: false; error: string }
> {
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
  let scannedFbPosts = 0;
  let scannedIgMedia = 0;
  let fbOk = false;
  let igOk = false;
  let lastError = "";
  const results: Array<{ action: string; status: string; commentId: string; platform: Platform }> = [];

  // 1. Scan Facebook (published_posts + video_reels)
  for (const src of sources) {
    const graphUrl = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(settings.page_id)}/${src.edge}?fields=${encodeURIComponent(src.fields)}&limit=10&access_token=${encodeURIComponent(pageToken)}`;
    const resp = await fetch(graphUrl, { signal: AbortSignal.timeout(15000) });
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (!resp.ok) {
      const errObj = data.error as { message?: string } | undefined;
      lastError = errObj?.message || `HTTP ${resp.status}`;
      continue;
    }

    fbOk = true;
    const posts = (data.data as Array<Record<string, unknown>> | undefined) ?? [];
    scannedFbPosts += posts.length;

    for (const post of posts) {
      const postId = clean(post.id, 120);
      const postCaption = clean(post[src.captionField] ?? post.story ?? "", 400);
      const commentsWrap = post.comments as { data?: Array<Record<string, unknown>> } | undefined;
      const comments = commentsWrap?.data ?? [];

      for (const c of comments) {
        const cid = clean(c.id, 120);
        if (!cid || seenComments.has(cid)) continue;
        seenComments.add(cid);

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
            platform: "facebook",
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

  // 2. Scan Instagram (@mideessiofficiel_ media + comments)
  if (settings.instagram_enabled && settings.ig_account_id) {
    const igFields = "id,caption,timestamp,comments.limit(20){id,text,username,timestamp,from{id,username},replies.limit(5){id,username}}";
    const igUrl = `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(settings.ig_account_id)}/media?fields=${encodeURIComponent(igFields)}&limit=10&access_token=${encodeURIComponent(pageToken)}`;
    const igResp = await fetch(igUrl, { signal: AbortSignal.timeout(15000) });
    const igData = (await igResp.json().catch(() => ({}))) as Record<string, unknown>;
    if (igResp.ok) {
      igOk = true;
      const mediaItems = (igData.data as Array<Record<string, unknown>> | undefined) ?? [];
      scannedIgMedia += mediaItems.length;
      const ownHandle = settings.ig_username.toLowerCase();

      for (const media of mediaItems) {
        const mediaId = clean(media.id, 120);
        const caption = clean(media.caption ?? "", 400);
        const commentsWrap = media.comments as { data?: Array<Record<string, unknown>> } | undefined;
        const comments = commentsWrap?.data ?? [];

        for (const c of comments) {
          const cid = clean(c.id, 120);
          if (!cid || seenComments.has(cid)) continue;
          seenComments.add(cid);

          const createdRaw = typeof c.timestamp === "string" ? Date.parse(c.timestamp) : NaN;
          if (!Number.isNaN(createdRaw) && createdRaw < cutoffMs) continue;

          const text = clean(c.text, 1000);
          const from = c.from as { id?: string; username?: string } | undefined;
          const authorId = clean(from?.id, 64);
          const authorName = clean(c.username ?? from?.username ?? "", 120);

          // Sauter si déjà répondu par @mideessiofficiel_
          const repliesWrap = c.replies as { data?: Array<{ username?: string }> } | undefined;
          const alreadyAnsweredByIg = (repliesWrap?.data ?? []).some(
            (rep) => (rep.username ?? "").toLowerCase() === ownHandle,
          );
          if (alreadyAnsweredByIg) continue;

          const res = await processIncomingComment(
            supabaseAdmin,
            settings,
            pageToken,
            geminiKey,
            {
              platform: "instagram",
              commentId: cid,
              postId: mediaId,
              parentId: mediaId,
              authorId,
              authorName,
              commentText: text,
              postCaption: caption,
              rawPayload: c,
            },
            options.dryRun,
          );
          results.push(res);
        }
      }
    } else {
      const errObj = igData.error as { message?: string } | undefined;
      if (!lastError) lastError = `Instagram: ${errObj?.message || `HTTP ${igResp.status}`}`;
    }
  }

  if (!fbOk && !igOk && lastError) {
    return { ok: false, error: `Graph API : ${lastError}` };
  }
  return {
    ok: true,
    scanned_posts: scannedFbPosts + scannedIgMedia,
    scanned_fb_posts: scannedFbPosts,
    scanned_ig_media: scannedIgMedia,
    processed: results,
  };
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  // 1. Vérification Webhook Meta (GET — Page + Instagram)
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
    return jsonResponse(
      {
        scanned_posts: scan.scanned_posts,
        scanned_fb_posts: scan.scanned_fb_posts,
        scanned_ig_media: scan.scanned_ig_media,
        processed: scan.processed,
      },
      200,
      cors,
    );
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
        .limit(80);

      const list = replies ?? [];
      return jsonResponse(
        {
          settings,
          replies: list,
          readiness: {
            has_page_token: Boolean(pageToken),
            has_gemini_key: Boolean(geminiKey),
            has_app_secret: Boolean(appSecret),
            has_instagram_link: Boolean(settings.ig_account_id),
            ig_account_id: settings.ig_account_id,
            ig_username: settings.ig_username,
            webhook_url: WEBHOOK_URL,
          },
          stats: {
            total: list.length,
            replied: list.filter((r) => r.status === "replied" || r.status === "manual_replied").length,
            needs_review: list.filter((r) => r.status === "needs_review").length,
            private_sent: list.filter((r) => r.private_reply_sent).length,
            facebook_count: list.filter((r) => (r.platform ?? "facebook") === "facebook").length,
            instagram_count: list.filter((r) => r.platform === "instagram").length,
          },
        },
        200,
        cors,
      );
    }

    if (action === "admin_update_settings") {
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.enabled === "boolean") updates.enabled = body.enabled;
      if (typeof body.instagram_enabled === "boolean") updates.instagram_enabled = body.instagram_enabled;
      if (typeof body.public_reply_enabled === "boolean") updates.public_reply_enabled = body.public_reply_enabled;
      if (typeof body.private_reply_enabled === "boolean") updates.private_reply_enabled = body.private_reply_enabled;
      if (typeof body.custom_instructions === "string") updates.custom_instructions = body.custom_instructions.slice(0, 2000);
      if (typeof body.page_id === "string" && body.page_id.trim()) updates.page_id = body.page_id.trim().slice(0, 64);
      if (typeof body.ig_account_id === "string" && body.ig_account_id.trim()) {
        updates.ig_account_id = body.ig_account_id.trim().slice(0, 64);
      }
      if (typeof body.ig_username === "string" && body.ig_username.trim()) {
        updates.ig_username = body.ig_username.trim().replace(/^@/, "").slice(0, 64);
      }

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
        return jsonResponse({ error: "Jeton Meta (FB_PAGE_ACCESS_TOKEN) manquant dans Supabase." }, 503, cors);
      }

      const { data: existingRow } = await supabaseAdmin
        .from("facebook_comment_replies")
        .select("platform")
        .eq("comment_id", commentId)
        .maybeSingle();
      const platform: Platform = existingRow?.platform === "instagram" ? "instagram" : "facebook";

      const pub = await postPublicReply(commentId, replyText, pageToken, platform);
      if (!pub.ok) {
        return jsonResponse(
          { error: `Échec publication ${platform === "instagram" ? "Instagram" : "Facebook"} : ${pub.error}` },
          502,
          cors,
        );
      }
      let privSent = false;
      if (sendDm && dmText) {
        const priv = await sendPrivateReply(settings, commentId, dmText, pageToken, platform);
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
        return jsonResponse({ error: "Configurez d’abord le jeton Meta (FB_PAGE_ACCESS_TOKEN)." }, 400, cors);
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
      return jsonResponse(
        {
          scanned_posts: scan.scanned_posts,
          scanned_fb_posts: scan.scanned_fb_posts,
          scanned_ig_media: scan.scanned_ig_media,
          processed: scan.processed,
        },
        200,
        cors,
      );
    }

    return jsonResponse({ error: "Action administrateur inconnue." }, 400, cors);
  }

  // 3. Webhook temps réel Meta (POST object === 'page' ou 'instagram')
  const sigHeader = req.headers.get("x-hub-signature-256") ?? "";
  if (!appSecret || !(await verifyMetaSignature(rawBody, sigHeader, appSecret))) {
    return jsonResponse({ error: "Signature Meta invalide." }, 403, cors);
  }

  const objType = typeof body.object === "string" ? body.object : "";
  if (objType !== "page" && objType !== "instagram") {
    return jsonResponse({ received: true, ignored: true }, 200, cors);
  }

  const settings = await getSettings(supabaseAdmin);
  const entries = (body.entry as Array<Record<string, unknown>> | undefined) ?? [];
  const summary: Array<{ action: string; status: string; commentId: string; platform: Platform }> = [];

  if (objType === "page") {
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
          platform: "facebook",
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
  } else if (objType === "instagram") {
    for (const entry of entries) {
      const changes = (entry.changes as Array<Record<string, unknown>> | undefined) ?? [];
      for (const change of changes) {
        if (change.field !== "comments") continue;
        const val = (change.value ?? {}) as Record<string, unknown>;
        const commentId = clean(val.id, 120);
        const media = (val.media ?? {}) as { id?: string };
        const postId = clean(media.id ?? val.media_id, 120);
        const parentId = clean(val.parent_id ?? postId, 120);
        const from = (val.from ?? {}) as { id?: string; username?: string };
        const authorId = clean(from.id, 64);
        const authorName = clean(from.username ?? val.username, 120);
        const commentText = clean(val.text, 1000);

        const res = await processIncomingComment(supabaseAdmin, settings, pageToken, geminiKey, {
          platform: "instagram",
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
  }

  return jsonResponse({ received: true, processed: summary }, 200, cors);
});
