const path = require('path');
const { createDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'tareas.sqlite');

async function iniciar() {
  const db = await createDatabase(DB_PATH);
  const app = createApp(db);
  app.listen(PORT, () => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      nivel: 'info',
      evento: 'server_started',
      puerto: PORT,
      dbPath: DB_PATH
    }));
  });
}

iniciar();