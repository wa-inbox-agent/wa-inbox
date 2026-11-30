// Provider protocol handlers with injected synthetic-only transport. Never fetch.
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {ProviderLifecycle} from './provider-lifecycle.js';
import {validateSallaAuthorization,validateZidStoreIdentity} from './provider-ingress.js';
const credentialKey=c=>c.tenant_id+':'+c.id;
const hash=s=>createHash('sha256').update(s).digest('hex');
const synthetic=s=>typeof s==='string'&&/^synthetic:[A-Za-z0-9_-]{1,120}$/.test(s);
const safeQuery=query=>{const q={};for(const [k,v]of Object.entries(query||{})){if(typeof v!=='string'||v.length>2000)throw Error('invalid_callback');q[k]=v;}return q;};
// Advisory only: derives what the verified snapshot suggests. It never promotes an order to paid;
// orderSettlement stays 'review' and a human or a later reviewed rule must act on this.
export function assessSallaSettlement(facts,orderTotal){
 const cents=n=>Math.round(n*100);
 if(!orderTotal||typeof orderTotal.amount!=='number'||!Number.isFinite(orderTotal.amount)||orderTotal.amount<0||!/^[A-Z]{3}$/.test(orderTotal.currency||''))return{state:'review',reason:'order_total_unavailable'};
 if(facts.some(f=>f.currency!==orderTotal.currency))return{state:'review',reason:'currency_mismatch'};
 if(facts.some(f=>f.status==='refunded'||f.status==='partial_refunded'))return{state:'refund-review',reason:'refund_amount_semantics_unverified'};
 if(facts.some(f=>f.status==='initiated'||f.status==='pending'))return{state:'pending',reason:'open_transaction'};
 const paid=facts.filter(f=>f.status==='paid').reduce((a,f)=>a+cents(f.amount),0),total=cents(orderTotal.amount);
 if(paid===0)return{state:'unpaid',reason:'no_paid_transaction'};
 if(paid<total)return{state:'partially-paid',reason:'paid_below_total',paidCents:paid,totalCents:total};
 if(paid>total)return{state:'review',reason:'paid_above_total',paidCents:paid,totalCents:total};
 return{state:'fully-paid-candidate',reason:'paid_equals_total',advisoryOnly:true,paidCents:paid,totalCents:total};
}
export class ProviderProtocol {
 constructor(db,{transport,bindings={},now=()=>Date.now()}={}){
  if(!transport||transport.kind!=='synthetic-only'||typeof transport.request!=='function')throw Error('synthetic_transport_required');
  this.credentials=new Map();this.db=db;this.transport=transport;this.bindings=bindings;this.now=now;this.lifecycle=new ProviderLifecycle(db,{now});
  db.exec(`CREATE TABLE IF NOT EXISTS provider_protocol_bindings(tenant TEXT,connection TEXT,store_id TEXT,store_uuid TEXT,scopes TEXT,PRIMARY KEY(tenant,connection));
CREATE TABLE IF NOT EXISTS provider_reconciliation(tenant TEXT,connection TEXT,order_id TEXT,generation INTEGER,snapshot TEXT,updated INTEGER,PRIMARY KEY(tenant,connection,order_id));
CREATE TABLE IF NOT EXISTS provider_callback_generations(state_digest TEXT PRIMARY KEY,tenant TEXT,connection TEXT,generation INTEGER);
CREATE TABLE IF NOT EXISTS provider_authorization_receipts(tenant TEXT,connection TEXT,payload_digest TEXT,PRIMARY KEY(tenant,connection,payload_digest));`);
 }
 binding(c){const b=this.bindings[c.id];if(!b||b.provider!==c.provider||b.storeRef!==c.store_ref||!synthetic(b.clientId)||!synthetic(b.clientSecret)||!Array.isArray(b.scopes)||b.scopes.some(s=>typeof s!=='string'||!s))throw Error('protocol_binding_required');if(c.provider==='shopify'&&!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(c.store_ref))throw Error('invalid_shop');return b;}
 async request(spec){return this.transport.request(spec);}
 begin(c,session){
  const b=this.binding(c);if(c.provider==='salla')throw Error('salla_easy_mode_required');if(!synthetic(session))throw Error('synthetic_session_required');
  const redirect=new URL(b.redirectUri);if(redirect.protocol!=='https:'||redirect.hostname!=='callback.example.invalid'||redirect.search||redirect.hash)throw Error('synthetic_callback_required');
  const state=this.lifecycle.begin({tenant:c.tenant_id,connection:c.id,provider:c.provider,store:c.store_ref,session});
  this.db.prepare('INSERT INTO provider_callback_generations VALUES(?,?,?,?)').run(hash(state.state),c.tenant_id,c.id,this.lifecycle.row(c.tenant_id,c.id).generation);
  const url=new URL(c.provider==='zid'?'https://oauth.zid.sa/oauth/authorize':`https://${c.store_ref}/admin/oauth/authorize`);url.search=new URLSearchParams({client_id:b.clientId,redirect_uri:b.redirectUri,response_type:'code',state:state.state,...(c.provider==='shopify'?{scope:b.scopes.join(',')}:{})}).toString();
  // Returned URL is a protocol fixture, never redirect or open it.
  return{state:state.state,authorizationRequest:{url:url.href,openAllowed:false},externalEffects:false};
 }
 validateShopify(q,c,b){
  if(q.shop!==c.store_ref||!/^\d+$/.test(q.timestamp||'')||Math.abs(Number(q.timestamp)*1000-this.now())>300000||!/^[a-f0-9]{64}$/.test(q.hmac||''))throw Error('invalid_shopify_callback');
  const message=Object.entries(q).filter(([k])=>k!=='hmac').sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+'='+v).join('&');
  const expected=createHmac('sha256',b.clientSecret).update(message).digest('hex');if(!timingSafeEqual(Buffer.from(expected),Buffer.from(q.hmac)))throw Error('invalid_shopify_callback');
 }
 async callback(c,session,query){
  const b=this.binding(c),q=safeQuery(query);if(c.provider==='salla')throw Error('salla_easy_mode_required');
  if(c.provider==='shopify')this.validateShopify(q,c,b);
  const expected=this.db.prepare('SELECT * FROM provider_callback_generations WHERE state_digest=? AND tenant=? AND connection=?').get(hash(q.state||''),c.tenant_id,c.id);if(!expected||expected.generation!==this.lifecycle.row(c.tenant_id,c.id)?.generation)throw Error('stale_authorization_generation');
  this.lifecycle.consume({tenant:c.tenant_id,connection:c.id,session,state:q.state});
  if(q.error)return{accepted:false,denied:true,externalEffects:false};
  if(!synthetic(q.code))throw Error('synthetic_code_required');
  const op=this.lifecycle.operations.begin({tenant:c.tenant_id,connection:c.id,kind:'authorization'});this.lifecycle.operations.markSent(op);
  try{
   const spec=c.provider==='zid'?{url:'https://oauth.zid.sa/oauth/token',method:'POST',body:{grant_type:'authorization_code',client_id:b.clientId,client_secret:b.clientSecret,redirect_uri:b.redirectUri,code:q.code}}:{url:`https://${c.store_ref}/admin/oauth/access_token`,method:'POST',body:{client_id:b.clientId,client_secret:b.clientSecret,code:q.code,expiring:'1'}};
   const tokens=await this.request(spec);return await this.accept(c,b,op,tokens);
  }catch(e){try{this.lifecycle.operations.uncertain(op);}catch{}throw Error('provider_acceptance_failed');}
 }
 validateTokens(c,t){
  if(!t||!synthetic(t.access_token)||!synthetic(t.refresh_token)||!Number.isSafeInteger(t.expires_in)||t.expires_in<2||t.expires_in>315360000)throw Error('invalid_token_response');
  if(c.provider==='zid'&&!synthetic(t.authorization))throw Error('invalid_zid_authorization');
  if(c.provider==='shopify'&&(!Number.isSafeInteger(t.refresh_token_expires_in)||t.refresh_token_expires_in<2))throw Error('invalid_refresh_expiry');
 }
 async accept(c,b,op,t,eventDigest){
  this.validateTokens(c,t);let storeId=null,storeUuid=null;
  if(c.provider==='zid'){
   const response=await this.request({url:'https://api.zid.sa/v1/managers/account/store',method:'GET',headers:{Authorization:'Bearer '+t.authorization,'X-Manager-Token':t.access_token,'Accept-Language':'en'}});
   const identity=validateZidStoreIdentity(response,{storeId:b.storeId,storeUuid:b.storeUuid});
   if(![identity.storeId,identity.storeUuid].includes(c.store_ref))throw Error('store_identity_mismatch');storeId=identity.storeId;storeUuid=identity.storeUuid;
  }else if(c.provider==='shopify'){
   const granted=typeof t.scope==='string'?t.scope.split(','):[];if(b.scopes.some(s=>!granted.includes(s)&&!(s.startsWith('read_')&&granted.includes('write_'+s.slice(5)))))throw Error('missing_scope');
  }
  const old=this.db.prepare('SELECT * FROM provider_protocol_bindings WHERE tenant=? AND connection=?').get(c.tenant_id,c.id);
  if(old?.store_id&&(old.store_id!==storeId||old.store_uuid!==storeUuid))throw Error('immutable_store_alias');
  const expiresAt=this.now()+t.expires_in*1000;
  this.lifecycle.operations.completeSynthetic(op,{credentialRef:'synthetic:'+hash(t.access_token).slice(0,32),expiresAt,refreshDue:this.now()+Math.floor(t.expires_in*500)},()=>{this.db.prepare('INSERT INTO provider_protocol_bindings VALUES(?,?,?,?,?) ON CONFLICT(tenant,connection) DO UPDATE SET scopes=excluded.scopes').run(c.tenant_id,c.id,storeId,storeUuid,JSON.stringify(b.scopes));if(eventDigest)this.db.prepare('INSERT INTO provider_authorization_receipts VALUES(?,?,?)').run(c.tenant_id,c.id,eventDigest);});
  this.credentials.set(credentialKey(c),{tokens:{...t},generation:this.lifecycle.row(c.tenant_id,c.id).generation,issuedAt:this.now(),refreshExpiresAt:this.now()+(c.provider==='shopify'?t.refresh_token_expires_in*1000:c.provider==='zid'?365*86400000:28*86400000),expiresAt});
  return{accepted:true,provider:c.provider,storeId,storeUuid,scopeVerification:c.provider==='zid'?'endpoint-capability-only':c.provider==='salla'?'validated-authorization-grant':'response-verified',synthetic:true,operationalReady:false,externalEffects:false};
 }
 async sallaEvent(c,rawBody,headers){
  const b=this.binding(c);if(c.provider!=='salla')throw Error('wrong_provider');
  const verified=validateSallaAuthorization({rawBody,headers,binding:{merchant:c.store_ref,secret:b.webhookSecret,requiredScopes:b.scopes},now:this.now()});
  if(this.lifecycle.row(c.tenant_id,c.id)?.state==='revoked')throw Error('salla_reinstall_freshness_unresolved');
  const eventDigest=hash(rawBody);if(this.db.prepare('SELECT 1 FROM provider_authorization_receipts WHERE tenant=? AND connection=? AND payload_digest=?').get(c.tenant_id,c.id,eventDigest))return{accepted:true,duplicate:true,operationalReady:false,externalEffects:false};
  const p=JSON.parse(rawBody.toString());if(!synthetic(p.data.access_token)||!synthetic(p.data.refresh_token))throw Error('synthetic_tokens_required');
  // Easy Mode has no browser state. Only an explicit prebound expected merchant
  // is eligible, never a tenant chosen by an event body or authorizing user id.
  if(!this.lifecycle.row(c.tenant_id,c.id))this.lifecycle.begin({tenant:c.tenant_id,connection:c.id,provider:'salla',store:c.store_ref,session:'synthetic:event-setup'});
  const op=this.lifecycle.operations.begin({tenant:c.tenant_id,connection:c.id,kind:'authorization'});this.lifecycle.operations.markSent(op);
  try{
   if(b.userInfoUrl&&b.userInfoUrl!=='https://accounts.salla.sa/oauth2/user/info')throw Error('userinfo_contract_mismatch');
   const identity=await this.request({url:'https://accounts.salla.sa/oauth2/user/info',method:'GET',headers:{Authorization:'Bearer '+p.data.access_token}});
   if(String(identity?.data?.merchant?.id)!==c.store_ref)throw Error('merchant_identity_mismatch');
   return await this.accept(c,b,op,{access_token:p.data.access_token,refresh_token:p.data.refresh_token,expires_in:Math.floor((verified.expiresAt-this.now())/1000)},eventDigest);
  }catch(e){try{this.lifecycle.operations.uncertain(op);}catch{}throw Error('provider_acceptance_failed');}
 }
 current(c){
  const saved=this.credentials.get(credentialKey(c)),row=this.lifecycle.row(c.tenant_id,c.id);
  if(!saved||!row||row.state!=='synthetic-ready'||row.generation!==saved.generation)throw Error('credential_adapter_unavailable');
  return saved;
 }
 async refresh(c){
  const b=this.binding(c),saved=this.current(c);if(saved.refreshExpiresAt<=this.now())throw Error('reauthorization_required');
  const op=this.lifecycle.acquireRefresh(c.tenant_id,c.id);this.lifecycle.markRefreshSent(op);return this.performRefresh(c,b,saved,op);
 }
 async performRefresh(c,b,saved,op){
  try{
   const url=c.provider==='shopify'?`https://${c.store_ref}/admin/oauth/access_token`:c.provider==='zid'?'https://oauth.zid.sa/oauth/token':'https://accounts.salla.sa/oauth2/token';
   const t=await this.request({url,method:'POST',body:{grant_type:'refresh_token',client_id:b.clientId,client_secret:b.clientSecret,refresh_token:saved.tokens.refresh_token}});
   // Shopify refresh may omit scope: retain only previously verified grants.
   if(c.provider==='shopify'&&t&&t.scope===undefined)t.scope=saved.tokens.scope;
   return await this.accept(c,b,op,t);
  }catch(e){try{this.lifecycle.operations.uncertain(op);}catch{}throw Error('refresh_outcome_uncertain');}
 }
 async recoverShopifyRefresh(c){
  const b=this.binding(c);if(c.provider!=='shopify')throw Error('provider_replay_forbidden');
  const saved=this.current(c),active=this.lifecycle.operations.inspect(c.tenant_id,c.id);
  if(!active||active.kind!=='refresh'||active.status!=='uncertain'||active.generation!==saved.generation||this.now()>=Math.min(saved.refreshExpiresAt,active.created+30*86400000))throw Error('recovery_not_available');
  // Same operation and committed token only, no fresh acquire. Repeated failures
  // do not reset created or extend the documented recovery bound.
  this.lifecycle.operations.atomic(()=>{this.lifecycle.operations.checked(active);const changed=this.db.prepare("UPDATE provider_operations SET status='sent',lease_until=? WHERE id=? AND status='uncertain'").run(this.now()+60000,active.id);if(changed.changes!==1)throw Error('recovery_in_progress');});
  return this.performRefresh(c,b,saved,active);
 }
 prepareReinstall(c,session){
  this.binding(c);if(c.provider==='salla')throw Error('salla_reinstall_freshness_unresolved');if(!synthetic(session))throw Error('synthetic_session_required');
  const row=this.lifecycle.row(c.tenant_id,c.id);if(row?.state!=='revoked')throw Error('revoked_installation_required');
  // Explicit local ceremony only. Never inferred from an arriving auth event.
  const ticket=this.lifecycle.operations.atomic(()=>{
   this.db.prepare("UPDATE provider_installations SET state='pending',generation=generation+1 WHERE tenant=? AND connection=? AND state='revoked'").run(c.tenant_id,c.id);
   return this.lifecycle.row(c.tenant_id,c.id).generation;
  });
  this.credentials.delete(credentialKey(c));
  return{pendingGeneration:ticket,requiresFreshAuthorization:true,operationalReady:false,externalEffects:false};
 }
 async reconcileSalla(c,orderId){
  if(c.provider!=='salla'||!/^[1-9][0-9]{0,29}$/.test(String(orderId)))throw Error('invalid_order');
  const b=this.binding(c);if(!b.scopes.includes('transactions.read')||!b.scopes.includes('orders.read'))throw Error('reconciliation_scope_missing');
  const saved=this.current(c),generation=saved.generation,headers={Authorization:'Bearer '+saved.tokens.access_token},facts=[],seen=new Set();
  let page=1;
  for(;page<=50;page++){
   const url=new URL('https://api.salla.dev/admin/v2/transactions');url.search=new URLSearchParams({order_id:String(orderId),page:String(page)}).toString();
   const r=await this.request({url:url.href,method:'GET',headers});
   if(r?.success!==true||!Array.isArray(r.data)||!r.pagination||r.pagination.current!==page)throw Error('incomplete_transactions');
   for(const t of r.data){
    if(!Number.isSafeInteger(t.id)||String(t.references?.order_id)!==String(orderId)||seen.has(t.id)||!['initiated','pending','paid','canceled','refunded','partial_refunded'].includes(t.status?.slug)||typeof t.total?.amount!=='number'||!Number.isFinite(t.total.amount)||t.total.amount<0||typeof t.total.currency!=='string'||!/^[A-Z]{3}$/.test(t.total.currency))throw Error('invalid_transaction_fact');
    seen.add(t.id);facts.push({id:t.id,orderId:String(orderId),status:t.status.slug,amount:t.total.amount,currency:t.total.currency});
   }
   if(r.pagination.next===null)break;
   // Do not follow an arbitrary response URL. Validate exact endpoint/order/page
   // then construct the next request ourselves.
   let next;try{next=new URL(r.pagination.next);}catch{throw Error('invalid_next_page');}
   if(next.origin!=='https://api.salla.dev'||next.pathname!=='/admin/v2/transactions'||next.searchParams.get('order_id')!==String(orderId)||next.searchParams.get('page')!==String(page+1)||[...next.searchParams.keys()].some(k=>!['order_id','page'].includes(k)))throw Error('invalid_next_page');
  }
  if(page>50)throw Error('pagination_limit');
  const details=await this.request({url:'https://api.salla.dev/admin/v2/orders/'+orderId,method:'GET',headers});
  if(details?.success!==true||String(details.data?.id)!==String(orderId))throw Error('order_identity_mismatch');
  if(this.current(c).generation!==generation)throw Error('reconciliation_generation_changed');
  const result={provider:'salla',orderId:String(orderId),transactions:facts,completeSnapshot:true,orderSettlement:'review',assessment:assessSallaSettlement(facts,details.data?.amounts?.total),operationalReady:false,externalEffects:false};
  this.db.prepare('INSERT INTO provider_reconciliation VALUES(?,?,?,?,?,?) ON CONFLICT(tenant,connection,order_id) DO UPDATE SET generation=excluded.generation,snapshot=excluded.snapshot,updated=excluded.updated').run(c.tenant_id,c.id,String(orderId),generation,JSON.stringify(result),this.now());return result;
 }

 status(c){const row=this.lifecycle.row(c.tenant_id,c.id);return{state:row?.state||'disconnected',generation:row?.generation||0,credentialAdapterAvailable:!!row&&row.state==='synthetic-ready'&&this.credentials.get(credentialKey(c))?.generation===row.generation,operation:this.lifecycle.operations.inspect(c.tenant_id,c.id)?.status||null,operationalReady:false,externalEffects:false};}
 async refreshDue(connections){
  const results=[];for(const c of connections){const row=this.lifecycle.row(c.tenant_id,c.id);if(!row||row.state!=='synthetic-ready'||row.refresh_due>this.now())continue;
   try{await this.refresh(c);results.push({connection:c.id,status:'refreshed-synthetic'});}catch{results.push({connection:c.id,status:'blocked'});}
  }return{results,externalEffects:false};
 }

}
