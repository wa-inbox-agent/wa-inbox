#!/usr/bin/env python3
"""Offline rehearsal only. Never opens a live database or modifies the source.
Requires a SQLite snapshot plus --synthetic-snapshot. No send/network/deploy code.
"""
import argparse,sqlite3,tempfile,pathlib,hashlib,json,shutil
REQUIRED={'agents':{'id','username','role','active','phone_number_id'},'conversations':{'wa_id','phone_number_id','bot_enabled'},'messages':{'id','wa_id','phone_number_id'},'settings':{'key','value'},'phone_numbers':{'phone_number_id','connected'}}
def inspect(path):
 c=sqlite3.connect(path.as_uri()+'?mode=ro',uri=True)
 try:
  if c.execute('PRAGMA integrity_check').fetchone()[0]!='ok':raise ValueError('integrity_failed')
  tables={x[0] for x in c.execute("SELECT name FROM sqlite_master WHERE type='table'")}
  if not REQUIRED.keys()<=tables:raise ValueError('required_schema_missing')
  for t,cols in REQUIRED.items():
   if not cols<={x[1] for x in c.execute('PRAGMA table_info("'+t+'")')}:raise ValueError('required_columns_missing:'+t)
  digests={};counts={}
  for t in sorted(tables-{'sqlite_sequence'}):
   # Identifier originates from SQLite schema, quote before interpolation.
   q='"'+t.replace('"','""')+'"'
   rows=c.execute('SELECT * FROM '+q).fetchall();counts[t]=len(rows)
   canonical=sorted(json.dumps(r,ensure_ascii=False,default=lambda b:{'blob_sha256':hashlib.sha256(b).hexdigest()},separators=(',',':')) for r in rows)
   digests[t]=hashlib.sha256('\n'.join(canonical).encode()).hexdigest()
  registered={r[0] for r in c.execute('SELECT phone_number_id FROM phone_numbers')}
  invalid=c.execute("SELECT count(*) FROM agents WHERE role!='admin' AND active=1 AND (phone_number_id IS NULL OR phone_number_id NOT IN(SELECT phone_number_id FROM phone_numbers))").fetchone()[0]
  orphans=c.execute('SELECT count(*) FROM messages WHERE phone_number_id NOT IN(SELECT phone_number_id FROM phone_numbers) OR phone_number_id IS NULL').fetchone()[0]
  return {'tables':counts,'tableDigests':digests,'activeUnscopedStaff':invalid,'messagesWithoutRegisteredNumber':orphans,'registeredNumberCount':len(registered)}
 finally:c.close()
def drill(source):
 source=pathlib.Path(source).resolve()
 if not source.is_file() or source.is_symlink():raise ValueError('snapshot_file_required')
 if pathlib.Path(str(source)+'-wal').exists():raise ValueError('checkpointed_snapshot_required')
 before=hashlib.sha256(source.read_bytes()).hexdigest();baseline=inspect(source)
 with tempfile.TemporaryDirectory(prefix='sale-offline-drill-') as d:
  backup=pathlib.Path(d)/'backup.sqlite';restored=pathlib.Path(d)/'restored.sqlite'
  a=sqlite3.connect(source.as_uri()+'?mode=ro',uri=True);b=sqlite3.connect(backup);a.backup(b);b.close();a.close();shutil.copy2(backup,restored)
  restoredState=inspect(restored)
  if restoredState!=baseline:raise ValueError('restore_mismatch')
  if hashlib.sha256(source.read_bytes()).hexdigest()!=before:raise ValueError('source_changed')
  return {'syntheticOnly':True,'productionAccepted':False,'sourceUnchanged':True,'integrity':'ok','restoreExactLogicalMatch':True,'counts':baseline['tables'],'activeUnscopedStaff':baseline['activeUnscopedStaff'],'messagesWithoutRegisteredNumber':baseline['messagesWithoutRegisteredNumber'],'releasePermitted':False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--snapshot',required=True);p.add_argument('--synthetic-snapshot',action='store_true');a=p.parse_args()
 if not a.synthetic_snapshot:p.error('only explicitly synthetic snapshots allowed in this candidate')
 print(json.dumps(drill(a.snapshot),indent=2))
