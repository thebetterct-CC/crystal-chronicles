"""Materialize docs/BALANCE.json as a portable SQLite balance database."""
import json, sqlite3
from pathlib import Path
root=Path(__file__).resolve().parents[1]
source=json.loads((root/'docs/BALANCE.json').read_text())
dest=root/'docs/BALANCE.sqlite'
dest.unlink(missing_ok=True)
db=sqlite3.connect(dest)
def q(s): return '"'+s.replace('"','""')+'"'
def val(x): return json.dumps(x,ensure_ascii=False,separators=(',',':')) if isinstance(x,(dict,list)) else x
def typ(values):
    values=[x for x in values if x is not None]
    if all(isinstance(x,(int,bool)) for x in values): return 'INTEGER'
    if all(isinstance(x,(int,float,bool)) for x in values): return 'REAL'
    return 'TEXT'
for table,rows in source['tables'].items():
    cols=list(dict.fromkeys(k for row in rows for k in row))
    db.execute(f'CREATE TABLE {q(table)} ('+', '.join(f'{q(c)} {typ([r.get(c) for r in rows])}' for c in cols)+')')
    db.executemany(f'INSERT INTO {q(table)} VALUES ('+','.join('?'*len(cols))+')', [[val(r.get(c)) for c in cols] for r in rows])
    assert db.execute(f'SELECT count(*) FROM {q(table)}').fetchone()[0]==len(rows)
db.execute('CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT)')
db.executemany('INSERT INTO metadata VALUES (?,?)',[(k,str(val(v))) for k,v in source.items() if k!='tables'])
for table,cols in [('jobs','id'),('arts','job_id, art_id'),('art_paths','art_id,node_order'),('specialization_nodes','branch_id,node_order'),('specializations','branch_id'),('dungeons','id'),('species','biome,boss,kind'),('guild_recipes','guild_id,type,rank')]:
    db.execute(f'CREATE UNIQUE INDEX {table}_key ON {table} ({cols})')
assert db.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
db.commit()
print(f'{len(source["tables"])} tables, {sum(map(len,source["tables"].values()))} rows; integrity_check: ok')
db.close()
