import 'dotenv/config';
import mongoose from 'mongoose';

import Alert from './models/Alert';
import HealthLog from './models/HealthLog';
import User from './models/User';
import { evaluateRisk } from './utils/riskEvaluation';

// Lists the eight tracked symptoms matching the mobile form
const SYMPTOMS_LIST = [
  'Maux de tête',
  'Vertiges',
  'Troubles de la vision',
  'Fatigue musculaire',
  'Picotements',
  'Difficulté à parler',
  'Confusion',
  "Perte d'équilibre",
];

// Builds a full symptom array with optional active severities
function buildSymptoms(active: Record<string, number> = {}) {
  return SYMPTOMS_LIST.map((symptom) => {
    const severity = active[symptom] ?? 0;
    return {
      symptom,
      hasSymptom: severity > 0,
      severity,
    };
  });
}

// Creates a Date offset by a given number of days in the past
function daysAgo(days: number, hour = 9, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

interface DemoReading {
  daysBack: number;
  hour: number;
  systolique: number;
  dyastolique: number;
  pouls: number;
  activeSymptoms?: Record<string, number>;
}

// Holds sample multi-day readings used to populate the demo account
const DEMO_READINGS: DemoReading[] = [
  { daysBack: 11, hour: 8, systolique: 118, dyastolique: 76, pouls: 68 },
  { daysBack: 10, hour: 9, systolique: 122, dyastolique: 78, pouls: 71 },
  { daysBack: 9, hour: 8, systolique: 126, dyastolique: 80, pouls: 72 },
  { daysBack: 8, hour: 19, systolique: 124, dyastolique: 79, pouls: 70 },
  { daysBack: 7, hour: 9, systolique: 130, dyastolique: 83, pouls: 74 },
  { daysBack: 6, hour: 8, systolique: 136, dyastolique: 86, pouls: 76 },
  {
    daysBack: 5,
    hour: 18,
    systolique: 142,
    dyastolique: 89,
    pouls: 80,
    activeSymptoms: { 'Maux de tête': 3 },
  },
  { daysBack: 4, hour: 9, systolique: 138, dyastolique: 87, pouls: 77 },
  {
    daysBack: 3,
    hour: 14,
    systolique: 164,
    dyastolique: 102,
    pouls: 88,
    activeSymptoms: { 'Maux de tête': 6, Vertiges: 4 },
  },
  { daysBack: 2, hour: 9, systolique: 146, dyastolique: 91, pouls: 79 },
  { daysBack: 1, hour: 9, systolique: 134, dyastolique: 84, pouls: 73 },
  { daysBack: 0, hour: 8, systolique: 124, dyastolique: 79, pouls: 70 },
];

// Resets the target demo user's logs and alerts and seeds fresh sample data
async function run() {
  const MONGO_URI = process.env.MONGO_URI;
  if (!MONGO_URI) {
    console.error('Missing MONGO_URI in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);

  const targetEmail = (process.argv[2] || '').trim().toLowerCase();
  if (!targetEmail) {
    const users = await User.find().select('email group').sort({ createdAt: 1 });
    console.log('Usage: npm run seed -- <demo-account-email>');
    console.log('\nExisting accounts in MongoDB:');
    for (const u of users) {
      console.log(`  - ${u.email} (group ${u.group})`);
    }
    await mongoose.disconnect();
    return;
  }

  const user = await User.findOne({ email: targetEmail });
  if (!user) {
    console.error(`No user found with email: ${targetEmail}`);
    const users = await User.find().select('email group').sort({ createdAt: 1 });
    console.log('Existing accounts:');
    for (const u of users) {
      console.log(`  - ${u.email} (group ${u.group})`);
    }
    await mongoose.disconnect();
    process.exit(1);
  }

  const deletedLogs = await HealthLog.deleteMany({ userId: user._id });
  const deletedAlerts = await Alert.deleteMany({ userId: user._id });
  console.log(
    `Cleared ${deletedLogs.deletedCount} logs and ${deletedAlerts.deletedCount} alerts for ${user.email} (user account kept intact).`
  );

  let createdAlerts = 0;

  for (const reading of DEMO_READINGS) {
    const recordedAt = daysAgo(reading.daysBack, reading.hour);
    const symptoms = buildSymptoms(reading.activeSymptoms);
    const risk = evaluateRisk(
      reading.systolique,
      reading.dyastolique,
      symptoms,
      user.group
    );

    const log = await HealthLog.create({
      userId: user._id,
      tension: {
        systolique: reading.systolique,
        dyastolique: reading.dyastolique,
        pouls: reading.pouls,
      },
      symptoms,
      riskLevel: risk.level,
      alertSent: false,
      recordedAt,
    });

    if (risk.isEmergency) {
      const alert = await Alert.create({
        userId: user._id,
        healthLogId: log._id,
        patientEmail: user.email,
        tension: {
          systolique: reading.systolique,
          dyastolique: reading.dyastolique,
          pouls: reading.pouls,
        },
        activeSymptoms: risk.activeSymptoms,
        triggers: risk.triggers,
        status: 'unread',
        createdAt: recordedAt,
      });

      log.alertSent = true;
      log.alertId = alert._id;
      await log.save();
      createdAlerts += 1;
    }
  }

  console.log(
    `Seeded ${DEMO_READINGS.length} readings and ${createdAlerts} alert(s) for ${user.email} (group ${user.group}).`
  );

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
