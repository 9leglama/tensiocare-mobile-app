import bcrypt from 'bcryptjs';
import cors from 'cors';
import 'dotenv/config';
import express, { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import auth, { AuthRequest } from './middleware/auth';
import doctorAuth from './middleware/doctorAuth';
import Alert from './models/Alert';
import HealthLog from './models/HealthLog';
import Message from './models/Message';
import User from './models/User';
import { evaluateRisk } from './utils/riskEvaluation';

// Initializes the Express server with CORS and JSON parsing
const app = express();
app.use(cors());
app.use(express.json());

// Loads required environment variables for database, auth, and port
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT || 5000;

if (!MONGO_URI || !JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET in .env');
  process.exit(1);
}

// Connects Mongoose to MongoDB Atlas
mongoose
  .connect(MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB error:', err));

// Reports server and database connection status for health checks
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Registers a new patient account and saves onboarding questionnaire results
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, profile, group, registrationAnswers } = req.body;
    
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Format de courriel invalide.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Ce courriel est déjà utilisé.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Drops the account form (email and plain-text password) before storing the questionnaire answers
    const { compte: _compte, ...medicalAnswers } = registrationAnswers || {};

    const user = await User.create({
      email,
      passwordHash,
      profile,
      group,
      registrationAnswers: medicalAnswers,
    });

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        group: user.group,
        profile: user.profile,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Authenticates a patient and returns their JWT token, profile, and history
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Courriel ou mot de passe incorrect.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Courriel ou mot de passe incorrect.' });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    const history = await HealthLog.find({ userId: user._id }).sort({ recordedAt: -1 });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        group: user.group,
        profile: user.profile,
      },
      history,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Saves a new blood pressure reading and creates a MongoDB doctor alert when high-risk
app.post('/api/logs', auth, async (req: AuthRequest, res: Response) => {
  try {
    const { tension, symptoms } = req.body;
    if (!tension) {
      return res.status(400).json({ error: 'Données de tension manquantes.' });
    }

    const systolique = Number(tension.systolique);
    const dyastolique = Number(tension.dyastolique ?? tension.diastolique);
    const pouls = Number(tension.pouls);

    if (!Number.isFinite(systolique) || !Number.isFinite(dyastolique) || !Number.isFinite(pouls)) {
      return res.status(400).json({ error: 'Valeurs de tension invalides.' });
    }

    const user = await User.findById(req.userId).select('email group');
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }

    const normalizedSymptoms = Array.isArray(symptoms) ? symptoms : [];
    const risk = evaluateRisk(systolique, dyastolique, normalizedSymptoms, user.group);

    const log = await HealthLog.create({
      userId: req.userId,
      tension: {
        systolique,
        dyastolique,
        pouls,
      },
      symptoms: normalizedSymptoms,
      riskLevel: risk.level,
      alertSent: false,
    });

    let alert = null;
    if (risk.isEmergency) {
      alert = await Alert.create({
        userId: user._id,
        healthLogId: log._id,
        patientEmail: user.email,
        tension: {
          systolique,
          dyastolique,
          pouls,
        },
        activeSymptoms: risk.activeSymptoms,
        triggers: risk.triggers,
        status: 'unread',
      });

      log.alertSent = true;
      log.alertId = alert._id;
      await log.save();
    }

    res.status(201).json({
      ...log.toObject(),
      risk,
      alert,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Returns all historical readings for the logged-in patient
app.get('/api/logs', auth, async (req: AuthRequest, res: Response) => {
  try {
    const logs = await HealthLog.find({ userId: req.userId }).sort({ recordedAt: -1 });
    res.json(logs);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Returns all doctor alerts triggered by the logged-in patient
app.get('/api/alerts/mine', auth, async (req: AuthRequest, res: Response) => {
  try {
    const alerts = await Alert.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(alerts);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Returns the logged-in patient's conversation with the doctor, oldest message first
app.get('/api/messages/mine', auth, async (req: AuthRequest, res: Response) => {
  try {
    const messages = await Message.find({ userId: req.userId }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Returns how many doctor messages the logged-in patient has not read yet
app.get('/api/messages/mine/unread-count', auth, async (req: AuthRequest, res: Response) => {
  try {
    const count = await Message.countDocuments({
      userId: req.userId,
      sender: 'doctor',
      readAt: null,
    });
    res.json({ count });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Saves a new message from the logged-in patient to the doctor
app.post('/api/messages/mine', auth, async (req: AuthRequest, res: Response) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      return res.status(400).json({ error: 'Le message est vide.' });
    }
    if (text.length > 1000) {
      return res.status(400).json({ error: 'Message trop long (1000 caractères maximum).' });
    }

    const user = await User.findById(req.userId).select('_id');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const created = await Message.create({
      userId: user._id,
      sender: 'patient',
      text,
    });

    res.status(201).json(created);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Marks the doctor's messages as read by the logged-in patient
app.patch('/api/messages/mine/read', auth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await Message.updateMany(
      { userId: req.userId, sender: 'doctor', readAt: null },
      { $set: { readAt: new Date() } }
    );
    res.json({ updated: result.modifiedCount });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Lists patient alerts for the doctor portal with optional patient and status filters
app.get('/api/doctor/alerts', doctorAuth, async (req: Request, res: Response) => {
  try {
    const filter: Record<string, unknown> = {};

    const rawUserIds = typeof req.query.userIds === 'string' ? req.query.userIds : '';
    const rawUserId = typeof req.query.userId === 'string' ? req.query.userId : '';

    if (rawUserIds.trim()) {
      const ids = rawUserIds
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      const invalidId = ids.find((id) => !mongoose.Types.ObjectId.isValid(id));
      if (invalidId) {
        return res.status(400).json({ error: `Invalid userId in userIds: ${invalidId}` });
      }
      filter.userId = { $in: ids };
    } else if (rawUserId.trim()) {
      if (!mongoose.Types.ObjectId.isValid(rawUserId.trim())) {
        return res.status(400).json({ error: 'Invalid userId' });
      }
      filter.userId = rawUserId.trim();
    }

    const rawStatus = typeof req.query.status === 'string' ? req.query.status : '';
    if (rawStatus.trim()) {
      const allowedStatuses = ['unread', 'read', 'acknowledged', 'resolved'];
      const statuses = rawStatus
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const invalidStatus = statuses.find((s) => !allowedStatuses.includes(s));
      if (invalidStatus) {
        return res.status(400).json({ error: `Invalid status: ${invalidStatus}` });
      }
      filter.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
    }

    const parsedLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;

    const alerts = await Alert.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('userId', 'email group profile');

    res.json(alerts);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Updates an alert's review status and optional doctor note
app.patch('/api/doctor/alerts/:id', doctorAuth, async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid alert ID' });
    }

    const { status, doctorNote } = req.body;
    const update: Record<string, unknown> = {};

    if (status !== undefined) {
      const allowedStatuses = ['unread', 'read', 'acknowledged', 'resolved'];
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: `Invalid status: ${status}` });
      }
      update.status = status;
      const now = new Date();
      if (status === 'read') update.readAt = now;
      if (status === 'acknowledged') {
        update.acknowledgedAt = now;
      }
      if (status === 'resolved') {
        update.resolvedAt = now;
      }
    }

    if (typeof doctorNote === 'string') {
      update.doctorNote = doctorNote.trim();
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const alert = await Alert.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json(alert);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Returns the logged-in patient's email, group, and profile
app.get('/api/auth/me', auth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('email group profile');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    res.status(500).json({ error: message });
  }
});

// Starts the HTTP server on the configured port
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});