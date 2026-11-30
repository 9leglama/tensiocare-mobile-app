const mongoose = require('mongoose');

// Defines the MongoDB schema for chat messages exchanged between a patient and the doctor portal
const messageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sender: {
      type: String,
      enum: ['patient', 'doctor'],
      required: true,
    },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    // Filled by the doctor portal when a doctor writes to the patient
    doctorId: { type: String, default: '' },
    doctorName: { type: String, default: '' },
    // Set when the other side opens the conversation
    readAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  {
    collection: 'messages',
  }
);

// Indexes each patient's conversation in chronological order
messageSchema.index({ userId: 1, createdAt: 1 });

// Exports the Message Mongoose model
module.exports = mongoose.model('Message', messageSchema);
