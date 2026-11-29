// configs/bootstrap.js
import path from 'path';
import morgan from 'morgan';
import express from 'express';
import session from 'express-session';
import { fileURLToPath } from 'url';
import engine from 'ejs-mate';
import dotenv from 'dotenv';
import flash from 'connect-flash';
import FileStore from 'session-file-store';
import fs from 'fs';
import crypto from 'crypto';

import websiteRoutes from '../website/routes.js';
import adminRoutes from '../admin/configs/routes.js';
import adminApiRoutes from '../admin/configs/admin_routes.js';
import { notFoundHandler, viewFlash, viewSession } from './middlewares.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FileStoreSession = FileStore(session);

// En Windows, dos peticiones simultáneas pueden intentar guardar el mismo
// archivo de sesión. Serializar por identificador evita esas escrituras solapadas.
class LocalFileStore extends FileStoreSession {
  constructor(options) {
    super(options);
    this.pendingWrites = new Map();
  }

  queue(sid, operation, callback) {
    const pending = this.pendingWrites.get(sid) || [];
    pending.push({ operation, callback });
    this.pendingWrites.set(sid, pending);
    if (pending.length > 1) return;
    const run = () => {
      pending[0].operation((error, ...result) => {
        const finished = pending.shift();
        if (pending.length) run();
        else this.pendingWrites.delete(sid);
        finished.callback?.(error, ...result);
      });
    };
    run();
  }

  set(sid, value, callback) { this.queue(sid, done => super.set(sid, value, done), callback); }
  touch(sid, value, callback) { this.queue(sid, done => super.touch(sid, value, done), callback); }
  destroy(sid, callback) { this.queue(sid, done => super.destroy(sid, done), callback); }
}

function localSessionSecret(sessionPath) {
  const file = path.join(sessionPath, '.session-secret');
  try {
    fs.writeFileSync(file, crypto.randomBytes(48).toString('hex'), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  return fs.readFileSync(file, 'utf8').trim();
}

dotenv.config();

// Detectar si estamos en Vercel
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';

export default function bootstrap(app) {
  // Logs - solo en desarrollo o si está activado
  if (process.env.NODE_ENV !== 'production' || process.env.LOGGING === 'true') {
    app.use(morgan('dev'));
  }

  // Body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Los archivos públicos no necesitan sesión. Servirlos antes evita
  // escrituras simultáneas del mismo archivo de sesión al cargar una página.
  const distPath = path.join(__dirname, '../public/dist');
  if (fs.existsSync(distPath)) {
    app.use('/dist', express.static(distPath));
  }

  const publicPath = path.join(__dirname, '../public');
  if (fs.existsSync(publicPath)) {
    app.use(express.static(publicPath));
  }

  // CORS middleware - Configurar para Vercel
  app.use((req, res, next) => {
    const allowedOrigins = process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',') 
      : ['https://*.vercel.app', 'http://localhost:4000', 'http://localhost:3000'];
    
    const origin = req.headers.origin;
    if (allowedOrigins.includes('*') || (origin && allowedOrigins.some(allowed => origin.includes(allowed.replace('*', ''))))) {
      res.header('Access-Control-Allow-Origin', origin || '*');
    }
    
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Configuración de sesiones - Adaptada para Vercel
  const sessionPath = isVercel 
    ? '/tmp/sessions' 
    : path.join(__dirname, '../sessions');

  // Crear directorio de sesiones (solo en local)
  if (!isVercel && !fs.existsSync(sessionPath)) {
    fs.mkdirSync(sessionPath, { recursive: true });
  }

  // Configuración de la sesión
  const sessionConfig = {
    secret: process.env.SESSION_SECRET || (isVercel
      ? crypto.randomBytes(32).toString('hex')
      : localSessionSecret(sessionPath)),
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24,
      httpOnly: true,
      sameSite: 'lax'
    }
  };

  if (isVercel) {
    // Crear directorio temporal si no existe
    if (!fs.existsSync('/tmp/sessions')) {
      fs.mkdirSync('/tmp/sessions', { recursive: true });
    }
    
    sessionConfig.store = new FileStoreSession({
      path: '/tmp/sessions',
      retries: 0,
      ttl: 60 * 60 * 24,
      reapInterval: 60 * 60 // Limpiar cada hora
    });
  } else {
    // En local, usar el path normal
    sessionConfig.store = new LocalFileStore({
      path: sessionPath,
      retries: 5,
      ttl: 60 * 60 * 24
    });
  }

  app.use(session(sessionConfig));
  app.use(flash());

  // Middlewares
  app.use(viewFlash);
  app.use(viewSession);

  // Vistas - Configurar rutas absolutas para Vercel
  const viewsPath = path.join(__dirname, '../views');
  app.engine('ejs', engine);
  app.set('view engine', 'ejs');
  app.set('views', [viewsPath]);

  // Variables globales
  app.locals.siteTitle = process.env.SITE_TITLE || 'Mi sitio web';
  app.locals.adminEmail = process.env.ADMIN_EMAIL || 'admin@ejemplo.com';

  // Rutas Web
  app.use('/', websiteRoutes);
  app.use('/', adminRoutes);
  app.use('/api/v1/admin', adminApiRoutes);
  // Para SPA de React - Redirigir todas las rutas no encontradas al index.html
  /*
  app.get('/*', (req, res, next) => {
    // Verificar si es una ruta de API o archivo estático
    if (req.path.startsWith('/api/') || req.path.includes('.')) {
      return next();
    }
    // Servir el index.html de React
    const indexPath = path.join(__dirname, '../public/dist/index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      next();
    }
  });*/

  // Middleware 404
  app.use(notFoundHandler);
}
