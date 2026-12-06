import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { saveValidatedBase64Image } from './src/server/security.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const BOOTSTRAPPED_ADMIN_EMAIL = 'isonu9451@gmail.com';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

interface AdminRequest extends Request {
  adminEmail?: string;
}

async function requireFirebaseAdmin(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing Firebase ID token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (
      decoded.email_verified !== true ||
      decoded.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL
    ) {
      res.status(403).json({ error: 'Administrator access denied.' });
      return;
    }
    req.adminEmail = decoded.email;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use(express.static(PUBLIC_DIR));

  app.post('/api/admin/upload', requireFirebaseAdmin, (req, res) => {
    const body = req.body as { dataUrl?: string };
    if (!body.dataUrl || typeof body.dataUrl !== 'string') {
      res.status(400).json({ error: 'Missing image payload.' });
      return;
    }
    try {
      const url = saveValidatedBase64Image(body.dataUrl, UPLOADS_DIR);
      res.json({ ok: true, url });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to process image.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UP 2027 Public Poll server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
