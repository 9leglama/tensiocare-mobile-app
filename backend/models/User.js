const mongoose = require('mongoose');

// Defines the MongoDB schema for registered patient accounts
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  // Stores the patient's physical profile from registration
  profile: {
    age: Number,
    weight: Number,
    height: Number,
    bmi: Number,
    sex: { type: String, enum: ['F', 'M', ''] },
  },
  group: { type: String, enum: ['A', 'B', 'C', 'D', 'E1', 'E2', 'E3'], required: true },
  registrationAnswers: { type: mongoose.Schema.Types.Mixed, default: {} },

  createdAt: { type: Date, default: Date.now },
});

// Exports the User Mongoose model
module.exports = mongoose.model('User', userSchema);