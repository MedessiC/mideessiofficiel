import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  buildCorsHeaders,
  fetchFeexPayStatus,
  finalizeMicodePaid,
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
    if (!/^MIC-[A-Z0-9]{8}$/.test(reference)) {
      return jsonResponse({ error: "Référence invalide." }, 400, cors);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data, error } = await supabase
      .from("micode_inscriptions")
      .select("reference, status, cohorte, full_name, amount, provider_ref")
      .eq("reference", reference)
      .maybeSingle();

    if (error || !data) {
      return jsonResponse({ error: "Inscription introuvable." }, 404, cors);
    }

    let currentStatus = String(data.status ?? "pending_payment");

    if (currentStatus === "pending_payment" && data.provider_ref) {
      const feexConfig = resolveFeexPayConfig();
      if (feexConfig) {
        const check = await fetchFeexPayStatus(feexConfig, String(data.provider_ref)).catch(
          () => ({ ok: false, status: "PENDING" as const, amount: 0, shop: "", network: "", reason: "" }),
        );
        if (check.ok && (!check.shop || check.shop === feexConfig.shopId)) {
          if (check.status === "SUCCESSFUL") {
            const result = await finalizeMicodePaid(supabase, {
              internalRef: String(data.reference),
              providerRef: String(data.provider_ref),
              network: check.network,
              verifiedAmount: check.amount > 0 ? check.amount : Number(data.amount || 0),
            });
            if (result.ok) currentStatus = "paid";
          } else if (check.status === "FAILED") {
            await supabase
              .from("micode_inscriptions")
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

    return jsonResponse(
      {
        reference: data.reference,
        status: currentStatus,
        cohorte: data.cohorte,
        fullName: data.full_name,
        amount: data.amount,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error("[micode-status] unexpected error:", err);
    return jsonResponse({ error: "Erreur interne." }, 500, cors);
  }
});
