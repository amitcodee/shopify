import type { EmailMessage } from './email.js';

/** MakeeShop's own account emails (not a merchant's store emails): branded, table-based HTML. */
export interface PlatformEmail {
  to: string;
  subject: string;
  /** Inbox preview line, shown after the subject. */
  preheader: string;
  heading: string;
  /** Paragraphs before the code/button. Plain text; escaped here. */
  intro: string[];
  /** A one-time code shown large, e.g. "482913". */
  code?: string;
  /** A line just above the button, e.g. "Or confirm with one click:". */
  buttonLead?: string;
  button?: { label: string; url: string };
  /** Paragraphs after the code/button. */
  outro?: string[];
  /** Small print under the card, e.g. why they got this email. */
  footnote: string;
  /** Marketing emails only: a banner on top and a fuller footer. */
  marketing?: {
    /** File in the site's /brand/email folder (JPEG: Outlook does not show WebP). */
    banner: string;
    /** The words in the banner, for inboxes that block images. */
    bannerAlt: string;
    links: { label: string; url: string }[];
    unsubscribeUrl: string;
  };
}

const BRAND = '#0d7a3f';
const INK = '#0f172a';
const MUTED = '#64748b';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const p = (text: string) =>
  `<p style="margin:0 0 16px;font:400 15px/24px ${FONT};color:#334155">${esc(text)}</p>`;

export function platformEmail(email: PlatformEmail, siteUrl: string): EmailMessage {
  const code = email.code
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px">
<tr><td align="center" style="background:#f1f8f4;border:1px solid #cfe8d9;border-radius:12px;padding:20px 12px">
<div style="font:600 12px/16px ${FONT};letter-spacing:.12em;text-transform:uppercase;color:${MUTED}">Your code</div>
<div style="margin-top:8px;font:700 34px/40px 'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;letter-spacing:.3em;color:${INK}">${esc(email.code)}</div>
</td></tr></table>`
    : '';
  const button = email.button
    ? `${email.buttonLead ? p(email.buttonLead) : ''}<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr>
<td style="border-radius:10px;background:${BRAND}">
<a href="${esc(email.button.url)}" style="display:inline-block;padding:13px 26px;font:600 15px/20px ${FONT};color:#ffffff;text-decoration:none;border-radius:10px">${esc(email.button.label)}</a>
</td></tr></table>
<p style="margin:0 0 16px;font:400 13px/20px ${FONT};color:${MUTED}">Button not working? Paste this link into your browser:<br>
<a href="${esc(email.button.url)}" style="color:${BRAND};word-break:break-all">${esc(email.button.url)}</a></p>`
    : '';

  const m = email.marketing;
  const image = (file: string, alt: string, height: number, radius: string) =>
    `<img src="${esc(siteUrl)}/brand/email/${esc(file)}" width="560" height="${height}" alt="${esc(alt)}" style="display:block;border:0;width:100%;height:auto;border-radius:${radius};background:${BRAND};font:700 20px/32px ${FONT};color:#ffffff">`;
  const banner = m
    ? `<tr><td style="padding:0"><a href="${esc(email.button?.url ?? siteUrl)}" style="text-decoration:none">${image(m.banner, m.bannerAlt, 230, '16px 16px 0 0')}</a></td></tr>
`
    : '';
  const smallPrint = m
    ? `<tr><td style="padding:24px 0 0"><a href="${esc(siteUrl)}" style="text-decoration:none">${image('footer.jpg', 'MakeeShop: online stores for Indian businesses', 110, '16px')}</a></td></tr>
<tr><td align="center" style="padding:18px 8px 0;font:600 13px/24px ${FONT}">
${m.links.map((l) => `<a href="${esc(l.url)}" style="color:${BRAND};text-decoration:none;white-space:nowrap">${esc(l.label)}</a>`).join(`<span style="color:#cbd5e1">&nbsp;&nbsp;|&nbsp;&nbsp;</span>`)}
</td></tr>
<tr><td align="center" style="padding:10px 8px 0;font:400 12px/18px ${FONT};color:${MUTED}">
${esc(email.footnote)}<br>
<a href="${esc(m.unsubscribeUrl)}" style="color:${MUTED}">Unsubscribe from marketing emails</a>
</td></tr>`
    : `<tr><td style="padding:20px 8px 0;font:400 12px/18px ${FONT};color:${MUTED}">
${esc(email.footnote)}<br>
<a href="${esc(siteUrl)}" style="color:${MUTED}">MakeeShop</a> · Online stores for Indian businesses
</td></tr>`;

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(email.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f6f8">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(email.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px">
<a href="${esc(siteUrl)}" style="text-decoration:none"><img src="${esc(siteUrl)}/brand/logo.png" width="168" height="40" alt="MakeeShop" style="display:block;border:0;height:40px;width:168px;font:800 22px/40px ${FONT};color:${INK}"></a>
</td></tr>
${banner}<tr><td style="background:#ffffff;border:1px solid #e2e8f0;border-radius:${m ? '0 0 16px 16px' : '16px'};padding:36px 32px">
<h1 style="margin:0 0 16px;font:700 22px/30px ${FONT};color:${INK}">${esc(email.heading)}</h1>
${email.intro.map(p).join('\n')}
${code}${button}
${(email.outro ?? []).map(p).join('\n')}
<p style="margin:8px 0 0;font:400 15px/24px ${FONT};color:#334155">— The MakeeShop team</p>
</td></tr>
${smallPrint}
</table></td></tr></table></body></html>`;

  const text = [
    email.heading,
    '',
    ...email.intro.flatMap((t) => [t, '']),
    ...(email.code ? [`Your code: ${email.code}`, ''] : []),
    ...(email.buttonLead ? [email.buttonLead, ''] : []),
    ...(email.button ? [`${email.button.label}: ${email.button.url}`, ''] : []),
    ...(email.outro ?? []).flatMap((t) => [t, '']),
    '— The MakeeShop team',
    '',
    email.footnote,
    ...(m
      ? [
          ...m.links.map((l) => `${l.label}: ${l.url}`),
          `Unsubscribe from marketing emails: ${m.unsubscribeUrl}`,
        ]
      : []),
  ].join('\n');

  return { to: email.to, subject: email.subject, text, html };
}
