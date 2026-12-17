import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { deliverBookPurchaseEmails } from "../_shared/bookEmail.ts";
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
      .select("reference, status, book_id, book_slug, book_title, full_name, amount, provider_ref")
      .eq("reference", reference)
      .maybeSingle();

    if (error || !data) {
      return jsonResponse({ error: "Achat introuvable." }, 404, cors);
    }

    let currentStatus = String(data.status ?? "pending_payment");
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
            await supabase
              .from("book_purchases")
              .update({
                status: "failed",
                failure_reason: check.reason || "FAILED",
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

    if (currentStatus === "paid") {
      const siteUrl = (Deno.env.get("SITE_URL") ?? "https://mideessi.com").replace(/\/+$/, "");
      await deliverBookPurchaseEmails(supabase, {
        reference: String(data.reference),
        supabaseUrl,
        siteUrl,
      });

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
    }

    return jsonResponse(
      {
        reference: data.reference,
        status: currentStatus,
        bookSlug: data.book_slug,
        bookTitle: data.book_title,
        fullName: data.full_name,
        amount: data.amount,
        downloadUrl,
        viewUrl,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error("[book-status] unexpected error:", err);
    return jsonResponse({ error: "Erreur interne." }, 500, cors);
  }
});
