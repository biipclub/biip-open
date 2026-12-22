import type { Env } from "../env";
import { Oops } from "../lib/errors";

const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const DISPLAY = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MINUTES = 10;

const escape = (v: string) => v.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export function codeMail(code: string, email: string, origin: string) {
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>seu código do biip club</title>
<style>
  @media (prefers-color-scheme: dark) {
    .canvas { background: #171614 !important; }
    .card { background: #201e1b !important; box-shadow: 0 0 0 1px #282622 !important; }
    .text { color: #efebe4 !important; }
    .mute { color: #a19a8f !important; }
    .faint { color: #6b655c !important; }
    .digit { background: #332a19 !important; color: #f2c862 !important; }
    .rule { border-color: #282622 !important; }
  }
</style>
</head>
<body class="canvas" style="margin:0;padding:0;background:#f6f2eb;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${code} é o seu código pra entrar no biip club. Vale por ${MINUTES} minutos.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="canvas" style="background:#f6f2eb;">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;">
        <tr>
          <td align="center" style="padding-bottom:20px;">
            <table role="presentation" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding-right:8px;"><img src="${origin}/biipo/logo-64.png" width="28" height="28" alt="" style="display:block;border:0;"></td>
                <td class="text" style="font-family:${DISPLAY};font-size:16px;font-weight:600;color:#2b2722;">biip <span style="font-weight:400;opacity:0.55;">club</span></td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="card" style="background:#fdfbf7;border-radius:28px;box-shadow:0 1px 2px rgba(43,39,34,0.04),0 0 0 1px #e8e2d7;padding:36px 28px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center" class="text" style="font-family:${DISPLAY};font-size:26px;line-height:1.2;font-weight:600;color:#2b2722;padding-bottom:8px;">Seu código chegou</td>
              </tr>
              <tr>
                <td align="center" class="mute" style="font-family:${FONT};font-size:15px;line-height:1.55;color:#756d62;padding-bottom:28px;">
                  Cola ele na tela de entrada do biip club. Vale por ${MINUTES} minutos.
                </td>
              </tr>
              <tr>
                <td align="center" style="padding-bottom:28px;">
                  <span class="digit" style="display:inline-block;padding:16px 24px;background:#fbefd3;border-radius:14px;font-family:monospace;font-size:32px;line-height:1.2;font-weight:600;color:#2e2108;white-space:nowrap;">${escape(code)}</span>
                </td>
              </tr>
              <tr>
                <td class="rule" style="border-top:1px solid #e8e2d7;padding-top:20px;font-family:${FONT};font-size:12.5px;line-height:1.55;color:#a89f92;text-align:center;">
                  <span class="faint">Alguém pediu pra entrar com <strong style="font-weight:600;">${escape(email)}</strong>. Se não foi você, é só ignorar: sem o código ninguém entra.</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" class="faint" style="padding-top:20px;font-family:${FONT};font-size:12px;color:#a89f92;">
            <a href="${origin}" class="faint" style="color:#a89f92;text-decoration:none;">a sala do biip club</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  const text = `Seu código do biip club: ${code}

Cola ele na tela de entrada. Vale por ${MINUTES} minutos.

Alguém pediu pra entrar com ${email}. Se não foi você, é só ignorar: sem o código ninguém entra.

${origin}`;

  return { subject: `${code} é seu código do biip club`, html, text };
}

export async function sendCode(env: Env, email: string, code: string, origin: string) {
  if (!env.RESEND_API_KEY) {
    // Rodando local sem Resend: o código sai no terminal do wrangler dev.
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return console.log(`[email] código de ${email}: ${code}`);
    throw new Oops(503, "o login por email ainda não foi ligado aqui (falta RESEND_API_KEY)");
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM || "biip club <onboarding@resend.dev>", to: [email], ...codeMail(code, email, origin) }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    console.error("[email]", res.status, await res.text().catch(() => ""));
    throw new Oops(502, "não deu pra mandar o email agora. tenta de novo?");
  }
}

/** Aviso pro dono da conta quando a trava de códigos errados dispara (uma vez por janela). */
export async function sendLockNotice(env: Env, email: string, origin: string) {
  if (!env.RESEND_API_KEY) return console.log(`[email] trava de login em ${email}`);
  const text = `Alguém errou o código de entrada do biip club várias vezes seguidas com ${email}.

Por segurança, a entrada por código ficou travada por uma hora. Se foi você, é só esperar e pedir um código novo.
Se não foi, não precisa fazer nada: sem o código que chega neste email ninguém entra.

${origin}`;
  const html = `<p>${escape(text).replace(/\n/g, "<br>")}</p>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM || "biip club <onboarding@resend.dev>",
      to: [email],
      subject: "tentativas de entrar na sua conta do biip club",
      text,
      html,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) console.error("[email] aviso de trava", res.status);
}
