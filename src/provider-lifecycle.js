import {ProviderOperations} from './provider-operations.js';
// Local lifecycle core only. No token exchange, network or actual secrets.
import {createHash,randomBytes} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex');
const providers=new Set(['salla','zid','shopify']);
export const lifecycleEvents={salla:{uninstall:'app.uninstalled',authorized:'app.store.authorize'},zid:{uninstall:'app.market.application.uninstall'},shopify:{uninstall:'app/uninstalled'}};
export class ProviderLifecycle {
 constructor(db,{now=()=>Date.now()}={}) {
  this.db=db;this.now=now;
  db.exec(`CREATE TABLE IF NOT EXISTS provider_installations(tenant TEXT,connection TEXT,provider TEXT,store TEXT,state TEXT NOT NULL,generation INTEGER NOT NULL DEFAULT 0,credential_ref TEXT,expires_at INTEGER,refresh_due INTEGER,PRIMARY KEY(tenant,connection));
CREATE TABLE IF NOT EXISTS provider_oauth_states(digest TEXT PRIMARY KEY,tenant TEXT,connection TEXT,session_digest TEXT,expires INTEGER,consumed INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS provider_refresh_locks(tenant TEXT,connection TEXT,nonce TEXT,expires INTEGER,generation INTEGER,PRIMARY KEY(tenant,connection));`);
  this.operations=new ProviderOperations(db,{now});
 }
 atomic(fn) {this.db.exec('BEGIN IMMEDIATE');try{const result=fn();this.db.exec('COMMIT');return result;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 row(tenant,connection){return this.db.prepare('SELECT * FROM provider_installations WHERE tenant=? AND connection=?').get(tenant,connection);}
 identity({tenant,connection,provider,store}){if(!providers.has(provider)||![tenant,connection,store].every(x=>typeof x==='string'&&x.length>0&&x.length<=200))throw Error('invalid_identity');const r=this.row(tenant,connection);if(r&&(r.provider!==provider||r.store!==store))throw Error('immutable_install_binding');return r;}
 begin(x){
  if(typeof x.session!=='string'||!x.session||x.session.length>200)throw Error('invalid_session');
  return this.atomic(()=>{
   const r=this.identity(x);if(r?.state==='revoked')throw Error('reinstall_required');if(this.operations.active(x.tenant,x.connection))throw Error('operation_unresolved');if(this.db.prepare('SELECT 1 FROM provider_refresh_locks WHERE tenant=? AND connection=?').get(x.tenant,x.connection))throw Error('legacy_refresh_unresolved');
   this.db.prepare("INSERT INTO provider_installations(tenant,connection,provider,store,state) VALUES(?,?,?,?,'pending') ON CONFLICT(tenant,connection) DO NOTHING").run(x.tenant,x.connection,x.provider,x.store);
   const state=randomBytes(32).toString('base64url'),expiresAt=this.now()+600000;
   this.db.prepare('INSERT INTO provider_oauth_states VALUES(?,?,?,?,?,0)').run(digest(state),x.tenant,x.connection,digest(x.session),expiresAt);
   return{state,expiresAt,externalEffects:false};
  });
 }
 consume({tenant,connection,session,state}){
  if(typeof session!=='string'||typeof state!=='string'||state.length>200)throw Error('invalid_oauth_state');
  return this.atomic(()=>{
   const r=this.db.prepare('SELECT * FROM provider_oauth_states WHERE digest=?').get(digest(state));
   if(!r||r.consumed||r.tenant!==tenant||r.connection!==connection||r.session_digest!==digest(session)||r.expires<=this.now()||this.row(tenant,connection)?.state==='revoked')throw Error('invalid_oauth_state');
   this.db.prepare('UPDATE provider_oauth_states SET consumed=1 WHERE digest=?').run(r.digest);
   return{stateValidated:true,exchangeImplemented:false};
  });
 }
 validateSynthetic({credentialRef,expiresAt,refreshDue}){
  if(typeof credentialRef!=='string'||!/^synthetic:[A-Za-z0-9_-]{1,100}$/.test(credentialRef)||!Number.isSafeInteger(expiresAt)||expiresAt<=this.now()||!Number.isSafeInteger(refreshDue)||refreshDue<=this.now()||refreshDue>=expiresAt)throw Error('synthetic_metadata_required');
 }
 writeSynthetic(tenant,connection,m){this.validateSynthetic(m);this.db.prepare("UPDATE provider_installations SET state='synthetic-ready',generation=generation+1,credential_ref=?,expires_at=?,refresh_due=? WHERE tenant=? AND connection=?").run(m.credentialRef,m.expiresAt,m.refreshDue,tenant,connection);}
 // Fixture injection is not an OAuth callback. Never mounted as an HTTP API.
 acceptSynthetic({tenant,connection,...m}){return this.atomic(()=>{const r=this.row(tenant,connection);if(!r||r.state==='revoked')throw Error('reinstall_required');if(this.operations.active(tenant,connection))throw Error('operation_unresolved');if(this.db.prepare('SELECT 1 FROM provider_refresh_locks WHERE tenant=? AND connection=?').get(tenant,connection))throw Error('legacy_refresh_unresolved');this.writeSynthetic(tenant,connection,m);this.db.prepare('DELETE FROM provider_refresh_locks WHERE tenant=? AND connection=?').run(tenant,connection);});}
 revokeRows(tenant,connection){this.db.prepare("UPDATE provider_operations SET status='revoked' WHERE tenant=? AND connection=? AND status IN ('prepared','sent','uncertain')").run(tenant,connection);this.db.prepare("UPDATE provider_installations SET state='revoked',credential_ref=NULL,expires_at=NULL,refresh_due=NULL,generation=generation+1 WHERE tenant=? AND connection=? AND state!='revoked'").run(tenant,connection);this.db.prepare('DELETE FROM provider_refresh_locks WHERE tenant=? AND connection=?').run(tenant,connection);this.db.prepare('DELETE FROM provider_oauth_states WHERE tenant=? AND connection=?').run(tenant,connection);}
 revokeBound(x){return this.atomic(()=>{this.identity(x);this.db.prepare("INSERT OR IGNORE INTO provider_installations(tenant,connection,provider,store,state) VALUES(?,?,?,?,'pending')").run(x.tenant,x.connection,x.provider,x.store);this.revokeRows(x.tenant,x.connection);});}
 revoke(tenant,connection){return this.atomic(()=>this.revokeRows(tenant,connection));}
 acquireRefresh(tenant,connection){return this.operations.begin({tenant,connection,kind:'refresh'});}
 markRefreshSent(proof){return this.operations.markSent(proof);}
 completeRefresh(tenant,connection,proof,metadata){if(proof?.tenant!==tenant||proof?.connection!==connection)throw Error('stale_refresh');try{return this.operations.completeSynthetic(proof,metadata);}catch(e){if(['stale_operation','invalid_operation','operation_outcome_uncertain'].includes(e.message))throw Error('stale_refresh');throw e;}}
 fail(tenant,connection,kind){
  if(!['scope-pending','scope-missing','revoked','transient'].includes(kind))throw Error('invalid_failure');
  if(kind==='revoked')return this.revoke(tenant,connection);
  return this.atomic(()=>{
   const r=this.row(tenant,connection);if(!r||r.state==='revoked')return{retryAllowed:false,externalEffects:false};
   const op=this.operations.active(tenant,connection);
   if(op?.status==='sent')this.db.prepare("UPDATE provider_operations SET status='uncertain' WHERE id=?").run(op.id);
   if(kind!=='transient'){
    if(op?.status==='prepared')this.db.prepare("UPDATE provider_operations SET status='scope-blocked' WHERE id=?").run(op.id);
    this.db.prepare('UPDATE provider_installations SET state=?,generation=generation+1 WHERE tenant=? AND connection=?').run(kind,tenant,connection);
    this.db.prepare('DELETE FROM provider_refresh_locks WHERE tenant=? AND connection=?').run(tenant,connection);
   }
   return{retryAllowed:kind==='transient'&&!op,externalEffects:false};
  });
 }
}
