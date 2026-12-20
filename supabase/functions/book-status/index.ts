import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { deliverBookPurchaseEmails } from "../_shared/bookEmail.ts";
import { sendMetaCapiBookEvent } from "../_shared/metaCapi.ts";
import {
  buildCorsHeaders,
  fetchFeexPayStatus,
  jsonResponse,
  resolveFeexPayConfig,
} from "../_shared/feexpayMicode.ts";

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req, "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "GET" && req.method !== "POST") {
    return jsonResponse({ error: "Méthode non autorisée." }, 405, cors);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Base de données non configurée." }, 503, cors);
    }

    let rawRef = "";
    if (req.method === "GET") {
      const url = new URL(req.url);
      rawRef = url.searchParams.get("ref") ?? url.searchParams.get("reference") ?? "";
    } else {
      const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
      rawRef = String(body.ref ?? body.reference ?? "");
    }

    const reference = rawRef.trim().toUpperCase();
    if (!/^LIB-[A-Z0-9]{8}$/.test(reference)) {
      return jsonResponse({ error: "Référence invalide." }, 400, cors);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data, error } = await supabase
      .from("book_purchases")
      .select(
        "reference, status, book_id, book_slug, book_title, full_name, phone, email, amount, provider_ref, failure_reason, meta_fbp, meta_fbc, meta_source_url, meta_client_ip, meta_user_agent",
      )
      .eq("reference", reference)
      .maybeSingle();

    if (error || !data) {
      return jsonResponse({ error: "Achat introuvable." }, 404, cors);
    }

    let currentStatus = String(data.status ?? "pending_payment");
    let failureReason = String(data.failure_reason ?? "");
    const expectedAmount = Number(data.amount || 2000);

    if (currentStatus === "pending_payment" && data.provider_ref) {
      const feexConfig = resolveFeexPayConfig();
      if (feexConfig) {
        const check = await fetchFeexPayStatus(feexConfig, String(data.provider_ref)).catch(
          () => ({ ok: false, status: "PENDING" as const, amount: 0, shop: "", network: "", reason: "" }),
        );
        if (check.ok && (!check.shop || check.shop === feexConfig.shopId)) {
          if (check.status === "SUCCESSFUL") {
            const verifiedAmount = check.amount > 0 ? check.amount : expectedAmount;
            if (verifiedAmount >= expectedAmount) {
              const { error: updErr } = await supabase
                .from("book_purchases")
                .update({
                  status: "paid",
                  provider_network: check.network || null,
                  paid_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                })
                .eq("reference", data.reference)
                .eq("status", "pending_payment");
              if (!updErr) currentStatus = "paid";
            }
          } else if (check.status === "FAILED") {
            failureReason = check.reason || "FAILED";
            await supabase
              .from("book_purchases")
              .update({
                status: "failed",
                failure_reason: failureReason,
                updated_at: new Date().toISOString(),
              })
              .eq("reference", data.reference)
              .eq("status", "pending_payment");
            currentStatus = "failed";
          }
        }
      }
    }

    let downloadUrl: string | null = null;
    let viewUrl: string | null = null;
    let bonusBook: {
      slug: string;
      title: string;
      downloadUrl: string | null;
      viewUrl: string | null;
    } | null = null;

    if (currentStatus === "paid") {
      const siteUrl = (Deno.env.get("SITE_URL") ?? "https://mideessi.com").replace(/\/+$/, "");
      const paidAmount = Number(data.amount ?? 0);
      await Promise.all([
        deliverBookPurchaseEmails(supabase, {
          reference: String(data.reference),
          supabaseUrl,
          siteUrl,
        }),
        ...(paidAmount > 0
          ? [
              sendMetaCapiBookEvent({
                supabase,
                eventName: "Purchase",
                reference: String(data.reference),
                bookSlug: String(data.book_slug ?? ""),
                bookTitle: String(data.book_title ?? "Guide MIDEESSI"),
                amount: paidAmount,
                email: data.email ? String(data.email) : null,
                phone: data.phone ? String(data.phone) : null,
                fullName: data.full_name ? String(data.full_name) : null,
                fbp: data.meta_fbp ? String(data.meta_fbp) : null,
                fbc: data.meta_fbc ? String(data.meta_fbc) : null,
                sourceUrl: data.meta_source_url ? String(data.meta_source_url) : null,
                clientIp: data.meta_client_ip ? String(data.meta_client_ip) : null,
                userAgent: data.meta_user_agent ? String(data.meta_user_agent) : null,
              }),
            ]
          : []),
      ]);

      const { data: privFile } = await supabase
        .from("book_private_files")
        .select("storage_bucket, storage_path")
        .eq("book_id", data.book_id)
        .maybeSingle();

      if (privFile?.storage_bucket && privFile?.storage_path) {
        const fileName = `${String(data.book_slug || "guide-mideessi").replace(/[^a-z0-9-_]/gi, "-")}.pdf`;
        const { data: dlSigned } = await supabase.storage
          .from(String(privFile.storage_bucket))
          .createSignedUrl(String(privFile.storage_path), 3600, { download: fileName });
        const { data: viewSigned } = await supabase.storage
          .from(String(privFile.storage_bucket))
          .createSignedUrl(String(privFile.storage_path), 3600);
        downloadUrl = dlSigned?.signedUrl ?? null;
        viewUrl = viewSigned?.signedUrl ?? null;
      }

      if (paidAmount >= 2000 && String(data.book_slug || "") === "cybersecurite-les-bases-pour-pratiquer") {
        const { data: bonusBookRow } = await supabase
          .from("books")
          .select("id, slug, title")
          .eq("slug", "cybersecurite-les-bases-pour-comprendre")
          .maybeSingle();

        if (bonusBookRow?.id) {
          const { data: bonusPriv } = await supabase
            .from("book_private_files")
            .select("storage_bucket, storage_path")
            .eq("book_id", bonusBookRow.id)
            .maybeSingle();

          if (bonusPriv?.storage_bucket && bonusPriv?.storage_path) {
            const bFileName = "cybersecurite-les-bases-pour-comprendre.pdf";
            const { data: bDlSigned } = await supabase.storage
              .from(String(bonusPriv.storage_bucket))
              .createSignedUrl(String(bonusPriv.storage_path), 3600, { download: bFileName });
            const { data: bViewSigned } = await supabase.storage
              .from(String(bonusPriv.storage_bucket))
              .createSignedUrl(String(bonusPriv.storage_path), 3600);
            bonusBook = {
              slug: String(bonusBookRow.slug),
              title: String(bonusBookRow.title || "Cybersécurité : Les bases pour comprendre"),
              downloadUrl: bDlSigned?.signedUrl ?? null,
              viewUrl: bViewSigned?.signedUrl ?? null,
            };
          }
        }
      }
    }

    return jsonResponse(
      {
        reference: data.reference,
        status: currentStatus,
        bookSlug: data.book_slug,
        bookTitle: data.book_title,
        fullName: data.full_name,
        amount: data.amount,
        failureReason: currentStatus === "failed" ? (failureReason || null) : null,
        downloadUrl,
        viewUrl,
        bonusBook,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error("[book-status] unexpected error:", err);
    return jsonResponse({ error: "Erreur interne." }, 500, cors);
  }
});
