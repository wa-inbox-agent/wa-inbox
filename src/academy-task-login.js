import {normalizePhone} from './otp-login.js';

// Login code for the Academy task system (separate app). The staff member sends a task keyword to the
// Academy number; if their number is registered there, the task system issues a one-time code and the
// bot replies with it as a normal message inside the 24h window (no template, no cost).
// Additive and off by default: does nothing unless ACADEMY_TASKS_URL and ACADEMY_TASKS_SECRET are set.
// Unknown or unregistered numbers are never answered, so nothing leaks about who is registered.
const KEYWORD=/^(دخول المهام|دخول مهام|كود المهام|رمز المهام|مهام|tasks)$/i;
export const TASK_MAX_MESSAGE_AGE_MS=2*60*1000;
export const isTaskKeyword=(text)=>KEYWORD.test(String(text??'').trim());

export function createAcademyTaskLogin({url=process.env.ACADEMY_TASKS_URL,secret=process.env.ACADEMY_TASKS_SECRET,fetchImpl=globalThis.fetch,sendText,now=Date.now,log=()=>{}}){
  const seen=new Map(),last=new Map();
  const base=String(url||'').replace(/\/+$/,'');
  return async function handleInbound(msg,phoneNumberId){
    if(!base||!/^https:\/\//.test(base)||String(secret||'').length<24)return false;
    if(msg?.type!=='text'||!isTaskKeyword(msg.text?.body))return false;
    const phone=normalizePhone(msg.from);if(!phone)return false;
    const t=now();
    for(const [id,ts] of seen)if(t-ts>10*60e3)seen.delete(id);
    if(seen.has(msg.id))return false;
    const sentAt=msg.timestamp?Number(msg.timestamp)*1000:t;
    if(t-sentAt>TASK_MAX_MESSAGE_AGE_MS)return false;
    if(last.has(phone)&&t-last.get(phone)<60e3)return false;
    let r;
    try{
      const res=await fetchImpl(base+'/api/auth/code/issue',{method:'POST',headers:{'content-type':'application/json','x-login-code-secret':secret},body:JSON.stringify({phone}),signal:AbortSignal.timeout(10000)});
      if(!res.ok){log('academy-tasks:'+res.status);return false;}
      r=await res.json();
    }catch(err){log('academy-tasks:error');return false;}
    if(!r||r.ok!==true||!/^\d{6}$/.test(String(r.code)))return false;
    seen.set(msg.id,t);last.set(phone,t);
    const text=`رمز الدخول إلى نظام مهام الأكاديمية: ${r.code}\nصالح 5 دقائق ويُستخدم مرة واحدة. لا تشاركه مع أحد.`;
    try{await sendText(msg.from,text,phoneNumberId);log('academy-tasks:issued');}
    catch(err){console.error('فشل إرسال رمز مهام الأكاديمية:',err.message);}
    return true;
  };
}
