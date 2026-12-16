import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  buildCorsHeaders,
  detectNetworkFromPhone,
  extractSafeCheckoutUrl,
  finalizeMicodePaid,
  generateMicodeReference,
  jsonResponse,
  mapFeexPayErrorMessage,
  MICODE_REGISTRATION_FEE,
  normalizeFeexPayPhone,
  normalizeFeexPayStatus,
  resolveFeexPayConfig,
  sanitizeFeexPayDescription,
  sanitizeText,
  splitFullName,
  SUPPORTED_NETWORKS,
  type SupportedNetworkId,
} from "../_shared/feexpayMicode.ts";

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req, "POST, OPTIONS");
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Méthode non autorisée." }, 405, cors);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(
        { code: "DB_NOT_CONFIGURED", error: "Base de données non configurée." },
        503,
        cors,
      );
    }

    let feexConfig;
    try {
      feexConfig = resolveFeexPayConfig();
    } catch (cfgErr) {
      return jsonResponse(
        { code: "FEEXPAY_NOT_CONFIGURED", error: String(cfgErr) },
        503,
        cors,
      );
    }
    if (!feexConfig) {
      return jsonResponse(
        {
          code: "FEEXPAY_NOT_CONFIGURED",
          error: "FeexPay n'est pas encore configuré sur le serveur.",
        },
        503,
        cors,
      );
    }

    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    const cohorte = String(body.cohorte ?? "").trim().toLowerCase();
    const fullName = sanitizeText(body.fullName, 120);
    const whatsappPhone = sanitizeText(body.phone, 32);
    const rawPaymentPhone = sanitizeText(body.paymentPhone || body.phone, 32);
    const email = String(body.email ?? "").trim().toLowerCase();
    const requestedNetwork = String(body.network ?? "").trim().toLowerCase();

    if (cohorte !== "mobile" && cohorte !== "ordi") {
      return jsonResponse({ error: "Choisis une cohorte valide (Mobile ou Ordi)." }, 400, cors);
    }
    if (fullName.length < 2) {
      return jsonResponse({ error: "Indique ton nom complet." }, 400, cors);
    }
    if (whatsappPhone.replace(/\D/g, "").length < 8) {
      return jsonResponse({ error: "Indique un numéro WhatsApp valide." }, 400, cors);
    }
    if (rawPaymentPhone.replace(/\D/g, "").length < 8) {
      return jsonResponse({ error: "Indique un numéro Mobile Money valide." }, 400, cors);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: "Indique une adresse email valide." }, 400, cors);
    }

    const requestedSpec =
      requestedNetwork in SUPPORTED_NETWORKS
        ? (requestedNetwork as SupportedNetworkId)
        : undefined;
    const normalizedPayPhone = normalizeFeexPayPhone(rawPaymentPhone, requestedSpec);
    const network: SupportedNetworkId | null =
      requestedSpec ?? detectNetworkFromPhone(normalizedPayPhone);

    if (!network) {
      return jsonResponse(
        { error: "Choisis un opérateur Mobile Money valide pour ce pays." },
        400,
        cors,
      );
    }

    const spec = SUPPORTED_NETWORKS[network];
    if (!spec.pattern.test(normalizedPayPhone)) {
      return jsonResponse(
        {
          error: `Numéro ${spec.label} invalide. Exemple attendu : ${spec.example}.`,
        },
        400,
        cors,
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const reference = await generateMicodeReference();
    const cohorteLabel = cohorte === "ordi" ? "MICODE Ordi" : "MICODE Mobile";
    const { firstName, lastName } = splitFullName(fullName);

    const { error: insertErr } = await supabase.from("micode_inscriptions").insert({
      reference,
      cohorte,
      full_name: fullName,
      phone: whatsappPhone,
      email,
      amount: MICODE_REGISTRATION_FEE,
      currency: "XOF",
      status: "pending_payment",
      provider: "feexpay",
      provider_network: network,
    });

    if (insertErr) {
      console.error("[micode-register] insert error:", insertErr.message);
      return jsonResponse({ error: "Impossible d'enregistrer l'inscription." }, 500, cors);
    }

    const returnUrl = `${feexConfig.siteUrl}/micode/confirmation?ref=${encodeURIComponent(reference)}`;
    const cancelUrl = `${feexConfig.siteUrl}/micode/inscription`;

    const feexPayload: Record<string, unknown> = {
      shop: feexConfig.shopId,
      amount: String(MICODE_REGISTRATION_FEE),
      phoneNumber: normalizedPayPhone,
      description: sanitizeFeexPayDescription(`Inscription ${cohorteLabel} ${reference}`),
      callback_info: reference,
      first_name: firstName,
      last_name: lastName,
      email,
      ...(spec.flow === "redirect" ? { return_url: returnUrl, cancel_url: cancelUrl } : {}),
    };

    const feexRes = await fetch(
      `${feexConfig.apiBaseUrl}/api/transactions/public/requesttopay/${network}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${feexConfig.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(feexPayload),
      },
    );

    const feexData = ((await feexRes.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    const providerRef = typeof feexData.reference === "string" ? feexData.reference.trim() : "";

    if (!feexRes.ok || !providerRef) {
      const rawErr = sanitizeText(
        feexData.message ?? feexData.error ?? `HTTP_${feexRes.status}`,
        180,
      );
      console.error("[micode-register] FeexPay error:", feexRes.status, rawErr);
      await supabase
        .from("micode_inscriptions")
        .update({
          status: "failed",
          provider_ref: providerRef || null,
          failure_reason: rawErr,
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      return jsonResponse(
        { error: mapFeexPayErrorMessage(rawErr) },
        feexRes.status >= 400 && feexRes.status < 500 ? feexRes.status : 502,
        cors,
      );
    }

    const txStatus = normalizeFeexPayStatus(feexData.status);
    const payUrl = extractSafeCheckoutUrl(
      feexData.payment_url ?? feexData.paymentUrl ?? feexData.pay_url ?? feexData.url,
      feexConfig.checkoutHosts,
    );

    if (txStatus === "FAILED") {
      const rawReason = sanitizeText(feexData.reason ?? feexData.message ?? "FAILED", 180);
      await supabase
        .from("micode_inscriptions")
        .update({
          status: "failed",
          provider_ref: providerRef,
          failure_reason: rawReason,
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      return jsonResponse({ error: mapFeexPayErrorMessage(rawReason) }, 402, cors);
    }

    await supabase
      .from("micode_inscriptions")
      .update({
        provider_ref: providerRef,
        provider_network: network,
        updated_at: new Date().toISOString(),
      })
      .eq("reference", reference);

    let finalStatus: "pending_payment" | "paid" = "pending_payment";
    if (txStatus === "SUCCESSFUL") {
      const done = await finalizeMicodePaid(supabase, {
        internalRef: reference,
        providerRef,
        network,
        verifiedAmount: MICODE_REGISTRATION_FEE,
      });
      if (done.ok) finalStatus = "paid";
    }

    return jsonResponse(
      {
        ok: true,
        reference,
        amount: MICODE_REGISTRATION_FEE,
        status: finalStatus,
        flow: payUrl ? "redirect" : spec.flow,
        network,
        payUrl: payUrl || null,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error("[micode-register] unexpected error:", err);
    return jsonResponse({ error: "Erreur interne lors de l'inscription." }, 500, cors);
  }
});
