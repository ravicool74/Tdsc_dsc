import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { getDbMode } from './config/database.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFoundHandler, sanitizeRequest } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import productRoutes from './routes/productRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import providerRoutes from './routes/providerRoutes.js';
import systemRoutes from './routes/systemRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || env.allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
        return cb(null, true);
      }
      return cb(new Error('CORS policy blocked origin'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.use('/api', apiLimiter);

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'TRIVENI DSC Application Management System API',
    company: 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED',
    dbMode: getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

// Mount REST API Modules
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/provider', providerRoutes);
app.use('/api/system', systemRoutes);

// Serve built React frontend in production if Cloudflare output or client/dist exists
const cfAssetsDist = path.resolve(__dirname, '../../client/.cloudflare/output/v1/workers/default/assets');
const clientDist = path.resolve(__dirname, '../../client/dist');
const staticDir = fs.existsSync(cfAssetsDist) ? cfAssetsDist : fs.existsSync(clientDist) ? clientDist : null;
if (staticDir) {
  app.use(express.static(staticDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
