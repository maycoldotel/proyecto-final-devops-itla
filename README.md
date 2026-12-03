# Gestor de Tareas DevOps — Proyecto Final (ITLA)

Aplicación web full-stack de gestión de tareas con persistencia en **SQLite**, contenedorización en **Docker**, análisis estático con **ESLint**, pruebas automatizadas con **Jest + Supertest**, observabilidad con alertas en tiempo real y pipeline **CI/CD** automatizado con **GitHub Actions**, **GitHub Container Registry (`ghcr.io`)** y **GitHub Pages**.

- **Autor:** Maycol Alexander Dotel Castillo
- **Matrícula:** 20251120
- **Asignatura:** Electiva 1: Introducción a DevOps (ITLA 2026-C-3)
- **Repositorio:** https://github.com/maycoldotel/proyecto-final-devops-itla
- **Imagen Docker (GHCR):** `ghcr.io/maycoldotel/proyecto-final-devops-itla:latest`
- **Frontend en vivo (GitHub Pages):** https://maycoldotel.github.io/proyecto-final-devops-itla/

---

## 1. Arquitectura del Proyecto

| Componente | Tecnología / Archivo | Función |
| :--- | :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JS (`public/index.html`) | Interfaz de usuario interactiva y panel de monitoreo en tiempo real. |
| **Backend API** | Node.js 20, Express (`src/app.js`, `src/server.js`) | Endpoints REST (`GET`, `POST`, `PATCH`, `DELETE`), logs JSON y métricas. |
| **Base de Datos** | SQLite (`sql.js` en `src/db.js`) | Persistencia relacional ligera en disco (`data/tareas.sqlite`) y memoria para tests. |
| **Calidad y Pruebas** | ESLint + Jest + Supertest (`tests/app.test.js`) | Análisis estático de código y 7 pruebas automatizadas (umbral mínimo: 80%). |
| **Contenedor** | Docker (`Dockerfile`) | Imagen Alpine ligera ejecutada sin privilegios (`USER node`) con `HEALTHCHECK`. |
| **Pipeline CI/CD** | GitHub Actions (`.github/workflows/ci.yml`) | Ejecución automática de lint, pruebas, publicación en `ghcr.io` y despliegue. |

---

## 2. Guía de Instalación y Ejecución

### Requisitos Previos
- **Node.js** v20 o superior
- **Git**
- **Docker Desktop** (opcional, para ejecutar el contenedor)

### Opción A: Ejecución Local (Desarrollo)
1. Clonar el repositorio:
   ```bash
   git clone [https://github.com/maycoldotel/proyecto-final-devops-itla.git](https://github.com/maycoldotel/proyecto-final-devops-itla.git)
   cd proyecto-final-devops-itla