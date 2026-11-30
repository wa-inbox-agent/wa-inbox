import {createHash,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';

// Free WhatsApp login code. The staff member messages the Academy number first, the bot replies
// with a one-time code as a normal reply inside the 24h window (no template, no per-message cost).
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_ISSUES_PER_HOUR = 5;
export const OTP_MAX_TRIES = 5;
export const OTP_MAX_MESSAGE_AGE_MS = 2 * 60 * 1000;
const KEYWORD = /^(دخول|كود|رمز|رمز الدخول|كود الدخول|تسجيل الدخول|login|code|otp)$/i;

export function normalizePhone(value) {
  let d = String(value ?? '').replace(/[^\d]/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1);
  else if (/^5\d{8}$/.test(d)) d = '966' + d;
  return /^\d{8,15}$/.test(d) ? d : null;
}

export function isOtpKeyword(text) {
  return KEYWORD.test(String(text ?? '').trim());
}

const digest = (salt, code) => createHash('sha256').update(salt + ':' + code).digest();

export function createOtpStore({ now = Date.now, randomCode = () => String(randomInt(0, 1000000)).padStart(6, '0') } = {}) {
  const codes = new Map();   // phone -> { salt, hash, exp, tries }
  const issues = new Map();  // phone -> [timestamps]
  const prune = () => {
    const t = now();
    for (const [p, e] of codes) if (e.exp <= t) codes.delete(p);
    for (const [p, a] of issues) { const k = a.filter((x) => t - x < 3600e3); if (k.length) issues.set(p, k); else issues.delete(p); }
  };
  return {
    issue(phone) {
      prune();
      const t = now();
      const hist = issues.get(phone) ?? [];
      if (hist.length && t - hist[hist.length - 1] < OTP_COOLDOWN_MS) return { ok: false, reason: 'cooldown' };
      if (hist.length >= OTP_MAX_ISSUES_PER_HOUR) return { ok: false, reason: 'hourly' };
      const code = randomCode();
      const salt = randomBytes(8).toString('hex');
      codes.set(phone, { salt, hash: digest(salt, code), exp: t + OTP_TTL_MS, tries: 0 });
      hist.push(t); issues.set(phone, hist);
      return { ok: true, code };
    },
    verify(phone, code) {
      prune();
      const e = codes.get(phone);
      if (!e || !/^\d{6}$/.test(String(code ?? '').trim())) return false;
      e.tries += 1;
      const good = timingSafeEqual(digest(e.salt, String(code).trim()), e.hash);
      if (good || e.tries >= OTP_MAX_TRIES) codes.delete(phone);
      return good;
    },
  };
}

// Handles an inbound WhatsApp message. Returns true when it was an OTP request from a registered
// staff number (so the caller skips normal inbox/bot handling). Any other sender is left untouched,
// so unknown numbers learn nothing about which numbers are registered.
export function createOtpLogin({ store, getAgentByPhone, sendText, now = Date.now, log = () => {} }) {
  const seen = new Map(); // wa message id -> ts (webhook retry / replay guard)
  return async function handleInbound(msg, phoneNumberId) {
    if (msg?.type !== 'text' || !isOtpKeyword(msg.text?.body)) return false;
    const phone = normalizePhone(msg.from);
    const agent = phone && getAgentByPhone(phone);
    if (!agent || !agent.active) return false;
    const t = now();
    for (const [id, ts] of seen) if (t - ts > 10 * 60e3) seen.delete(id);
    if (seen.has(msg.id)) return true;
    seen.set(msg.id, t);
    const sentAt = msg.timestamp ? Number(msg.timestamp) * 1000 : t;
    if (t - sentAt > OTP_MAX_MESSAGE_AGE_MS) return true; // stale message: ignore, never reply with a code
    const r = store.issue(phone);
    let text;
    if (r.ok) text = `رمز الدخول إلى منصة أكاديمية غرفة جازان: ${r.code}\nصالح 5 دقائق ويُستخدم مرة واحدة. لا تشاركه مع أحد.`;
    else if (r.reason === 'cooldown') text = 'أُرسل لك رمز قبل قليل. انتظر دقيقة ثم أرسل "دخول" مرة أخرى إن لم يصلك.';
    else text = 'وصلت للحد الأقصى من الرموز هذه الساعة. حاول بعد قليل أو ادخل باسم المستخدم وكلمة السر.';
    try { await sendText(msg.from, text, phoneNumberId); log(r.ok ? 'issued' : r.reason); }
    catch (err) { console.error('فشل إرسال رمز الدخول:', err.message); }
    return true;
  };
}
