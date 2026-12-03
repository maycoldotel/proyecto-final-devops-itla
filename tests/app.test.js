const request = require('supertest');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');

describe('API de tareas con SQLite y Monitoreo', () => {
  let app;

  beforeEach(async () => {
    const db = await createDatabase();
    app = createApp(db);
  });

  test('GET /health responde ok y confirma SQLite', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ estado: 'ok', baseDatos: 'sqlite', alertasActivas: 0 });
  });

  test('POST y GET /api/tareas persisten tareas en SQLite', async () => {
    const crear = await request(app).post('/api/tareas').send({ titulo: 'Configurar SQLite' });
    expect(crear.status).toBe(201);
    expect(crear.body).toMatchObject({ id: 1, titulo: 'Configurar SQLite', completada: false });

    const listar = await request(app).get('/api/tareas');
    expect(listar.status).toBe(200);
    expect(listar.body).toHaveLength(1);
    expect(listar.body[0].titulo).toBe('Configurar SQLite');
  });

  test('POST /api/tareas valida título vacío o muy largo', async () => {
    const vacio = await request(app).post('/api/tareas').send({ titulo: '   ' });
    expect(vacio.status).toBe(400);

    const largo = await request(app).post('/api/tareas').send({ titulo: 'a'.repeat(101) });
    expect(largo.status).toBe(400);
  });

  test('PATCH /api/tareas/:id alterna estado completada y valida errores', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Escribir pruebas' });
    const r = await request(app).patch('/api/tareas/1');
    expect(r.status).toBe(200);
    expect(r.body.completada).toBe(true);

    const noExiste = await request(app).patch('/api/tareas/99');
    expect(noExiste.status).toBe(404);

    const idInvalido = await request(app).patch('/api/tareas/abc');
    expect(idInvalido.status).toBe(400);
  });

  test('DELETE /api/tareas/:id elimina la tarea correctamente', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Tarea temporal' });
    const borrar = await request(app).delete('/api/tareas/1');
    expect(borrar.status).toBe(204);

    const listar = await request(app).get('/api/tareas');
    expect(listar.body).toHaveLength(0);

    const borrarOtraVez = await request(app).delete('/api/tareas/1');
    expect(borrarOtraVez.status).toBe(404);
  });

  test('GET /metrics reporta estado NORMAL y activa ALERTA cuando hay errores 500', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const normal = await request(app).get('/metrics');
    expect(normal.body.estadoAlerta).toBe('NORMAL');
    expect(normal.body.alertas).toHaveLength(0);

    await request(app).post('/api/simular-error');

    const alerta = await request(app).get('/metrics');
    expect(alerta.body.errores).toBe(1);
    expect(alerta.body.estadoAlerta).toBe('ALERTA');
    expect(alerta.body.alertas[0].codigo).toBe('HTTP_5XX_DETECTED');

    const health = await request(app).get('/health');
    expect(health.body.estado).toBe('degradado');
  });
  test('Persistencia en archivo SQLite conserva tareas al reiniciar', async () => {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const tmpFile = path.join(os.tmpdir(), `test-tareas-${Date.now()}.sqlite`);

    try {
      const db1 = await createDatabase(tmpFile);
      const app1 = createApp(db1);
      await request(app1).post('/api/tareas').send({ titulo: 'Tarea persistente' });

      const db2 = await createDatabase(tmpFile);
      const app2 = createApp(db2);
      const res = await request(app2).get('/api/tareas');

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].titulo).toBe('Tarea persistente');
    } finally {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    }
  });
});