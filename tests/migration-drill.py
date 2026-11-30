import importlib.util,tempfile,pathlib,sqlite3,unittest,hashlib
spec=importlib.util.spec_from_file_location('drill',pathlib.Path(__file__).parents[1]/'scripts/migration-drill.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Test(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.p=pathlib.Path(self.temp.name)/'fixture.sqlite';c=sqlite3.connect(self.p)
  c.executescript("CREATE TABLE agents(id,username,role,active,phone_number_id);CREATE TABLE conversations(wa_id,phone_number_id,bot_enabled);CREATE TABLE messages(id,wa_id,phone_number_id);CREATE TABLE settings(key,value);CREATE TABLE phone_numbers(phone_number_id,connected);INSERT INTO agents VALUES(1,'fixture','admin',1,NULL);INSERT INTO phone_numbers VALUES('dept-a',1);INSERT INTO messages VALUES(1,'synthetic','dept-a');INSERT INTO settings VALUES('secret','synthetic-hidden-value');");c.close()
 def tearDown(self):self.temp.cleanup()
 def test_restore(self):
  before=self.p.read_bytes();r=m.drill(self.p);self.assertTrue(r['restoreExactLogicalMatch']);self.assertEqual(self.p.read_bytes(),before);self.assertFalse(r['releasePermitted']);self.assertNotIn('synthetic-hidden-value',str(r))
 def test_mapping_warnings(self):
  c=sqlite3.connect(self.p);c.executescript("INSERT INTO agents VALUES(2,'unscoped','agent',1,NULL);INSERT INTO messages VALUES(2,'other','unknown');");c.close();r=m.drill(self.p);self.assertEqual(r['activeUnscopedStaff'],1);self.assertEqual(r['messagesWithoutRegisteredNumber'],1)
 def test_bad_schema(self):
  c=sqlite3.connect(self.p);c.execute('DROP TABLE agents');c.close()
  with self.assertRaisesRegex(ValueError,'required_schema_missing'):m.drill(self.p)
 def test_corruption(self):
  self.p.write_bytes(b'not a sqlite database')
  with self.assertRaises(sqlite3.DatabaseError):m.drill(self.p)
 def test_wal(self):
  pathlib.Path(str(self.p)+'-wal').write_bytes(b'x')
  with self.assertRaisesRegex(ValueError,'checkpointed_snapshot_required'):m.drill(self.p)
if __name__=='__main__':unittest.main()
