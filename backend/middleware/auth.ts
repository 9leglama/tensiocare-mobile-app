import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

// Extends Express Request with the authenticated patient's ID
export interface AuthRequest extends Request {
  userId?: string;
}

// Verifies the Bearer JWT token and attaches userId to the request
export default function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid token' });
  }

  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Token expired or invalid' });
  }
}