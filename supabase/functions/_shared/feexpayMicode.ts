export type FeexPayEnv = "live" | "sandbox";

export const MICODE_REGISTRATION_FEE = 5000;

export interface FeexPayMicodeConfig {
  environment: FeexPayEnv;
  apiBaseUrl: string;
  apiKey: string;
  shopId: string;
  webhookSecret: string;
  siteUrl: string;
  checkoutHosts: string[];
}

const ALLOWED_ORIGINS = new Set([
  "https://mideessi.com",
  "https://www.mideessi.com",
  "http://localhost:5173",
  "http://127.0.0.1:4173",
  "http://localhost:4173",
  "http://localhost:3000",
]);

export function buildCorsHeaders(req: Request, methods = "POST, GET, OPTIONS"): Record<string, string> {
  const origin = (req.headers.get("origin") ?? "").trim();
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://mideessi.com";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": methods,
    "Vary": "Origin",
  };
}

export function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...extraHeaders,
      "Content-Type": "application/json",
    },
  });
}

export function resolveFeexPayConfig(): FeexPayMicodeConfig | null {
  const apiKey = (
    Deno.env.get("FEEXPAY_API_KEY") ??
    Deno.env.get("FEEXPAY_PRIVATE_KEY") ??
    ""
  ).trim();
  const shopId = (Deno.env.get("FEEXPAY_SHOP_ID") ?? "").trim();
  if (!apiKey || !shopId) return null;

  const rawEnv = (Deno.env.get("FEEXPAY_ENV") ?? "").trim().toLowerCase();
  const environment: FeexPayEnv =
    rawEnv === "sandbox" || (!rawEnv && apiKey.startsWith("test_key_"))
      ? "sandbox"
      : "live";

  if (environment === "live" && apiKey.startsWith("test_key_")) {
    throw new Error("FEEXPAY_ENV=live incompatible avec une clé sandbox test_key_");
  }

  return {
    environment,
    apiBaseUrl:
      environment === "sandbox"
        ? "https://sandbox-api.feexpay.me"
        : "https://api-v2.feexpay.me",
    apiKey,
    shopId,
    webhookSecret: (Deno.env.get("FEEXPAY_WEBHOOK_SECRET") ?? "").trim(),
    siteUrl: (Deno.env.get("SITE_URL") ?? "https://mideessi.com").replace(/\/+$/, ""),
    checkoutHosts:
      environment === "sandbox"
        ? ["sandbox-api.feexpay.me", "checkout.feexpay.me", "app-v2.feexpay.me"]
        : ["checkout.feexpay.me", "app-v2.feexpay.me", "api-v2.feexpay.me"],
  };
}

export function sanitizeText(value: unknown, maxLen = 120): string {
  if (typeof value !== "string") return "";
  return value.replace(/[<>]/g, "").trim().slice(0, maxLen);
}

export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "Etudiant", lastName: "MICODE" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "MICODE" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

export const BJ_MTN_PREFIXES = new Set([
  "42", "46", "50", "51", "52", "53", "54", "56", "57", "59",
  "61", "62", "66", "67", "69", "90", "91", "96", "97",
]);
export const BJ_MOOV_PREFIXES = new Set([
  "45", "55", "58", "60", "63", "64", "65", "68", "94", "95", "98", "99",
]);
export const BJ_CELTIIS_PREFIXES = new Set([
  "20", "21", "22", "23", "24", "25", "26", "27", "28", "29",
  "40", "41", "43", "44", "47", "48", "49",
]);

export type SupportedNetworkId =
  | "mtn"
  | "moov"
  | "celtiis_bj"
  | "togocom_tg"
  | "moov_tg"
  | "mtn_ci"
  | "moov_ci"
  | "orange_ci"
  | "free_sn"
  | "orange_sn"
  | "moov_bf"
  | "mtn_cg";

export interface NetworkSpec {
  id: SupportedNetworkId;
  label: string;
  flow: "push" | "redirect";
  example: string;
  pattern: RegExp;
  callingCode: string;
  nationalLength: number;
}

export const SUPPORTED_NETWORKS: Record<SupportedNetworkId, NetworkSpec> = {
  mtn: { id: "mtn", label: "MTN MoMo Bénin", flow: "push", example: "+229 01 97 00 00 00", pattern: /^22901\d{8}$/, callingCode: "229", nationalLength: 10 },
  moov: { id: "moov", label: "Moov Money Bénin", flow: "push", example: "+229 01 95 00 00 00", pattern: /^22901\d{8}$/, callingCode: "229", nationalLength: 10 },
  celtiis_bj: { id: "celtiis_bj", label: "Celtiis Cash Bénin", flow: "push", example: "+229 01 40 00 00 00", pattern: /^22901\d{8}$/, callingCode: "229", nationalLength: 10 },
  togocom_tg: { id: "togocom_tg", label: "Mixx / T-Money Togo", flow: "push", example: "+228 90 00 00 00", pattern: /^228\d{8}$/, callingCode: "228", nationalLength: 8 },
  moov_tg: { id: "moov_tg", label: "Flooz Moov Togo", flow: "push", example: "+228 98 00 00 00", pattern: /^228\d{8}$/, callingCode: "228", nationalLength: 8 },
  mtn_ci: { id: "mtn_ci", label: "MTN MoMo Côte d'Ivoire", flow: "push", example: "+225 05 07 70 00 00", pattern: /^225\d{10}$/, callingCode: "225", nationalLength: 10 },
  moov_ci: { id: "moov_ci", label: "Moov Money Côte d'Ivoire", flow: "redirect", example: "+225 01 02 03 04 05", pattern: /^225\d{10}$/, callingCode: "225", nationalLength: 10 },
  orange_ci: { id: "orange_ci", label: "Orange Money Côte d'Ivoire", flow: "redirect", example: "+225 07 07 00 00 00", pattern: /^225\d{10}$/, callingCode: "225", nationalLength: 10 },
  free_sn: { id: "free_sn", label: "Free Money Sénégal", flow: "push", example: "+221 76 000 00 00", pattern: /^221\d{9}$/, callingCode: "221", nationalLength: 9 },
  orange_sn: { id: "orange_sn", label: "Orange Money Sénégal", flow: "redirect", example: "+221 77 000 00 00", pattern: /^221\d{9}$/, callingCode: "221", nationalLength: 9 },
  moov_bf: { id: "moov_bf", label: "Moov Money Burkina Faso", flow: "push", example: "+226 70 00 00 00", pattern: /^226\d{8}$/, callingCode: "226", nationalLength: 8 },
  mtn_cg: { id: "mtn_cg", label: "MTN MoMo Congo", flow: "push", example: "+242 06 100 00 00", pattern: /^242\d{9}$/, callingCode: "242", nationalLength: 9 },
};

const TG_MOOV_PREFIXES = new Set(["96", "97", "98", "99", "79"]);

export function normalizeFeexPayPhone(input: string, networkId?: SupportedNetworkId): string {
  let digits = input.replace(/[\s.\-()/]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return "";

  if (networkId) {
    const spec = SUPPORTED_NETWORKS[networkId];
    if (spec.callingCode === "229" && digits.length === 8 && !digits.startsWith("01")) {
      return `22901${digits}`;
    }
    if (digits.length === spec.nationalLength) {
      return `${spec.callingCode}${digits}`;
    }
    return digits;
  }

  if (digits.length === 8) return `22901${digits}`;
  if (digits.length === 10 && digits.startsWith("01")) return `229${digits}`;
  return digits;
}

export function detectNetworkFromPhone(normalizedPhone: string): SupportedNetworkId | null {
  if (/^22901\d{8}$/.test(normalizedPhone)) {
    const prefix = normalizedPhone.slice(5, 7);
    if (BJ_MTN_PREFIXES.has(prefix)) return "mtn";
    if (BJ_MOOV_PREFIXES.has(prefix)) return "moov";
    if (BJ_CELTIIS_PREFIXES.has(prefix)) return "celtiis_bj";
    return null;
  }
  if (/^228\d{8}$/.test(normalizedPhone)) {
    return TG_MOOV_PREFIXES.has(normalizedPhone.slice(3, 5)) ? "moov_tg" : "togocom_tg";
  }
  if (/^225\d{10}$/.test(normalizedPhone)) {
    const prefix = normalizedPhone.slice(3, 5);
    if (prefix === "05") return "mtn_ci";
    if (prefix === "01") return "moov_ci";
    if (prefix === "07") return "orange_ci";
    return null;
  }
  if (/^221\d{9}$/.test(normalizedPhone)) {
    const prefix = normalizedPhone.slice(3, 5);
    if (prefix === "76") return "free_sn";
    if (prefix === "77" || prefix === "78") return "orange_sn";
    return null;
  }
  if (/^226\d{8}$/.test(normalizedPhone)) return "moov_bf";
  if (/^242\d{9}$/.test(normalizedPhone)) return "mtn_cg";
  return null;
}

export function mapFeexPayErrorMessage(raw: string): string {
  const up = raw.toUpperCase();
  if (up.includes("INSUFFICIENT") || up.includes("LOW_BALANCE")) {
    return "Solde Mobile Money insuffisant pour valider ce paiement.";
  }
  if (up.includes("PAYER NOT FOUND") || up.includes("INVALID_PHONE") || up.includes("INVALID PHONE")) {
    return "Numéro Mobile Money introuvable ou invalide pour cet opérateur.";
  }
  if (up.includes("CANCEL")) {
    return "Paiement annulé sur le téléphone.";
  }
  if (up.includes("CARD PAYMENT IS NOT AUTHORIZED")) {
    return "Le paiement par carte n'est pas activé. Utilise MTN MoMo, Moov Money ou Celtiis Cash.";
  }
  return raw || "FeexPay n'a pas pu démarrer le paiement. Réessaie dans un instant.";
}

export function sanitizeFeexPayDescription(text: string): string {
  const cleaned = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s._-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || "Inscription MICODE").slice(0, 40);
}

export function extractSafeCheckoutUrl(value: unknown, allowedHosts: string[]): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
    if (!allowedHosts.includes(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeFeexPayStatus(raw: unknown): "PENDING" | "SUCCESSFUL" | "FAILED" {
  const val = String(raw ?? "").trim().toUpperCase();
  if (val === "SUCCESSFUL" || val === "SUCCESS") return "SUCCESSFUL";
  if (val === "FAILED" || val === "CANCELLED" || val === "INSUFFICIENT_FUNDS") return "FAILED";
  return "PENDING";
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ba.length ^ bb.length;
  const max = Math.max(ba.length, bb.length);
  for (let i = 0; i < max; i += 1) {
    diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function fetchFeexPayStatus(
  config: FeexPayMicodeConfig,
  providerRef: string,
): Promise<{
  ok: boolean;
  status: "PENDING" | "SUCCESSFUL" | "FAILED";
  amount: number;
  shop: string;
  network: string;
  reason: string;
}> {
  if (!providerRef) {
    return { ok: false, status: "PENDING", amount: 0, shop: "", network: "", reason: "missing_ref" };
  }
  const res = await fetch(
    `${config.apiBaseUrl}/api/transactions/public/single/status/${encodeURIComponent(providerRef)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${config.apiKey}` },
    },
  );
  const raw = ((await res.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  if (!res.ok) {
    return {
      ok: false,
      status: "PENDING",
      amount: 0,
      shop: "",
      network: "",
      reason: typeof raw.message === "string" ? raw.message : `HTTP_${res.status}`,
    };
  }
  return {
    ok: true,
    status: normalizeFeexPayStatus(raw.status),
    amount: Number(raw.amount || 0),
    shop:
      typeof raw.shop === "string"
        ? raw.shop
        : typeof raw.shop_id === "string"
        ? raw.shop_id
        : "",
    network: sanitizeText(raw.reseau ?? raw.network ?? "", 40),
    reason: sanitizeText(raw.reason ?? "", 160),
  };
}

export async function verifyFeexPayWebhookSignature(
  req: Request,
  rawBody: string,
  secret: string,
): Promise<{ valid: boolean; reason?: string }> {
  if (!secret) {
    return { valid: false, reason: "Secret webhook FeexPay non configuré." };
  }

  const tsHeader = (req.headers.get("x-feexpay-timestamp") ?? "").trim();
  const deliveryId = (req.headers.get("x-feexpay-delivery-id") ?? "").trim();
  const sigHeader = (req.headers.get("x-feexpay-signature") ?? "").trim();

  if (tsHeader && deliveryId && sigHeader) {
    const tsNum = Number(tsHeader);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 300) {
      return { valid: false, reason: "Horodatage webhook expiré." };
    }

    const sigHex = sigHeader.startsWith("v1=") ? sigHeader.slice(3).trim() : sigHeader;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signed = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${tsHeader}.${deliveryId}.${rawBody}`),
    );
    const expectedHex = Array.from(new Uint8Array(signed))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    return constantTimeEqual(sigHex.toLowerCase(), expectedHex.toLowerCase())
      ? { valid: true }
      : { valid: false, reason: "Signature HMAC FeexPay invalide." };
  }

  const authHeader = (req.headers.get("authorization") ?? "").trim();
  if (authHeader && constantTimeEqual(authHeader, `Bearer ${secret}`)) {
    return { valid: true };
  }

  return { valid: false, reason: "En-têtes d'authentification FeexPay manquants ou invalides." };
}

export async function generateMicodeReference(): Promise<string> {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `MIC-${hex}`;
}

export async function finalizeMicodePaid(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  params: {
    internalRef: string;
    providerRef: string;
    network: string;
    verifiedAmount: number;
  },
): Promise<{ ok: boolean; reason?: string }> {
  if (!Number.isFinite(params.verifiedAmount) || params.verifiedAmount < MICODE_REGISTRATION_FEE) {
    return { ok: false, reason: "amount_mismatch" };
  }

  let query = supabase
    .from("micode_inscriptions")
    .update({
      status: "paid",
      provider_ref: params.providerRef || null,
      provider_network: params.network || null,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("status", "pending_payment");

  query = params.internalRef
    ? query.eq("reference", params.internalRef)
    : query.eq("provider_ref", params.providerRef);

  const { error } = await query.select("reference").maybeSingle();
  if (error) {
    console.error("[micode] finalizeMicodePaid error:", error.message);
    return { ok: false, reason: "db_error" };
  }
  return { ok: true };
}
