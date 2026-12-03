const express = require('express');
const path = require('path');

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const metricas = {
    solicitudes: 0,
    errores: 0,
    tiempoTotalMs: 0,
    inicio: Date.now()
  };

  function registrarLog(nivel, evento, detalles = {}) {
    if (process.env.NODE_ENV === 'test') return;
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      nivel,
      evento,
      ...detalles
    }));
  }

  function evaluarAlertas() {
    const alertas = [];
    if (metricas.errores > 0) {
      alertas.push({
        severidad: 'CRITICAL',
        codigo: 'HTTP_5XX_DETECTED',
        mensaje: `Se detectaron ${metricas.errores} errores internos del servidor`
      });
    }
    const latenciaPromedio = metricas.solicitudes > 0
      ? Math.round(metricas.tiempoTotalMs / metricas.solicitudes)
      : 0;
    if (latenciaPromedio > 500) {
      alertas.push({
        severidad: 'WARNING',
        codigo: 'HIGH_LATENCY',
        mensaje: `Latencia promedio elevada: ${latenciaPromedio}ms`
      });
    }
    return alertas;
  }

  app.use((req, res, next) => {
    metricas.solicitudes++;
    const t0 = Date.now();
    res.on('finish', () => {
      const duracion = Date.now() - t0;
      metricas.tiempoTotalMs += duracion;
      if (res.statusCode >= 500) {
        metricas.errores++;
        registrarLog('error', 'http_error', { metodo: req.method, ruta: req.path, estado: res.statusCode, ms: duracion });
      } else {
        registrarLog('info', 'http_request', { metodo: req.method, ruta: req.path, estado: res.statusCode, ms: duracion });
      }
    });
    next();
  });

  app.get('/health', (req, res) => {
    const alertas = evaluarAlertas();
    const estado = alertas.some(a => a.severidad === 'CRITICAL') ? 'degradado' : 'ok';
    res.json({ estado, baseDatos: 'sqlite', alertasActivas: alertas.length });
  });

  app.get('/metrics', (req, res) => {
    const alertas = evaluarAlertas();
    const latenciaPromedioMs = metricas.solicitudes > 0
      ? Math.round(metricas.tiempoTotalMs / metricas.solicitudes)
      : 0;

    res.json({
      solicitudes: metricas.solicitudes,
      errores: metricas.errores,
      latenciaPromedioMs,
      tareas: db.listar().length,
      segundosActivo: Math.round((Date.now() - metricas.inicio) / 1000),
      estadoAlerta: alertas.length > 0 ? 'ALERTA' : 'NORMAL',
      alertas
    });
  });

  app.get('/api/tareas', (req, res) => {
    res.json(db.listar());
  });

  app.post('/api/tareas', (req, res) => {
    const titulo = (req.body && typeof req.body.titulo === 'string') ? req.body.titulo.trim() : '';
    if (!titulo) return res.status(400).json({ error: 'El título es obligatorio' });
    if (titulo.length > 100) return res.status(400).json({ error: 'El título no puede exceder 100 caracteres' });

    const tarea = db.crear(titulo);
    res.status(201).json(tarea);
  });

  app.patch('/api/tareas/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID inválido' });

    const tarea = db.alternar(id);
    if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(tarea);
  });

  app.delete('/api/tareas/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID inválido' });

    const eliminada = db.eliminar(id);
    if (!eliminada) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.status(204).send();
  });

  app.post('/api/simular-error', (req, res) => {
    res.status(500).json({ error: 'Error simulado para probar alertas de monitoreo' });
  });

  return app;
}

module.exports = { createApp };