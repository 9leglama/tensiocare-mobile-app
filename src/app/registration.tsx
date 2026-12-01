import { useTheme } from '@/styles/ThemeContext';
import { API_URL, saveToken } from '@/utils/api';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

// 0) Types TypeScript
type Tone = 'red' | 'coral' | 'green';
type GroupId = 'A' | 'B' | 'C' | 'D' | 'E1' | 'E2' | 'E3';

interface ContextData {
  age: number;
  bmi: number;
  sex: 'F' | 'M' | '';
}

type GoTarget = string | ((ctx: ContextData) => string);

interface Effect {
  pts?: number;
  flags?: string[];
  go?: GoTarget;
}

interface ChoiceOption extends Effect {
  label: string;
}

interface FormField {
  key: string;
  label: string;
  unit?: string;
  min?: number;
  max?: number;
  type?: 'text' | 'number' | 'email' | 'password';
}

interface YesNoPage {
  id: string;
  type: 'yesno';
  text: string;
  yes?: Effect;
  no?: Effect;
  go?: GoTarget;
}

interface ChoicePage {
  id: string;
  type: 'choice';
  text: string;
  options: ChoiceOption[];
  go?: GoTarget;
}

interface FormPageData {
  id: string;
  type: 'form';
  text: string;
  fields: FormField[];
  go?: GoTarget;
  extra?: (vals: Record<string, string>) => string;
}

type Page = YesNoPage | ChoicePage | FormPageData;

type Answer =
  | { choice: 'yes' | 'no' }
  | { choice: number }
  | { values: Record<string, string> };

type Answers = Record<string, Answer>;

interface GroupConfig {
  title: string;
  tone: Tone;
  obstetric?: boolean;
  yellow: [number, number];
  red: [number, number];
  urg: [number, number];
  lines: string[];
}

interface TerminalConfig {
  tone: Tone;
  title: string;
  lines: string[];
}

// Renders a primary or outline action button matching the global theme
function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  compact = false,
  flex = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  compact?: boolean;
  flex?: boolean;
}) {
  const { globalStyles } = useTheme();
  const isPrimary = variant === 'primary';
  return (
    <TouchableOpacity
      style={[
        isPrimary ? globalStyles.button : globalStyles.buttonOutline,
        compact && globalStyles.buttonCompact,
        flex && { flex: 1 },
        disabled && globalStyles.buttonDisabled,
      ]}
      activeOpacity={0.75}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={isPrimary ? globalStyles.buttonText : globalStyles.buttonOutlineText}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// Defines helper constructors for yes/no, multiple-choice, and form questionnaire pages
const yn = (id: string, text: string, o: Omit<YesNoPage, 'id' | 'type' | 'text'> = {}): YesNoPage => ({
  id,
  type: 'yesno',
  text,
  ...o,
});

const ch = (
  id: string,
  text: string,
  options: ChoiceOption[],
  o: Omit<ChoicePage, 'id' | 'type' | 'text' | 'options'> = {}
): ChoicePage => ({
  id,
  type: 'choice',
  text,
  options,
  ...o,
});

const fm = (
  id: string,
  text: string,
  fields: FormField[],
  o: Omit<FormPageData, 'id' | 'type' | 'text' | 'fields'> = {}
): FormPageData => ({
  id,
  type: 'form',
  text,
  fields,
  ...o,
});

const PAGES: Page[] = [
  // phase 0
  yn('consent', "Acceptez-vous que l'application utilise vos données de santé pour personnaliser votre suivi ?", {
    no: { go: 'R_NOCONSENT' },
  }),
  fm('compte', 'Créer votre compte', [
    { key: 'email', label: 'Courriel', type: 'email' },
    { key: 'password', label: 'Mot de passe', type: 'password' },
  ]),
  fm(
    'profil',
    'Votre profil',
    [
      { key: 'age', label: 'Âge', unit: 'ans', min: 1, max: 120 },
      { key: 'weight', label: 'Poids', unit: 'kg', min: 20, max: 300 },
      { key: 'height', label: 'Taille', unit: 'cm', min: 80, max: 250 },
    ],
    {
      go: (c) => (c.age < 18 ? 'R_F' : 'sexe'),
      extra: (v) => {
        const w = num(v.weight);
        const h = cm(v.height);
        const bmi = w && h ? w / ((h / 100) * (h / 100)) : 0;
        return bmi ? `IMC calculé : ${bmi.toFixed(1)}` : '';
      },
    }
  ),

  // phase 2 : âge et sexe
  ch('sexe', 'Quel est votre sexe à la naissance ?', [{ label: 'Femme' }, { label: 'Homme' }], {
    go: (c) => (c.sex === 'F' && c.age <= 55 ? 'g1' : 'h1'),
  }),

  // phase 3 : grossesse et post-partum
  yn('g1', 'Êtes-vous enceinte ?', { yes: { go: 'gu' }, no: { go: 'g9' } }),
  yn('gu', 'Dernière tension ≥ 160/110, ou mal de tête, troubles de la vue, douleur au haut du ventre ?', {
    yes: { go: 'R_URGENCE_OB' },
    no: { go: 'g2' },
  }),
  yn('g2', "Aviez-vous de l'hypertension avant la grossesse ou avant 20 semaines ?", { yes: { go: 'R_E2' } }),
  yn('g5', 'Avez-vous un diabète (type 1, type 2 ou gestationnel) ?', { yes: { go: 'R_E2' } }),
  yn('g7', 'Avez-vous 40 ans ou plus, ou un IMC de 30 ou plus ?', { yes: { go: 'R_E2' }, no: { go: 'g11' } }),
  ch('g11', 'Combien de semaines de grossesse ?', [{ label: 'Moins de 20 semaines' }, { label: '20 semaines ou plus' }], {
    go: 'R_E1',
  }),
  yn('g9', "Avez-vous accouché il y a moins de 12 semaines ?", { yes: { go: 'R_E3' }, no: { go: 'h1' } }),

  // phase 4 : hypertension connue
  yn('h1', 'Un médecin a-t-il déjà diagnostiqué une hypertension (haute pression) ?', {
    yes: { go: 'h3' },
    no: { go: 'h8' },
  }),
  yn('h3', 'Prenez-vous des médicaments pour la tension ?', {
    yes: { go: 'h4' },
    no: { pts: 2, go: 'h8' },
  }),
  ch(
    'h4',
    'Combien de médicaments différents prenez-vous pour la tension ?',
    [
      { label: '1 médicament' },
      { label: '2 médicaments', pts: 1 },
      { label: '3 médicaments ou plus', pts: 2, flags: ['resistante'] },
    ],
    { go: 'h8' }
  ),
  ch(
    'h8',
    'Quelle est votre dernière valeur de tension connue ?',
    [
      { label: 'Moins de 120/80' },
      { label: '120-129 / moins de 80', pts: 1 },
      { label: '130-139 / 80-89', pts: 2 },
      { label: '140-159 / 90-99', pts: 3 },
      { label: '160-179 / 100-109', pts: 4, flags: ['bp160'] },
      { label: '180/110 ou plus', pts: 5, flags: ['bp160'] },
      { label: 'Jamais mesurée' },
    ],
    { go: 'v1' }
  ),

  // phase 5 : cardiovasculaire
  yn('v1', 'Avez-vous déjà eu un AVC ou un mini-AVC (AIT) ?', { yes: { go: 'v1b' }, no: { go: 'v2' } }),
  yn('v1b', 'Était-ce dans les 12 derniers mois ?', {
    yes: { pts: 6, flags: ['CV'] },
    no: { pts: 4, flags: ['CV'] },
  }),
  yn('v2', 'Avez-vous déjà eu un infarctus (crise cardiaque) ?', { yes: { pts: 4, flags: ['CV'] } }),
  yn('v4', 'Avez-vous une insuffisance cardiaque diagnostiquée ?', {
    yes: { pts: 4, flags: ['CV'] },
  }),

  // phase 6 : diabète et rénal
  yn('d1', 'Un diabète a-t-il été diagnostiqué ?', { yes: { go: 'd2' }, no: { go: 'd5' } }),
  ch('d2', 'Quel type de diabète ?', [
    { label: 'Type 1', pts: 3, flags: ['DIAB'] },
    { label: 'Type 2', pts: 3, flags: ['DIAB'] },
    { label: 'Diabète de grossesse passé', pts: 1 },
  ]),
  yn('d5', 'Avez-vous une maladie rénale chronique diagnostiquée ?', { yes: { go: 'd6' }, no: { go: 'o1' } }),
  ch(
    'd6',
    'Quel stade de maladie rénale ?',
    [
      { label: 'Stade 1 à 3', pts: 3, flags: ['REN'] },
      { label: 'Stade 4 à 5 ou dialyse', pts: 4, flags: ['REN'] },
    ],
    { go: 'o1' }
  ),

  // phase 7 : autres conditions
  yn('o1', 'Une apnée du sommeil a-t-elle été diagnostiquée ?', {
    yes: { pts: 2, go: 'o2' },
    no: { go: 'o2' },
  }),
  yn('o2', 'Avez-vous un cholestérol élevé ?', { yes: { pts: 1 } }),
  yn('o5', "Un médecin a-t-il évoqué une cause secondaire d'hypertension (reins, surrénales, artères) ?", {
    yes: { flags: ['SEC'] },
  }),

  // phase 8 : médicaments et substances
  yn('m1', 'Prenez-vous des anti-inflammatoires (ibuprofène, naproxène) plus de 3 fois par semaine ?', {
    yes: { pts: 1 },
  }),

  // phase 9 : mode de vie
  ch('l1', 'Fumez-vous ?', [
    { label: 'Jamais', go: 'l2' },
    { label: 'Ancien fumeur', go: 'l2' },
    { label: 'Fumeur actuel', pts: 2, go: 'l2' },
  ]),
  yn('l2', "Buvez-vous plus de 10 verres d'alcool par semaine (femme) ou plus de 15 (homme) ?", { yes: { pts: 1 } }),
  yn('l3', 'Mangez-vous des aliments salés ou transformés presque chaque jour ?', {
    yes: { pts: 1 },
  }),
  yn('l4', "Faites-vous moins de 150 minutes d'activité physique par semaine ?", {
    yes: { pts: 1, go: 'RESULT' },
    no: { go: 'RESULT' },
  }),
];

const PAGE_BY_ID: Record<string, Page> = {};
const DEFAULT_NEXT: Record<string, string | null> = {};
PAGES.forEach((p, i) => {
  PAGE_BY_ID[p.id] = p;
  DEFAULT_NEXT[p.id] = PAGES[i + 1] ? PAGES[i + 1].id : null;
});

// Converts height input in meters to centimeters when needed
function cm(v: unknown): number {
  const n = num(v);
  return n > 0 && n < 3 ? n * 100 : n;
}

// Parses a numeric value safely and returns 0 when empty or invalid
function num(v: unknown): number {
  if (v === undefined || v === null || v === '') return 0;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

// Extracts age, BMI, and sex from questionnaire answers for branching logic
function context(answers: Answers): ContextData {
  const profilAns = answers.profil;
  const v = profilAns && 'values' in profilAns ? profilAns.values : {};
  const w = num(v.weight);
  const h = cm(v.height);
  const sexeAns = answers.sexe;
  const sex = sexeAns && 'choice' in sexeAns ? (sexeAns.choice === 0 ? 'F' : 'M') : '';
  return {
    age: num(v.age),
    bmi: w && h ? w / ((h / 100) * (h / 100)) : 0,
    sex,
  };
}

// Computes risk points and flags for a single answered page
function effectsOf(page: Page, ans: Answer | undefined): { pts: number; flags: string[] } {
  const e: { pts: number; flags: string[] } = { pts: 0, flags: [] };
  if (!ans) return e;
  let src: Effect | undefined;
  if (page.type === 'yesno' && 'choice' in ans && (ans.choice === 'yes' || ans.choice === 'no')) {
    src = page[ans.choice];
  } else if (page.type === 'choice' && 'choice' in ans && typeof ans.choice === 'number') {
    src = page.options[ans.choice];
  }
  if (src) {
    e.pts += src.pts || 0;
    e.flags.push(...(src.flags || []));
  }
  return e;
}

// Resolves the next questionnaire page ID based on the user's answer and profile context
function nextId(page: Page, ans: Answer, ctx: ContextData): string {
  let t: GoTarget | undefined;
  if (page.type === 'yesno' && 'choice' in ans && (ans.choice === 'yes' || ans.choice === 'no')) {
    t = page[ans.choice]?.go;
  } else if (page.type === 'choice' && 'choice' in ans && typeof ans.choice === 'number') {
    t = page.options[ans.choice]?.go;
  }
  if (!t) t = page.go;
  const resolved = typeof t === 'function' ? t(ctx) : t;
  return resolved || DEFAULT_NEXT[page.id] || 'RESULT';
}

// Aggregates total risk points and flags across all visited pages
function collect(path: string[], answers: Answers): { pts: number; flags: Set<string> } {
  const out = { pts: 0, flags: new Set<string>() };
  for (const id of new Set(path)) {
    const page = PAGE_BY_ID[id];
    if (!page) continue;
    const e = effectsOf(page, answers[id]);
    out.pts += e.pts;
    e.flags.forEach((f) => out.flags.add(f));
  }
  return out;
}

// Assigns a non-obstetric patient to risk group A, B, C, or D
function classify(path: string[], answers: Answers): { group: GroupId } {
  const ctx = context(answers);
  const c = collect(path, answers);
  let pts = c.pts;
  pts += ctx.age >= 65 ? 3 : ctx.age >= 55 ? 2 : ctx.age >= 40 ? 1 : 0;
  pts += ctx.bmi >= 30 ? 2 : ctx.bmi >= 25 ? 1 : 0;

  const h1Ans = answers.h1;
  const htaKnown = path.includes('h1') && h1Ans !== undefined && 'choice' in h1Ans && h1Ans.choice === 'yes';
  const dFlags = ['CV', 'DIAB', 'REN', 'SEC', 'resistante', 'bp160'].filter((f) => c.flags.has(f));

  let group: GroupId;
  if (dFlags.length) {
    group = 'D';
  } else if (pts >= 8) {
    group = 'D';
  } else if (htaKnown) {
    group = 'C';
  } else if (pts >= 4) {
    group = 'B';
  } else {
    group = 'A';
  }
  return { group };
}

// Determines the final risk group from the completed questionnaire path
function groupOf(path: string[], answers: Answers): { group: GroupId } | null {
  for (let i = path.length - 1; i >= 0; i--) {
    const id = path[i];
    if (id === 'RESULT') return classify(path.slice(0, i + 1), answers);
    if (id === 'R_E1' || id === 'R_E2' || id === 'R_E3') {
      return { group: id.slice(2) as GroupId };
    }
  }
  return null;
}

// Defines follow-up plans and thresholds for each risk group
const GROUPS: Record<GroupId, GroupConfig> = {
  A: {
    title: 'Groupe A · Prévention',
    tone: 'green',
    yellow: [135, 85],
    red: [160, 100],
    urg: [180, 120],
    lines: [
      'Mesures : 1 jour par semaine, 2 mesures le matin',
      'Cible à domicile : moins de 135/85',
      'Alerte jaune : moyenne sur 7 jours ≥ 135/85',
      'Alerte rouge : ≥ 160/100 sur 2 mesures de suite',
      'Urgence : ≥ 180/120 avec symptômes : 911',
      'Rappels : hebdomadaires et conseils de prévention',
      'Révision du groupe : tous les 90 jours',
    ],
  },
  B: {
    title: 'Groupe B · Surveillance accrue',
    tone: 'green',
    yellow: [135, 85],
    red: [160, 100],
    urg: [180, 120],
    lines: [
      'Mesures : 3 jours par semaine, matin et soir',
      'Cible à domicile : moins de 135/85',
      'Alerte jaune : mesure ≥ 135/85',
      'Alerte rouge : ≥ 160/100 sur 2 mesures de suite',
      'Urgence : ≥ 180/120 avec symptômes : 911',
      'Rappels : 3 par semaine',
      'Consultation : médecin recommandé si moyenne ≥ 135/85',
      'Révision du groupe : tous les 30 jours',
    ],
  },
  C: {
    title: 'Groupe C · HTA connue suivie',
    tone: 'green',
    yellow: [135, 85],
    red: [140, 90],
    urg: [180, 120],
    lines: [
      'Mesures : chaque jour, matin et soir (2 mesures)',
      'Cible à domicile : moins de 140/90 ou cible du médecin',
      'Alerte jaune : mesure ≥ 135/85',
      'Alerte rouge : ≥ 140/90 sur 2 mesures de suite',
      'Urgence : ≥ 180/120 avec symptômes : 911',
      'Rappels : mesures et prise des médicaments',
      'Rapport : PDF avant chaque rendez-vous',
      'Révision du groupe : tous les 30 jours',
    ],
  },
  D: {
    title: 'Groupe D · Risque élevé',
    tone: 'coral',
    yellow: [130, 90],
    red: [140, 90],
    urg: [180, 120],
    lines: [
      'Mesures : chaque jour, matin, midi et soir (3 mesures)',
      'Cible à domicile : moins de 130/90 ou cible du médecin',
      'Alerte jaune : mesure ≥ 130/90 ou 3 hausses de suite',
      'Alerte rouge : ≥ 140/90 sur 2 mesures de suite',
      'Urgence : ≥ 180/120 avec symptômes : 911',
      'Rappels : mesures, médicaments, aidant notifié',
      'Rapport : PDF mensuel au médecin',
      'Révision du groupe : tous les 14 jours',
    ],
  },
  E1: {
    title: 'Groupe E1 · Grossesse standard',
    tone: 'green',
    obstetric: true,
    yellow: [135, 85],
    red: [140, 90],
    urg: [160, 110],
    lines: [
      '%FREQ%',
      'Cible à domicile : moins de 135/85',
      'Alerte jaune : mesure ≥ 135/85',
      "Alerte rouge : ≥ 140/90 : appeler l'équipe soignante",
      'Urgence : ≥ 160/110 ou symptômes : 911',
      'Symptômes : demandés à chaque mesure',
      'Révision du groupe : à chaque visite prénatale',
    ],
  },
  E2: {
    title: 'Groupe E2 · Grossesse à risque élevé',
    tone: 'coral',
    obstetric: true,
    yellow: [130, 80],
    red: [140, 90],
    urg: [160, 110],
    lines: [
      'Mesures : chaque jour, matin et soir',
      'Cible à domicile : moins de 135/85',
      'Alerte jaune : mesure ≥ 130/80',
      "Alerte rouge : ≥ 140/90 : appeler l'équipe soignante",
      'Urgence : ≥ 160/110 ou symptômes : 911',
      'Symptômes : demandés à chaque mesure',
      'Révision du groupe : tous les 7 jours',
    ],
  },
  E3: {
    title: 'Groupe E3 · Post-partum',
    tone: 'coral',
    obstetric: true,
    yellow: [135, 85],
    red: [140, 90],
    urg: [160, 110],
    lines: [
      '%FREQ%',
      'Alerte jaune : mesure ≥ 135/85',
      "Alerte rouge : ≥ 140/90 : appeler l'équipe soignante",
      'Urgence : ≥ 160/110 ou symptômes : 911',
      'Symptômes : demandés à chaque mesure',
      'Révision du groupe : tous les 7 jours',
    ],
  },
};

// Resolves dynamic measurement frequency lines for obstetric groups
function planLines(gid: GroupId, answers: Answers): string[] {
  const g11Ans = answers.g11;
  return GROUPS[gid].lines.map((l) => {
    if (l !== '%FREQ%') return l;
    if (gid === 'E1') {
      return g11Ans && 'choice' in g11Ans && g11Ans.choice === 1
        ? 'Mesures : chaque jour (20 semaines ou plus)'
        : 'Mesures : 3 jours par semaine (moins de 20 semaines)';
    }
    return "Mesures : chaque jour jusqu'à 12 semaines après l'accouchement";
  });
}

// pages finales qui arrêtent le questionnaire
const TERMINAL: Record<string, TerminalConfig> = {
  R_URGENCE_OB: {
    tone: 'red',
    title: 'URGENCE OBSTÉTRICALE',
    lines: ["Appelez le 911 ou rendez-vous à l'urgence maintenant."],
  },
  R_NOCONSENT: {
    tone: 'coral',
    title: 'Fin',
    lines: ['Le suivi personnalisé nécessite votre consentement.'],
  },
  R_F: {
    tone: 'coral',
    title: 'Groupe F · Moins de 18 ans',
    lines: [
      "Vous avez moins de 18 ans : vous avez besoin d'un parent ou d'un tuteur pour utiliser le suivi.",
      "Montrez cet écran à votre parent ou tuteur.",
      "Suivi autonome : aucun",
      "Interprétation : aucune par l'application",
      'Contact : parent ou tuteur et médecin',
      'Données : export des valeurs pour le médecin',
    ],
  },
};

// Renders the top progress bar for the onboarding questionnaire
function Progress({ value }: { value: number }) {
  const { globalStyles } = useTheme();
  return (
    <View style={globalStyles.progressTrack}>
      <View style={[globalStyles.progressFill, { width: `${Math.round(Math.min(1, value) * 100)}%` }]} />
    </View>
  );
}

// Renders the onboarding welcome screen with start and login actions
function HomePage({ onStart }: { onStart: () => void }) {
  const { globalStyles } = useTheme();
  return (
    <ScrollView contentContainerStyle={globalStyles.scrollCenter}>
      <View style={{ width: '100%', marginBottom: 28 }}>
        <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 12 }]}>
          Suivi de l&apos;hypertension
        </Text>
        <Text style={[globalStyles.body, { textAlign: 'center' }]}>
          Quelques questions pour créer votre plan de suivi personnalisé.
        </Text>
      </View>
      <AppButton label="Commencer" onPress={onStart} />
      <AppButton
        label="J'ai déjà un compte"
        variant="outline"
        onPress={() => router.replace('/login')}
      />
    </ScrollView>
  );
}

interface AskOption<T> {
  label: string;
  value: T;
  variant?: 'primary' | 'outline';
}

// Renders a yes/no or multiple-choice question screen
function AskPage<T>({
  text,
  body,
  options,
  onPick,
  onBack,
}: {
  text: string;
  body?: string;
  options: AskOption<T>[];
  onPick: (value: T) => void;
  onBack?: () => void;
}) {
  const { globalStyles } = useTheme();
  return (
    <ScrollView contentContainerStyle={globalStyles.scrollCenter}>
      <View style={[globalStyles.card, { marginBottom: 20 }]}>
        <Text style={globalStyles.questionText}>{text}</Text>
        {body ? <Text style={[globalStyles.body, { marginTop: 8 }]}>{body}</Text> : null}
      </View>

      {options.map((o) => (
        <AppButton
          key={o.label}
          label={o.label}
          variant={o.variant || 'outline'}
          onPress={() => onPick(o.value)}
        />
      ))}

      {onBack && (
        <View style={{ marginTop: 14, width: '100%' }}>
          <AppButton label="Retour" variant="outline" onPress={onBack} />
        </View>
      )}
    </ScrollView>
  );
}

// Renders a validated form step for account credentials or physical profile
function FormPage({
  text,
  fields,
  extra,
  initial,
  onSubmit,
  onBack,
}: {
  text: string;
  fields: FormField[];
  extra?: (vals: Record<string, string>) => string;
  initial?: Record<string, string>;
  onSubmit: (vals: Record<string, string>) => void;
  onBack?: () => void;
}) {
  const { globalStyles } = useTheme();
  const [vals, setVals] = useState<Record<string, string>>(initial || {});
  const read = (f: FormField) => (f.key === 'height' ? cm(vals[f.key]) : num(vals[f.key]));

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const okField = (f: FormField) => {
    const raw = String(vals[f.key] || '').trim();
    if (f.type === 'email') return EMAIL_REGEX.test(raw);
    if (f.type === 'password') return raw.length >= 8;
    if (f.type === 'text') return raw !== '';
    return read(f) >= (f.min ?? -Infinity) && read(f) <= (f.max ?? Infinity);
  };

  const valid = fields.every(okField);
  const wrong = fields.filter(
    (f) => vals[f.key] !== undefined && vals[f.key] !== '' && !okField(f)
  );

  return (
    <ScrollView contentContainerStyle={globalStyles.scrollCenter} keyboardShouldPersistTaps="handled">
      <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 28 }]}>{text}</Text>

      <View style={{ width: '100%', marginBottom: 24 }}>
        {fields.map((f) => (
          <View key={f.key} style={globalStyles.field}>
            <Text style={globalStyles.label}>
              {f.unit ? `${f.label} (${f.unit})` : f.label}
            </Text>
            <TextInput
              style={globalStyles.input}
              value={String(vals[f.key] === undefined ? '' : vals[f.key])}
              keyboardType={
                f.type === 'email'
                  ? 'email-address'
                  : f.type === 'text' || f.type === 'password'
                    ? 'default'
                    : 'decimal-pad'
              }
              autoCapitalize={f.type === 'email' || f.type === 'password' ? 'none' : 'sentences'}
              autoCorrect={f.type !== 'email' && f.type !== 'password'}
              secureTextEntry={f.type === 'password'}
              onChangeText={(t) => setVals({ ...vals, [f.key]: t })}
            />
          </View>
        ))}

        {wrong.map((f) => (
          <Text key={f.key} style={globalStyles.errorText}>
            {f.type === 'email'
              ? 'Entrez une adresse courriel valide.'
              : f.type === 'password'
                ? 'Le mot de passe doit contenir au moins 8 caractères.'
                : `${f.label} : entrez une valeur entre ${f.min} et ${f.max} ${f.unit}`}
          </Text>
        ))}

        {extra && extra(vals) ? (
          <Text style={[globalStyles.body, { textAlign: 'center', marginTop: 12 }]}>
            {extra(vals)}
          </Text>
        ) : null}
      </View>

      {onBack ? (
        <View style={globalStyles.row}>
          <AppButton label="Retour" variant="outline" compact flex onPress={onBack} />
          <AppButton label="Continuer" disabled={!valid} compact flex onPress={() => onSubmit(vals)} />
        </View>
      ) : (
        <AppButton label="Continuer" disabled={!valid} onPress={() => onSubmit(vals)} />
      )}
    </ScrollView>
  );
}

// Displays a summary card listing the patient's group plan or stop notice
function ResultBox({ title, lines }: { title: string; lines: string[] }) {
  const { globalStyles } = useTheme();
  return (
    <View style={[globalStyles.card, { marginBottom: 24 }]}>
      <Text style={globalStyles.resultTitle}>{title}</Text>
      {lines.map((line) => (
        <Text key={line} style={globalStyles.resultLine}>
          {line}
        </Text>
      ))}
    </View>
  );
}

// Displays the assigned group plan and registers the new patient via POST /api/auth/register
function ResultPage({
  id,
  path,
  answers,
  onRestart,
  onBack,
}: {
  id: string;
  path: string[];
  answers: Answers;
  onRestart: () => void;
  onBack: () => void;
}) {
  const { globalStyles } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (TERMINAL[id]) {
    const t = TERMINAL[id];
    return (
      <ScrollView contentContainerStyle={globalStyles.scrollCenter}>
        <ResultBox title={t.title} lines={t.lines} />
        <View style={globalStyles.row}>
          <AppButton label="Retour" variant="outline" compact flex onPress={onBack} />
          <AppButton label="Recommencer" compact flex onPress={onRestart} />
        </View>
      </ScrollView>
    );
  }

  const r = groupOf(path, answers);
  if (!r) return null;
  const g = GROUPS[r.group];

  const finishRegistry = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const ctx = context(answers);
    const profilVals = answers.profil && 'values' in answers.profil ? answers.profil.values : {};
    const compteVals = answers.compte && 'values' in answers.compte ? answers.compte.values : {};
    // Keeps the account form (email and plain-text password) out of the stored questionnaire answers
    const { compte: _compte, ...medicalAnswers } = answers;

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: compteVals.email,
          password: compteVals.password,
          group: r.group,
          profile: {
            age: ctx.age,
            bmi: Number(ctx.bmi.toFixed(1)),
            sex: ctx.sex,
            weight: num(profilVals.weight),
            height: cm(profilVals.height),
          },
          registrationAnswers: medicalAnswers,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Échec de l'inscription.");
        return;
      }

      await saveToken(data.token);
      router.replace('/home');
    } catch {
      alert('Impossible de se connecter au serveur.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={globalStyles.scrollCenter}>
      <ResultBox title={g.title} lines={planLines(r.group, answers)} />
      <View style={globalStyles.row}>
        <AppButton label="Retour" variant="outline" compact flex onPress={onBack} />
        <AppButton
          label={isSubmitting ? 'Enregistrement...' : 'Terminer'}
          disabled={isSubmitting}
          compact
          flex
          onPress={finishRegistry}
        />
      </View>
    </ScrollView>
  );
}

// Orchestrates the multi-step onboarding questionnaire and account registration flow
export default function Registration() {
  const { globalStyles } = useTheme();
  const [path, setPath] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answers>({});

  const currentId = path[path.length - 1];

  const start = () => setPath(['consent']);
  const restart = () => {
    setPath([]);
    setAnswers({});
  };
  const back = () => setPath((p) => p.slice(0, -1));

  const submit = (page: Page, ans: Answer) => {
    const next: Answers = { ...answers, [page.id]: ans };
    setAnswers(next);
    setPath((p) => [...p, nextId(page, ans, context(next))]);
  };

  let content: React.ReactNode;
  if (!currentId) {
    content = <HomePage onStart={start} />;
  } else if (PAGE_BY_ID[currentId]) {
    const page = PAGE_BY_ID[currentId];
    const onBack = path.length > 1 ? back : undefined;
    if (page.type === 'yesno') {
      content = (
        <AskPage<'yes' | 'no'>
          key={page.id}
          text={page.text}
          options={[
            { label: 'Oui', value: 'yes', variant: 'primary' },
            { label: 'Non', value: 'no', variant: 'outline' },
          ]}
          onPick={(v) => submit(page, { choice: v })}
          onBack={onBack}
        />
      );
    } else if (page.type === 'choice') {
      content = (
        <AskPage<number>
          key={page.id}
          text={page.text}
          options={page.options.map((o, i) => ({ label: o.label, value: i }))}
          onPick={(v) => submit(page, { choice: v })}
          onBack={onBack}
        />
      );
    } else {
      const existing = answers[page.id];
      const initialVals = existing && 'values' in existing ? existing.values : undefined;
      content = (
        <FormPage
          key={page.id}
          text={page.text}
          fields={page.fields}
          extra={page.extra}
          initial={initialVals}
          onSubmit={(values) => submit(page, { values })}
          onBack={onBack}
        />
      );
    }
  } else {
    content = (
      <ResultPage
        key={currentId}
        id={currentId}
        path={path}
        answers={answers}
        onRestart={restart}
        onBack={back}
      />
    );
  }

  const progress = PAGE_BY_ID[currentId] ? path.filter((id) => PAGE_BY_ID[id]).length / 30 : 0;
  return (
    <SafeAreaView style={globalStyles.screen}>
      {PAGE_BY_ID[currentId] ? <Progress value={progress} /> : null}
      {content}
    </SafeAreaView>
  );
}