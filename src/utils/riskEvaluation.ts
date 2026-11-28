export type RiskLevel = 'normal' | 'modere' | 'eleve' | 'urgence';

export interface RiskResult {
  level: RiskLevel;
  title: string;
  message: string;
  color: string;
  isEmergency: boolean;
}

interface SymptomInput {
  symptom: string;
  hasSymptom: boolean | null;
  severity: number;
}

// Lists stroke-warning symptoms that trigger an emergency status when severe
const SYMPTOMES_AVC = [
  'Difficulté à parler',
  'Confusion',
  'Troubles de la vision',
  "Perte d'équilibre",
];

// Evaluates blood pressure, symptoms, and patient group to return the card risk status
export function evaluateRisk(
  systolique: number,
  diastolique: number,
  symptoms: SymptomInput[] = [],
  group?: string
): RiskResult {
  const isObstetric = group ? ['E1', 'E2', 'E3'].includes(group.toUpperCase()) : false;

  const symptomesActifs = symptoms.filter((s) => s.hasSymptom === true);
  const symptomeAvcSevere = symptomesActifs.some(
    (s) => SYMPTOMES_AVC.includes(s.symptom) && s.severity >= 5
  );

  // 1. Urgence (911)
  const seuilUrgenceSys = isObstetric ? 160 : 180;
  const seuilUrgenceDia = isObstetric ? 110 : 120;

  if (systolique >= seuilUrgenceSys || diastolique >= seuilUrgenceDia || symptomeAvcSevere) {
    return {
      level: 'urgence',
      title: 'Alerte au docteur envoyé',
      message:
        "Votre tension est très élevée. Surveillez vos symptômes et cherchez de l'aide si nécessaire.",
      color: '#E85D56',
      isEmergency: true,
    };
  }

  // 2. Risque élevé
  const seuilEleveSys = 140;
  const seuilEleveDia = 90;
  const pressionPulsee = systolique - diastolique;
  const pressionPulseeAnormale = pressionPulsee > 60 || pressionPulsee < 20;

  if (
    systolique >= seuilEleveSys ||
    diastolique >= seuilEleveDia ||
    pressionPulseeAnormale
  ) {
    return {
      level: 'eleve',
      title: 'Tension élevée',
      message: 'Votre tension est élevée. Surveillez vos symptômes et reposez-vous',
      color: '#E07A2F',
      isEmergency: true,
    };
  }

  if (systolique >= 135 || diastolique >= 85) {
    return {
      level: 'modere',
      title: 'Surveillance de symptômes recommandée',
      message:
        'Votre tension est légèrement supérieure à la cible. Continuez le suivi régulier.',
      color: '#D4A017',
      isEmergency: false,
    };
  }

  // 4. Normal
  return {
    level: 'normal',
    title: 'Tension normale',
    message: 'Vos valeurs récentes se situent dans la zone cible. Poursuivez votre suivi.',
    color: '#20C3AF',
    isEmergency: false,
  };
}