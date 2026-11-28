require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Update these paths to match your actual Mongoose model files
const User = require('./models/User');
const Log = require('./models/HealthLog');

const DEMO_EMAIL = 'demo@tensiocare.com';
const DEMO_PASSWORD = 'demo1234'; // 8 chars — passes your Login.tsx validation

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB:', mongoose.connection.name);

    // 1. Remove existing demo user & logs so the script is safely repeatable
    const existingUser = await User.findOne({ email: DEMO_EMAIL });
    if (existingUser) {
      await Log.deleteMany({ userId: existingUser._id });
      await User.deleteOne({ _id: existingUser._id });
    }

    // 2. Hash the password the same way your /auth/register route does
    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

    // 3. Create the demo user
    const user = await User.create({
      email: DEMO_EMAIL,
      passwordHash: hashedPassword,
      group: 'C',
      profile: {
        age: 52,
        bmi: 25.4,
        sex: 'M',
        weight: 80,
        height: 177,
      },
    });

    // 4. Create 7 realistic readings over the past 7 days
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const sampleReadings = [
      { daysAgo: 6, sys: 138, dia: 88, pouls: 76 },
      { daysAgo: 5, sys: 134, dia: 85, pouls: 74 },
      { daysAgo: 4, sys: 142, dia: 91, pouls: 80 },
      { daysAgo: 3, sys: 129, dia: 82, pouls: 71 },
      { daysAgo: 2, sys: 131, dia: 84, pouls: 73 },
      { daysAgo: 1, sys: 126, dia: 80, pouls: 70 },
      { daysAgo: 0, sys: 124, dia: 79, pouls: 69 },
    ];

    const logsToInsert = sampleReadings.map((r) => {
      const timestamp = new Date(now - r.daysAgo * dayMs);
      return {
        userId: user._id, // Match the foreign key name in your Log schema
        tension: {
          systolique: r.sys,
          dyastolique: r.dia,
          pouls: r.pouls,
          timestamp,
        },
        createdAt: timestamp,
      };
    });

    await Log.insertMany(logsToInsert);

    console.log('Demo account ready:');
    console.log(`Email:    ${DEMO_EMAIL}`);
    console.log(`Password: ${DEMO_PASSWORD}`);
    console.log(`Logs:     ${logsToInsert.length} readings inserted`);
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seed();