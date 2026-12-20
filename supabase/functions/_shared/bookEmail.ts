import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface BookPurchaseRow {
  reference: string;
  book_id: string;
  book_slug: string | null;
  book_title: string;
  full_name: string;
  phone: string;
  email: string;
  amount: number;
  provider_network: string | null;
  paid_at: string | null;
}

export interface EmailSmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  adminTo: string;
}

const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024; // 12 MB safe under Zoho 25 MB limit

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resolveEmailSmtpConfig(): EmailSmtpConfig | null {
  const host = (Deno.env.get("EMAIL_HOST") ?? "").trim();
  const portRaw = (Deno.env.get("EMAIL_PORT") ?? "465").trim();
  const user = (Deno.env.get("EMAIL_USER") ?? "").trim();
  const password = (Deno.env.get("EMAIL_PASSWORD") ?? "").trim();
  const from = (Deno.env.get("EMAIL_FROM") ?? (user ? `MIDEESSI <${user}>` : "")).trim();
  const adminTo = (Deno.env.get("ADMIN_NOTIFY_EMAIL") ?? user).trim();

  if (!host || !user || !password || !from) {
    return null;
  }
  const port = Number.parseInt(portRaw, 10) || 465;
  return { host, port, user, password, from, adminTo };
}

export function resolveEmailVisuals(
  supabaseUrl: string,
  bookSlug: string,
  coverImage?: string | null,
): { logoUrl: string; mockupUrl: string } {
  const base = supabaseUrl.replace(/\/+$/, "");
  const logoUrl = `${base}/storage/v1/object/public/pdfs/mockups/mideessi-logo-dark.png`;
  const slugClean = (bookSlug || "").trim().toLowerCase();
  if (
    slugClean === "cybersecurite-les-bases-pour-comprendre" ||
    slugClean === "cybersecurite-les-bases-pour-pratiquer"
  ) {
    return {
      logoUrl,
      mockupUrl: `${base}/storage/v1/object/public/pdfs/mockups/${slugClean}-3d.png?v=2`,
    };
  }
  return {
    logoUrl,
    mockupUrl: (coverImage || "").trim() || `${base}/storage/v1/object/public/pdfs/mockups/cybersecurite-les-bases-pour-pratiquer-3d.png?v=2`,
  };
}

export function buildBuyerBookEmailHtml(params: {
  fullName: string;
  bookTitle: string;
  amount: number;
  reference: string;
  downloadUrl: string;
  confirmationUrl: string;
  logoUrl: string;
  mockupUrl: string;
  hasAttachment: boolean;
  bonusBook?: {
    title: string;
    downloadUrl: string;
    mockupUrl: string;
    hasAttachment: boolean;
  } | null;
}): string {
  const safeName = escapeHtml(params.fullName || "Lecteur");
  const safeTitle = escapeHtml(params.bookTitle);
  const safeRef = escapeHtml(params.reference);
  const parsedAmount = Number(params.amount);
  const effectiveAmount = Number.isFinite(parsedAmount) && parsedAmount >= 0 ? parsedAmount : 2000;
  const isFree = effectiveAmount === 0;
  const amountText = `${effectiveAmount.toLocaleString("fr-FR")} FCFA`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle} — MIDEESSI Learn</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFFFF;color:#1E293B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;">
    <tr>
      <td align="center" style="padding:28px 20px 40px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#FFFFFF;">
          <tr>
            <td align="left" style="padding:0 0 22px;">
              <img src="${escapeHtml(params.logoUrl)}" alt="MIDEESSI" height="28" style="display:block;height:28px;width:auto;border:0;outline:none;" />
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:4px 0 26px;">
              ${
                params.bonusBook
                  ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
                      <tr>
                        <td align="center" valign="bottom" style="padding:0 10px;">
                          <img src="${escapeHtml(params.mockupUrl)}" alt="${safeTitle}" width="168" style="display:block;width:168px;max-width:100%;height:auto;border:0;outline:none;background:transparent;" />
                        </td>
                        <td align="center" valign="bottom" style="padding:0 10px;">
                          <img src="${escapeHtml(params.bonusBook.mockupUrl)}" alt="${escapeHtml(params.bonusBook.title)}" width="168" style="display:block;width:168px;max-width:100%;height:auto;border:0;outline:none;background:transparent;" />
                        </td>
                      </tr>
                    </table>`
                  : `<img src="${escapeHtml(params.mockupUrl)}" alt="${safeTitle}" width="210" style="display:block;width:210px;max-width:100%;height:auto;border:0;outline:none;background:transparent;" />`
              }
            </td>
          </tr>
          <tr>
            <td align="left" style="padding:0;font-size:15px;line-height:1.68;color:#1E293B;">
              <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#B45309;">
                ${params.bonusBook ? "MIDEESSI Learn · Pack 2 ebooks" : "MIDEESSI Learn · Confirmation d’achat"}
              </p>
              <h1 style="margin:0 0 18px;font-size:23px;line-height:1.25;font-weight:800;color:#191970;letter-spacing:-0.02em;">
                ${params.bonusBook ? "Tes 2 ebooks Cybersécurité sont prêts." : `Ton ebook « ${safeTitle} » est prêt.`}
              </h1>
              <p style="margin:0 0 14px;color:#1E293B;">
                Bonjour ${safeName},
              </p>
              <p style="margin:0 0 14px;color:#334155;">
                ${
                  isFree
                    ? `Ton accès gratuit via code promo a bien été validé (référence <strong style="color:#0F172A;">${safeRef}</strong>).`
                    : `Merci pour ta confiance. Ton paiement Mobile Money de <strong style="color:#0F172A;">${escapeHtml(amountText)}</strong> a bien été validé (référence <strong style="color:#0F172A;">${safeRef}</strong>).`
                }
              </p>
              <p style="margin:0 0 22px;color:#334155;">
                ${
                  params.bonusBook
                    ? params.hasAttachment
                      ? `Tes deux guides complets au format PDF sont joints directement à cet e-mail (<strong style="color:#0F172A;">${safeTitle}</strong> + en bonus offert <strong style="color:#059669;">${escapeHtml(params.bonusBook.title)}</strong>). Tu peux aussi les télécharger en un clic ci-dessous :`
                      : `Retrouve tes deux guides complets au format PDF (<strong style="color:#0F172A;">${safeTitle}</strong> + bonus offert <strong style="color:#059669;">${escapeHtml(params.bonusBook.title)}</strong>) via les boutons ci-dessous :`
                    : params.hasAttachment
                      ? "Ton guide complet au format PDF est joint directement à cet e-mail. Tu peux aussi le télécharger en un clic ci-dessous :"
                      : "Tu peux télécharger ton guide complet au format PDF directement via le bouton ci-dessous :"
                }
              </p>
              ${
                params.bonusBook
                  ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 26px;">
                      <tr>
                        <td align="left" valign="middle" style="padding:0 10px 8px 0;">
                          <a href="${escapeHtml(params.downloadUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#191970;color:#FFD700;border:1.5px solid #191970;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:999px;white-space:nowrap;">
                            Télécharger Tome 2 (PDF)
                          </a>
                        </td>
                        <td align="left" valign="middle" style="padding:0 0 8px 0;">
                          <a href="${escapeHtml(params.bonusBook.downloadUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#FFFFFF;color:#191970;border:1.5px solid #191970;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:999px;white-space:nowrap;">
                            Télécharger Tome 1 offert (PDF)
                          </a>
                        </td>
                      </tr>
                    </table>`
                  : `<p style="margin:0 0 22px;">
                      <a href="${escapeHtml(params.downloadUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#191970;color:#FFD700;text-decoration:none;font-size:14px;font-weight:700;padding:13px 26px;border-radius:999px;">
                        Télécharger mon ebook (PDF)
                      </a>
                    </p>`
              }
              <p style="margin:0 0 26px;font-size:13px;line-height:1.55;color:#64748B;">
                Le lien direct est valable 1 heure. Conserve ta référence <strong style="color:#334155;">${safeRef}</strong> : tu pourras régénérer le téléchargement à tout moment depuis
                <a href="${escapeHtml(params.confirmationUrl)}" style="color:#191970;text-decoration:underline;">ta page de confirmation</a>.
              </p>
              <div style="border-top:1px solid #E2E8F0;padding-top:18px;font-size:13px;line-height:1.6;color:#64748B;">
                Bonne lecture,<br />
                <strong style="color:#191970;">L’équipe MIDEESSI</strong> · Cotonou, Bénin · <a href="https://mideessi.com" style="color:#64748B;text-decoration:none;">mideessi.com</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildAdminBookSaleEmailHtml(params: {
  fullName: string;
  email: string;
  phone: string;
  network: string | null;
  bookTitle: string;
  amount: number;
  reference: string;
  paidAt: string | null;
  logoUrl: string;
  mockupUrl: string;
  hasAttachment: boolean;
}): string {
  const safeTitle = escapeHtml(params.bookTitle);
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safePhone = escapeHtml(params.phone);
  const waDigits = params.phone.replace(/\D/g, "");
  const safeNetwork = escapeHtml(params.network === "promo" ? "Code promo" : params.network || "Mobile Money");
  const safeRef = escapeHtml(params.reference);
  const parsedAmount = Number(params.amount);
  const effectiveAmount = Number.isFinite(parsedAmount) && parsedAmount >= 0 ? parsedAmount : 2000;
  const isFree = effectiveAmount === 0;
  const amountText = isFree ? "0 FCFA (Offert · Code promo)" : `${effectiveAmount.toLocaleString("fr-FR")} FCFA`;
  const paidDate = params.paidAt
    ? new Date(params.paidAt).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo" })
    : new Date().toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo" });

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Nouvelle vente ebook — ${safeRef}</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFFFF;color:#1E293B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;">
    <tr>
      <td align="center" style="padding:28px 20px 38px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#FFFFFF;">
          <tr>
            <td align="left" style="padding:0 0 20px;">
              <img src="${escapeHtml(params.logoUrl)}" alt="MIDEESSI" height="26" style="display:block;height:26px;width:auto;border:0;outline:none;" />
            </td>
          </tr>
          <tr>
            <td align="left" style="padding:0 0 20px;">
              <img src="${escapeHtml(params.mockupUrl)}" alt="${safeTitle}" width="140" style="display:block;width:140px;height:auto;border:0;outline:none;background:transparent;" />
            </td>
          </tr>
          <tr>
            <td align="left" style="padding:0;font-size:15px;line-height:1.68;color:#1E293B;">
              <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:#059669;">
                ${isFree ? "Exemplaire offert réclamé · 0 FCFA" : `Nouvelle vente confirmée · +${escapeHtml(amountText)}`}
              </p>
              <h1 style="margin:0 0 18px;font-size:21px;line-height:1.3;font-weight:800;color:#191970;">
                ${safeTitle}
              </h1>
              <p style="margin:0 0 18px;color:#334155;">
                Un lecteur vient d’acheter ce guide sur <strong style="color:#0F172A;">mideessi.com</strong> et a reçu ${params.hasAttachment ? "son PDF en pièce jointe + le lien direct" : "son lien de téléchargement"} par e-mail.
              </p>
              <p style="margin:0 0 6px;color:#1E293B;">
                <strong>Client :</strong> ${safeName}<br />
                <strong>Email :</strong> <a href="mailto:${safeEmail}" style="color:#191970;text-decoration:none;">${safeEmail}</a><br />
                <strong>WhatsApp :</strong> ${waDigits ? `<a href="https://wa.me/${waDigits}" style="color:#191970;text-decoration:none;">${safePhone}</a>` : safePhone}<br />
                <strong>Opérateur :</strong> ${safeNetwork}<br />
                <strong>Montant :</strong> ${escapeHtml(amountText)}<br />
                <strong>Référence :</strong> ${safeRef}<br />
                <strong>Date (Cotonou) :</strong> ${escapeHtml(paidDate)}
              </p>
              <div style="border-top:1px solid #E2E8F0;margin-top:22px;padding-top:14px;font-size:12.5px;color:#64748B;">
                Notification automatique · Bibliothèque MIDEESSI Learn
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// deno-lint-ignore no-explicit-any
export async function deliverBookPurchaseEmails(
  supabase: any,
  params: {
    reference: string;
    supabaseUrl: string;
    siteUrl: string;
  },
): Promise<{ sent: boolean; skipped?: boolean; reason?: string }> {
  const smtp = resolveEmailSmtpConfig();
  if (!smtp) {
    console.warn("[bookEmail] SMTP env vars not configured on Edge Function.");
    return { sent: false, reason: "smtp_not_configured" };
  }

  const nowIso = new Date().toISOString();
  const { data: claimed, error: claimErr } = await supabase
    .from("book_purchases")
    .update({
      fulfillment_email_status: "sending",
      updated_at: nowIso,
    })
    .eq("reference", params.reference)
    .eq("status", "paid")
    .in("fulfillment_email_status", ["pending", "failed"])
    .select(
      "reference, book_id, book_slug, book_title, full_name, phone, email, amount, provider_network, paid_at",
    )
    .maybeSingle();

  if (claimErr) {
    console.error("[bookEmail] claim error:", claimErr.message);
    return { sent: false, reason: "claim_error" };
  }
  if (!claimed) {
    return { sent: false, skipped: true, reason: "already_sent_or_sending" };
  }

  const order = claimed as BookPurchaseRow;

  try {
    const [{ data: privFile }, { data: bookMeta }] = await Promise.all([
      supabase
        .from("book_private_files")
        .select("storage_bucket, storage_path")
        .eq("book_id", order.book_id)
        .maybeSingle(),
      supabase
        .from("books")
        .select("cover_image")
        .eq("id", order.book_id)
        .maybeSingle(),
    ]);

    const safeSlug = String(order.book_slug || "guide-mideessi").trim();
    const fileName = `${safeSlug.replace(/[^a-z0-9-_]/gi, "-")}.pdf`;
    const confirmationUrl = `${params.siteUrl.replace(/\/+$/, "")}/librairies/${encodeURIComponent(safeSlug)}/confirmation?ref=${encodeURIComponent(order.reference)}`;

    let downloadUrl = confirmationUrl;
    let attachmentBytes: Uint8Array | null = null;

    const attachmentsList: EmailAttachment[] = [];
    if (privFile?.storage_bucket && privFile?.storage_path) {
      const bucket = String(privFile.storage_bucket);
      const storagePath = String(privFile.storage_path);
      const { data: dlSigned } = await supabase.storage
        .from(bucket)
        .createSignedUrl(storagePath, 3600, { download: fileName });
      if (dlSigned?.signedUrl) {
        downloadUrl = dlSigned.signedUrl;
      }

      const { data: blobData, error: dlErr } = await supabase.storage
        .from(bucket)
        .download(storagePath);
      if (!dlErr && blobData && blobData.size <= MAX_ATTACHMENT_BYTES) {
        attachmentBytes = new Uint8Array(await blobData.arrayBuffer());
        attachmentsList.push({
          filename: fileName,
          contentType: "application/pdf",
          bytes: attachmentBytes,
        });
      }
    }

    const parsedOrderAmount = Number(order.amount);
    const effectiveOrderAmount = Number.isFinite(parsedOrderAmount) && parsedOrderAmount >= 0 ? parsedOrderAmount : 2000;
    const isFreeOrder = effectiveOrderAmount === 0;

    let bonusBookInfo: { title: string; downloadUrl: string; mockupUrl: string; hasAttachment: boolean } | null = null;
    if (!isFreeOrder && effectiveOrderAmount >= 2000 && safeSlug === "cybersecurite-les-bases-pour-pratiquer") {
      const { data: bonusBookRow } = await supabase
        .from("books")
        .select("id, slug, title, cover_image")
        .eq("slug", "cybersecurite-les-bases-pour-comprendre")
        .maybeSingle();

      if (bonusBookRow?.id) {
        const { data: bonusPriv } = await supabase
          .from("book_private_files")
          .select("storage_bucket, storage_path")
          .eq("book_id", bonusBookRow.id)
          .maybeSingle();

        if (bonusPriv?.storage_bucket && bonusPriv?.storage_path) {
          const bBucket = String(bonusPriv.storage_bucket);
          const bPath = String(bonusPriv.storage_path);
          const bFileName = "cybersecurite-les-bases-pour-comprendre.pdf";
          const { data: bonusSigned } = await supabase.storage
            .from(bBucket)
            .createSignedUrl(bPath, 3600, { download: bFileName });

          let bonusAttached = false;
          const { data: bonusBlob, error: bDlErr } = await supabase.storage
            .from(bBucket)
            .download(bPath);
          const currentTotal = attachmentsList.reduce((acc, item) => acc + item.bytes.byteLength, 0);
          if (!bDlErr && bonusBlob && currentTotal + bonusBlob.size <= MAX_ATTACHMENT_BYTES) {
            attachmentsList.push({
              filename: bFileName,
              contentType: "application/pdf",
              bytes: new Uint8Array(await bonusBlob.arrayBuffer()),
            });
            bonusAttached = true;
          }

          const bonusVisuals = resolveEmailVisuals(
            params.supabaseUrl,
            "cybersecurite-les-bases-pour-comprendre",
            bonusBookRow.cover_image ?? null,
          );

          bonusBookInfo = {
            title: String(bonusBookRow.title || "Cybersécurité : Les bases pour comprendre"),
            downloadUrl: bonusSigned?.signedUrl || confirmationUrl,
            mockupUrl: bonusVisuals.mockupUrl,
            hasAttachment: bonusAttached,
          };
        }
      }
    }

    const { logoUrl, mockupUrl } = resolveEmailVisuals(
      params.supabaseUrl,
      safeSlug,
      bookMeta?.cover_image ?? null,
    );

    const hasAttachment = attachmentsList.length > 0;
    const buyerHtml = buildBuyerBookEmailHtml({
      fullName: order.full_name,
      bookTitle: order.book_title,
      amount: order.amount,
      reference: order.reference,
      downloadUrl,
      confirmationUrl,
      logoUrl,
      mockupUrl,
      hasAttachment,
      bonusBook: bonusBookInfo,
    });

    const buyerText = [
      `Bonjour ${order.full_name || "Lecteur"},`,
      "",
      isFreeOrder
        ? `Ton accès offert pour « ${order.book_title} » a bien été validé (référence ${order.reference}).`
        : `Merci pour ton achat. Ton paiement de ${effectiveOrderAmount.toLocaleString("fr-FR")} FCFA pour « ${order.book_title} » a bien été confirmé (référence ${order.reference}).`,
      hasAttachment
        ? "Tu trouveras ton guide complet au format PDF en pièce jointe de cet e-mail."
        : "",
      `Téléchargement direct (valable 1 h) : ${downloadUrl}`,
      bonusBookInfo
        ? `Bonus offert inclus (« ${bonusBookInfo.title} ») : ${bonusBookInfo.downloadUrl}`
        : "",
      `Page de confirmation (pour régénérer un lien si besoin) : ${confirmationUrl}`,
      "",
      "Bonne lecture,",
      "L'équipe MIDEESSI — Cotonou, Bénin",
    ]
      .filter(Boolean)
      .join("\n");

    const adminHtml = buildAdminBookSaleEmailHtml({
      fullName: order.full_name,
      email: order.email,
      phone: order.phone,
      network: order.provider_network,
      bookTitle: order.book_title,
      amount: order.amount,
      reference: order.reference,
      paidAt: order.paid_at,
      logoUrl,
      mockupUrl,
      hasAttachment,
    });

    const adminText = [
      isFreeOrder
        ? "Exemplaire offert réclamé via code promo (0 FCFA)"
        : `Nouvelle vente confirmée (+${effectiveOrderAmount.toLocaleString("fr-FR")} FCFA)`,
      `Guide : ${order.book_title}${bonusBookInfo ? ` + Bonus Tome 1` : ""}`,
      `Client : ${order.full_name}`,
      `Email : ${order.email}`,
      `WhatsApp : ${order.phone}`,
      `Canal : ${order.provider_network === "promo" ? "Code promo" : order.provider_network || "Mobile Money"}`,
      `Référence : ${order.reference}`,
    ].join("\n");

    await sendSmtpMessage(smtp, {
      from: smtp.from,
      to: order.email,
      replyTo: smtp.user,
      subject: bonusBookInfo
        ? `Tes 2 ebooks Cybersécurité — MIDEESSI Learn (${order.reference})`
        : `Ton ebook « ${order.book_title} » — MIDEESSI Learn (${order.reference})`,
      text: buyerText,
      html: buyerHtml,
      ...(attachmentsList.length > 0 ? { attachments: attachmentsList } : {}),
    });

    // Release large PDF buffers before second message
    attachmentBytes = null;
    attachmentsList.length = 0;

    let adminNotified = false;
    try {
      await sendSmtpMessage(smtp, {
        from: smtp.from,
        to: smtp.adminTo,
        replyTo: order.email,
        subject: isFreeOrder
          ? `Exemplaire offert (0 F) — ${order.book_title}`
          : `Nouvelle vente ebook (+${effectiveOrderAmount.toLocaleString("fr-FR")} F) — ${order.book_title}`,
        text: adminText,
        html: adminHtml,
      });
      adminNotified = true;
    } catch (adminErr) {
      console.error("[bookEmail] admin notify error:", adminErr);
    }

    const doneIso = new Date().toISOString();
    await supabase
      .from("book_purchases")
      .update({
        fulfillment_email_status: "sent",
        fulfillment_email_sent_at: doneIso,
        admin_notified_at: adminNotified ? doneIso : null,
        email_last_error: null,
        updated_at: doneIso,
      })
      .eq("reference", order.reference);

    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[bookEmail] delivery error:", msg);
    await supabase
      .from("book_purchases")
      .update({
        fulfillment_email_status: "failed",
        email_last_error: msg.slice(0, 300),
        updated_at: new Date().toISOString(),
      })
      .eq("reference", order.reference);
    return { sent: false, reason: msg };
  }
}

interface EmailAttachment {
  filename: string;
  contentType: string;
  bytes: Uint8Array;
}

interface SmtpMessageInput {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  attachment?: EmailAttachment;
  attachments?: EmailAttachment[];
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function extractEmailAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return sanitizeHeader(match ? match[1] : value);
}

function encodeMimeSubject(subject: string): string {
  const clean = sanitizeHeader(subject);
  return `=?UTF-8?B?${encodeBase64(textEncoder.encode(clean))}?=`;
}

async function writeAll(conn: Deno.Conn, data: Uint8Array): Promise<void> {
  let offset = 0;
  while (offset < data.length) {
    const written = await conn.write(data.subarray(offset));
    if (written <= 0) {
      throw new Error("SMTP socket closed unexpectedly while writing.");
    }
    offset += written;
  }
}

async function writeBase64Wrapped(conn: Deno.Conn, bytes: Uint8Array): Promise<void> {
  // 57 raw bytes encode to exactly 76 base64 characters (RFC 2045 line width) with no padding mid-stream.
  const RAW_CHUNK = 57 * 400; // ~22.8 KB per slice
  for (let offset = 0; offset < bytes.length; offset += RAW_CHUNK) {
    const slice = bytes.subarray(offset, Math.min(offset + RAW_CHUNK, bytes.length));
    const b64 = encodeBase64(slice);
    const lines: string[] = [];
    for (let i = 0; i < b64.length; i += 76) {
      lines.push(b64.slice(i, i + 76));
    }
    await writeAll(conn, textEncoder.encode(`${lines.join("\r\n")}\r\n`));
  }
}

class SmtpLineReader {
  private buffer = "";
  private conn: Deno.Conn;

  constructor(conn: Deno.Conn) {
    this.conn = conn;
  }

  private async nextLine(): Promise<string> {
    const buf = new Uint8Array(4096);
    while (true) {
      const idx = this.buffer.indexOf("\n");
      if (idx !== -1) {
        const line = this.buffer.slice(0, idx).replace(/\r$/, "");
        this.buffer = this.buffer.slice(idx + 1);
        return line;
      }
      const n = await this.conn.read(buf);
      if (n === null) {
        throw new Error("SMTP server closed connection unexpectedly.");
      }
      this.buffer += textDecoder.decode(buf.subarray(0, n));
    }
  }

  async expectCode(expectedCodes: number[], stage: string): Promise<string> {
    const lines: string[] = [];
    while (true) {
      const line = await this.nextLine();
      lines.push(line);
      if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) {
        const code = Number.parseInt(line.slice(0, 3), 10);
        if (!expectedCodes.includes(code)) {
          throw new Error(`SMTP ${stage} failed (${code}): ${lines.join(" | ")}`);
        }
        return lines.join("\n");
      }
    }
  }
}

async function sendSmtpCommand(
  conn: Deno.Conn,
  reader: SmtpLineReader,
  command: string,
  expectedCodes: number[],
  stage: string,
): Promise<string> {
  await writeAll(conn, textEncoder.encode(`${command}\r\n`));
  return await reader.expectCode(expectedCodes, stage);
}

async function sendSmtpMessage(
  smtp: EmailSmtpConfig,
  msg: SmtpMessageInput,
): Promise<void> {
  let conn: Deno.Conn;
  if (smtp.port === 465) {
    conn = await Deno.connectTls({ hostname: smtp.host, port: smtp.port });
  } else {
    const plain = await Deno.connect({ hostname: smtp.host, port: smtp.port });
    const preReader = new SmtpLineReader(plain);
    await preReader.expectCode([220], "greeting");
    await sendSmtpCommand(plain, preReader, "EHLO mideessi.com", [250], "EHLO");
    await sendSmtpCommand(plain, preReader, "STARTTLS", [220], "STARTTLS");
    conn = await Deno.startTls(plain, { hostname: smtp.host });
  }

  try {
    const reader = new SmtpLineReader(conn);
    if (smtp.port === 465) {
      await reader.expectCode([220], "greeting");
    }

    await sendSmtpCommand(conn, reader, "EHLO mideessi.com", [250], "EHLO");
    await sendSmtpCommand(conn, reader, "AUTH LOGIN", [334], "AUTH LOGIN");
    await sendSmtpCommand(
      conn,
      reader,
      encodeBase64(textEncoder.encode(smtp.user)),
      [334],
      "AUTH USER",
    );
    await sendSmtpCommand(
      conn,
      reader,
      encodeBase64(textEncoder.encode(smtp.password)),
      [235],
      "AUTH PASS",
    );

    const fromAddr = extractEmailAddress(msg.from);
    const toAddr = extractEmailAddress(msg.to);
    await sendSmtpCommand(conn, reader, `MAIL FROM:<${fromAddr}>`, [250], "MAIL FROM");
    await sendSmtpCommand(conn, reader, `RCPT TO:<${toAddr}>`, [250, 251], "RCPT TO");
    await sendSmtpCommand(conn, reader, "DATA", [354], "DATA");

    const uid = crypto.randomUUID().replace(/-/g, "");
    const mixedBoundary = `----=_MIDEESSI_MIXED_${uid}`;
    const altBoundary = `----=_MIDEESSI_ALT_${uid}`;
    const domain = fromAddr.split("@")[1] || "mideessi.com";
    const allAttachments: EmailAttachment[] = [
      ...(msg.attachments ?? []),
      ...(msg.attachment ? [msg.attachment] : []),
    ];
    const hasAttachments = allAttachments.length > 0;
    const headers: string[] = [
      `From: ${sanitizeHeader(msg.from)}`,
      `To: ${sanitizeHeader(msg.to)}`,
      ...(msg.replyTo ? [`Reply-To: ${sanitizeHeader(msg.replyTo)}`] : []),
      `Subject: ${encodeMimeSubject(msg.subject)}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${uid}@${domain}>`,
      "MIME-Version: 1.0",
      ...(hasAttachments
        ? [`Content-Type: multipart/mixed; boundary="${mixedBoundary}"`]
        : [`Content-Type: multipart/alternative; boundary="${altBoundary}"`]),
      "",
    ];
    await writeAll(conn, textEncoder.encode(`${headers.join("\r\n")}\r\n`));

    if (hasAttachments) {
      await writeAll(
        conn,
        textEncoder.encode(
          `--${mixedBoundary}\r\nContent-Type: multipart/alternative; boundary="${altBoundary}"\r\n\r\n`,
        ),
      );
    }

    await writeAll(
      conn,
      textEncoder.encode(
        `--${altBoundary}\r\nContent-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n`,
      ),
    );
    await writeBase64Wrapped(conn, textEncoder.encode(msg.text));

    await writeAll(
      conn,
      textEncoder.encode(
        `\r\n--${altBoundary}\r\nContent-Type: text/html; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n`,
      ),
    );
    await writeBase64Wrapped(conn, textEncoder.encode(msg.html));
    await writeAll(conn, textEncoder.encode(`\r\n--${altBoundary}--\r\n`));

    if (hasAttachments) {
      for (const att of allAttachments) {
        const safeFile = att.filename.replace(/["\\\r\n]/g, "");
        await writeAll(
          conn,
          textEncoder.encode(
            `\r\n--${mixedBoundary}\r\nContent-Type: ${att.contentType}; name="${safeFile}"\r\nContent-Disposition: attachment; filename="${safeFile}"\r\nContent-Transfer-Encoding: base64\r\n\r\n`,
          ),
        );
        await writeBase64Wrapped(conn, att.bytes);
      }
      await writeAll(conn, textEncoder.encode(`\r\n--${mixedBoundary}--\r\n`));
    }

    await sendSmtpCommand(conn, reader, "\r\n.", [250], "DATA END");
    try {
      await sendSmtpCommand(conn, reader, "QUIT", [221], "QUIT");
    } catch {
      // Ignore QUIT close errors after 250 OK
    }
  } finally {
    try {
      conn.close();
    } catch {
      // Already closed
    }
  }
}
