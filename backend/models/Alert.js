const mongoose = require('mongoose');

// Defines the MongoDB schema for doctor alerts triggered by high-risk readings
const alertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    healthLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HealthLog',
      required: true,
      index: true,
    },
    patientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    tension: {
      systolique: { type: Number, required: true },
      dyastolique: { type: Number, required: true },
      pouls: { type: Number, required: true },
    },
    activeSymptoms: [
      {
        _id: false,
        symptom: { type: String, required: true },
        severity: { type: Number, default: 0 },
      },
    ],
    triggers: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['unread', 'read', 'acknowledged', 'resolved'],
      default: 'unread',
      index: true,
    },
    readAt: { type: Date, default: null },
    acknowledgedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    doctorNote: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  {
    collection: 'alerts',
  }
);

// Indexes alerts for fast lookup by patient, status, and newest date
alertSchema.index({ userId: 1, createdAt: -1 });
alertSchema.index({ status: 1, createdAt: -1 });
alertSchema.index({ userId: 1, status: 1, createdAt: -1 });

// Exports the Alert Mongoose model
module.exports = mongoose.model('Alert', alertSchema);
