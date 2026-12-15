import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  GoogleAuthError,
  mintVoteProofId,
  verifyAuthCredential,
} from './src/server/googleAuth.ts';
import { validateVoteSubmissionInput } from './src/shared/pollMath.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

function getGoogleClientId(): string {
  return (
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.VITE_GOOGLE_CLIENT_ID?.trim() ||
    firebaseConfig.oAuthClientId?.trim() ||
    ''
  );
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use(express.static(PUBLIC_DIR));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'janmat-up-2027' });
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    const googleClientId = getGoogleClientId();
    res.json({
      googleClientId,
      configured: Boolean(googleClientId && firebaseConfig.authDomain),
    });
  });

  app.post('/api/auth/google', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;

    try {
      const identity = await verifyAuthCredential({
        credential: body.credential,
        firebaseIdToken: body.firebaseIdToken,
        googleClientId: getGoogleClientId(),
        firebaseProjectId: firebaseConfig.projectId || '',
      });
      res.json({
        ok: true,
        googleSub: identity.googleSub,
        email: identity.email,
        name: identity.name,
        picture: identity.picture,
      });
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        res.status(err.status).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      res.status(500).json({
        ok: false,
        code: 'GOOGLE_AUTH_FAILED',
        error: 'Unable to verify Google account right now.',
      });
    }
  });

  app.post('/api/vote', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;

    const validation = validateVoteSubmissionInput({
      candidateId: body.candidateId,
      age: body.age,
      districtSlug: body.districtSlug,
    });

    if (!validation.ok) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_VOTE_PAYLOAD',
        error: validation.error,
      });
      return;
    }

    try {
      const identity = await verifyAuthCredential({
        credential: body.credential,
        firebaseIdToken: body.firebaseIdToken,
        googleClientId: getGoogleClientId(),
        firebaseProjectId: firebaseConfig.projectId || '',
      });
      const voteProofId = mintVoteProofId({
        googleSub: identity.googleSub,
        candidateId: validation.candidateId,
        districtSlug: validation.districtSlug,
      });

      res.json({
        ok: true,
        voteProofId,
        googleSub: identity.googleSub,
        candidateId: validation.candidateId,
        age: validation.age,
        districtSlug: validation.districtSlug,
        region: validation.region,
      });
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        res.status(err.status).json({
          ok: false,
          code: err.code,
          error: err.message,
        });
        return;
      }
      res.status(500).json({
        ok: false,
        code: 'VOTE_VALIDATION_FAILED',
        error: 'Unable to authorize vote submission.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Janmat UP 2027 Poll server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
