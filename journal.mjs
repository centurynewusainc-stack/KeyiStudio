import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import {fail,text} from './readings.mjs';

// One question owns its immutable readings and optional notes. No import of old user stores.
export function openJournal(file) {
  const db=new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=2500; PRAGMA secure_delete=ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS cases(
      id TEXT PRIMARY KEY, question TEXT NOT NULL, topic TEXT NOT NULL, updated TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS readings(
      id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
      method TEXT NOT NULL, at TEXT NOT NULL, snapshot TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notes(
      id INTEGER PRIMARY KEY,case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
      body TEXT NOT NULL,at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS by_case ON readings(case_id,at);
    CREATE INDEX IF NOT EXISTS by_note ON notes(case_id,at);
  `);
  const query=s=>db.prepare(s);
  const get=id=>{
    const head=query('SELECT * FROM cases WHERE id=?').get(id);
    if (!head) fail('找不到这条记录，可能已移除。',404);
    return {...head,
      readings:query('SELECT id,method,at,snapshot FROM readings WHERE case_id=? ORDER BY at DESC,rowid DESC').all(id).map(({snapshot,...r})=>({...r,facts:JSON.parse(snapshot)})),
      notes:query('SELECT body,at FROM notes WHERE case_id=? ORDER BY id DESC').all(id)};
  };
  function atomic(fn) {
    db.exec('BEGIN IMMEDIATE');
    try{const r=fn();db.exec('COMMIT');return r;}catch(err){db.exec('ROLLBACK');throw err;}
  }
  return {
    get,
    list:()=>query('SELECT c.*, group_concat(DISTINCT r.method) AS methods, count(r.id) AS total FROM cases c JOIN readings r ON c.id=r.case_id GROUP BY c.id ORDER BY c.updated DESC,c.rowid DESC').all(),
    lookup:rid=>query('SELECT case_id FROM readings WHERE id=?').get(rid)?.case_id,
    save: (r,caseId)=>atomic(()=>{
      const existing=query('SELECT case_id FROM readings WHERE id=?').get(r.id);
      if(existing)return existing.case_id;
      const id=caseId||randomUUID();
      const time=new Date().toISOString();
      if(caseId){
        const c=get(caseId);
        if(c.question!==r.question||c.topic!==r.topic)fail('问题或主题已变更，请另存为新记录。',409);
        query('UPDATE cases SET updated=? WHERE id=?').run(time,id);
      }else query('INSERT INTO cases VALUES(?,?,?,?)').run(id,r.question,r.topic,time);
      query('INSERT INTO readings VALUES(?,?,?,?,?)').run(r.id,id,r.method,r.at,JSON.stringify(r.facts));
      return id;
    }),
    addNote:(id,body)=>atomic(()=>{
      get(id);
      const at=new Date().toISOString();
      query('INSERT INTO notes(case_id,body,at) VALUES(?,?,?)').run(id,text(body,1000),at);
      query('UPDATE cases SET updated=? WHERE id=?').run(at,id);
    }),
    remove:id=>{get(id);query('DELETE FROM cases WHERE id=?').run(id);},
    close:()=>db.close()
  };
}
