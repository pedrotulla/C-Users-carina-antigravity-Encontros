import express from 'express';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import authRoutes from './src/server/routes/authRoutes';
import participantRoutes from './src/server/routes/participantRoutes';
import paymentRoutes from './src/server/routes/paymentRoutes';
import adminRoutes from './src/server/routes/adminRoutes';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.use('/api/admin', authRoutes);
  app.use('/api/admin-data', adminRoutes);
  app.use('/api/participants', participantRoutes);
  app.use('/api/payments', paymentRoutes);
  
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Sistema de Eventos Online - V1' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
