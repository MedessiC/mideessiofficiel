import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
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
    const internalRef = /^MIC-[A-Z0-9]{8}$/.test(candidateInternal) ? candidateInternal : "";
    const providerRef = sanitizeText(payload.reference ?? "", 120);

    // Ignore events from other products (e.g. Essor tickets) on the shared FeexPay shop
    if (!internalRef && !providerRef) {
      return jsonResponse({ received: true, ignored: true }, 200);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    if (!internalRef && providerRef) {
      const { data: match } = await supabase
        .from("micode_inscriptions")
        .select("reference")
        .eq("provider_ref", providerRef)
        .maybeSingle();
      if (!match) {
        return jsonResponse({ received: true, ignored: "not_micode" }, 200);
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
