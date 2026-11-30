# TensioCare

TensioCare is a cross-platform mobile and web application built with Expo, React Native, Express, and MongoDB. It enables patients to track blood pressure and symptoms while notifying doctors through a shared MongoDB database when high-risk readings occur.

## Features

- Personalized onboarding and risk classification: Multi-step health questionnaire that assigns patients to a clinical follow-up group (`A`, `B`, `C`, `D`, `E1`, `E2`, or `E3`) based on age, BMI, medical history, and obstetric factors.
- Blood pressure and symptom logging: Records systolic, diastolic, and pulse measurements alongside 8 tracked symptoms (Maux de tête, Vertiges, Troubles de la vision, Fatigue musculaire, Picotements, Difficulté à parler, Confusion, Perte d'équilibre).
- Automated risk evaluation and doctor alerts: Evaluates each reading against standard and obstetric thresholds (`E1`–`E3`) plus severe stroke-warning symptoms. High-risk readings (`eleve` and `urgence`) automatically create an alert document in MongoDB's `alerts` collection.
- Doctor portal synchronization: Displays live MongoDB alert status (`unread`, `read`, `acknowledged`, `resolved`) and any `doctorNote` on the patient's home screen `RiskCard`, plus direct messaging between the patient and their doctor via the `messages` collection.
- Trend chart and paginated history: Plots systolic and diastolic blood pressure over time (`react-native-chart-kit`) and lists past measurements with active symptoms and alert indicators.
- Authentication and themes: JWT-based authentication stored via `expo-secure-store` (native) or `localStorage` (web), with light and dark theme support.

## Tech Stack

| Layer | Technologies |
|---|---|
| Mobile / Web App | Expo SDK 55, React Native 0.83, React 19, Expo Router, TypeScript, `react-native-chart-kit`, `expo-secure-store` |
| Backend API | Node.js, Express 5, TypeScript (`tsx`), Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, CORS |
| Database | MongoDB Atlas (`users`, `healthlogs`, `alerts` collections) |
| Hosting | Render (backend API), EAS Build (Android `.apk`) |

## Project Structure

```text
tensiocare/
├── src/
│   ├── app/
│   │   ├── +html.tsx            # Root HTML and PWA metadata for static web export
│   │   ├── _layout.tsx          # Root Stack navigator and ThemeProvider
│   │   ├── index.tsx            # Auth gate (redirects to /home or /login)
│   │   ├── login.tsx            # Patient login screen
│   │   ├── registration.tsx     # Onboarding questionnaire and group classification
│   │   ├── home.tsx             # Main dashboard (RiskCard, Graphique, messages, navigation)
│   │   ├── messages.tsx         # Patient-doctor messaging screen
│   │   ├── form.tsx             # Blood pressure and 8-symptom entry form
│   │   ├── history.tsx          # Paginated reading history with alert highlights
│   │   └── settings.tsx         # Account info, risk group, theme toggle, logout
│   ├── components/
│   │   ├── riskCard.tsx         # Latest risk level and live MongoDB doctor alert status
│   │   ├── graphique.tsx        # Systolic/diastolic trend line chart
│   │   └── symptomForm.tsx      # Individual symptom Yes/No and severity input
│   ├── styles/
│   │   ├── ThemeContext.tsx     # Light/dark theme provider and hook
│   │   └── global.ts            # Shared color palettes and StyleSheet factory
│   └── utils/
│       ├── api.ts               # Backend API_URL and JWT token storage helpers
│       └── riskEvaluation.ts    # Client-side risk evaluation for UI display
└── backend/
    ├── server.ts                # Express API server and MongoDB alert trigger logic
    ├── seedDemo.ts              # Resets and seeds sample readings/alerts for a demo user
    ├── middleware/
    │   ├── auth.ts              # Patient JWT authentication middleware
    │   └── doctorAuth.ts        # Doctor API key (`x-api-key`) middleware
    ├── models/
    │   ├── User.js              # Mongoose User model (`users`)
    │   ├── HealthLog.js         # Mongoose HealthLog model (`healthlogs`)
    │   ├── Alert.js             # Mongoose Alert model (`alerts`)
    │   └── Message.js           # Mongoose Message model (`messages`)
    └── utils/
        └── riskEvaluation.ts    # Server-side risk evaluation and alert triggers
```

## Getting Started

### Prerequisites

- Node.js (v18 or newer)
- A MongoDB Atlas cluster

### 1. Configure Backend Environment

Create `backend/.env` (excluded from version control):

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/
JWT_SECRET=<your-strong-random-secret>
DOCTOR_API_KEY=<your-doctor-api-key>
PORT=5000
```

### 2. Run the Backend

```powershell
cd backend
npm install
npm run dev
```

Verify the server is running at `http://localhost:5000/api/health`.

### 3. Run the Expo App

From the repository root:

```powershell
npm install
npx expo start
```

Use `npx expo start --web` to preview in a browser. Update `API_URL` in `src/utils/api.ts` when switching between localhost and the hosted Render URL.

### 4. Seed Demo Data (Optional)

To clear and re-seed 12 days of sample readings and alerts for an existing demo account without deleting the user account:

```powershell
cd backend
npm run seed -- <demo-account-email>
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns server and MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Registers a patient and saves onboarding profile and group |
| `POST` | `/api/auth/login` | Public | Authenticates a patient and returns JWT, profile, and history |
| `GET` | `/api/auth/me` | Patient JWT | Returns logged-in patient's email, group, and profile |
| `POST` | `/api/logs` | Patient JWT | Saves a reading and creates a MongoDB alert when high-risk |
| `GET` | `/api/logs` | Patient JWT | Fetches historical readings for the logged-in patient |
| `GET` | `/api/alerts/mine` | Patient JWT | Fetches alerts and doctor review statuses for the patient |
| `GET` | `/api/messages/mine` | Patient JWT | Fetches the patient-doctor conversation (oldest first) |
| `GET` | `/api/messages/mine/unread-count` | Patient JWT | Returns unread doctor message count (`{ count }`) |
| `POST` | `/api/messages/mine` | Patient JWT | Sends a new patient message (`{ text }`, max 1000 chars) |
| `PATCH` | `/api/messages/mine/read` | Patient JWT | Marks unread doctor messages as read |
| `GET` | `/api/doctor/alerts` | `x-api-key` | Lists alerts (filters: `userId`, `userIds`, `status`, `limit`) |
| `PATCH` | `/api/doctor/alerts/:id` | `x-api-key` | Updates alert `status` (`read`, `acknowledged`, `resolved`) and `doctorNote` |

## MongoDB Collections (Doctor Portal Integration)

The doctor web portal communicates with the mobile app through the shared MongoDB database (`test` by default unless specified in `MONGO_URI`):

- `users`: Patient accounts (`email` stored lowercase and unique-indexed, `group`, `profile`, `registrationAnswers`, `createdAt`). Exclude `passwordHash` when querying.
- `healthlogs`: Readings linked via `userId` (`tension: { systolique, dyastolique, pouls }`, `symptoms`, `riskLevel`, `alertSent`, `alertId`, `recordedAt`).
- `alerts`: High-risk notifications linked via `userId` and `healthLogId` (`patientEmail`, `tension`, `activeSymptoms`, `triggers`, `status`, `readAt`, `acknowledgedAt`, `resolvedAt`, `doctorNote`, `createdAt`). Updating `status` or `doctorNote` reflects automatically in the patient's mobile app.
- `messages`: Patient-doctor chat messages linked via `userId` (`sender: 'patient' | 'doctor'`, `text`, `doctorId`, `doctorName`, `readAt`, `createdAt`), indexed chronologically per patient.

## Deployment

- Backend (Render): Deploy as a Node Web Service with Root Directory `backend`, Build Command `npm install`, Start Command `npm start`, and `MONGO_URI`, `JWT_SECRET`, and `DOCTOR_API_KEY` configured under Environment Variables. Allow Render connections in MongoDB Atlas Network Access (`0.0.0.0/0`).
- Android APK (EAS Build): Set `API_URL` in `src/utils/api.ts` (or `EXPO_PUBLIC_API_URL`) to your Render URL (`https://<service>.onrender.com/api`) and run `npx eas-cli@latest build --platform android --profile preview`.
- Static Web Export (PWA): Run `EXPO_PUBLIC_API_URL=/api WEB_BASE_URL=/patient npx expo export --platform web` to generate the static web build hosted under a sub-folder (for example `/patient` on the doctor portal server).

## Verification

```powershell
npx tsc --noEmit
npx expo lint
```

## Credits

Symptom icons created by [Magnific on Flaticon](https://www.flaticon.com/authors/magnific).
