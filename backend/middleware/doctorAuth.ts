import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

/**
 * Protects doctor-facing API routes with a shared API key (`DOCTOR_API_KEY` in backend/.env).
 * Pass it via the `x-api-key` header from the doctor website backend.
 */
export default function doctorAuth(req: Request, res: Response, next: NextFunction) {
  const configuredKey = process.env.DOCTOR_API_KEY;
  if (!configuredKey) {
    return res
      .status(503)
      .json({ error: 'Doctor API access is not configured (missing DOCTOR_API_KEY)' });
  }

  const headerValue = req.headers['x-api-key'];
  const providedKey = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!providedKey) {
    return res.status(401).json({ error: 'Invalid or missing doctor API key' });
  }

  const expectedBuf = Buffer.from(configuredKey, 'utf8');
  const providedBuf = Buffer.from(providedKey, 'utf8');
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return res.status(401).json({ error: 'Invalid or missing doctor API key' });
  }

  next();
}
