export type RiskLevel = 'normal' | 'modere' | 'eleve' | 'urgence';

export interface SymptomInput {
  symptom: string;
  hasSymptom: boolean | null;
  severity: number;
}

export interface ActiveSymptom {
  symptom: string;
  severity: number;
}

export interface RiskEvaluationResult {
  level: RiskLevel;
  title: string;
  message: string;
  color: string;
  isEmergency: boolean;
  triggers: string[];
  activeSymptoms: ActiveSymptom[];
}

// Lists stroke-warning symptoms that trigger an emergency alert when severe
const SYMPTOMES_AVC = [
  'Difficulté à parler',
  'Confusion',
  'Troubles de la vision',
  "Perte d'équilibre",
];

// Evaluates blood pressure, symptoms, and patient group to determine risk level and alert triggers
export function evaluateRisk(
  systolique: number,
  diastolique: number,
  symptoms: SymptomInput[] = [],
  group?: string
): RiskEvaluationResult {
  const isObstetric = group ? ['E1', 'E2', 'E3'].includes(group.toUpperCase()) : false;

  const safeSymptoms = Array.isArray(symptoms) ? symptoms : [];
  const symptomesActifs = safeSymptoms.filter((s) => s?.hasSymptom === true);
  const activeSymptoms: ActiveSymptom[] = symptomesActifs.map((s) => ({
    symptom: String(s.symptom ?? ''),
    severity: Number(s.severity) || 0,
  }));

  const avcSeveres = symptomesActifs.filter(
    (s) => SYMPTOMES_AVC.includes(s.symptom) && Number(s.severity) >= 5
  );
  const symptomeAvcSevere = avcSeveres.length > 0;

  // 1. Urgence
  const seuilUrgenceSys = isObstetric ? 160 : 180;
  const seuilUrgenceDia = isObstetric ? 110 : 120;

  if (systolique >= seuilUrgenceSys || diastolique >= seuilUrgenceDia || symptomeAvcSevere) {
    const triggers: string[] = [];
    if (systolique >= seuilUrgenceSys) {
      triggers.push(`Systolique critique (${systolique} mmHg ≥ ${seuilUrgenceSys})`);
    }
    if (diastolique >= seuilUrgenceDia) {
      triggers.push(`Diastolique critique (${diastolique} mmHg ≥ ${seuilUrgenceDia})`);
    }
    for (const s of avcSeveres) {
      triggers.push(`Symptôme AVC sévère : ${s.symptom} (${s.severity}/10)`);
    }

    return {
      level: 'urgence',
      title: 'Alerte au docteur envoyé',
      message: 'Votre tension est très élevée. Surveillez vos symptômes et cherchez de l\'aide si nécessaire.',
      color: '#E85D56',
      isEmergency: true,
      triggers,
      activeSymptoms,
    };
  }

  // 2. Risque élevé
  const seuilEleveSys = 140;
  const seuilEleveDia = 90;
  const pressionPulsee = systolique - diastolique;
  const pressionPulseeElevee = pressionPulsee > 60;
  const pressionPulseeBasse = pressionPulsee < 20;

  if (
    systolique >= seuilEleveSys ||
    diastolique >= seuilEleveDia ||
    pressionPulseeElevee ||
    pressionPulseeBasse
  ) {
    const triggers: string[] = [];
    if (systolique >= seuilEleveSys) {
      triggers.push(`Systolique élevée (${systolique} mmHg ≥ ${seuilEleveSys})`);
    }
    if (diastolique >= seuilEleveDia) {
      triggers.push(`Diastolique élevée (${diastolique} mmHg ≥ ${seuilEleveDia})`);
    }
    if (pressionPulseeElevee) {
      triggers.push(`Pression pulsée élevée (${pressionPulsee} mmHg > 60)`);
    }
    if (pressionPulseeBasse) {
      triggers.push(`Pression pulsée basse (${pressionPulsee} mmHg < 20)`);
    }

    return {
      level: 'eleve',
      title: 'Tension élevée',
      message: 'Votre tension est élevée. Surveillez vos symptômes et reposez-vous',
      color: '#E07A2F',
      isEmergency: true,
      triggers,
      activeSymptoms,
    };
  }

  // 3. Modéré
  if (systolique >= 135 || diastolique >= 85) {
    return {
      level: 'modere',
      title: 'Surveillance de symptômes recommandée',
      message:
        'Votre tension est légèrement supérieure à la cible. Continuez le suivi régulier.',
      color: '#D4A017',
      isEmergency: false,
      triggers: [],
      activeSymptoms,
    };
  }

  // 4. Normal
  return {
    level: 'normal',
    title: 'Tension normale',
    message: 'Vos valeurs récentes se situent dans la zone cible. Poursuivez votre suivi.',
    color: '#20C3AF',
    isEmergency: false,
    triggers: [],
    activeSymptoms,
  };
}
