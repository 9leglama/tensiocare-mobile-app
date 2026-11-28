const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  
  // Registration Info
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

module.exports = mongoose.model('User', userSchema);