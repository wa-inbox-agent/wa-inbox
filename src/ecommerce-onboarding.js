// Local onboarding feature with explicitly injected synthetic transport only.
// No network, secrets, OAuth URLs or real install acceptance.
import {validateZidStoreIdentity} from './provider-ingress.js';
import {randomUUID} from 'node:crypto';
export class SyntheticOnboarding {
 constructor(db,{transport}={}){
  if(transport&&(transport.kind!=='synthetic-only'||typeof transport.authorize!=='function'))throw Error('real_onboarding_transport_forbidden');
  this.db=db;this.transport=transport;
  db.exec(`CREATE TABLE IF NOT EXISTS ecom_onboarding(tenant TEXT NOT NULL,connection TEXT NOT NULL,state TEXT NOT NULL,attempt TEXT,store_id TEXT,store_uuid TEXT,reason TEXT,updated INTEGER NOT NULL,PRIMARY KEY(tenant,connection));`);
 }
 status(tenant,connection){const row=this.db.prepare('SELECT state,store_id,store_uuid,reason,updated FROM ecom_onboarding WHERE tenant=? AND connection=?').get(tenant,connection);return{state:row?.state||'disconnected',store_id:row?.store_id||null,store_uuid:row?.store_uuid||null,reason:row?.reason||null,synthetic:true,simulationAvailable:!!this.transport,operationalReady:false};}
 disconnected(tenant,connection){this.db.prepare("INSERT INTO ecom_onboarding VALUES(?,?,'disconnected',NULL,NULL,NULL,NULL,?) ON CONFLICT(tenant,connection) DO UPDATE SET state='disconnected',attempt=NULL,updated=excluded.updated,reason=NULL").run(tenant,connection,Date.now());return this.status(tenant,connection);}
 async start(c){
  if(!this.transport)throw Error('simulation_unavailable');
  if(!['salla','zid','shopify'].includes(c.provider)||!c.tenant_id||!c.id||typeof c.store_ref!=='string')throw Error('invalid_connection');
  if(c.provider==='salla'&&!/^[1-9][0-9]{0,29}$/.test(c.store_ref)||c.provider==='shopify'&&!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(c.store_ref))throw Error('store_identity_mismatch');
  const current=this.status(c.tenant_id,c.id);if(current.state==='pending')throw Error('onboarding_in_progress');
  const attempt=randomUUID();this.db.prepare("INSERT INTO ecom_onboarding VALUES(?,?,'pending',?,NULL,NULL,NULL,?) ON CONFLICT(tenant,connection) DO UPDATE SET state='pending',attempt=excluded.attempt,reason=NULL,updated=excluded.updated").run(c.tenant_id,c.id,attempt,Date.now());
  try{
   const r=await this.transport.authorize({provider:c.provider,storeRef:c.store_ref,attempt});
   // Synthetic responses must provide identity + explicit capabilities, never tokens.
   if(!r||r.synthetic!==true||Object.keys(r).some(k=>!['synthetic','provider','storeRef','storeId','storeUuid','capabilities','pending'].includes(k)))throw Error('invalid_synthetic_response');
   if(r.provider!==c.provider||r.storeRef!==c.store_ref)throw Error('store_identity_mismatch');
   if(r.pending===true)return this.status(c.tenant_id,c.id);
   if(!Array.isArray(r.capabilities)||!['orders-read','carts-read'].every(x=>r.capabilities.includes(x)))throw Error('permissions_missing');
   let storeId=null,storeUuid=null;
   if(c.provider==='zid'){
    if(!/^[1-9][0-9]{0,29}$/.test(String(r.storeId))||typeof r.storeUuid!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(r.storeUuid)||![String(r.storeId),r.storeUuid].includes(c.store_ref))throw Error('store_identity_mismatch');
    const identity=validateZidStoreIdentity({store:{id:r.storeId,uuid:r.storeUuid,timezone:'UTC'}},{storeId:r.storeId,storeUuid:r.storeUuid});
    // UTC is a synthetic fixture value, never a webhook chronology assertion.
    storeId=identity.storeId;storeUuid=identity.storeUuid;
    const old=this.db.prepare('SELECT store_id,store_uuid FROM ecom_onboarding WHERE tenant=? AND connection=?').get(c.tenant_id,c.id);
    if(old?.store_id&&(old.store_id!==storeId||old.store_uuid!==storeUuid))throw Error('store_alias_conflict');
   }
   this.db.prepare("UPDATE ecom_onboarding SET state='preview-ready',store_id=?,store_uuid=?,reason=NULL,updated=? WHERE tenant=? AND connection=? AND attempt=? AND state='pending'").run(storeId,storeUuid,Date.now(),c.tenant_id,c.id,attempt);
  }catch(e){
   const reason=['store_identity_mismatch','permissions_missing','store_alias_conflict'].includes(e.message)?e.message:'simulation_failed';
   this.db.prepare("UPDATE ecom_onboarding SET state='error',reason=?,updated=? WHERE tenant=? AND connection=? AND attempt=? AND state='pending'").run(reason,Date.now(),c.tenant_id,c.id,attempt);
  }
  return this.status(c.tenant_id,c.id);
 }
}
export function syntheticOnboardingTransport(){return{kind:'synthetic-only',async authorize({provider,storeRef}){
 const storeUuid=/^[a-f0-9-]{36}$/.test(storeRef)?storeRef:'d78468cd-4b44-4fee-a00d-76561f35787c';
 return{synthetic:true,provider,storeRef,capabilities:['orders-read','carts-read'],...(provider==='zid'?{storeId:/^\d+$/.test(storeRef)?storeRef:'507530',storeUuid}:{})};
}};}
