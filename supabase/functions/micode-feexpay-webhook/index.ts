import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { deliverBookPurchaseEmails } from "../_shared/bookEmail.ts";
import { sendMetaCapiBookEvent } from "../_shared/metaCapi.ts";
import {
  fetchFeexPayStatus,
  finalizeMicodePaid,
  jsonResponse,
  resolveFeexPayConfig,
  sanitizeText,
  verifyFeexPayWebhookSignature,
} from "../_shared/feexpayMicode.ts";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "supabase_config_missing" }, 503);
    }

    const feexConfig = resolveFeexPayConfig();
    if (!feexConfig || !feexConfig.webhookSecret) {
      return jsonResponse({ error: "feexpay_config_or_webhook_secret_missing" }, 503);
    }

    const rawBody = await req.text();
    const sigCheck = await verifyFeexPayWebhookSignature(
      req,
      rawBody,
      feexConfig.webhookSecret,
    );
    if (!sigCheck.valid) {
      return jsonResponse({ error: sigCheck.reason || "unauthorized" }, 401);
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: "invalid_json" }, 400);
    }

    const eventEnv = typeof payload.env === "string" ? payload.env.toLowerCase() : "";
    if (eventEnv && eventEnv !== feexConfig.environment) {
      return jsonResponse({ received: true, ignored: "other_environment" }, 200);
    }

    const candidateInternal = String(payload.order_id ?? payload.callback_info ?? "")
      .trim()
      .toUpperCase();
    const isBookRef = /^LIB-[A-Z0-9]{8}$/.test(candidateInternal);
    const isMicodeRef = /^MIC-[A-Z0-9]{8}$/.test(candidateInternal);
    const internalRef = isMicodeRef || isBookRef ? candidateInternal : "";
    const providerRef = sanitizeText(payload.reference ?? "", 120);

    // Ignore events from other products (e.g. Essor tickets) on the shared FeexPay shop
    if (!internalRef && !providerRef) {
      return jsonResponse({ received: true, ignored: true }, 200);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let product: "micode" | "book" | null = isMicodeRef ? "micode" : isBookRef ? "book" : null;

    if (!product && providerRef) {
      const { data: micMatch } = await supabase
        .from("micode_inscriptions")
        .select("reference")
        .eq("provider_ref", providerRef)
        .maybeSingle();
      if (micMatch) {
        product = "micode";
      } else {
        const { data: bookMatch } = await supabase
          .from("book_purchases")
          .select("reference")
          .eq("provider_ref", providerRef)
          .maybeSingle();
        if (bookMatch) product = "book";
      }
      if (!product) {
        return jsonResponse({ received: true, ignored: "not_micode_or_book" }, 200);
      }
    }

    if (!providerRef) {
      return jsonResponse({ error: "missing_reference" }, 400);
    }

    const check = await fetchFeexPayStatus(feexConfig, providerRef);
    if (!check.ok) {
      return jsonResponse({ error: "verification_unavailable" }, 503);
    }
    if (check.shop && check.shop !== feexConfig.shopId) {
      return jsonResponse({ error: "shop_mismatch" }, 400);
    }
    if (check.status === "PENDING") {
      return jsonResponse({ error: "still_pending" }, 503);
    }

    if (product === "book") {
      let lookup = supabase
        .from("book_purchases")
        .select(
          "reference, book_slug, book_title, full_name, phone, email, amount, meta_fbp, meta_fbc, meta_source_url, meta_client_ip, meta_user_agent",
        );
      lookup = internalRef
        ? lookup.eq("reference", internalRef)
        : lookup.eq("provider_ref", providerRef);
      const { data: order } = await lookup.maybeSingle();
      if (!order) {
        return jsonResponse({ received: true, ignored: "book_order_missing" }, 200);
      }
      const verifiedAmount = check.amount > 0 ? check.amount : Number(payload.amount || 0);
      if (check.status === "SUCCESSFUL") {
        if (!Number.isFinite(verifiedAmount) || verifiedAmount < Number(order.amount || 2000)) {
          return jsonResponse({ error: "amount_mismatch" }, 400);
        }
        const { error: updErr } = await supabase
          .from("book_purchases")
          .update({
            status: "paid",
            provider_ref: providerRef || null,
            provider_network: check.network || sanitizeText(payload.reseau ?? "", 40) || null,
            paid_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("reference", order.reference)
          .eq("status", "pending_payment");
        if (updErr) {
          console.error("[micode-feexpay-webhook] book paid update error:", updErr.message);
          return jsonResponse({ error: "db_error" }, 500);
        }
        await Promise.all([
          deliverBookPurchaseEmails(supabase, {
            reference: String(order.reference),
            supabaseUrl,
            siteUrl: feexConfig.siteUrl,
          }),
          sendMetaCapiBookEvent({
            supabase,
            eventName: "Purchase",
            reference: String(order.reference),
            bookSlug: String(order.book_slug ?? ""),
            bookTitle: String(order.book_title ?? "Guide MIDEESSI"),
            amount: Number(order.amount ?? 2000),
            email: order.email ? String(order.email) : null,
            phone: order.phone ? String(order.phone) : null,
            fullName: order.full_name ? String(order.full_name) : null,
            fbp: order.meta_fbp ? String(order.meta_fbp) : null,
            fbc: order.meta_fbc ? String(order.meta_fbc) : null,
            sourceUrl: order.meta_source_url ? String(order.meta_source_url) : null,
            clientIp: order.meta_client_ip ? String(order.meta_client_ip) : null,
            userAgent: order.meta_user_agent ? String(order.meta_user_agent) : null,
          }),
        ]);
        return jsonResponse({ received: true, status: "SUCCESSFUL", product: "book" }, 200);
      }
      await supabase
        .from("book_purchases")
        .update({
          status: "failed",
          provider_ref: providerRef || null,
          failure_reason: check.reason || sanitizeText(payload.reason ?? "FAILED", 160),
          updated_at: new Date().toISOString(),
        })
        .eq("reference", order.reference)
        .eq("status", "pending_payment");
      return jsonResponse({ received: true, status: "FAILED", product: "book" }, 200);
    }

    if (check.status === "SUCCESSFUL") {
      const result = await finalizeMicodePaid(supabase, {
        internalRef,
        providerRef,
        network: check.network || sanitizeText(payload.reseau ?? "", 40),
        verifiedAmount: check.amount > 0 ? check.amount : Number(payload.amount || 0),
      });
      if (!result.ok && result.reason === "db_error") {
        return jsonResponse({ error: "db_error" }, 500);
      }
      return jsonResponse({ received: true, status: "SUCCESSFUL" }, 200);
    }

    let failQuery = supabase
      .from("micode_inscriptions")
      .update({
        status: "failed",
        provider_ref: providerRef || null,
        failure_reason: check.reason || sanitizeText(payload.reason ?? "FAILED", 160),
        updated_at: new Date().toISOString(),
      })
      .eq("status", "pending_payment");
    failQuery = internalRef
      ? failQuery.eq("reference", internalRef)
      : failQuery.eq("provider_ref", providerRef);
    await failQuery;

    return jsonResponse({ received: true, status: "FAILED" }, 200);
  } catch (err) {
    console.error("[micode-feexpay-webhook] unexpected error:", err);
    return jsonResponse({ error: "internal_error" }, 500);
  }
});
