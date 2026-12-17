import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

const ADMIN_EMAIL = 'rizhalriady@gmail.com';

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Silakan login dengan Google terlebih dahulu.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Token kosong.' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Sesi login tidak valid atau kedaluwarsa.' });
    return;
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    const email = (req.user?.email || '').trim().toLowerCase();
    if (email !== ADMIN_EMAIL || req.user?.email_verified === false) {
      res.status(403).json({
        error: `Akses ditolak: hanya akun Admin (${ADMIN_EMAIL}) yang dapat mengubah foto referensi.`,
      });
      return;
    }
    next();
  });
};
