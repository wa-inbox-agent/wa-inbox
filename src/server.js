import {ACADEMY_PN,VERSION as ACADEMY_VERSION,HOME as ACADEMY_HOME,academyStep} from '../public/academy-flow.js';
import {createOtpStore,createOtpLogin,normalizePhone} from './otp-login.js';
import {createAcademyTaskLogin} from './academy-task-login.js';
import {metaWebhookGuard,webhookSecurityStatus} from './webhook-security.js';
import {createDepartmentPrivacy} from './department-privacy.js';
import {createDataTransfer} from './data-transfer.js';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  upsertInbound,
  insertOutbound,
  updateStatus,
  listConversations,
  listMessages,
  getBotSettings, departmentBotEnabled, departmentSetting, db,
  setBotEnabled,
  listBotRules,
  addBotRule,
  deleteBotRule,
  deleteCampaign,
  connectPhoneNumber,
  matchBotRule,
  getConversationBot,
  setConversationBot, setConversationLabels,
  createCampaign,
  listCampaigns,
  getCampaign,
  setCampaignStatus,
  pendingRecipients,
  markRecipient,
  dueCampaigns,
  getMessage,
  getBotRule,
  createApiKey,
  listApiKeys,
  deleteApiKey,
  touchApiKey,
  reportSummary,
  getPendingMenu,
  setPendingMenu,
  menuText,
  allSettings,
  getSetting,
  setSetting,
  getLastAfterHours,
  setLastAfterHours,
  assignConversation,
  createAgent,
  listAgents,
  getAgentByUsername,
  getAgentByPhone,
  setAgentPhone,
  agentIdByPhone,
  getAgent,
  setAgentActive,
  agentsCount,
  upsertContact,
  listContacts,
  setContactOptOut,
  deleteContact,
  isOptedOut,
  phonesForTag,
  conversationExists,
  setConversationStatus,
  registerPhoneNumber,
  listPhoneNumbers,
  setPhoneNumberLabel, setPhoneNumberGreetings, getPhoneNumberGreeting,
  addPendingPhoneNumber, isConnectedPn,
  deletePhoneNumber,
  defaultPhoneNumberId,
  usageSummary,
  updateContact,
  getContact,
  listCanned,
  addCanned,
  deleteCanned,
  listNotes,
  addNote,
  setAgentDept,
  transferConversation,
  addCsatRating,
  setConversationArchived,
  autoAssignRoundRobin,
  agentStats,
  dailyAdminSummary,
  logWebhookEvent,
  recentWebhookEvents,
  resetFailedRecipients,
  failedForRetry,
  markRetryScheduled,
  markRetrySucceeded,
  fullBackup,
} from './db.js';
import { sendText, sendTemplate, sendTemplateEx, sendMedia, sendMediaId, sendInteractive, uploadMedia, getMediaUrl, downloadMedia, listTemplates, createTemplate, deleteTemplate, getBusinessProfile, updateBusinessProfile, getNumberQuality, verifyNumberForLink } from './whatsapp.js';
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { scryptSync, randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb', inflate:false, verify:(req,res,raw)=>{if(req.path==='/webhook')req.rawBody=Buffer.from(raw);} }));
app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');res.vary('Cookie');res.vary('X-API-Key');next();});
app.use(express.static(path.join(__dirname, '..', 'public')));

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const set = (v) => Boolean(v && !String(v).startsWith('SET_ME'));
const configured = () =>
  set(process.env.PHONE_NUMBER_ID) &&
  set(process.env.WABA_ID) &&
  set(process.env.WHATSAPP_TOKEN) &&
  set(VERIFY_TOKEN);

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err.message);
    res.status(502).json({ error: err.message, meta: err.meta ?? null });
  }
};

// ---------- المصادقة وتعدد الموظفين ----------

// Stable across restarts: explicit AUTH_SECRET, else derived from the Meta app secret, else random (sessions reset on restart).
const AUTH_SECRET = process.env.AUTH_SECRET || (process.env.META_APP_SECRET ? createHmac('sha256', process.env.META_APP_SECRET).update('wa-inbox-session-v1').digest('hex') : randomBytes(32).toString('hex'));
const COOKIE = 'wa_session';

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  try {
    const [salt, hash] = String(stored).split(':');
    const candidate = scryptSync(password, salt, 32);
    return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
  } catch {
    return false;
  }
}

function signSession(agentId) {
  const exp = Date.now() + 7 * 24 * 3600 * 1000;
  const payload = `${agentId}.${exp}`;
  const sig = createHmac('sha256', AUTH_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function readSession(req) {
  const raw = req.headers.cookie?.split(/; */).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const parts = decodeURIComponent(raw.slice(COOKIE.length + 1)).split('.');
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const expected = createHmac('sha256', AUTH_SECRET).update(`${id}.${exp}`).digest('hex');
  if (sig !== expected || Number(exp) < Date.now()) return null;
  const agent = getAgent(Number(id));
  return agent && agent.active ? agent : null;
}

// ملاحظة: داخل app.use('/api') يكون req.path بدون البادئة /api
const PUBLIC_API = new Set(['/health', '/auth/login', '/auth/captcha-config', '/auth/otp-config', '/auth/otp-verify']);
app.use('/api', (req, res, next) => {
  if (PUBLIC_API.has(req.path) || req.path === '/outbound/send') return next();
  const agent = readSession(req);
  if (!agent) return res.status(401).json({ error: 'مطلوب تسجيل الدخول' });
  req.agent = agent;
  next();
});

function requireAdmin(req, res, next) {
  if (req.agent?.role !== 'admin') return res.status(403).json({ error: 'صلاحية المدير مطلوبة' });
  next();
}

// Null is owner-wide only. Unassigned employees are rejected by the boundary.
function deptScope(req) {
  return req.agent?.role === 'admin' ? null : (req.agent?.phone_number_id || null);
}

createDepartmentPrivacy({app});
createDataTransfer({app,requireAdmin,listPhoneNumbers});

// منع الإرسال من قسم غير متصل
function pnDisconnected(res, pn) {
  if (pn && !isConnectedPn(pn)) {
    res.status(400).json({ error: 'هذا القسم غير متصل بواتساب بعد — لا يمكن الإرسال منه' });
    return true;
  }
  return false;
}

// قفل مؤقت بعد محاولات دخول فاشلة متكررة
const loginAttempts = new Map(); // username -> { count, lockedUntil }
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 10 * 60 * 1000;

app.get('/api/auth/captcha-config', (req, res) => {
  res.json({ site_key: process.env.RECAPTCHA_SITE_KEY || null });
});

async function captchaFailure(token) {
  if (!process.env.RECAPTCHA_SECRET) return null;
  if (!token) return { status: 400, error: 'أكد أنك لست روبوتًا' };
  try {
    const vr = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: process.env.RECAPTCHA_SECRET, response: String(token) }),
    });
    const vd = await vr.json();
    if (!vd.success) return { status: 400, error: 'فشل التحقق أنك لست روبوتًا — حاول مرة أخرى' };
  } catch {
    return { status: 502, error: 'تعذر التحقق — حاول مرة أخرى' };
  }
  return null;
}

function startSession(res, agent) {
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(signSession(agent.id))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 3600}`);
  res.json({ ok: true, agent: { id: agent.id, username: agent.username, name: agent.name, role: agent.role } });
}

// ---- Free WhatsApp login code: the person messages the Academy number first (see webhook) ----
const otpStore = createOtpStore();
const otpLogin = createOtpLogin({ store: otpStore, getAgentByPhone, sendText: (...a) => sendText(...a), log: (m) => logWebhookEvent('otp', m) });
const academyTaskLogin = createAcademyTaskLogin({ sendText: (...a) => sendText(...a), log: (m) => logWebhookEvent('otp', m) });
const otpVerifyFails = new Map(); // ip -> { count, lockedUntil }

app.get('/api/auth/otp-config', (req, res) => {
  const pn = listPhoneNumbers().find((p) => p.connected && p.display_number);
  res.json({ enabled: Boolean(pn), number: pn ? String(pn.display_number).replace(/\D/g, '') : null, keyword: 'دخول' });
});

app.post('/api/auth/otp-verify', async (req, res) => {
  const { phone, code, recaptcha_token } = req.body ?? {};
  const cf = await captchaFailure(recaptcha_token);
  if (cf) return res.status(cf.status).json({ error: cf.error });
  const p = normalizePhone(phone);
  const ip = p ?? 'none'; // keyed by number: the app sits behind a proxy so req.ip is shared
  const f = otpVerifyFails.get(ip);
  if (f?.lockedUntil > Date.now()) return res.status(429).json({ error: 'محاولات كثيرة. حاول بعد قليل.' });
  const agent = p && getAgentByPhone(p);
  if (!agent || !agent.active || !otpStore.verify(p, code)) {
    const cur = otpVerifyFails.get(ip) ?? { count: 0, lockedUntil: 0 };
    cur.count += 1;
    if (cur.count >= 10) { cur.lockedUntil = Date.now() + 10 * 60 * 1000; cur.count = 0; }
    otpVerifyFails.set(ip, cur);
    return res.status(401).json({ error: 'الرمز غير صحيح أو منتهي' });
  }
  otpVerifyFails.delete(ip);
  startSession(res, agent);
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password, recaptcha_token } = req.body ?? {};
  const cf = await captchaFailure(recaptcha_token);
  if (cf) return res.status(cf.status).json({ error: cf.error });
  const uname = String(username ?? '').trim();
  const att = loginAttempts.get(uname);
  if (att?.lockedUntil && att.lockedUntil > Date.now()) {
    const mins = Math.ceil((att.lockedUntil - Date.now()) / 60000);
    return res.status(429).json({ error: `تم قفل الحساب مؤقتًا بسبب محاولات دخول فاشلة متكررة. حاول بعد ${mins} دقيقة.` });
  }
  const agent = getAgentByUsername(uname);
  if (!agent || !agent.active || !verifyPassword(String(password ?? ''), agent.pass_hash)) {
    const cur = loginAttempts.get(uname) ?? { count: 0, lockedUntil: 0 };
    cur.count += 1;
    if (cur.count >= LOGIN_MAX_ATTEMPTS) {
      cur.lockedUntil = Date.now() + LOGIN_LOCK_MS;
      cur.count = 0;
    }
    loginAttempts.set(uname, cur);
    return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
  }
  loginAttempts.delete(uname);
  startSession(res, agent);
});

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Max-Age=0`);
  res.json({ ok: true });
});

// Owner-authorized self-service password change. No target-user selector is accepted.
const passwordChangeAttempts = new Map();
app.post('/api/auth/change-password', requireAdmin, (req, res) => {
  const origin = req.get('origin');
  try { if (!origin || new URL(origin).host !== req.get('host')) return res.status(403).json({error:'افتح النموذج من نفس موقع المنصة'}); }
  catch { return res.status(403).json({error:'مصدر الطلب غير صالح'}); }
  const id=req.agent.id, now=Date.now(), a=passwordChangeAttempts.get(id);
  if(a && a.until>now && a.count>=5)return res.status(429).json({error:'حاول بعد عشر دقائق'});
  const {current_password,new_password}=req.body??{};
  if(typeof current_password!=='string'||typeof new_password!=='string'||new_password.length<12||new_password.length>128)return res.status(400).json({error:'كلمة السر الجديدة من 12 إلى 128 حرفًا'});
  const account=getAgentByUsername(req.agent.username);
  if(!verifyPassword(current_password,account.pass_hash)){
    const entry=a&&a.until>now?a:{count:0,until:now+600000};entry.count++;passwordChangeAttempts.set(id,entry);
    return res.status(403).json({error:'كلمة السر الحالية غير صحيحة'});
  }
  if(verifyPassword(new_password,account.pass_hash))return res.status(400).json({error:'اختر كلمة سر جديدة مختلفة'});
  db.prepare('UPDATE agents SET pass_hash=? WHERE id=?').run(hashPassword(new_password),id);
  passwordChangeAttempts.delete(id);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Max-Age=0`);
  res.json({ok:true});
});

app.get('/api/me', (req, res) => {
  res.json({ agent: req.agent });
});

app.get('/api/agents', requireAdmin, (req, res) => {
  res.json({ agents: listAgents() });
});

app.post('/api/agents', requireAdmin, (req, res) => {
  const { username, name, password, role, phone_number_id } = req.body ?? {};
  if (!username?.trim() || !name?.trim() || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'اسم المستخدم والاسم وكلمة سر من 6 أحرف على الأقل مطلوبة' });
  }
  if (getAgentByUsername(username.trim())) return res.status(409).json({ error: 'اسم المستخدم مستخدم بالفعل' });
  const id = createAgent({ username: username.trim(), name: name.trim(), passHash: hashPassword(String(password)), role: role === 'admin' ? 'admin' : 'agent', phoneNumberId: phone_number_id ? String(phone_number_id) : null });
  res.json({ ok: true, id });
});

// ربط موظف بقسم (رقم واتساب) - أو فك الربط بـ null
app.post('/api/agents/:id/dept', requireAdmin, (req, res) => {
  setAgentDept(Number(req.params.id), req.body?.phone_number_id ? String(req.body.phone_number_id) : null);
  res.json({ ok: true });
});

// رقم واتساب الموظف لتسجيل الدخول برمز واتساب (فارغ = إيقاف الدخول بالرمز لهذا الحساب)
app.post('/api/agents/:id/phone', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!getAgent(id)) return res.status(404).json({ error: 'الموظف غير موجود' });
  const raw = String(req.body?.phone ?? '').trim();
  const phone = raw ? normalizePhone(raw) : null;
  if (raw && !phone) return res.status(400).json({ error: 'رقم غير صالح. اكتبه مع رمز الدولة مثل 9665XXXXXXXX' });
  const owner = phone ? agentIdByPhone(phone) : null;
  if (owner && owner !== id) return res.status(409).json({ error: 'الرقم مرتبط بحساب آخر' });
  setAgentPhone(id, phone);
  res.json({ ok: true, phone });
});

app.post('/api/agents/:id/toggle', requireAdmin, (req, res) => {
  setAgentActive(Number(req.params.id), Boolean(req.body?.active));
  res.json({ ok: true });
});

// إسناد محادثة لموظف (أو فك الإسناد بـ null)
app.post('/api/conversations/:waId/assign', (req, res) => {
  const agentId = req.body?.agent_id ? Number(req.body.agent_id) : null;
  if (agentId && !getAgent(agentId)) return res.status(404).json({ error: 'الموظف غير موجود' });
  assignConversation(req.params.waId, agentId, req.body?.pn ?? null);
  res.json({ ok: true });
});

// إنشاء حساب المدير الأول من متغيرات البيئة عند أول تشغيل
if (agentsCount() === 0 && process.env.ADMIN_USER && process.env.ADMIN_PASSWORD) {
  createAgent({
    username: process.env.ADMIN_USER,
    name: process.env.ADMIN_NAME || 'المدير',
    passHash: hashPassword(process.env.ADMIN_PASSWORD),
    role: 'admin',
  });
  console.log(`تم إنشاء حساب المدير: ${process.env.ADMIN_USER}`);
}

// Academy content migration is scoped to its verified number. Keep live automation OFF.
const academyCatalog=JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../public/academy-catalog.json'),'utf8'));
db.exec(`CREATE TABLE IF NOT EXISTS academy_flow_state (wa_id TEXT NOT NULL, phone_number_id TEXT NOT NULL, state TEXT NOT NULL, PRIMARY KEY(wa_id,phone_number_id));
CREATE TABLE IF NOT EXISTS academy_bot_content_archive (version TEXT PRIMARY KEY, snapshot TEXT NOT NULL, created_at INTEGER NOT NULL);`);
if(listPhoneNumbers().some(p=>p.phone_number_id===ACADEMY_PN)&&getSetting('academy_flow_version')!==ACADEMY_VERSION){
 db.exec('BEGIN IMMEDIATE');try{
  const legacyDefault=defaultPhoneNumberId()===ACADEMY_PN;
  const oldRules=db.prepare('SELECT * FROM bot_rules WHERE phone_number_id=? OR (phone_number_id IS NULL AND ?=1)').all(ACADEMY_PN,legacyDefault?1:0);
  const oldSettings=db.prepare('SELECT key,value FROM settings WHERE key LIKE ?').all('department:'+ACADEMY_PN+':%');
  db.prepare('INSERT OR IGNORE INTO academy_bot_content_archive VALUES(?,?,?)').run(ACADEMY_VERSION,JSON.stringify({rules:oldRules,settings:oldSettings,global:getBotSettings(),legacySettings:legacyDefault?allSettings():null}),Date.now());
  db.prepare('DELETE FROM bot_rules WHERE phone_number_id=? OR (phone_number_id IS NULL AND ?=1)').run(ACADEMY_PN,legacyDefault?1:0);
  setSetting('department:'+ACADEMY_PN+':bot_enabled','0');
  for(const [key,value] of Object.entries({welcome_enabled:'0',welcome_message:ACADEMY_HOME,after_hours_enabled:'0',after_hours_message:'أهلًا بك في أكاديمية غرفة جازان. ساعات العمل المنشورة: الأحد إلى الخميس، 08:00 إلى 14:30 بتوقيت السعودية. خدمة العملاء: 0500205353.',work_start:'08:00',work_end:'14:30',work_days:'0,1,2,3,4'}))setSetting('department:'+ACADEMY_PN+':'+key,value);
  if(legacyDefault){setSetting('welcome_message',ACADEMY_HOME);setSetting('after_hours_message','ساعات عمل الأكاديمية: الأحد إلى الخميس، 08:00 إلى 14:30. خدمة العملاء: 0500205353.');setSetting('work_start','08:00');setSetting('work_end','14:30');}
  setPhoneNumberGreetings(ACADEMY_PN,{welcome_message:ACADEMY_HOME,after_hours_message:'ساعات العمل المنشورة للأكاديمية: الأحد إلى الخميس، 08:00 إلى 14:30 بتوقيت السعودية. خدمة العملاء: 0500205353.'});
  db.prepare('UPDATE conversations SET pending_menu=NULL WHERE phone_number_id=?').run(ACADEMY_PN);
  setSetting('academy_flow_version',ACADEMY_VERSION);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
app.get('/api/academy-bot', (req,res)=>{
 if(deptScope(req)&&deptScope(req)!==ACADEMY_PN)return res.sendStatus(403);
 res.json({version:ACADEMY_VERSION,phone_number_id:ACADEMY_PN,can_manage:req.agent?.role==='admin',enabled:departmentBotEnabled(ACADEMY_PN),security_ready:webhookSecurityStatus().ingress_ready&&process.env.ACADEMY_APP_BINDING_VERIFIED==='1',catalog:academyCatalog.filter(c=>c.open)});
});
async function academyReply(msg,pn){
 if(!webhookSecurityStatus().ingress_ready||process.env.ACADEMY_APP_BINDING_VERIFIED!=='1')return;
 let state={};try{state=JSON.parse(db.prepare('SELECT state FROM academy_flow_state WHERE wa_id=? AND phone_number_id=?').get(msg.from,pn)?.state||'{}');}catch{}
 const id=msg.interactive?.button_reply?.id??msg.interactive?.list_reply?.id;
 if(/^csat_[1-5]$/.test(id||''))state={node:'rating'};
 const input=/^csat_[1-5]$/.test(id||'')?id.slice(-1):id?.startsWith('academy:')?id.slice(8):(msg.text?.body??'');
 const out=academyStep(state,input,academyCatalog);
 db.prepare('INSERT INTO academy_flow_state VALUES(?,?,?) ON CONFLICT(wa_id,phone_number_id) DO UPDATE SET state=excluded.state').run(msg.from,pn,JSON.stringify(out.state));
 if(out.handoff){setConversationBot(msg.from,false,pn);setPendingMenu(msg.from,null,pn);}
 if(out.rating)addCsatRating(msg.from,pn,out.rating);
 if(out.options.length){
  const menu={id:'academy',response:out.text,options:out.options.map((o,i)=>({key:o.id,label:o.label,reply:''}))};
  // Use dedicated stable Academy interactive IDs, rather than legacy rule IDs.
  try{
   const interactive={type:'list',body:{text:out.text},action:{button:'اختيار الخدمة',sections:[{title:'أكاديمية غرفة جازان',rows:out.options.map(o=>({id:'academy:'+o.id,title:o.label.slice(0,24)}))}]}};
   const result=await sendInteractive(msg.from,interactive,pn);insertOutbound({waId:msg.from,phoneNumberId:pn,waMessageId:result?.messages?.[0]?.id,body:out.text+'\n'+out.options.map((o,i)=>(i+1)+'. '+o.label).join('\n'),bot:1,type:'interactive'});
  }catch{await sendBotText(msg.from,out.text+'\n'+out.options.map((o,i)=>(i+1)+'. '+o.label).join('\n'),pn);}
 }else await sendBotText(msg.from,out.text,pn);
}

// هل نحن الآن خارج ساعات العمل؟ (بتوقيت الرياض)
function isAfterHours(phoneNumberId = null) {
  if (departmentSetting(phoneNumberId, 'after_hours_enabled') !== '1') return false;
  const nowRiyadh = new Date(Date.now() + 3 * 3600 * 1000); // UTC+3
  const day = nowRiyadh.getUTCDay();
  const days = String(departmentSetting(phoneNumberId, 'work_days')).split(',').map((d) => Number(d.trim()));
  if (!days.includes(day)) return true;
  const hm = nowRiyadh.getUTCHours() * 60 + nowRiyadh.getUTCMinutes();
  const [sh, sm] = String(departmentSetting(phoneNumberId, 'work_start')).split(':').map(Number);
  const [eh, em] = String(departmentSetting(phoneNumberId, 'work_end')).split(':').map(Number);
  return hm < sh * 60 + sm || hm >= eh * 60 + em;
}

async function sendBotText(waId, body, phoneNumberId = null) {
  try {
    const result = await sendText(waId, body, phoneNumberId);
    insertOutbound({ waId, phoneNumberId, waMessageId: result?.messages?.[0]?.id, body, bot: 1 });
  } catch (err) {
    console.error('فشل رد البوت:', err.message);
  }
}

// إرسال قائمة خيارات البوت كأزرار واتساب تفاعلية (حتى 3) أو قائمة (حتى 10)، وإلا كنص مرقّم
async function sendBotMenu(waId, rule, phoneNumberId = null) {
  const opts = typeof rule.options === 'string' ? JSON.parse(rule.options) : rule.options ?? [];
  const optId = (o) => `r${rule.id}_o${o.key}`;
  try {
    let interactive;
    if (opts.length <= 3) {
      interactive = {
        type: 'button',
        body: { text: rule.response || 'اختر:' },
        action: { buttons: opts.map((o) => ({ type: 'reply', reply: { id: optId(o), title: String(o.label).slice(0, 20) } })) },
      };
    } else if (opts.length <= 10) {
      interactive = {
        type: 'list',
        body: { text: rule.response || 'اختر من القائمة:' },
        action: { button: 'الخيارات', sections: [{ title: 'الخيارات', rows: opts.map((o) => ({ id: optId(o), title: String(o.label).slice(0, 24) })) }] },
      };
    }
    if (interactive) {
      const result = await sendInteractive(waId, interactive, phoneNumberId);
      insertOutbound({ waId, phoneNumberId, waMessageId: result?.messages?.[0]?.id, body: menuText(rule), bot: 1, type: 'interactive' });
      return;
    }
  } catch (err) {
    console.error('فشل القائمة التفاعلية، نرسل نصًا بديلًا:', err.message);
  }
  await sendBotText(waId, menuText(rule), phoneNumberId);
}

// رد البوت التلقائي على رسالة واردة (إن كان مفعّلًا)
async function maybeBotReply(msg, phoneNumberId = null) {
  if (msg.type !== 'text' && msg.type !== 'interactive') return;
  if(phoneNumberId===ACADEMY_PN){
    if(!departmentBotEnabled(phoneNumberId)||!getConversationBot(msg.from,phoneNumberId))return;
    await academyReply(msg,phoneNumberId);return;
  }
  // رد على تقييم العميل (CSAT) قبل أي منطق بوت
  const csatSelId = msg.interactive?.button_reply?.id ?? msg.interactive?.list_reply?.id ?? null;
  const csatMatch = /^csat_([1-5])$/.exec(String(csatSelId ?? ''));
  if (csatMatch) {
    addCsatRating(msg.from, phoneNumberId, Number(csatMatch[1]));
    try {
      await sendText(msg.from, 'شكرًا لتقييمك! نتشرف بخدمتك دائمًا. 🌹', phoneNumberId);
      insertOutbound({ waId: msg.from, body: 'شكرًا لتقييمك! نتشرف بخدمتك دائمًا. 🌹', phoneNumberId, bot: true });
    } catch {}
    return;
  }
  if (!departmentBotEnabled(phoneNumberId)) return;
  if (!getConversationBot(msg.from, phoneNumberId)) return;
  const text = msg.text?.body ?? msg.interactive?.button_reply?.title ?? msg.interactive?.list_reply?.title ?? '';
  const selId = msg.interactive?.button_reply?.id ?? msg.interactive?.list_reply?.id ?? null;

  // خارج الدوام: رد واحد كل 12 ساعة لكل محادثة ويتجاوز باقي القواعد
  if (isAfterHours(phoneNumberId)) {
    if (Date.now() - getLastAfterHours(msg.from, phoneNumberId) > 12 * 3600 * 1000) {
      await sendBotText(msg.from, getPhoneNumberGreeting(phoneNumberId, 'after_hours_message') || departmentSetting(phoneNumberId, 'after_hours_message'), phoneNumberId);
      setLastAfterHours(msg.from, Date.now(), phoneNumberId);
    }
    return;
  }

  // قائمة معلّقة: الاختيار بضغطة زر/صف (id) أو برقم الخيار أو بنصه
  const pendingId = getPendingMenu(msg.from, phoneNumberId);
  if (pendingId) {
    const candidateRule = getBotRule(pendingId);
    const rule = candidateRule && (candidateRule.phone_number_id === phoneNumberId || (!candidateRule.phone_number_id && phoneNumberId === defaultPhoneNumberId())) ? candidateRule : null;
    const opts = rule ? (typeof rule.options === 'string' ? JSON.parse(rule.options) : rule.options ?? []) : [];
    const opt = opts.find((o) => (selId && selId === `r${rule.id}_o${o.key}`) || o.key === text.trim() || o.label === text.trim());
    if (opt) {
      setPendingMenu(msg.from, null, phoneNumberId);
      await sendBotText(msg.from, opt.reply, phoneNumberId);
      return;
    }
    // اختيار غير مفهوم: نوضّح ونعيد عرض القائمة التفاعلية
    if (rule) {
      await sendBotMenu(msg.from, rule, phoneNumberId);
      return;
    }
    setPendingMenu(msg.from, null, phoneNumberId);
  }

  const rule = matchBotRule(text, phoneNumberId);
  if (!rule) return;
  if (rule.type === 'menu') {
    await sendBotMenu(msg.from, rule, phoneNumberId);
    setPendingMenu(msg.from, rule.id, phoneNumberId);
  } else {
    await sendBotText(msg.from, rule.response, phoneNumberId);
  }
}

// ---------- Webhook ----------

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token && token === VERIFY_TOKEN) {
    console.log('تم التحقق من الـ Webhook بنجاح');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

app.post('/webhook', metaWebhookGuard, (req, res) => {
  res.sendStatus(200);
  try {
    const keys = Object.keys(req.body ?? {});
    const entry = req.body?.entry?.[0];
    const change = entry?.changes?.[0];
    logWebhookEvent('raw', `object=${req.body?.object ?? '?'} keys=${keys.join('/')} field=${change?.field ?? '-'} messages=${change?.value?.messages?.length ?? 0} statuses=${change?.value?.statuses?.length ?? 0}`);
  } catch {}

  (async () => {
    try {
      if(req.body?.object!=='whatsapp_business_account')return;
      const entries = req.body?.entry ?? [];
      for (const entry of entries) {
        if(String(entry.id??'')!==String(process.env.WABA_ID??''))continue;
        for (const change of entry.changes ?? []) {
          const value = change.value;
          const phoneNumberId = value?.metadata?.phone_number_id ? String(value.metadata.phone_number_id) : null;
          // Number enrollment is an admin action verified against the configured WABA, never a webhook assertion.
          if(!phoneNumberId || !/^\d{8,25}$/.test(phoneNumberId) || !listPhoneNumbers().some(p=>p.phone_number_id===phoneNumberId&&p.connected))continue;
          if (value?.messages) {
            const contacts = value.contacts ?? [];
            for (const msg of value.messages) {
              if(!/^\d{8,20}$/.test(String(msg.from??''))||typeof msg.id!=='string')continue;
              if(db.prepare('SELECT 1 FROM messages WHERE phone_number_id=? AND wa_message_id=?').get(phoneNumberId,msg.id))continue;
              if (await otpLogin(msg, phoneNumberId)) continue; // login code request from a registered staff number
              if (await academyTaskLogin(msg, phoneNumberId)) continue; // login code for the Academy task system (off unless configured)
              const contact = contacts.find((c) => c.wa_id === msg.from);
              const isNewConversation = !conversationExists(msg.from, phoneNumberId);
              logWebhookEvent('message', `رسالة ${msg.type} من ${msg.from}`);
              const mediaObj = ['image', 'document', 'audio', 'video', 'sticker', 'voice'].includes(msg.type) ? msg[msg.type] : null;
              upsertInbound({
                waId: msg.from,
                phoneNumberId,
                name: contact?.profile?.name ?? null,
                waMessageId: msg.id,
                type: msg.type,
                body: msg.text?.body ?? msg[msg.type]?.caption ?? msg.button?.text ?? msg.interactive?.button_reply?.title ?? msg.interactive?.list_reply?.title ?? null,
                ts: msg.timestamp ? Number(msg.timestamp) * 1000 : undefined,
                mediaId: mediaObj?.id ?? null,
                mimeType: mediaObj?.mime_type ?? null,
                filename: mediaObj?.filename ?? null,
                quotedWaId: msg.context?.id ?? null,
              });
              upsertContact({ phone: msg.from, name: contact?.profile?.name ?? null });
              if (isNewConversation) autoAssignRoundRobin(msg.from, phoneNumberId);
              const inboundText = msg.text?.body?.trim() ?? '';
              const stopText = inboundText.trim();
              const stopExact = /^(إيقاف|ايقاف|أوقف|اوقف|stop|unsubscribe|إلغاء|الغاء|كفاية|كفايه)$/i.test(stopText);
              const stopPhrase = /(إلغاء الاشتراك|الغاء الاشتراك|إلغاء إشتراك|لا ترسل|لا ترسلوا|احذف رقمي|أحذف رقمي|شيل رقمي|توقف عن الارسال|توقف عن الإرسال)/i.test(stopText);
              if (msg.type === 'text' && (stopExact || stopPhrase)) {
                setContactOptOut(msg.from, true);
              }
              // رسالة ترحيب تلقائية لأول محادثة (عند تفعيلها من إعدادات البوت)
              if (isNewConversation && departmentSetting(phoneNumberId, 'welcome_enabled') === '1' && departmentBotEnabled(phoneNumberId) && getConversationBot(msg.from, phoneNumberId)) {
                await sendBotText(msg.from, getPhoneNumberGreeting(phoneNumberId, 'welcome_message') || departmentSetting(phoneNumberId, 'welcome_message'), phoneNumberId);
              }
              await maybeBotReply(msg, phoneNumberId);
            }
          }
          for (const st of value?.statuses ?? []) {
            if(!['sent','delivered','read','failed','deleted'].includes(st.status))continue;
            updateStatus(st.id, st.status, phoneNumberId);
            logWebhookEvent('status', `حالة ${st.status} للرسالة ${st.id}`);
          }
        }
      }
    } catch (err) {
      console.error('خطأ أثناء معالجة الـ Webhook:', err);
    }
  })();
});

// ---------- صندوق الوارد ----------

app.get('/api/conversations', (req, res) => {
  res.json({ conversations: listConversations(req.agent, req.query.archived === '1') });
});

// أرشفة محادثة (أرشيف بدل الحذف)
app.post('/api/conversations/:waId/archive', (req, res) => {
  setConversationArchived(req.params.waId, Boolean(req.body?.archived), req.body?.pn ?? null);
  res.json({ ok: true });
});

// أداء الموظفين (للمدير)
app.get('/api/agents/stats', requireAdmin, (req, res) => {
  res.json({ stats: agentStats() });
});

// ملخص اليوم للمدير
// تنزيل نسخة احتياطية كاملة من البيانات (للمدير فقط)
app.get('/api/admin/backup', requireAdmin, (req, res) => {
  const data = fullBackup();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="wa-inbox-backup-${stamp}.json"`);
  res.send(JSON.stringify(data, null, 2));
});

app.get('/api/admin/security-status', requireAdmin, (req,res)=>res.json(webhookSecurityStatus()));

app.get('/api/admin/daily-summary', requireAdmin, (req, res) => {
  res.json(dailyAdminSummary());
});

// ---------- أرقام الواتساب المتصلة (الأقسام) ----------

app.get('/api/phone-numbers', (req, res) => {
  res.json({ phone_numbers: listPhoneNumbers(), default_id: defaultPhoneNumberId() });
});

app.post('/api/phone-numbers', requireAdmin, (req, res) => {
  const label = String(req.body?.label ?? '').trim();
  if (!label) return res.status(400).json({ error: 'اسم القسم مطلوب' });
  const id = 'pn-' + Date.now();
  addPendingPhoneNumber(id, label, req.body?.display_number ? String(req.body.display_number) : null);
  res.json({ ok: true, phone_number_id: id, phone_numbers: listPhoneNumbers() });
});

// ربط قسم غير متصل برقم واتساب مسجّل في ميتا (نفس الـ WABA) — للمدير فقط
app.post('/api/phone-numbers/:id/connect', requireAdmin, async (req, res) => {
  const realId = String(req.body?.phone_number_id ?? '').trim();
  const displayNumber = String(req.body?.display_number ?? '').trim();
  if (!/^\d{8,25}$/.test(realId)) return res.status(400).json({ error: 'معرّف الرقم من ميتا غير صالح' });
  if (!displayNumber) return res.status(400).json({ error: 'الرقم الظاهر للعملاء مطلوب' });
  const checkLocal = () => {
    const rows = listPhoneNumbers();
    const row = rows.find((p) => p.phone_number_id === req.params.id);
    if (!row) return [404, 'القسم غير موجود'];
    if (row.connected) return [400, 'هذا القسم متصل بالفعل'];
    if (rows.some((p) => p.phone_number_id === realId)) return [409, 'هذا الرقم مربوط بقسم آخر'];
    return null;
  };
  const invalid = checkLocal();
  if (invalid) return res.status(invalid[0]).json({ error: invalid[1] });
  try {
    const verified = await verifyNumberForLink(realId, displayNumber);
    // Recheck after the network wait, before the synchronous transaction.
    const changed = checkLocal();
    if (changed) return res.status(changed[0]).json({ error: changed[1] });
    connectPhoneNumber(req.params.id, verified.id, verified.display_number);
    res.json({ ok: true, phone_numbers: listPhoneNumbers() });
  } catch {
    res.status(422).json({ error: 'لم يتم الربط: تعذر تأكيد أن الرقم متصل بخدمة Cloud API على نفس حساب ميتا ويطابق الرقم الظاهر. راجع البيانات والصلاحيات وحاول لاحقًا.' });
  }
});

app.post('/api/phone-numbers/:id/label', (req, res) => {
  const scopeL = deptScope(req);
  if (scopeL && req.params.id !== scopeL) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  const label = String(req.body?.label ?? '').trim();
  if (!label) return res.status(400).json({ error: 'اسم القسم مطلوب' });
  if (!listPhoneNumbers().some((p) => p.phone_number_id === req.params.id)) return res.status(404).json({ error: 'الرقم غير موجود' });
  setPhoneNumberLabel(req.params.id, label);
  res.json({ ok: true, phone_numbers: listPhoneNumbers() });
});

app.post('/api/phone-numbers/:id/messages', (req, res) => {
  const scopeM = deptScope(req);
  if (scopeM && req.params.id !== scopeM) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  if (!listPhoneNumbers().some((p) => p.phone_number_id === req.params.id)) return res.status(404).json({ error: 'الرقم غير موجود' });
  const { welcome_message, after_hours_message } = req.body ?? {};
  setPhoneNumberGreetings(req.params.id, { welcome_message, after_hours_message });
  res.json({ ok: true, phone_numbers: listPhoneNumbers() });
});

// حذف رقم مسجّل (غير الافتراضي) — مفيد لو اتسجّل رقم بالغلط
app.delete('/api/phone-numbers/:id', (req, res) => {
  const scope = deptScope(req);
  if (scope) return res.status(403).json({ error: 'حذف الأرقام للمدير فقط' });
  if (req.params.id === defaultPhoneNumberId()) return res.status(400).json({ error: 'لا يمكن حذف الرقم الافتراضي' });
  deletePhoneNumber(req.params.id);
  res.json({ ok: true, phone_numbers: listPhoneNumbers() });
});

app.get('/api/conversations/:waId/messages', (req, res) => {
  res.json({ messages: listMessages(req.params.waId, req.query.pn || null) });
});

// رفع ميديا من الجهاز إلى ميتا — يرجع media id يُرسل به في الرد
app.post('/api/upload', express.raw({ type: () => true, limit: '16mb' }), wrap(async (req, res) => {
  const mime = String(req.query.mime || 'application/octet-stream');
  const filename = String(req.query.filename || 'file');
  const pn = req.query.pn ? String(req.query.pn) : null;
  if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: 'الملف فارغ' });
  const mediaId = await uploadMedia(req.body, mime, filename, pn);
  res.json({ ok: true, media_id: mediaId, mime });
}));

app.post('/api/conversations/:waId/reply', wrap(async (req, res) => {
  const waId = req.params.waId;
  const body = String(req.body?.body ?? '').trim();
  const mediaUrl = String(req.body?.media_url ?? '').trim();
  const mediaId = String(req.body?.media_id ?? '').trim();
  const quotedMsg = req.body?.quoted_id ? getMessage(Number(req.body.quoted_id)) : null;
  const quotedWaId = quotedMsg?.wa_message_id ?? null;
  const mediaType = String(req.body?.media_type ?? 'image');
  const pn = req.body?.phone_number_id ? String(req.body.phone_number_id) : null;
  if (!body && !mediaUrl) return res.status(400).json({ error: 'نص الرسالة أو رابط الميديا مطلوب' });

  let result;
  if (mediaId) {
    result = await sendMediaId(waId, mediaType, mediaId, body || null, pn, quotedWaId);
    insertOutbound({ waId, phoneNumberId: pn, waMessageId: result?.messages?.[0]?.id, body: body || null, type: mediaType, mediaId, sender: req.agent?.name ?? null, quotedWaId });
  } else if (mediaUrl) {
    if (!/^https:\/\//.test(mediaUrl)) return res.status(400).json({ error: 'رابط الميديا لازم يبدأ بـ https://' });
    result = await sendMedia(waId, mediaType, mediaUrl, body || null, pn, quotedWaId);
    insertOutbound({ waId, phoneNumberId: pn, waMessageId: result?.messages?.[0]?.id, body: body || null, type: mediaType, mediaId: mediaUrl, sender: req.agent?.name ?? null, quotedWaId });
  } else {
    result = await sendText(waId, body, pn, quotedWaId);
    insertOutbound({ waId, phoneNumberId: pn, waMessageId: result?.messages?.[0]?.id, body, sender: req.agent?.name ?? null, quotedWaId });
  }
  // تدخل بشري: نوقف البوت عن هذه المحادثة حتى يعاد تفعيله يدويًا
  setConversationBot(waId, false, pn);
  res.json({ ok: true, result });
}));

// عرض/تحميل ميديا رسالة (صور ومستندات واردة أو روابط صادرة)
const mediaDir = path.join(process.cwd(), 'data', 'media');
mkdirSync(mediaDir, { recursive: true });
app.get('/api/media/:messageId', wrap(async (req, res) => {
  const msg = getMessage(Number(req.params.messageId));
  if (!msg || !msg.media_id) return res.status(404).json({ error: 'لا توجد ميديا لهذه الرسالة' });

  // رسالة صادرة برابط عام: نوجّه للرابط مباشرة
  if (msg.direction === 'outbound' && /^https:\/\//.test(msg.media_id)) return res.redirect(msg.media_id);

  const cachePath = path.join(mediaDir, String(msg.id));
  if (!existsSync(cachePath)) {
    const url = await getMediaUrl(msg.media_id);
    if (!url) return res.status(404).json({ error: 'رابط الميديا غير متاح' });
    const { buf, contentType } = await downloadMedia(url);
    writeFileSync(cachePath, buf);
    writeFileSync(cachePath + '.ct', contentType ?? 'application/octet-stream');
  }
  res.setHeader('Content-Type', existsSync(cachePath + '.ct') ? readFileSync(cachePath + '.ct', 'utf8') : 'application/octet-stream');
  if (msg.filename) res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(msg.filename)}`);
  createReadStream(cachePath).pipe(res);
}));

// وسوم المحادثة (تنظيم داخلي)
app.post('/api/conversations/:waId/labels', (req, res) => {
  setConversationLabels(req.params.waId, String(req.body?.labels ?? ''), req.body?.pn ?? null);
  res.json({ ok: true });
});

// تفعيل/إيقاف البوت لمحادثة واحدة
app.post('/api/conversations/:waId/bot', (req, res) => {
  setConversationBot(req.params.waId, Boolean(req.body?.enabled), req.body?.pn ?? null);
  if(req.body?.enabled&&(req.body?.pn??defaultPhoneNumberId())===ACADEMY_PN)db.prepare('DELETE FROM academy_flow_state WHERE wa_id=? AND phone_number_id=?').run(req.params.waId,ACADEMY_PN);
  res.json({ ok: true });
});

// ---------- القوالب ----------

app.get('/api/templates', wrap(async (req, res) => {
  res.json({ templates: await listTemplates() });
}));

app.post('/api/templates', wrap(async (req, res) => {
  const { name, category, language, body, header_type, header_text, footer, buttons, body_examples } = req.body ?? {};
  if (!name || !category || !language || !body) {
    return res.status(400).json({ error: 'الحقول المطلوبة: name, category, language, body' });
  }
  if (!/^[a-z0-9_]+$/.test(name)) {
    return res.status(400).json({ error: 'اسم القالب: حروف إنجليزية صغيرة وأرقام وشرطة سفلية فقط' });
  }
  const result = await createTemplate({
    name, category, language, body,
    headerType: header_type || 'NONE',
    headerText: header_text || '',
    footer: footer || '',
    buttons: Array.isArray(buttons) ? buttons : [],
    bodyExamples: Array.isArray(body_examples) ? body_examples.map((v) => String(v)) : [],
  });
  res.json({ ok: true, result });
}));

app.delete('/api/templates/:name', wrap(async (req, res) => {
  await deleteTemplate(req.params.name);
  res.json({ ok: true });
}));

// إرسال قالب تجريبي لرقم واحد (للمعاينة قبل الحملات)
app.post('/api/templates/test', wrap(async (req, res) => {
  const { to, template_name, language_code, header_link, header_type, body_params } = req.body ?? {};
  const target = String(to ?? '').replace(/[^\d]/g, '');
  if (target.length < 8) return res.status(400).json({ error: 'الرقم غير صحيح' });
  if (!template_name) return res.status(400).json({ error: 'اسم القالب مطلوب' });
  const header = header_link ? { link: header_link, type: header_type || 'image' } : null;
  const r = await sendTemplateEx(target, template_name, language_code || 'ar', header, Array.isArray(body_params) ? body_params : []);
  upsertContact({ phone: target });
  insertOutbound({ waId: target, waMessageId: r?.messages?.[0]?.id, body: `[قالب: ${template_name}]` });
  res.json({ ok: true });
}));

// ---------- البوت ----------

app.get('/api/bot', (req, res) => {
  const scopeB = deptScope(req);
  if (scopeB) {
    const rules = listBotRules().filter((r) => !r.phone_number_id || r.phone_number_id === scopeB);
    return res.json({ enabled: Boolean(getBotSettings().enabled), rules });
  }
  res.json({ enabled: Boolean(getBotSettings().enabled), rules: listBotRules() });
});

app.post('/api/bot/toggle', (req, res) => {
  setBotEnabled(Boolean(req.body?.enabled));
  res.json({ ok: true, enabled: Boolean(req.body?.enabled) });
});

app.post('/api/bot/rules', (req, res) => {
  const { keyword, response, type, options, phone_number_id } = req.body ?? {};
  if (!keyword?.trim() || (type !== 'handoff' && !response?.trim())) {
    return res.status(400).json({ error: 'الكلمة المفتاحية والرد مطلوبان' });
  }
  let opts = null;
  if (type === 'menu') {
    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: 'القائمة تحتاج خيارين على الأقل: رقم + عنوان + رد' });
    }
    opts = options.map((o, i) => ({ key: String(o.key ?? i + 1).trim(), label: String(o.label ?? '').trim(), reply: String(o.reply ?? '').trim() }));
    if (opts.some((o) => !o.key || !o.label || !o.reply)) {
      return res.status(400).json({ error: 'كل خيار يحتاج رقم وعنوان ورد' });
    }
  }
  const ruleType = type === 'menu' ? 'menu' : type === 'handoff' ? 'handoff' : 'keyword';
  const scopeR2 = deptScope(req);
  const id = addBotRule(keyword, response ?? '', ruleType, opts, scopeR2 || phone_number_id || null);
  res.json({ ok: true, id });
});

// إعدادات الرد خارج الدوام وساعات العمل
app.get('/api/bot/after-hours', (req, res) => {
  const s = allSettings();
  res.json({
    enabled: s.after_hours_enabled === '1',
    message: s.after_hours_message,
    work_start: s.work_start,
    work_end: s.work_end,
    work_days: s.work_days,
  });
});

app.post('/api/bot/after-hours', (req, res) => {
  const { enabled, message, work_start, work_end, work_days } = req.body ?? {};
  if (enabled !== undefined) setSetting('after_hours_enabled', enabled ? '1' : '0');
  if (message !== undefined) setSetting('after_hours_message', message);
  if (work_start !== undefined) setSetting('work_start', work_start);
  if (work_end !== undefined) setSetting('work_end', work_end);
  if (work_days !== undefined) setSetting('work_days', work_days);
  res.json({ ok: true });
});

app.delete('/api/bot/rules/:id', (req, res) => {
  const scopeD = deptScope(req);
  if (scopeD) {
    const rule = getBotRule(Number(req.params.id));
    if (!rule || rule.phone_number_id !== scopeD) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  }
  deleteBotRule(Number(req.params.id));
  res.json({ ok: true });
});

// ---------- الحملات ----------

app.get('/api/campaigns', (req, res) => {
  const scope = deptScope(req);
  const all = listCampaigns();
  res.json({ campaigns: scope ? all.filter((c) => c.phone_number_id === scope) : all });
});

app.get('/api/campaigns/:id', (req, res) => {
  const data = getCampaign(Number(req.params.id));
  if (!data) return res.status(404).json({ error: 'الحملة غير موجودة' });
  const scope = deptScope(req);
  if (scope && data.campaign.phone_number_id && data.campaign.phone_number_id !== scope) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  res.json(data);
});

app.post('/api/campaigns', (req, res) => {
  const { name, template_name, language_code, numbers, tag, scheduled_at, header_link, header_type } = req.body ?? {};
  let cleaned = [...new Set(
    String(numbers ?? '')
      .split(/[\s,;]+/)
      .map((n) => n.replace(/[^\d]/g, ''))
      .filter((n) => n.length >= 8)
  )];
  if (tag?.trim()) cleaned = [...new Set([...cleaned, ...phonesForTag(tag)])];
  cleaned = cleaned.filter((p) => !isOptedOut(p, deptScope(req) || req.body?.phone_number_id || defaultPhoneNumberId()));
  if (!name?.trim() || !template_name || cleaned.length === 0) {
    return res.status(400).json({ error: 'اسم الحملة والقالب وقائمة الأرقام (أو قسم مشتركين) مطلوبة' });
  }
  const sched = scheduled_at ? Number(scheduled_at) : null;
  const bodyParams = Array.isArray(req.body?.body_params) ? req.body.body_params.map((v) => String(v)) : [];
  const scopeC = deptScope(req);
  const campPn = scopeC || (req.body?.phone_number_id ? String(req.body.phone_number_id) : null);
  const id = createCampaign({ name: name.trim(), templateName: template_name, languageCode: language_code, numbers: cleaned, scheduledAt: sched, headerLink: header_link || null, headerType: header_link ? (header_type || 'image') : null, bodyParams, phoneNumberId: campPn });
  res.json({ ok: true, id, total: cleaned.length, scheduled: Boolean(sched) });
});

// بدء الإرسال: رسالة كل 1.1 ثانية تقريبًا احترامًا لحدود ميتا
const running = new Set();
// إيقاع إرسال متغير يحاكي السلوك الطبيعي (حماية من الحظر)
const pace = () => new Promise((s) => setTimeout(s, 1200 + Math.floor(Math.random() * 1400)));

// جودة أرقام واتساب من ميتا مع تخزين مؤقت 60 ثانية
const qualityCache = new Map();
app.get('/api/numbers/quality', async (req, res) => {
  const scope = deptScope(req), key = scope || '__owner__';
  let cached = qualityCache.get(key);
  if (!cached || Date.now() - cached.at > 60000) {
    const out = [];
    for (const p of listPhoneNumbers().filter(p => !scope || p.phone_number_id === scope)) {
      try {
        const q = await getNumberQuality(p.phone_number_id);
        out.push({ phone_number_id: p.phone_number_id, quality_rating: q.quality_rating ?? null, messaging_limit_tier: q.messaging_limit_tier ?? null, name_status: q.name_status ?? null });
      } catch {
        out.push({ phone_number_id: p.phone_number_id, quality_rating: null, messaging_limit_tier: null, name_status: null, error: 'تعذر قراءة جودة هذا الرقم' });
      }
    }
    cached = { at: Date.now(), data: out };qualityCache.set(key,cached);
  }
  res.json({ quality: cached.data });
});

async function runCampaign(id) {
  if (running.has(id)) return;
  const data = getCampaign(id);
  if (!data || data.campaign.status === 'done') return;
  if (data.campaign.phone_number_id && !isConnectedPn(data.campaign.phone_number_id)) return;
  running.add(id);
  setCampaignStatus(id, 'running');
  try {
    let attempts = 0;
    let failures = 0;
    for (const r of pendingRecipients(id)) {
      if (isOptedOut(r.wa_id, data.campaign.phone_number_id || defaultPhoneNumberId())) {
        markRecipient(r.id, { status: 'skipped', error: 'ألغى الاشتراك' });
        continue;
      }
      try {
        const header = data.campaign.header_link ? { link: data.campaign.header_link, type: data.campaign.header_type ?? 'image' } : null;
        let bodyParams = [];
        try { bodyParams = JSON.parse(data.campaign.body_params ?? '[]'); } catch {}
        const result = await sendTemplateEx(r.wa_id, data.campaign.template_name, data.campaign.language_code, header, bodyParams, data.campaign.phone_number_id || null);
        markRecipient(r.id, { status: 'sent', waMessageId: result?.messages?.[0]?.id ?? null });
      } catch (err) {
        failures += 1;
        markRecipient(r.id, { status: 'failed', error: err.message });
      }
      attempts += 1;
      // حماية من الحظر: لو نسبة الفشل عدّت 30٪ بعد أول 10 محاولات، أوقف الحملة فورًا
      if (attempts >= 10 && failures / attempts > 0.3) {
        for (const rest of pendingRecipients(id)) {
          markRecipient(rest.id, { status: 'skipped', error: 'إيقاف تلقائي: نسبة فشل مرتفعة (حماية من الحظر)' });
        }
        setCampaignStatus(id, 'paused');
        console.error(`أُوقفت الحملة ${id} تلقائيًا: ${failures}/${attempts} فشل (حماية من الحظر)`);
        return;
      }
      await pace();
    }
    setCampaignStatus(id, 'done');
  } finally {
    running.delete(id);
  }
}

app.post('/api/campaigns/:id/start', (req, res) => {
  const scopeS = deptScope(req);
  const campRow = getCampaign(Number(req.params.id));
  if (scopeS && campRow?.campaign?.phone_number_id && campRow.campaign.phone_number_id !== scopeS) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  if (campRow?.campaign?.phone_number_id && pnDisconnected(res, campRow.campaign.phone_number_id)) return;
  const id = Number(req.params.id);
  const data = getCampaign(id);
  if (!data) return res.status(404).json({ error: 'الحملة غير موجودة' });
  if (data.campaign.status === 'done') return res.status(400).json({ error: 'الحملة مكتملة' });
  if (running.has(id)) return res.status(409).json({ error: 'الحملة تعمل بالفعل' });
  res.json({ ok: true });
  runCampaign(id);
});

// منفّذ الحملات المجدولة: فحص كل 20 ثانية
setInterval(() => {
  for (const c of dueCampaigns()) runCampaign(c.id);
}, 20000);

// إعادة محاولة إرسال الرسائل الفاشلة تلقائيًا (3 محاولات: دقيقة، 5 دقائق، 15 دقيقة)
const RETRY_DELAYS = [60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000];
setInterval(async () => {
  let failed;
  try { failed = failedForRetry(); } catch { return; }
  for (const msg of failed) {
    const pn = msg.phone_number_id || defaultPhoneNumberId();
    if (!pn) { markRetryScheduled(msg.id, 3, null); continue; }
    try {
      let result = null;
      if (msg.type === 'text' && msg.body) {
        result = await sendText(msg.wa_id, msg.body, pn);
      } else if (msg.media_id && ['image', 'document', 'audio', 'video'].includes(msg.type)) {
        result = await sendMediaId(msg.wa_id, msg.type, msg.media_id, msg.body || null, pn);
      } else {
        markRetryScheduled(msg.id, 3, null); continue; // قوالب وأنواع أخرى لا تُعاد تلقائيًا
      }
      const waId = result?.messages?.[0]?.id;
      if (waId) {
        markRetrySucceeded(msg.id, waId);
        console.log(`أُعيد إرسال الرسالة ${msg.id} إلى ${msg.wa_id} بنجاح`);
      } else {
        throw new Error('لا يوجد معرف رسالة');
      }
    } catch (e) {
      const count = (msg.retry_count || 0) + 1;
      const delay = RETRY_DELAYS[Math.min(count - 1, RETRY_DELAYS.length - 1)];
      markRetryScheduled(msg.id, count, Date.now() + delay);
      console.error(`فشلت إعادة إرسال الرسالة ${msg.id} (محاولة ${count}): ${e.message}`);
    }
  }
}, 60000);

// ---------- جهات الاتصال ----------

app.get('/api/contacts', (req, res) => {
  res.json({ contacts: listContacts() });
});

app.post('/api/contacts/import', (req, res) => {
  const lines = String(req.body?.text ?? '').split(/\r?\n/);
  let count = 0;
  for (const line of lines) {
    const parts = line.split(/[,\t]/).map((p) => p.trim());
    const phone = (parts[0] ?? '').replace(/[^\d]/g, '');
    if (phone.length < 8) continue;
    upsertContact({ phone, name: parts[1] || null, tags: parts[2] || null });
    count++;
  }
  res.json({ ok: true, count });
});

app.post('/api/contacts/:phone/optout', (req, res) => {
  upsertContact({ phone: req.params.phone });
  setContactOptOut(req.params.phone, Boolean(req.body?.opted_out));
  res.json({ ok: true });
});

app.delete('/api/contacts/:phone', (req, res) => {
  deleteContact(req.params.phone);
  res.json({ ok: true });
});

// ---------- الملف التجاري (يظهر للعملاء في واتساب) ----------

app.get('/api/business-profile', wrap(async (req, res) => {
  res.json({ profile: await getBusinessProfile(req.query.pn || null) });
}));

app.post('/api/business-profile', wrap(async (req, res) => {
  const { phone_number_id, about, address, description, email, vertical } = req.body ?? {};
  const fields = {};
  if (about !== undefined) fields.about = String(about).slice(0, 139);
  if (address !== undefined) fields.address = String(address).slice(0, 256);
  if (description !== undefined) fields.description = String(description).slice(0, 512);
  if (email !== undefined) fields.email = String(email).slice(0, 128);
  if (vertical !== undefined) fields.vertical = String(vertical);
  if (Array.isArray(req.body?.websites)) fields.websites = req.body.websites.map((w) => String(w).trim()).filter((w) => /^https?:\/\//.test(w)).slice(0, 2);
  await updateBusinessProfile(fields, phone_number_id || null);
  res.json({ ok: true, profile: await getBusinessProfile(phone_number_id || null) });
}));

// ---------- إرسال سريع (قالب معتمد لقائمة أرقام قصيرة بدون حملة) ----------

app.post('/api/quick-send', wrap(async (req, res) => {
  const scopeQ = deptScope(req);
  if (scopeQ && req.body?.phone_number_id && String(req.body.phone_number_id) !== scopeQ) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  if (pnDisconnected(res, scopeQ || (req.body?.phone_number_id ? String(req.body.phone_number_id) : null))) return;
  const { template_name, language_code, header_link, header_type, phone_number_id } = req.body ?? {};
  const numbers = [...new Set(
    String(req.body?.numbers ?? '')
      .split(/[\s,;]+/)
      .map((n) => n.replace(/[^\d]/g, ''))
      .filter((n) => n.length >= 8)
  )].filter((p) => !isOptedOut(p, scopeQ || req.body?.phone_number_id || defaultPhoneNumberId())).slice(0, 100);
  if (!template_name || !numbers.length) return res.status(400).json({ error: 'القالب وقائمة الأرقام مطلوبة (حتى 100 رقم)' });
  const pn = phone_number_id || null;
  const header = header_link ? { link: header_link, type: header_type ?? 'image' } : null;
  const bodyParams = Array.isArray(req.body?.body_params) ? req.body.body_params.map((v) => String(v)) : [];
  const templates=await listTemplates();
  const selected=templates.find(t=>t.name===template_name&&t.language===(language_code||'ar')&&t.status==='APPROVED');
  if(!selected)return res.status(400).json({error:'اختر قالبًا معتمدًا ومتاحًا بنفس اللغة'});
  const components=selected.components||[];
  const bodyText=components.find(c=>c.type==='BODY')?.text||'';
  const keys=[...new Set([...bodyText.matchAll(/\{\{(\d+)\}\}/g)].map(m=>+m[1]))].sort((a,b)=>a-b);
  if(components.some(c=>c.type==='HEADER'&&/\{\{/.test(c.text||''))||/\{\{[^\d}]/.test(bodyText))return res.status(400).json({error:'هذا النوع من المتغيرات غير مدعوم في الإرسال السريع'});
  if(keys.some((n,i)=>n!==i+1)||bodyParams.length!==keys.length||bodyParams.some(v=>!v.trim()||v.length>1024))return res.status(400).json({error:'أكمل قيم جميع المتغيرات بالترتيب الصحيح دون قيم فارغة'});
  (async () => {
    for (const n of numbers) {
      try {
        const result = await sendTemplateEx(n, template_name, language_code ?? 'ar', header, bodyParams, pn);
        insertOutbound({ waId: n, phoneNumberId: pn, waMessageId: result?.messages?.[0]?.id, body: `[قالب: ${template_name}]`, type: 'template', sender: 'إرسال سريع' });
      } catch (err) {
        console.error(`فشل الإرسال السريع إلى ${n}:`, err.message);
      }
      await pace();
    }
  })();
  res.json({ ok: true, total: numbers.length });
}));

// ---------- ملخص الاستهلاك ----------

app.get('/api/usage', (req, res) => {
  res.json(usageSummary());
});

// ---------- تصدير التقارير (CSV يفتح في Excel) ----------

const sendCsv = (res, name, header, rows) => {
  const escCsv = (v) => {
    const t = String(v ?? '');
    return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const csv = '\uFEFF' + header.join(',') + '\n' + rows.map((r) => r.map(escCsv).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(csv);
};

app.get('/api/export/messages-daily.csv', (req, res) => {
  const data = reportSummary().perDay;
  sendCsv(res, 'messages-daily.csv', ['day', 'inbound', 'outbound'],
    data.map((d) => [d.day, d.inbound, d.outbound]));
});

app.get('/api/export/campaigns.csv', (req, res) => {
  sendCsv(res, 'campaigns.csv', ['id', 'name', 'template', 'status', 'scheduled_at', 'total', 'sent', 'delivered', 'read', 'failed', 'engagement_pct'],
    listCampaigns().map((c) => [c.id, c.name, c.template_name, c.status, c.scheduled_at ? new Date(c.scheduled_at).toISOString() : '', c.total, c.sent, c.delivered, c.read, c.failed, c.sent ? Math.round((c.read / c.sent) * 100) : '']));
});

app.get('/api/export/campaigns/:id.csv', (req, res) => {
  const data = getCampaign(Number(req.params.id));
  if (!data) return res.status(404).json({ error: 'الحملة غير موجودة' });
  sendCsv(res, `campaign-${data.campaign.id}-recipients.csv`, ['number', 'status', 'error', 'updated_at'],
    data.recipients.map((r) => [r.wa_id, r.status, r.error ?? '', r.updated_at ? new Date(r.updated_at).toISOString() : '']));
});

// ---------- الـ API الخارجي (إشعارات أنظمة الغرفة) ----------

const hashKey = (k) => createHash('sha256').update(String(k)).digest('hex');

app.post('/api/outbound/send', wrap(async (req, res) => {
  const key = req.headers['x-api-key'];
  if (!key || !touchApiKey(hashKey(key))) return res.status(401).json({ error: 'مفتاح API غير صالح' });

  const { to, text, template_name, language_code, header_link, header_type, phone_number_id } = req.body ?? {};
  const pn = phone_number_id ? String(phone_number_id) : null;
  const target = String(to ?? '').replace(/[^\d]/g, '');
  if (target.length < 8) return res.status(400).json({ error: 'رقم المستلم مطلوب بالصيغة الدولية' });

  let result;
  if (template_name) {
    const header = header_link ? { link: header_link, type: header_type ?? 'image' } : null;
    result = await sendTemplateEx(target, template_name, language_code ?? 'ar', header, [], pn);
    insertOutbound({ waId: target, phoneNumberId: pn, waMessageId: result?.messages?.[0]?.id, body: `[قالب: ${template_name}]`, type: 'template', sender: 'API' });
  } else if (text?.trim()) {
    result = await sendText(target, text.trim(), pn);
    insertOutbound({ waId: target, phoneNumberId: pn, waMessageId: result?.messages?.[0]?.id, body: text.trim(), sender: 'API' });
  } else {
    return res.status(400).json({ error: 'أرسل text أو template_name' });
  }
  res.json({ ok: true, result });
}));

// إدارة المفاتيح (مدير فقط) — المفتاح يظهر مرة واحدة عند الإنشاء
app.get('/api/keys', requireAdmin, (req, res) => {
  res.json({ keys: listApiKeys() });
});

app.post('/api/keys', requireAdmin, (req, res) => {
  const label = String(req.body?.label ?? '').trim();
  if (!label) return res.status(400).json({ error: 'اسم المفتاح مطلوب' });
  const key = 'wk_' + randomBytes(18).toString('hex');
  const id = createApiKey(label, hashKey(key));
  res.json({ ok: true, id, key });
});

app.delete('/api/keys/:id', requireAdmin, (req, res) => {
  deleteApiKey(Number(req.params.id));
  res.json({ ok: true });
});

// ---------- التقارير ----------

app.get('/api/reports/summary', (req, res) => {
  res.json(reportSummary());
});

// ---------- حالة المحادثة: مفتوحة / مغلقة ----------

app.post('/api/conversations/:waId/status', (req, res) => {
  const status = req.body?.status === 'closed' ? 'closed' : 'open';
  setConversationStatus(req.params.waId, status, req.body?.pn ?? null);
  // عند إقفال المحادثة نبعت للعميل تقييم الخدمة (في الخلفية - لا يعطّل الرد)
  if (status === 'closed' && configured()) {
    const pn = req.body?.pn ? String(req.body.pn) : defaultPhoneNumberId();
    const rows = [5, 4, 3, 2, 1].map((n) => ({
      id: `csat_${n}`,
      title: `${'⭐'.repeat(n)} (${n}/5)`,
    }));
    sendInteractive(req.params.waId, {
      type: 'list',
      header: { type: 'text', text: 'غرفة الأعمال' },
      body: { text: 'شكرًا لتواصلك معنا! من فضلك قيّم تجربتك مع خدمتنا:' },
      footer: { text: 'تقييمك يساعدنا على التحسن' },
      action: { button: 'قيّم الخدمة', sections: [{ title: 'التقييم', rows }] },
    }, pn).catch(() => {});
  }
  res.json({ ok: true, status });
});

// ---------- بيانات جهة الاتصال وتعديلها ----------

app.get('/api/contacts/:phone', (req, res) => {
  const c = getContact(req.params.phone);
  if (!c) return res.status(404).json({ error: 'جهة الاتصال غير موجودة' });
  res.json(c);
});

app.post('/api/contacts/:phone', (req, res) => {
  upsertContact({ phone: req.params.phone });
  const { name, tags, notes } = req.body ?? {};
  updateContact(req.params.phone, {
    name: name !== undefined ? String(name) : undefined,
    tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean).join(' ') : undefined,
    notes: notes !== undefined ? String(notes) : undefined,
  });
  res.json({ ok: true, contact: getContact(req.params.phone) });
});

// ---------- ملاحظات الفريق الداخلية (لا تُرسل للعميل) ----------

app.get('/api/conversations/:waId/notes', (req, res) => {
  res.json({ notes: listNotes(req.params.waId) });
});

app.post('/api/conversations/:waId/notes', (req, res) => {
  const body = String(req.body?.body ?? '').trim();
  if (!body) return res.status(400).json({ error: 'الملاحظة فارغة' });
  const id = addNote(req.params.waId, req.agent?.name ?? null, body);
  res.json({ ok: true, id });
});

// تحويل المحادثة من قسم (رقم) لقسم آخر
app.post('/api/conversations/:waId/transfer', (req, res) => {
  const to = req.body?.to_phone_number_id ? String(req.body.to_phone_number_id) : '';
  const from = req.body?.from_phone_number_id ? String(req.body.from_phone_number_id) : defaultPhoneNumberId();
  if (!to || to === from) return res.status(400).json({ error: 'اختار القسم المستهدف' });
  try {
    transferConversation(req.params.waId, from, to);
    const numbers = listPhoneNumbers();
    const fromLabel = numbers.find((n) => n.phone_number_id === from)?.label ?? from;
    const toLabel = numbers.find((n) => n.phone_number_id === to)?.label ?? to;
    addNote(req.params.waId, req.agent?.name ?? 'النظام', `تم تحويل المحادثة من "${fromLabel}" إلى "${toLabel}"`);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'تعذر التحويل' });
  }
});

// ---------- الردود الجاهزة ----------

app.get('/api/canned', (req, res) => {
  res.json({ canned: listCanned() });
});

app.post('/api/canned', (req, res) => {
  const { title, body } = req.body ?? {};
  if (!title?.trim() || !body?.trim()) return res.status(400).json({ error: 'العنوان والنص مطلوبان' });
  const id = addCanned(title.trim(), body.trim());
  res.json({ ok: true, id });
});

app.delete('/api/canned/:id', (req, res) => {
  deleteCanned(Number(req.params.id));
  res.json({ ok: true });
});

// ---------- رسالة الترحيب للمحادثات الجديدة ----------

app.get('/api/bot/welcome', (req, res) => {
  const s = allSettings();
  res.json({ enabled: s.welcome_enabled === '1', message: s.welcome_message });
});

app.post('/api/bot/welcome', (req, res) => {
  const { enabled, message } = req.body ?? {};
  if (enabled !== undefined) setSetting('welcome_enabled', enabled ? '1' : '0');
  if (message !== undefined) setSetting('welcome_message', String(message));
  res.json({ ok: true });
});

// ---------- حالة الـ Webhook وآخر الأحداث الواردة ----------

app.get('/api/webhook-events', (req, res) => {
  const events = recentWebhookEvents();
  const lastInbound = events.find((e) => e.kind === 'message') ?? null;
  res.json({
    configured: configured(),
    callback_url: '/webhook',
    last_inbound_at: lastInbound?.created_at ?? null,
    events,
  });
});

// تصدير جهات الاتصال كملف CSV (يفتح في Excel)
app.get('/api/contacts-export', (req, res) => {
  const rows = listContacts();
  const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + ['phone,name,tags,opted_out,created_at'].join(',') + '\n' +
    rows.map((c) => [c.phone, c.name, c.tags, c.opted_out ? 'yes' : 'no', new Date(c.created_at).toISOString()].map(escCsv).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="contacts.csv"');
  res.send(csv);
});

// حذف حملة (مسودة أو مكتملة) — المدير أو قسم الحملة فقط
app.delete('/api/campaigns/:id', (req, res) => {
  const id = Number(req.params.id);
  const data = getCampaign(id);
  if (!data) return res.status(404).json({ error: 'الحملة غير موجودة' });
  const scope = deptScope(req);
  if (scope && data.campaign.phone_number_id && data.campaign.phone_number_id !== scope) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  if (running.has(id)) return res.status(409).json({ error: 'الحملة تعمل الآن — لا يمكن حذفها' });
  deleteCampaign(id);
  res.json({ ok: true });
});

// إعادة محاولة الأرقام الفاشلة في حملة
app.post('/api/campaigns/:id/retry-failed', (req, res) => {
  const id = Number(req.params.id);
  const data = getCampaign(id);
  if (!data) return res.status(404).json({ error: 'الحملة غير موجودة' });
  const scope = deptScope(req);
  if (scope && data.campaign.phone_number_id && data.campaign.phone_number_id !== scope) return res.status(403).json({ error: 'صلاحية هذا القسم فقط' });
  if (data.campaign.phone_number_id && pnDisconnected(res, data.campaign.phone_number_id)) return;
  const count = resetFailedRecipients(id);
  if (count === 0) return res.json({ ok: true, count: 0 });
  setCampaignStatus(id, 'draft');
  res.json({ ok: true, count });
  runCampaign(id);
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, configured: configured() });
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`الخادم يعمل على http://localhost:${PORT}`);
  if (!VERIFY_TOKEN || VERIFY_TOKEN === 'changeme-verify-token') {
    console.warn('تنبيه: غيّر VERIFY_TOKEN في ملف .env');
  }
});
