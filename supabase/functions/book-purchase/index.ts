import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { deliverBookPurchaseEmails } from "../_shared/bookEmail.ts";
import { extractMetaClientContext, sendMetaCapiBookEvent } from "../_shared/metaCapi.ts";
import {
  buildCorsHeaders,
  detectNetworkFromPhone,
  extractSafeCheckoutUrl,
  jsonResponse,
  mapFeexPayErrorMessage,
  normalizeFeexPayPhone,
  normalizeFeexPayStatus,
  resolveFeexPayConfig,
  sanitizeFeexPayDescription,
  sanitizeText,
  splitFullName,
  SUPPORTED_NETWORKS,
  type SupportedNetworkId,
} from "../_shared/feexpayMicode.ts";

const MIN_BOOK_PRICE = 2000;

function generateBookReference(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `LIB-${hex}`;
}

// deno-lint-ignore no-explicit-any
async function finalizeBookPaid(
  supabase: any,
  params: {
    internalRef: string;
    providerRef: string;
    network: string;
    verifiedAmount: number;
    expectedAmount: number;
  },
): Promise<{ ok: boolean; reason?: string }> {
  if (!Number.isFinite(params.verifiedAmount) || params.verifiedAmount < params.expectedAmount) {
    return { ok: false, reason: "amount_mismatch" };
  }
  const { error } = await supabase
    .from("book_purchases")
    .update({
      status: "paid",
      provider_ref: params.providerRef || null,
      provider_network: params.network || null,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("reference", params.internalRef)
    .eq("status", "pending_payment");

  if (error) {
    console.error("[book-purchase] finalizeBookPaid error:", error.message);
    return { ok: false, reason: "db_error" };
  }
  return { ok: true };
}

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

    const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
    const action = sanitizeText(body.action, 40).toLowerCase();
    const bookSlug = sanitizeText(body.bookSlug ?? body.slug, 140).toLowerCase();
    const promoCode = sanitizeText(body.promoCode, 40).toUpperCase();

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    if (action === "check_promo") {
      if (!bookSlug || !promoCode) {
        return jsonResponse({ ok: false, error: "Saisis un code promo." }, 400, cors);
      }
      const { data: bookRow } = await supabase
        .from("books")
        .select("id, slug, price")
        .eq("slug", bookSlug)
        .maybeSingle();
      if (!bookRow) {
        return jsonResponse({ ok: false, error: "Guide introuvable." }, 404, cors);
      }
      const baseAmount = Math.max(MIN_BOOK_PRICE, Number(bookRow.price) || MIN_BOOK_PRICE);

      const { data: promo } = await supabase
        .from("book_promo_codes")
        .select("code, book_slug, discount_type, discount_value, max_uses, used_count, is_active")
        .eq("code", promoCode)
        .maybeSingle();

      if (!promo || !promo.is_active) {
        return jsonResponse({ ok: false, reason: "INVALID_CODE", error: "Code promo invalide ou expiré." }, 404, cors);
      }
      if (promo.book_slug && String(promo.book_slug).toLowerCase() !== String(bookRow.slug || bookSlug).toLowerCase()) {
        return jsonResponse({ ok: false, reason: "WRONG_BOOK", error: "Ce code n’est pas valable pour ce guide." }, 400, cors);
      }
      const usedCount = Number(promo.used_count || 0);
      const maxUses = Number(promo.max_uses || 0);
      if (usedCount >= maxUses) {
        return jsonResponse(
          {
            ok: false,
            reason: "EXHAUSTED",
            promoExhausted: true,
            usedCount,
            maxUses,
            error: `Les ${maxUses} exemplaires offerts avec le code ${promo.code} ont déjà été réclamés. Tarif actuel : ${baseAmount.toLocaleString("fr-FR")} FCFA.`,
          },
          409,
          cors,
        );
      }

      const finalAmount =
        promo.discount_type === "free"
          ? 0
          : promo.discount_type === "percent"
            ? Math.max(0, Math.round(baseAmount * (1 - Number(promo.discount_value || 0) / 100)))
            : Math.max(0, baseAmount - Number(promo.discount_value || 0));

      return jsonResponse(
        {
          ok: true,
          valid: true,
          code: promo.code,
          finalAmount,
          baseAmount,
          usedCount,
          maxUses,
          remaining: Math.max(maxUses - usedCount, 0),
        },
        200,
        cors,
      );
    }

    const fullName = sanitizeText(body.fullName, 120);
    const whatsappPhone = sanitizeText(body.phone, 32);
    const rawPaymentPhone = sanitizeText(body.paymentPhone || body.phone, 32);
    const email = String(body.email ?? "").trim().toLowerCase();
    const requestedNetwork = String(body.network ?? "").trim().toLowerCase();
    const checkoutEventId = sanitizeText(body.checkoutEventId, 80);
    const metaCtx = extractMetaClientContext(req, body.metaTracking);

    if (!bookSlug) {
      return jsonResponse({ error: "Livre non précisé." }, 400, cors);
    }
    if (fullName.length < 2) {
      return jsonResponse({ error: "Indique ton nom complet." }, 400, cors);
    }
    if (whatsappPhone.replace(/\D/g, "").length < 8) {
      return jsonResponse({ error: "Indique un numéro WhatsApp valide." }, 400, cors);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: "Indique une adresse email valide." }, 400, cors);
    }

    const { data: book, error: bookErr } = await supabase
      .from("books")
      .select("id, slug, title, price")
      .eq("slug", bookSlug)
      .maybeSingle();

    if (bookErr || !book) {
      return jsonResponse({ error: "Guide introuvable dans la bibliothèque." }, 404, cors);
    }

    const baseAmount = Math.max(MIN_BOOK_PRICE, Number(book.price) || MIN_BOOK_PRICE);
    let amount = baseAmount;
    let appliedPromoCode: string | null = null;

    if (promoCode) {
      const reference = generateBookReference();
      const { data: claimRes, error: claimErr } = await supabase.rpc("claim_book_promo_code", {
        p_code: promoCode,
        p_book_slug: String(book.slug || bookSlug),
        p_email: email,
        p_phone: whatsappPhone,
        p_reference: reference,
      });

      if (claimErr) {
        console.error("[book-purchase] promo claim rpc error:", claimErr.message);
        return jsonResponse({ error: "Erreur lors de la vérification du code promo." }, 500, cors);
      }

      const claim = (claimRes || {}) as Record<string, unknown>;
      if (!claim.ok) {
        const reason = String(claim.reason ?? "INVALID_CODE");
        if (reason === "EXHAUSTED") {
          const maxUses = Number(claim.max_uses ?? 3);
          return jsonResponse(
            {
              code: "EXHAUSTED",
              promoExhausted: true,
              error: `Les ${maxUses} exemplaires offerts avec le code ${promoCode} ont déjà été réclamés. Tarif actuel : ${baseAmount.toLocaleString("fr-FR")} FCFA.`,
            },
            409,
            cors,
          );
        }
        if (reason === "ALREADY_REDEEMED") {
          return jsonResponse(
            {
              code: "ALREADY_REDEEMED",
              error: `Tu as déjà utilisé le code ${promoCode} avec cet e-mail ou ce numéro WhatsApp.`,
            },
            409,
            cors,
          );
        }
        if (reason === "WRONG_BOOK") {
          return jsonResponse(
            { code: "WRONG_BOOK", error: "Ce code promo n’est pas valable pour ce guide." },
            400,
            cors,
          );
        }
        return jsonResponse({ code: "INVALID_CODE", error: "Code promo invalide." }, 400, cors);
      }

      const discountType = String(claim.discount_type ?? "free");
      const discountValue = Number(claim.discount_value ?? 0);
      const promoAmount =
        discountType === "free"
          ? 0
          : discountType === "percent"
            ? Math.max(0, Math.round(baseAmount * (1 - discountValue / 100)))
            : Math.max(0, baseAmount - discountValue);

      if (promoAmount === 0) {
        const paidAt = new Date().toISOString();
        const { error: promoInsertErr } = await supabase.from("book_purchases").insert({
          reference,
          book_id: book.id,
          book_slug: String(book.slug || bookSlug),
          book_title: String(book.title),
          full_name: fullName,
          phone: whatsappPhone,
          email,
          amount: 0,
          currency: "XOF",
          status: "paid",
          provider: "promo",
          provider_network: "promo",
          promo_code: promoCode,
          paid_at: paidAt,
          meta_fbp: metaCtx.fbp,
          meta_fbc: metaCtx.fbc,
          meta_source_url: metaCtx.sourceUrl,
          meta_client_ip: metaCtx.clientIp,
          meta_user_agent: metaCtx.userAgent,
        });

        if (promoInsertErr) {
          console.error("[book-purchase] promo order insert error:", promoInsertErr.message);
          return jsonResponse({ error: "Impossible d'enregistrer ta demande." }, 500, cors);
        }

        const siteUrl = (Deno.env.get("SITE_URL") ?? "https://mideessi.com").replace(/\/+$/, "");
        await deliverBookPurchaseEmails(supabase, {
          reference,
          supabaseUrl,
          siteUrl,
        });

        return jsonResponse(
          {
            ok: true,
            reference,
            bookSlug: String(book.slug || bookSlug),
            bookTitle: String(book.title),
            amount: 0,
            status: "paid",
            flow: "promo_free",
            promoCode,
          },
          200,
          cors,
        );
      }
      amount = promoAmount;
      appliedPromoCode = promoCode;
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

    if (rawPaymentPhone.replace(/\D/g, "").length < 8) {
      return jsonResponse({ error: "Indique un numéro Mobile Money valide." }, 400, cors);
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

    const reference = generateBookReference();
    const { firstName, lastName } = splitFullName(fullName);

    const { error: insertErr } = await supabase.from("book_purchases").insert({
      reference,
      book_id: book.id,
      book_slug: String(book.slug || bookSlug),
      book_title: String(book.title),
      full_name: fullName,
      phone: whatsappPhone,
      email,
      amount,
      currency: "XOF",
      status: "pending_payment",
      provider: "feexpay",
      provider_network: network,
      ...(appliedPromoCode ? { promo_code: appliedPromoCode } : {}),
      meta_fbp: metaCtx.fbp,
      meta_fbc: metaCtx.fbc,
      meta_source_url: metaCtx.sourceUrl,
      meta_client_ip: metaCtx.clientIp,
      meta_user_agent: metaCtx.userAgent,
    });

    if (insertErr) {
      console.error("[book-purchase] insert error:", insertErr.message);
      return jsonResponse({ error: "Impossible d'enregistrer la commande." }, 500, cors);
    }

    const safeSlug = encodeURIComponent(String(book.slug || bookSlug));
    const returnUrl = `${feexConfig.siteUrl}/librairies/${safeSlug}/confirmation?ref=${encodeURIComponent(reference)}`;
    const cancelUrl = `${feexConfig.siteUrl}/librairies/${safeSlug}/achat`;

    const feexPayload: Record<string, unknown> = {
      shop: feexConfig.shopId,
      amount: String(amount),
      phoneNumber: normalizedPayPhone,
      description: sanitizeFeexPayDescription(`Achat guide ${reference}`),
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
      console.error("[book-purchase] FeexPay error:", feexRes.status, rawErr);
      await supabase
        .from("book_purchases")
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
        .from("book_purchases")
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
      .from("book_purchases")
      .update({
        provider_ref: providerRef,
        provider_network: network,
        updated_at: new Date().toISOString(),
      })
      .eq("reference", reference);

    let finalStatus: "pending_payment" | "paid" = "pending_payment";
    if (txStatus === "SUCCESSFUL") {
      const done = await finalizeBookPaid(supabase, {
        internalRef: reference,
        providerRef,
        network,
        verifiedAmount: amount,
        expectedAmount: amount,
      });
      if (done.ok) {
        finalStatus = "paid";
        await Promise.all([
          deliverBookPurchaseEmails(supabase, {
            reference,
            supabaseUrl,
            siteUrl: feexConfig.siteUrl,
          }),
          sendMetaCapiBookEvent({
            supabase,
            eventName: "Purchase",
            reference,
            bookSlug: String(book.slug || bookSlug),
            bookTitle: String(book.title),
            amount,
            email,
            phone: whatsappPhone,
            fullName,
            fbp: metaCtx.fbp,
            fbc: metaCtx.fbc,
            sourceUrl: metaCtx.sourceUrl,
            clientIp: metaCtx.clientIp,
            userAgent: metaCtx.userAgent,
          }),
        ]);
      }
    }

    await sendMetaCapiBookEvent({
      supabase,
      eventName: "InitiateCheckout",
      reference,
      eventId: checkoutEventId || reference,
      bookSlug: String(book.slug || bookSlug),
      bookTitle: String(book.title),
      amount,
      email,
      phone: whatsappPhone,
      fullName,
      fbp: metaCtx.fbp,
      fbc: metaCtx.fbc,
      sourceUrl: metaCtx.sourceUrl,
      clientIp: metaCtx.clientIp,
      userAgent: metaCtx.userAgent,
    });

    return jsonResponse(
      {
        ok: true,
        reference,
        bookSlug: String(book.slug || bookSlug),
        bookTitle: String(book.title),
        amount,
        status: finalStatus,
        flow: payUrl ? "redirect" : spec.flow,
        network,
        payUrl: payUrl || null,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error("[book-purchase] unexpected error:", err);
    return jsonResponse({ error: "Erreur interne lors de l'achat." }, 500, cors);
  }
});
