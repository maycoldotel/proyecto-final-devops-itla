const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

async function createDatabase(dbFilePath = null) {
  const SQL = await initSqlJs();
  let db;

  if (dbFilePath && fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      completada INTEGER NOT NULL DEFAULT 0,
      creada_en TEXT NOT NULL
    );
  `);

  function persist() {
    if (!dbFilePath) return;
    const dir = path.dirname(dbFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const data = db.export();
    fs.writeFileSync(dbFilePath, Buffer.from(data));
  }

  persist();

  return {
    listar() {
      const stmt = db.prepare('SELECT id, titulo, completada, creada_en FROM tareas ORDER BY id ASC');
      const filas = [];
      while (stmt.step()) {
        const row = stmt.getAsObject();
        filas.push({
          id: row.id,
          titulo: row.titulo,
          completada: Boolean(row.completada),
          creada_en: row.creada_en
        });
      }
      stmt.free();
      return filas;
    },

    crear(titulo) {
      const creadaEn = new Date().toISOString();
      db.run('INSERT INTO tareas (titulo, completada, creada_en) VALUES (?, 0, ?)', [titulo, creadaEn]);
      const res = db.exec('SELECT last_insert_rowid() AS id');
      const id = res[0].values[0][0];
      persist();
      return { id, titulo, completada: false, creada_en: creadaEn };
    },

    alternar(id) {
      const stmt = db.prepare('SELECT id, titulo, completada, creada_en FROM tareas WHERE id = ?');
      stmt.bind([id]);
      if (!stmt.step()) {
        stmt.free();
        return null;
      }
      const actual = stmt.getAsObject();
      stmt.free();

      const nuevoEstado = actual.completada ? 0 : 1;
      db.run('UPDATE tareas SET completada = ? WHERE id = ?', [nuevoEstado, id]);
      persist();

      return {
        id: actual.id,
        titulo: actual.titulo,
        completada: Boolean(nuevoEstado),
        creada_en: actual.creada_en
      };
    },

    eliminar(id) {
      const stmt = db.prepare('SELECT id FROM tareas WHERE id = ?');
      stmt.bind([id]);
      const existe = stmt.step();
      stmt.free();
      if (!existe) return false;

      db.run('DELETE FROM tareas WHERE id = ?', [id]);
      persist();
      return true;
    }
  };
}

module.exports = { createDatabase };