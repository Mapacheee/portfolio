const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_SUBMIT_DELAY_MS = 1500;
const RESEND_ENDPOINT = "https://api.resend.com/emails";

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function cleanEnv(value) {
  if (typeof value !== "string") return "";
  let cleaned = value.replace(/[\r\n]+/g, "").trim();
  if (
    cleaned.length >= 2 &&
    ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isAllowedOrigin(origin) {
  if (!origin) return true;

  try {
    const url = new URL(origin);
    if (
      url.protocol === "https:" &&
      (url.hostname === "bisasmendi.dev" ||
        url.hostname === "www.bisasmendi.dev" ||
        url.hostname.endsWith(".vercel.app"))
    ) {
      return true;
    }

    if (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

export async function POST(request) {
  if (!isAllowedOrigin(request.headers.get("origin"))) {
    return json({ ok: false, code: "forbidden" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, code: "invalid_json" }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ ok: false, code: "invalid_json" }, 400);
  }

  // Silent success for bots filling the honeypot or submitting unrealistically fast.
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return json({ ok: true }, 200);
  }
  if (
    typeof body.startedAt === "number" &&
    Number.isFinite(body.startedAt) &&
    Date.now() - body.startedAt < MIN_SUBMIT_DELAY_MS
  ) {
    return json({ ok: true }, 200);
  }

  const name =
    typeof body.name === "string" ? body.name.replace(/[\r\n]+/g, " ").trim() : "";
  const email =
    typeof body.email === "string" ? body.email.replace(/[\r\n]+/g, "").trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const lang = body.lang === "en" ? "en" : "es";

  if (
    name.length < 2 ||
    name.length > 100 ||
    email.length > 160 ||
    !EMAIL_PATTERN.test(email) ||
    message.length < 10 ||
    message.length > 4000
  ) {
    return json({ ok: false, code: "invalid_input" }, 400);
  }

  const apiKey = cleanEnv(process.env.RESEND_API_KEY);
  const toEmail = cleanEnv(process.env.CONTACT_TO_EMAIL) || "contact@bisasmendi.dev";
  const fromEmail =
    cleanEnv(process.env.CONTACT_FROM_EMAIL) ||
    "Portafolio <contact@bisasmendi.dev>";

  if (!apiKey) {
    console.error("[contact] Missing RESEND_API_KEY");
    return json({ ok: false, code: "not_configured" }, 503);
  }

  const text = [
    `Nombre: ${name}`,
    `Correo: ${email}`,
    `Idioma: ${lang.toUpperCase()}`,
    "",
    message,
  ].join("\n");

  const html = [
    '<div style="font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;line-height:1.55;color:#111">',
    '<h2 style="margin:0 0 12px;font-size:18px">Nuevo mensaje desde bisasmendi.dev</h2>',
    `<p style="margin:0 0 4px"><strong>Nombre:</strong> ${escapeHtml(name)}</p>`,
    `<p style="margin:0 0 4px"><strong>Correo:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>`,
    `<p style="margin:0 0 16px"><strong>Idioma:</strong> ${lang.toUpperCase()}</p>`,
    `<div style="padding:12px 14px;border-left:3px solid #4d8f4a;background:#f4f8f4">${escapeHtml(message).replaceAll("\n", "<br>")}</div>`,
    "</div>",
  ].join("");

  try {
    const resendRes = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[bisasmendi.dev] Mensaje de ${name}`,
        text,
        html,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      console.error("[contact] Resend error", resendRes.status, errText);
      return json({ ok: false, code: "send_failed" }, 502);
    }
  } catch (err) {
    console.error("[contact] Request failed", err);
    return json({ ok: false, code: "send_failed" }, 502);
  }

  return json({ ok: true }, 200);
}
