import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

export type MetaCapiBookEventName = "InitiateCheckout" | "Purchase";

export interface SendMetaCapiBookEventParams {
  supabase: SupabaseClient;
  eventName: MetaCapiBookEventName;
  reference: string;
  eventId?: string | null;
  bookSlug: string;
  bookTitle: string;
  amount: number;
  email?: string | null;
  phone?: string | null;
  fullName?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  sourceUrl?: string | null;
  clientIp?: string | null;
  userAgent?: string | null;
  testEventCode?: string | null;
}

const DEFAULT_META_PIXEL_ID = "1196536839526928";

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeEmail(raw?: string | null): string {
  return String(raw ?? "").trim().toLowerCase();
}

function normalizePhoneDigits(raw?: string | null): string {
  return String(raw ?? "").replace(/[^\d]/g, "");
}

function normalizeNameToken(raw?: string | null): string {
  return String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .trim();
}

function inferCountryCodeFromPhone(digits: string): string {
  if (digits.startsWith("229")) return "bj";
  if (digits.startsWith("228")) return "tg";
  if (digits.startsWith("225")) return "ci";
  if (digits.startsWith("221")) return "sn";
  if (digits.startsWith("226")) return "bf";
  if (digits.startsWith("242")) return "cg";
  if (digits.startsWith("237")) return "cm";
  if (digits.startsWith("33")) return "fr";
  return "";
}

export function extractMetaClientContext(
  req: Request,
  bodyTracking?: unknown,
): {
  fbp: string | null;
  fbc: string | null;
  sourceUrl: string | null;
  clientIp: string | null;
  userAgent: string | null;
} {
  const tracking =
    bodyTracking && typeof bodyTracking === "object"
      ? (bodyTracking as Record<string, unknown>)
      : {};

  const fbpRaw = String(tracking.fbp ?? "").trim();
  const fbcRaw = String(tracking.fbc ?? "").trim();
  const sourceUrlRaw = String(tracking.sourceUrl ?? req.headers.get("referer") ?? "").trim();

  const forwardedFor = req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip") ?? "";
  const clientIpRaw = forwardedFor.split(",")[0]?.trim() ?? "";
  const userAgentRaw = (req.headers.get("user-agent") ?? "").trim();

  return {
    fbp: fbpRaw ? fbpRaw.slice(0, 160) : null,
    fbc: fbcRaw ? fbcRaw.slice(0, 200) : null,
    sourceUrl: sourceUrlRaw ? sourceUrlRaw.slice(0, 500) : null,
    clientIp: clientIpRaw ? clientIpRaw.slice(0, 80) : null,
    userAgent: userAgentRaw ? userAgentRaw.slice(0, 500) : null,
  };
}

export async function sendMetaCapiBookEvent(
  params: SendMetaCapiBookEventParams,
): Promise<{ ok: boolean; skipped?: boolean; reason?: string; eventsReceived?: number }> {
  const accessToken = (Deno.env.get("META_CAPI_ACCESS_TOKEN") ?? "").trim();
  const pixelId = (Deno.env.get("META_PIXEL_ID") ?? DEFAULT_META_PIXEL_ID).trim();

  if (!accessToken || !pixelId) {
    return { ok: false, skipped: true, reason: "META_CAPI_ACCESS_TOKEN missing" };
  }

  const cleanRef = String(params.reference ?? "").trim().toUpperCase();
  const cleanEventId = String(params.eventId ?? cleanRef).trim() || cleanRef;
  if (!cleanRef) {
    return { ok: false, skipped: true, reason: "Empty reference" };
  }

  const sentColumn =
    params.eventName === "Purchase"
      ? "meta_capi_purchase_sent_at"
      : "meta_capi_checkout_sent_at";

  // Atomic idempotent claim so concurrent webhook + polling never duplicate the event
  const claimIso = new Date().toISOString();
  const { data: claimed, error: claimErr } = await params.supabase
    .from("book_purchases")
    .update({ [sentColumn]: claimIso })
    .eq("reference", cleanRef)
    .is(sentColumn, null)
    .select("reference")
    .maybeSingle();

  if (claimErr || !claimed) {
    return {
      ok: true,
      skipped: true,
      reason: claimErr ? claimErr.message : "Already dispatched",
    };
  }

  try {
    const userData: Record<string, unknown> = {};
    const email = normalizeEmail(params.email);
    const phoneDigits = normalizePhoneDigits(params.phone);
    const parts = String(params.fullName ?? "").trim().split(/\s+/).filter(Boolean);
    const fn = normalizeNameToken(parts[0] ?? "");
    const ln = normalizeNameToken(parts.slice(1).join(" "));
    const country = inferCountryCodeFromPhone(phoneDigits);

    if (email) userData.em = [await sha256Hex(email)];
    if (phoneDigits) userData.ph = [await sha256Hex(phoneDigits)];
    if (fn) userData.fn = [await sha256Hex(fn)];
    if (ln) userData.ln = [await sha256Hex(ln)];
    if (country) userData.country = [await sha256Hex(country)];

    const externalSeed = email || phoneDigits || cleanRef;
    userData.external_id = [await sha256Hex(externalSeed)];

    if (params.fbp) userData.fbp = params.fbp;
    if (params.fbc) userData.fbc = params.fbc;
    if (params.clientIp) userData.client_ip_address = params.clientIp;
    if (params.userAgent) userData.client_user_agent = params.userAgent;

    const cleanSlug = String(params.bookSlug ?? "").trim();
    const fallbackSource = cleanSlug
      ? `https://mideessi.com/librairies/${encodeURIComponent(cleanSlug)}/acheter`
      : "https://mideessi.com/librairies";

    const payload: Record<string, unknown> = {
      data: [
        {
          event_name: params.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: cleanEventId,
          action_source: "website",
          event_source_url: params.sourceUrl || fallbackSource,
          user_data: userData,
          custom_data: {
            currency: "XOF",
            value: Number(params.amount) || 0,
            content_ids: cleanSlug ? [cleanSlug] : [],
            content_name: String(params.bookTitle ?? "Guide MIDEESSI"),
            content_type: "product",
            num_items: 1,
            order_id: cleanRef,
          },
        },
      ],
    };

    const testCode = String(params.testEventCode ?? Deno.env.get("META_CAPI_TEST_CODE") ?? "").trim();
    if (testCode) {
      payload.test_event_code = testCode;
    }

    const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`;
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const respJson = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (!resp.ok) {
      // Release claim on transient error so retry is possible
      await params.supabase
        .from("book_purchases")
        .update({ [sentColumn]: null })
        .eq("reference", cleanRef);

      console.error("[metaCapi] Graph API error:", resp.status, JSON.stringify(respJson));
      return { ok: false, reason: `HTTP ${resp.status}` };
    }

    return {
      ok: true,
      eventsReceived: Number(respJson.events_received ?? 0),
    };
  } catch (err) {
    await params.supabase
      .from("book_purchases")
      .update({ [sentColumn]: null })
      .eq("reference", cleanRef);

    console.error("[metaCapi] Dispatch error:", err);
    return {
      ok: false,
      reason: err instanceof Error ? err.message : "Unknown CAPI error",
    };
  }
}
