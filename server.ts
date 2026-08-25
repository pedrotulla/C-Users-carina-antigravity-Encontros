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

  // Garante que rotas da API não encontradas retornem JSON (e não HTML do front-end)
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: 'Endpoint da API não encontrado' });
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

  // Global Error Handler (must be the last middleware)
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Express Global Error:', err);
    if (req.path.startsWith('/api/')) {
      res.status(err.status || 500).json({ error: err.message || 'Erro interno no servidor' });
    } else {
      res.status(err.status || 500).send('Erro interno no servidor');
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
