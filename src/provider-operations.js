// Durable metadata-only operation lane. No transport, real token or custody API.
import {randomBytes} from 'node:crypto';
const id=()=>randomBytes(24).toString('hex');
export class ProviderOperations {
 constructor(db,{now=()=>Date.now()}={}){
  this.db=db;this.now=now;
  db.exec(`CREATE TABLE IF NOT EXISTS provider_operations(id TEXT PRIMARY KEY,tenant TEXT NOT NULL,connection TEXT NOT NULL,generation INTEGER NOT NULL,kind TEXT NOT NULL,status TEXT NOT NULL,nonce TEXT NOT NULL,lease_until INTEGER NOT NULL,created INTEGER NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS one_provider_operation ON provider_operations(tenant,connection) WHERE status IN ('prepared','sent','uncertain');`);
 }
 atomic(fn){this.db.exec('BEGIN IMMEDIATE');try{const r=fn();this.db.exec('COMMIT');return r;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 installation(tenant,connection){return this.db.prepare('SELECT * FROM provider_installations WHERE tenant=? AND connection=?').get(tenant,connection);}
 read(id){return this.db.prepare('SELECT * FROM provider_operations WHERE id=?').get(id);}
 active(tenant,connection){return this.db.prepare("SELECT * FROM provider_operations WHERE tenant=? AND connection=? AND status IN ('prepared','sent','uncertain')").get(tenant,connection);}
 begin({tenant,connection,kind}){return this.atomic(()=>{
  if(!['authorization','refresh'].includes(kind))throw Error('invalid_operation_kind');
  const r=this.installation(tenant,connection);if(!r||r.state==='revoked'||(kind==='refresh'&&r.state!=='synthetic-ready'))throw Error('inactive_installation');
  if(this.active(tenant,connection))throw Error('operation_unresolved');
  if(this.db.prepare('SELECT 1 FROM provider_refresh_locks WHERE tenant=? AND connection=?').get(tenant,connection))throw Error('legacy_refresh_unresolved');
  const op={id:id(),tenant,connection,generation:r.generation,kind,status:'prepared',nonce:id(),lease_until:this.now()+60000,created:this.now()};
  this.db.prepare('INSERT INTO provider_operations VALUES(?,?,?,?,?,?,?,?,?)').run(op.id,tenant,connection,r.generation,kind,op.status,op.nonce,op.lease_until,op.created);return op;
 });}
 checked(proof){const r=proof&&this.read(proof.id);if(!r||r.tenant!==proof.tenant||r.connection!==proof.connection||r.nonce!==proof.nonce||r.generation!==proof.generation)throw Error('invalid_operation');const install=this.installation(r.tenant,r.connection);if(!install||install.state==='revoked'||install.generation!==r.generation)throw Error('stale_operation');return r;}
 markSent(proof){return this.atomic(()=>{const r=this.checked(proof);if(r.status!=='prepared'||r.lease_until<=this.now())throw Error('operation_not_prepared');this.db.prepare("UPDATE provider_operations SET status='sent' WHERE id=?").run(r.id);return this.read(r.id);});}
 uncertain(proof){return this.atomic(()=>{const r=this.checked(proof);if(!['sent','uncertain'].includes(r.status))throw Error('operation_not_sent');this.db.prepare("UPDATE provider_operations SET status='uncertain' WHERE id=?").run(r.id);return this.read(r.id);});}
 inspect(tenant,connection){return this.atomic(()=>{const r=this.active(tenant,connection);if(r?.status==='sent'&&r.lease_until<=this.now())this.db.prepare("UPDATE provider_operations SET status='uncertain' WHERE id=?").run(r.id);return this.active(tenant,connection);});}
 cancelPrepared(proof){return this.atomic(()=>{const r=this.checked(proof);if(r.status!=='prepared')throw Error('sent_operation_cannot_cancel');this.db.prepare("UPDATE provider_operations SET status='failed-before-send' WHERE id=?").run(r.id);return this.read(r.id);});}
 // Only a response already captured by this live operation may commit. Once
 // uncertain, no universal retry/recovery is exposed. Provider recovery is later.
 completeSynthetic(proof,{credentialRef,expiresAt,refreshDue},onCommit=()=>{}){return this.atomic(()=>{
  const r=this.checked(proof);if(r.status!=='sent'||r.lease_until<=this.now())throw Error('operation_outcome_uncertain');
  if(typeof credentialRef!=='string'||!/^synthetic:[A-Za-z0-9_-]{1,100}$/.test(credentialRef)||!Number.isSafeInteger(expiresAt)||expiresAt<=this.now()||!Number.isSafeInteger(refreshDue)||refreshDue<=this.now()||refreshDue>=expiresAt)throw Error('synthetic_metadata_required');
  const update=this.db.prepare("UPDATE provider_installations SET state='synthetic-ready',generation=generation+1,credential_ref=?,expires_at=?,refresh_due=? WHERE tenant=? AND connection=? AND generation=? AND state!='revoked'").run(credentialRef,expiresAt,refreshDue,r.tenant,r.connection,r.generation);if(update.changes!==1)throw Error('stale_operation');
  onCommit();this.db.prepare("UPDATE provider_operations SET status='committed' WHERE id=?").run(r.id);return{committed:true,externalEffects:false};
 });}
}
