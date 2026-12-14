"""Writes deploy/turso-load.sql: everything needed to fill an existing, EMPTY
hosted database with the content of deploy/go-beyond-the-trails.db."""
import sqlite3

c = sqlite3.connect('file:deploy/go-beyond-the-trails.db?mode=ro', uri=True)
tables = [r[0] for r in c.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'")]
out = ['PRAGMA foreign_keys=OFF;', 'BEGIN;']
for t in tables:
    cols = [r[1] for r in c.execute(f'pragma table_info("{t}")')]
    names = ','.join(f'"{x}"' for x in cols)
    quoted = " || ',' || ".join(f'quote("{x}")' for x in cols)
    out.append(f'DELETE FROM "{t}";')
    out += [f'INSERT INTO "{t}" ({names}) VALUES ({row[0]});' for row in c.execute(f'select {quoted} from "{t}"')]
out += ['COMMIT;', 'PRAGMA foreign_keys=ON;']
# The two columns the hosted database may not have yet.
open('deploy/turso-columns.sql', 'w').write("ALTER TABLE media ADD prefix text DEFAULT '';\nALTER TABLE media ADD _objectkey text;\n")
open('deploy/turso-load.sql', 'w').write('\n'.join(out) + '\n')
print(len(tables), 'tables,', sum(1 for l in out if l.startswith('INSERT')), 'rows')
