import {ProviderProtocol} from './provider-protocol.js';
import {SyntheticOnboarding} from './ecommerce-onboarding.js';
import {ProviderLifecycle,lifecycleEvents} from './provider-lifecycle.js';
import {projectOrder,orderStatus} from './ecommerce-state.js';
// Ecommerce preview-only: no WhatsApp or other outbound transport is imported.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
import path from 'node:path';
import {mkdirSync} from 'node:fs';
mkdirSync(path.join(process.cwd(),'data'),{recursive:true});
import {verifyWebhook,classifyEvent} from './ecommerce-core.js';
const db=new DatabaseSync(path.join(process.cwd(),'data','wa-inbox.db'));
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS ecom_connections (
 id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL,provider TEXT NOT NULL,store_ref TEXT NOT NULL,label TEXT NOT NULL,
 created_at INTEGER NOT NULL,UNIQUE(tenant_id,id),UNIQUE(tenant_id,provider,store_ref));
CREATE TABLE IF NOT EXISTS ecom_events (
 id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL,connection_id TEXT NOT NULL,event_key TEXT NOT NULL,payload_hash TEXT NOT NULL,
 topic TEXT NOT NULL,kind TEXT,verification TEXT NOT NULL,created_at INTEGER NOT NULL,
 UNIQUE(tenant_id,connection_id,event_key),UNIQUE(tenant_id,connection_id,payload_hash,topic),
 FOREIGN KEY(tenant_id,connection_id) REFERENCES ecom_connections(tenant_id,id));
CREATE TABLE IF NOT EXISTS ecom_records (
 id TEXT PRIMARY KEY,tenant_id TEXT NOT NULL,connection_id TEXT NOT NULL,source_ref TEXT NOT NULL,record_type TEXT NOT NULL,
 name TEXT,phone TEXT,amount TEXT,currency TEXT,recovery_url TEXT,status TEXT NOT NULL,consent INTEGER NOT NULL DEFAULT 0,
 link_ref TEXT,consent_note TEXT, opted_out INTEGER NOT NULL DEFAULT 0,synthetic INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,
 UNIQUE(tenant_id,connection_id,source_ref,record_type),
 FOREIGN KEY(tenant_id,connection_id) REFERENCES ecom_connections(tenant_id,id));
CREATE TABLE IF NOT EXISTS ecom_workflows (
 tenant_id TEXT NOT NULL,connection_id TEXT NOT NULL,workflow TEXT NOT NULL,body TEXT NOT NULL,
 PRIMARY KEY(tenant_id,connection_id,workflow),FOREIGN KEY(tenant_id,connection_id) REFERENCES ecom_connections(tenant_id,id));`);
db.exec(`CREATE TABLE IF NOT EXISTS ecom_order_state(tenant_id TEXT NOT NULL,connection_id TEXT NOT NULL,source_ref TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(tenant_id,connection_id,source_ref));`);
const lifecycle=new ProviderLifecycle(db);
const providers=new Set(['salla','zid','shopify']);
const allowedTopics={salla:['abandoned.cart','abandoned.cart.updated','abandoned.cart.status.changed','abandoned.cart.purchased','order.created','order.status.updated','order.payment.updated','order.refunded','order.cancelled','app.uninstalled'],zid:['abandoned_cart.created','abandoned_cart.completed','order.create','order.status.update','order.payment_status.update'],shopify:['carts/create','carts/update','checkouts/create','checkouts/update','orders/create','orders/paid','orders/fulfilled','app/uninstalled']};
const defaults={cart:'مرحبًا {{name}}، سلتك ما زالت بانتظارك. يمكنك إكمال طلبك من هنا: {{url}}',paid:'شكرًا {{name}}، تم تأكيد دفع طلبك رقم {{reference}}.',fulfilled:'مرحبًا {{name}}، تم تجهيز طلبك رقم {{reference}}. شكرًا لتسوقك معنا.'};
const clip=(v,n=200)=>String(v??'').slice(0,n);
const hash=v=>createHash('sha256').update(v).digest('hex');
const safePhone=v=>{const s=String(v??'').trim();return /^\+?[1-9][0-9 ()-]{7,23}$/.test(s)?s:null;};
const safeUrl=v=>{try{const u=new URL(String(v));return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
function bindings(){try{const b=JSON.parse(process.env.ECOM_WEBHOOK_BINDINGS||'{}');return b&&typeof b==='object'&&!Array.isArray(b)?b:{};}catch{return {};}}
function bound(c,{uninstall=false}={}){if(!uninstall&&lifecycle.row(c.tenant_id,c.id)?.state==='revoked')return null;const b=bindings()[c.id];if(!b||b.store_ref!==c.store_ref||b.provider!==c.provider)return null;return c.provider==='zid'?(b.username&&b.password?b:null):(b.secret?b:null);}
function connection(tenant,id){return db.prepare('SELECT * FROM ecom_connections WHERE tenant_id=? AND id=?').get(tenant,id);}
function list(tenant){return db.prepare('SELECT * FROM ecom_connections WHERE tenant_id=? ORDER BY created_at').all(tenant);}
function normalize(c,topic,p){
 let d=c.provider==='salla'?p.data:p;
 if(!d||typeof d!=='object')return null;
 // Exact fields recovered from official public Zid schema definitions on
 // 2026-11-23. Numeric order store_id/UUID cart store_id binding and source
 // chronology remain unverified; this does not establish merchant acceptance.
 if(c.provider==='zid'){
  if(topic.startsWith('abandoned_cart')){
   const cart=p.abandoned_cart;
   if(!cart||typeof cart!=='object'||Array.isArray(cart))return null;
   const sourceRef=cart.id;
   if(typeof sourceRef!=='string'||!sourceRef.trim())return null;
   // The cart schema has no standalone currency field; cart_total_string carries it.
   const money=/^[0-9.,]+\s*([A-Z]{3})$/.exec(String(cart.cart_total_string??''));
   return {source_ref:String(sourceRef).slice(0,150),record_type:'cart',name:clip(cart.customer_name),phone:safePhone(cart.customer_mobile),amount:clip(cart.cart_total,30),currency:money?money[1]:null,recovery_url:safeUrl(cart.url),status:topic==='abandoned_cart.completed'?'converted':'abandoned'};
  }
  const sourceRef=d.id??d.code;
  if(!['string','number'].includes(typeof sourceRef)||!String(sourceRef).trim())return null;
  let status='created';
  if(topic==='order.payment_status.update')status=d.payment_status==='paid'&&d.payment_status_change?.new!=='unpaid'?'paid':'payment-review';
  if(topic==='order.status.update'&&d.order_status?.code==='delivered')status='fulfilled';
  if(topic==='order.status.update'&&d.order_status?.code==='cancelled')status='cancelled';
  // order.create carrying payment_status 'paid' is recorded paid; unpaid/pending stays created.
  if(topic==='order.create'&&d.payment_status==='paid')status='paid';
  return {source_ref:String(sourceRef).slice(0,150),record_type:'order',name:clip(d.customer?.name),phone:safePhone(d.customer?.mobile),amount:clip(d.order_total,30),currency:clip(d.currency_code,8),recovery_url:null,status};
 }
 const salla=c.provider==='salla';
 if(salla){
  if(topic==='order.status.updated')d=d.order;
  if(!d||typeof d!=='object'||Array.isArray(d))return null;
  const cart=topic.startsWith('abandoned.cart');
  if(!cart&&!['order.created','order.status.updated','order.payment.updated','order.refunded','order.cancelled'].includes(topic))return null;
  if(!['number','string'].includes(typeof d.id)||!String(d.id).trim())return null;
  let status=cart?(topic==='abandoned.cart.purchased'||(topic==='abandoned.cart.status.changed'&&d.status==='purchased')?'converted':topic==='abandoned.cart'?'abandoned':'observed'):'created';
  // No paid inference from method, fulfillment or is_pending_payment=false.
  // Refund/payment updates require review until authoritative reconciliation.
  if(['order.payment.updated','order.refunded'].includes(topic))status='payment-review';
  if(topic==='order.cancelled')status='cancelled';
  const customer=d.customer||{};let mobile=String(customer.mobile??'').trim();
  const code=String(customer.mobile_code??'').trim();
  if(!mobile.startsWith('+')&&/^\+\d{1,4}$/.test(code)&&/^\d{7,12}$/.test(mobile))mobile=code+mobile;
  const total=cart?d.total:d.amounts?.total;
  return {source_ref:clip(d.id),record_type:cart?'cart':'order',name:clip(customer.name??[customer.first_name,customer.last_name].filter(Boolean).join(' ')),phone:safePhone(mobile),amount:clip(total?.amount,30),currency:clip(total?.currency??d.currency,8),recovery_url:cart?safeUrl(d.checkout_url):null,status};
 }
 const isCart=topic.includes('cart')||topic.includes('checkout');
 const sourceRef=d.id??d.token;
 if(!['string','number'].includes(typeof sourceRef)||!String(sourceRef).trim())return null;
 const customer=d.customer??{};
 let status=isCart?'observed':'created';
 if(salla&&topic.startsWith('abandoned.cart'))status=topic==='abandoned.cart.status.changed'?(d.status==='purchased'?'converted':'observed'):'abandoned';
 if(!salla&&topic==='orders/paid')status='paid';
 if(!salla&&topic==='orders/fulfilled')status='fulfilled';
 // Salla status/payment schemas require a merchant fixture before paid/fulfilled claims.
 return {link_ref:!salla&&d.token?clip(d.token):null,source_ref:clip(sourceRef),record_type:isCart?'cart':'order',name:clip(customer.name??[customer.first_name,customer.last_name].filter(Boolean).join(' ')),phone:safePhone(customer.mobile??customer.phone??d.phone??d.shipping_address?.phone),amount:clip(salla?d.total?.amount:d.total_price,30),currency:clip(salla?d.total?.currency:d.currency,8),recovery_url:safeUrl(salla?d.checkout_url:d.abandoned_checkout_url),status};
}
function saveRecord(tenant,c,r,synthetic=false){
 if(!r)return;
 if(r.record_type==='order'){
  const saved=db.prepare('SELECT payload FROM ecom_order_state WHERE tenant_id=? AND connection_id=? AND source_ref=?').get(tenant,c.id,r.source_ref);
  let prior=saved?JSON.parse(saved.payload):{};
  if(!saved){const legacy=db.prepare("SELECT status FROM ecom_records WHERE tenant_id=? AND connection_id=? AND source_ref=? AND record_type='order'").get(tenant,c.id,r.source_ref);if(legacy)prior=projectOrder({},legacy.status);}
  const projected=projectOrder(prior,r.status);
  db.prepare('INSERT INTO ecom_order_state VALUES(?,?,?,?) ON CONFLICT(tenant_id,connection_id,source_ref) DO UPDATE SET payload=excluded.payload').run(tenant,c.id,r.source_ref,JSON.stringify(projected));
  r={...r,status:orderStatus(projected)};
 }
 const old=db.prepare('SELECT * FROM ecom_records WHERE tenant_id=? AND connection_id=? AND source_ref=? AND record_type=?').get(tenant,c.id,r.source_ref,r.record_type);
 // Conversion is terminal. Sparse status notifications must not erase customer fields.
 const status=r.record_type==='order'?r.status:old?.status==='converted'?'converted':r.status;
 if(old){db.prepare(`UPDATE ecom_records SET link_ref=COALESCE(?,link_ref),name=COALESCE(NULLIF(?,''),name),phone=COALESCE(?,phone),amount=COALESCE(NULLIF(?,''),amount),currency=COALESCE(NULLIF(?,''),currency),recovery_url=COALESCE(?,recovery_url),status=?,updated_at=? WHERE tenant_id=? AND id=?`).run(r.link_ref??null,r.name,r.phone,r.amount,r.currency,r.recovery_url,status,Date.now(),tenant,old.id);}
 else{db.prepare(`INSERT INTO ecom_records(id,tenant_id,connection_id,source_ref,record_type,name,phone,amount,currency,recovery_url,status,synthetic,updated_at,link_ref) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(randomUUID(),tenant,c.id,r.source_ref,r.record_type,r.name,r.phone,r.amount,r.currency,r.recovery_url,status,synthetic?1:0,Date.now(),r.link_ref??null);}
}
export function createEcommerce({tenantId,requireAdmin,app,express,isGlobalOptedOut=()=>false,onboardingTransport,protocolOptions,protocolSession}){
 const protocol=protocolOptions?new ProviderProtocol(db,protocolOptions):null;
 if(protocol&&typeof protocolSession!=='function')throw Error('protocol_session_resolver_required');
 const onboarding=new SyntheticOnboarding(db,{transport:onboardingTransport,protocolOptions,protocolSession});
 if(protocol)app.post('/hooks/ecommerce-authorization/:connectionId',express.raw({type:'application/json',limit:'100kb'}),async(req,res)=>{
  const c=connection(tenantId(),req.params.connectionId);if(!c||c.provider!=='salla')return res.sendStatus(404);
  try{return res.json(await protocol.sallaEvent(c,req.body,req.headers));}catch{return res.status(400).json({error:'authorization_event_rejected'});}
 });
 // Mount before express.json and before session middleware. Authentication precedes JSON parsing.
 app.post('/hooks/ecommerce/:connectionId/:topic',express.raw({type:'application/json',limit:'1mb'}),(req,res)=>{
  const tenant=tenantId();const c=connection(tenant,req.params.connectionId);
  if(!c)return res.sendStatus(404);
  const topic=req.params.topic;
  // Only authenticated uninstall retries may consult the disabled binding.
  const config=bound(c,{uninstall:topic===lifecycleEvents[c.provider]?.uninstall});
  if(!config)return res.status(503).json({error:'connector_not_configured'});
  if(!allowedTopics[c.provider].includes(topic))return res.status(400).json({error:'unsupported_topic'});
  if(!verifyWebhook({provider:c.provider,rawBody:req.body,headers:req.headers,credentials:config}))return res.sendStatus(401);
  if(c.provider==='shopify'&&(req.get('X-Shopify-Shop-Domain')!==c.store_ref||req.get('X-Shopify-Topic')!==topic))return res.sendStatus(403);
  let p;try{p=JSON.parse(req.body.toString('utf8'));}catch{return res.sendStatus(400);}
  if(!p||typeof p!=='object'||Array.isArray(p))return res.sendStatus(400);
  if(c.provider==='salla'&&(String(p.merchant)!==c.store_ref||p.event!==topic))return res.sendStatus(403);
  if(topic===lifecycleEvents[c.provider]?.uninstall){
   lifecycle.revokeBound({tenant,connection:c.id,provider:c.provider,store:c.store_ref});
   return res.json({ok:true,installation_inactive:true,external_effects:false});
  }
  const payloadHash=hash(req.body),eventKey=clip(req.get('X-Shopify-Webhook-Id')||payloadHash+':'+topic,150);
  db.exec('BEGIN');
  try{
   const result=db.prepare(`INSERT OR IGNORE INTO ecom_events(id,tenant_id,connection_id,event_key,payload_hash,topic,kind,verification,created_at) VALUES(?,?,?,?,?,?,?,?,?)`).run(randomUUID(),tenant,c.id,eventKey,payloadHash,topic,classifyEvent(c.provider,topic), 'verified',Date.now());
   if(result.changes){
    saveRecord(tenant,c,normalize(c,topic,p));
    if(c.provider==='shopify'&&topic.startsWith('orders/')){
     for(const ref of [p.cart_token,p.checkout_token,p.checkout_id].filter(v=>v!==undefined&&v!==null)){
      db.prepare("UPDATE ecom_records SET status='converted',updated_at=? WHERE tenant_id=? AND connection_id=? AND record_type='cart' AND (source_ref=? OR link_ref=?)").run(Date.now(),tenant,c.id,clip(ref),clip(ref));
     }
    }
   }
   db.exec('COMMIT');res.json({ok:true,duplicate:!result.changes,preview_only:true});
  }catch{db.exec('ROLLBACK');res.sendStatus(500);}
 });
 return function mountApi(){
  if(protocol){
   app.post('/api/ecommerce/connections/:id/authorize',requireAdmin,(req,res)=>{
    const c=connection(tenantId(),req.params.id);if(!c)return res.sendStatus(404);
    try{return res.json(protocol.begin(c,protocolSession(req)));}catch{return res.status(400).json({error:'authorization_start_rejected'});}
   });
   app.post('/api/ecommerce/connections/:id/protocol-action',requireAdmin,async(req,res)=>{
    const c=connection(tenantId(),req.params.id);if(!c)return res.sendStatus(404);
    const body=req.body;if(!body||Object.keys(body).some(k=>!['action','orderId'].includes(k)))return res.sendStatus(400);
    try{let result;
     if(body.action==='refresh')result=await protocol.refresh(c);
     else if(body.action==='recover-shopify')result=await protocol.recoverShopifyRefresh(c);
     else if(body.action==='reinstall')result=protocol.prepareReinstall(c,protocolSession(req));
     else if(body.action==='reconcile')result=await protocol.reconcileSalla(c,body.orderId);
     else return res.sendStatus(400);
     return res.json(result);
    }catch{return res.status(409).json({error:'provider_action_blocked'});}
   });
   app.get('/api/ecommerce/connections/:id/callback',requireAdmin,async(req,res)=>{
    const c=connection(tenantId(),req.params.id);if(!c)return res.sendStatus(404);
    res.set('Cache-Control','no-store');res.set('Referrer-Policy','no-referrer');
    try{return res.json(await protocol.callback(c,protocolSession(req),req.query));}catch{return res.status(400).json({error:'authorization_callback_rejected'});}
   });
  }
  app.get('/api/ecommerce',requireAdmin,(req,res)=>{
   const tenant=tenantId();
   const connections=list(tenant).map(c=>({...c,protocol:protocol?protocol.status(c):null,onboarding:onboarding.status(tenant,c.id),configured:!!bound(c),merchant_tested:false,topics:allowedTopics[c.provider],webhook_path:`/hooks/ecommerce/${c.id}/`,verified_events:db.prepare("SELECT count(*) AS n FROM ecom_events WHERE tenant_id=? AND connection_id=? AND verification='verified'").get(tenant,c.id).n}));
   const records=db.prepare('SELECT * FROM ecom_records WHERE tenant_id=? ORDER BY updated_at DESC LIMIT 300').all(tenant);
   const events=db.prepare('SELECT id,connection_id,topic,kind,verification,created_at FROM ecom_events WHERE tenant_id=? ORDER BY created_at DESC LIMIT 40').all(tenant);
   const workflows=db.prepare('SELECT connection_id,workflow,body FROM ecom_workflows WHERE tenant_id=?').all(tenant);
   res.json({preview_only:true,connections,records,events,workflows,defaults});
  });
  app.post('/api/ecommerce/connections/:id/onboarding',requireAdmin,async(req,res)=>{
   const tenant=tenantId(),c=connection(tenant,req.params.id);if(!c)return res.sendStatus(404);
   if(!req.body||Object.keys(req.body).some(k=>k!=='action')||!['simulate','disconnect'].includes(req.body.action))return res.sendStatus(400);
   try{const state=req.body.action==='disconnect'?onboarding.disconnected(tenant,c.id):await onboarding.start(c);return res.json({ok:true,onboarding:state,external_effects:false});}catch(e){return res.status(409).json({error:e.message});}
  });
  app.post('/api/ecommerce/connections',requireAdmin,(req,res)=>{
   const {provider}=req.body??{},label=clip(req.body?.label,80).trim(),storeRef=clip(req.body?.store_ref,150).trim().toLowerCase();
   if(!providers.has(provider)||!label||!storeRef)return res.status(400).json({error:'المنصة واسم المتجر ومعرّف المتجر مطلوبة'});
   if(provider==='shopify'&&!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(storeRef))return res.status(400).json({error:'أدخل نطاق المتجر بصيغة store.myshopify.com دون https'});
   if(provider==='salla'&&!/^\d{1,30}$/.test(storeRef))return res.status(400).json({error:'معرّف متجر سلة يجب أن يكون أرقامًا'});
   if(provider==='zid'&&!/^(?:\d{1,30}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(storeRef))return res.status(400).json({error:'أدخل معرّف متجر زد الرقمي أو UUID كما يظهر في إعدادات المتجر'});
   try{const id=randomUUID();db.prepare('INSERT INTO ecom_connections(id,tenant_id,provider,store_ref,label,created_at) VALUES(?,?,?,?,?,?)').run(id,tenantId(),provider,storeRef,label,Date.now());res.json({ok:true,id});}catch{res.status(409).json({error:'هذا المتجر مضاف بالفعل'});}
  });
  app.delete('/api/ecommerce/connections/:id',requireAdmin,(req,res)=>{
   const tenant=tenantId();if(!connection(tenant,req.params.id))return res.sendStatus(404);
   db.exec('BEGIN');try{
    for(const table of ['ecom_workflows','ecom_events','ecom_records','ecom_order_state'])db.prepare(`DELETE FROM ${table} WHERE tenant_id=? AND connection_id=?`).run(tenant,req.params.id);
    db.prepare('DELETE FROM ecom_onboarding WHERE tenant=? AND connection=?').run(tenant,req.params.id);
    db.prepare('DELETE FROM ecom_connections WHERE tenant_id=? AND id=?').run(tenant,req.params.id);
    db.exec('COMMIT');res.json({ok:true,local_only:true});
   }catch{db.exec('ROLLBACK');res.sendStatus(500);}
  });
  app.post('/api/ecommerce/demo',requireAdmin,(req,res)=>{
   const tenant=tenantId();let c=list(tenant).find(x=>x.provider===req.body?.provider&&x.store_ref==='demo');
   if(!providers.has(req.body?.provider))return res.sendStatus(400);
   if(!c){c={id:randomUUID(),tenant_id:tenant,provider:req.body.provider,store_ref:'demo',label:`${req.body.provider} · بيانات تجريبية`};db.prepare('INSERT INTO ecom_connections(id,tenant_id,provider,store_ref,label,created_at) VALUES(?,?,?,?,?,?)').run(c.id,tenant,c.provider,c.store_ref,c.label,Date.now());}
   db.exec('BEGIN');try{
    for(const [ref,type,status]of [['DEMO-CART','cart','abandoned'],['DEMO-ORDER','order','paid'],['DEMO-RECOVERED','cart','converted']])saveRecord(tenant,c,{source_ref:ref,record_type:type,status,name:'عميل تجريبي',phone:null,amount:'149',currency:'SAR',recovery_url:null},true);
    db.exec('COMMIT');res.json({ok:true,synthetic:true});
   }catch{db.exec('ROLLBACK');res.sendStatus(500);}
  });
  app.post('/api/ecommerce/records/:id/consent',requireAdmin,(req,res)=>{
   const r=db.prepare('SELECT id FROM ecom_records WHERE tenant_id=? AND id=?').get(tenantId(),req.params.id);if(!r)return res.sendStatus(404);
   const note=clip(req.body?.note,500).trim(),consent=req.body?.consent===true,optedOut=req.body?.opted_out===true;
   if(consent&&!note)return res.status(400).json({error:'وثّق مصدر الموافقة وتاريخها أولًا'});
   db.prepare('UPDATE ecom_records SET consent=?,consent_note=?,opted_out=? WHERE tenant_id=? AND id=?').run(consent?1:0,note,optedOut?1:0,tenantId(),r.id);res.json({ok:true});
  });
  app.post('/api/ecommerce/workflows',requireAdmin,(req,res)=>{
   const {connection_id,workflow}=req.body??{},body=clip(req.body?.body,2000).trim();
   if(!connection(tenantId(),connection_id)||!Object.hasOwn(defaults,workflow)||!body)return res.sendStatus(400);
   db.prepare('INSERT INTO ecom_workflows(tenant_id,connection_id,workflow,body) VALUES(?,?,?,?) ON CONFLICT(tenant_id,connection_id,workflow) DO UPDATE SET body=excluded.body').run(tenantId(),connection_id,workflow,body);res.json({ok:true,preview_only:true});
  });
  app.get('/api/ecommerce/records/:id/preview',requireAdmin,(req,res)=>{
   const tenant=tenantId(),r=db.prepare('SELECT * FROM ecom_records WHERE tenant_id=? AND id=?').get(tenant,req.params.id);if(!r)return res.sendStatus(404);
   const workflow=r.record_type==='cart'?'cart':r.status==='fulfilled'?'fulfilled':'paid';
   const body=db.prepare('SELECT body FROM ecom_workflows WHERE tenant_id=? AND connection_id=? AND workflow=?').get(tenant,r.connection_id,workflow)?.body||defaults[workflow];
   const values={name:r.name||'عميلنا',url:r.recovery_url||'[رابط استعادة غير متاح]',reference:r.source_ref};
   const text=body.replace(/\{\{(name|url|reference)\}\}/g,(_,k)=>values[k]);
   const blocks=['المعاينة فقط: الإرسال الآلي غير موجود في هذا القسم'];
   if(lifecycle.row(tenant,r.connection_id)?.state==='revoked')blocks.push('تم إلغاء تثبيت الربط: المتابعة متوقفة');
   if(r.synthetic)blocks.push('سجل تجريبي وليس عميلًا حقيقيًا');
   if(r.opted_out||(r.phone&&isGlobalOptedOut(r.phone)))blocks.push('العميل ألغى الاشتراك');
   if(!r.consent)blocks.push('موافقة واتساب غير موثقة');
   if(!r.phone)blocks.push('رقم العميل غير متاح');
   if(r.record_type==='cart'&&r.status!=='abandoned')blocks.push(r.status==='converted'?'أكمل العميل الشراء: المتابعة ملغاة':'لم يتم تأكيد ترك السلة');
   if(r.record_type==='cart'&&!r.recovery_url)blocks.push('رابط استعادة السلة غير متاح');
   if(r.record_type==='order'&&!['paid','fulfilled'].includes(r.status))blocks.push('الطلب غير مؤكد الدفع');
   blocks.push('يلزم التحقق من قالب ميتا أو نافذة المحادثة قبل أي إرسال مستقبلي');
   res.json({preview_only:true,text,blocks,workflow});
  });
 };
          }
