// Pure provider ingress validators. No HTTP route, persistence, token exchange
// or credential return. Callers must never ledger/capture authorization bodies.
import {timingSafeEqual} from 'node:crypto';
import {verifyWebhook} from './ecommerce-core.js';
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const numeric=x=>(typeof x==='number'&&Number.isSafeInteger(x)&&x>0)||(typeof x==='string'&&/^[1-9][0-9]{0,29}$/.test(x));
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
function parse(raw){if(!Buffer.isBuffer(raw)||raw.length>100000)throw Error('invalid_envelope');let p;try{p=JSON.parse(raw.toString('utf8'));}catch{throw Error('invalid_envelope');}if(!object(p))throw Error('invalid_envelope');return p;}
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export function validateZidAppEvent({rawBody,headers={},binding}){
 if(!object(binding)||!numeric(binding.appId)||!numeric(binding.storeId)||!uuid(binding.storeUuid)||typeof binding.header!=='string'||!/^x-[a-z0-9-]{1,80}$/.test(binding.header)||typeof binding.secret!=='string'||binding.secret.length<16)throw Error('lifecycle_binding_required');
 const h=Object.fromEntries(Object.entries(headers).map(([k,v])=>[k.toLowerCase(),v]));if(!equal(h[binding.header],binding.secret))throw Error('invalid_lifecycle_auth');
 const p=parse(rawBody);if(p.event_name!=='app.market.application.uninstall'||!numeric(p.app_id)||String(p.app_id)!==String(binding.appId)||!numeric(p.store_id)||String(p.store_id)!==String(binding.storeId)||!uuid(p.store_uuid)||p.store_uuid.toLowerCase()!==binding.storeUuid.toLowerCase())throw Error('lifecycle_identity_mismatch');
 return{validated:true,provider:'zid',event:p.event_name,storeId:String(p.store_id),storeUuid:p.store_uuid.toLowerCase(),action:'disable-only',externalEffects:false};
}
export function validateSallaAuthorization({rawBody,headers,binding,now=Date.now()}){
 if(!object(binding)||!numeric(binding.merchant)||typeof binding.secret!=='string'||binding.secret.length<16)throw Error('authorization_binding_required');
 if(!verifyWebhook({provider:'salla',rawBody,headers,credentials:{secret:binding.secret}}))throw Error('invalid_authorization_auth');
 const p=parse(rawBody);if(p.event!=='app.store.authorize'||!numeric(p.merchant)||String(p.merchant)!==String(binding.merchant)||!object(p.data))throw Error('authorization_identity_mismatch');
 const d=p.data;if(typeof d.access_token!=='string'||!d.access_token||d.access_token.length>16000||typeof d.refresh_token!=='string'||!d.refresh_token||d.refresh_token.length>16000||typeof d.token_type!=='string'||d.token_type.toLowerCase()!=='bearer'||!Number.isSafeInteger(d.expires)||d.expires<=Math.floor(now/1000)||!Number.isSafeInteger(d.expires*1000)||typeof d.scope!=='string'||d.scope.length>4000)throw Error('authorization_metadata_invalid');
 const scopes=d.scope.trim().split(/\s+/).filter(Boolean);if(!scopes.includes('offline_access'))throw Error('offline_scope_required');
 if(!Array.isArray(binding.requiredScopes)||binding.requiredScopes.some(s=>typeof s!=='string'||!scopes.includes(s)))throw Error('required_scopes_missing');
 // Merchant/user-info confirmation and fresh-install generation remain required.
 // Never return credentials or operational readiness from envelope validation.
 return{validated:true,provider:'salla',merchant:String(p.merchant),expiresAt:d.expires*1000,scopes,operationalReady:false,identityConfirmationRequired:true,externalEffects:false};
}
export function validateZidStoreIdentity(response,expected){
 if(!object(response)||!object(response.store)||!object(expected)||!numeric(expected.storeId)||!uuid(expected.storeUuid))throw Error('identity_binding_required');
 const s=response.store;if(!numeric(s.id)||!uuid(s.uuid)||String(s.id)!==String(expected.storeId)||s.uuid.toLowerCase()!==expected.storeUuid.toLowerCase()||typeof s.timezone!=='string')throw Error('store_identity_mismatch');
 try{new Intl.DateTimeFormat('en',{timeZone:s.timezone});}catch{throw Error('invalid_store_timezone');}
 return{storeId:String(s.id),storeUuid:s.uuid.toLowerCase(),storeTimezone:s.timezone,webhookTimezoneEstablished:false};
}

export function validateShopifyUninstall({rawBody,headers={},binding}){
 if(!object(binding)||typeof binding.shop!=='string'||!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(binding.shop)||typeof binding.secret!=='string'||binding.secret.length<16)throw Error('shop_binding_required');
 if(!verifyWebhook({provider:'shopify',rawBody,headers,credentials:{secret:binding.secret}}))throw Error('invalid_lifecycle_auth');
 const h=Object.fromEntries(Object.entries(headers).map(([k,v])=>[k.toLowerCase(),v]));if(h['x-shopify-shop-domain']!==binding.shop||h['x-shopify-topic']!=='app/uninstalled')throw Error('lifecycle_identity_mismatch');parse(rawBody);
 return{validated:true,provider:'shopify',shop:binding.shop,event:'app/uninstalled',action:'disable-only',externalEffects:false};
}
