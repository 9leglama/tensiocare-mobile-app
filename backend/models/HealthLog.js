const mongoose = require('mongoose');

// Defines the MongoDB schema for patient blood pressure and symptom entries
const healthLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tension: {
    systolique: { type: Number, required: true },
    dyastolique: { type: Number, required: true },
    pouls: { type: Number, required: true },
  },
  symptoms: [mongoose.Schema.Types.Mixed],
  riskLevel: {
    type: String,
    enum: ['normal', 'modere', 'eleve', 'urgence'],
    default: null,
  },
  alertSent: { type: Boolean, default: false },
  alertId: { type: mongoose.Schema.Types.ObjectId, ref: 'Alert', default: null },
  recordedAt: { type: Date, default: Date.now },
});

// Indexes logs by patient and newest timestamp first
healthLogSchema.index({ userId: 1, recordedAt: -1 });

// Exports the HealthLog Mongoose model
module.exports = mongoose.model('HealthLog', healthLogSchema);