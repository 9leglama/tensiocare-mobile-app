import { useTheme } from '@/styles/ThemeContext';
import { API_URL, getToken } from '@/utils/api';
import { router } from 'expo-router';
import { useState } from 'react';
import { SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import SymptomForm from '../components/symptomForm';

// Lists the eight symptoms prompted after blood pressure entry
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

interface TensionField {
  key: 'systolique' | 'dyastolique' | 'pouls';
  label: string;
  unit: string;
  min: number;
  max: number;
}

// Defines allowed min/max bounds for systolic, diastolic, and pulse inputs
const TENSION_FIELDS: TensionField[] = [
  { key: 'systolique', label: 'Systolique', unit: 'mmHg', min: 60, max: 280 },
  { key: 'dyastolique', label: 'Diastolique', unit: 'mmHg', min: 30, max: 180 },
  { key: 'pouls', label: 'Pouls', unit: 'bpm', min: 30, max: 220 },
];

// Parses a numeric text input string supporting comma or dot decimals
function parseNum(v: string | undefined): number {
  if (!v || v.trim() === '') return NaN;
  return Number(v.replace(',', '.'));
}

// Formats the current date and time for display on the entry screen
function formatDisplayDateTime(date: Date): string {
  const datePart = date.toLocaleDateString('fr-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${datePart} · ${hours}:${minutes}`;
}

// Collects blood pressure and symptom responses and submits them to POST /api/logs
export default function InfoForm() {
  const { globalStyles } = useTheme();
  const [currentSymptom, setCurrentSymptom] = useState(0);
  const [allEntries, setAllEntries] = useState<any[]>([]);
  const [tensionData, setTensionData] = useState<any>(null);
  const [pressureTaken, setPressureTaken] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [vals, setVals] = useState<Record<string, string>>({
    systolique: '',
    dyastolique: '',
    pouls: '',
  });

  const okField = (f: TensionField) => {
    const n = parseNum(vals[f.key]);
    return Number.isFinite(n) && n >= f.min && n <= f.max;
  };

  const sysNum = parseNum(vals.systolique);
  const diaNum = parseNum(vals.dyastolique);
  const isDiaAboveSys =
    Number.isFinite(sysNum) && Number.isFinite(diaNum) && diaNum >= sysNum;

  const isTensionValid = TENSION_FIELDS.every(okField) && !isDiaAboveSys;
  const wrongFields = TENSION_FIELDS.filter(
    (f) => vals[f.key] !== undefined && vals[f.key].trim() !== '' && !okField(f)
  );

  const handleTensionSubmit = () => {
    if (!isTensionValid) return;

    const currentTensionData = {
      systolique: parseNum(vals.systolique),
      dyastolique: parseNum(vals.dyastolique),
      pouls: parseNum(vals.pouls),
      timestamp: new Date().toLocaleString('fr-CA'),
    };

    setTensionData(currentTensionData);
    setPressureTaken(true);
  };

  const handleSubmit = async (symptomData: any) => {
    if (isSubmitting) return;

    const updatedEntries = [...allEntries, symptomData];

    if (currentSymptom >= SYMPTOMS_LIST.length - 1) {
      setIsSubmitting(true);
      try {
        const token = await getToken();
        if (!token) {
          alert("Vous n'êtes pas connecté.");
          router.replace('/login');
          return;
        }

        const res = await fetch(`${API_URL}/logs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            tension: tensionData,
            symptoms: updatedEntries,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          alert(data.error || "Échec de l'enregistrement de la mesure.");
          return;
        }

        router.replace('/home');
      } catch {
        alert("Erreur réseau lors de l'enregistrement de votre mesure.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setAllEntries(updatedEntries);
      setCurrentSymptom((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentSymptom === 0) {
      setPressureTaken(false);
    } else {
      setCurrentSymptom((prev) => prev - 1);
      setAllEntries((prev) => prev.slice(0, -1));
    }
  };

  const handleCancel = () => {
    router.replace('/home');
  };

  const currentSymptomName = SYMPTOMS_LIST[currentSymptom];
  const combinedString = formatDisplayDateTime(new Date());

  if (!pressureTaken) {
    return (
      <SafeAreaView style={globalStyles.screen}>
        <ScrollView contentContainerStyle={globalStyles.scrollCenter} keyboardShouldPersistTaps="handled">
          <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 28 }]}>
            Saisie de la tension artérielle
          </Text>

          <View style={{ width: '100%', marginBottom: 24 }}>
            {TENSION_FIELDS.map((f) => (
              <View key={f.key} style={globalStyles.field}>
                <Text style={globalStyles.label}>
                  {f.label} ({f.unit})
                </Text>
                <TextInput
                  style={globalStyles.input}
                  value={vals[f.key]}
                  keyboardType="decimal-pad"
                  onChangeText={(t) => setVals({ ...vals, [f.key]: t })}
                />
              </View>
            ))}

            {wrongFields.map((f) => (
              <Text key={f.key} style={globalStyles.errorText}>
                {f.label} : entrez une valeur entre {f.min} et {f.max} {f.unit}.
              </Text>
            ))}

            {isDiaAboveSys && (
              <Text style={globalStyles.errorText}>
                La diastolique doit être inférieure à la systolique.
              </Text>
            )}

            <Text style={[globalStyles.body, { textAlign: 'center', marginTop: 12 }]}>
              {combinedString}
            </Text>
          </View>

          <View style={globalStyles.row}>
            <TouchableOpacity
              style={[globalStyles.buttonOutline, globalStyles.buttonCompact, { flex: 1 }]}
              activeOpacity={0.75}
              onPress={handleCancel}
            >
              <Text style={globalStyles.buttonOutlineText}>Retour</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                globalStyles.button,
                globalStyles.buttonCompact,
                { flex: 1 },
                !isTensionValid && globalStyles.buttonDisabled,
              ]}
              activeOpacity={0.75}
              disabled={!isTensionValid}
              onPress={handleTensionSubmit}
            >
              <Text style={globalStyles.buttonText}>Continuer</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (currentSymptom < SYMPTOMS_LIST.length) {
    const progressPercent = ((currentSymptom + 1) / SYMPTOMS_LIST.length) * 100;

    return (
      <SafeAreaView style={globalStyles.screen}>
        <View style={globalStyles.progressTrack}>
          <View style={[globalStyles.progressFill, { width: `${progressPercent}%` }]} />
        </View>

        <ScrollView contentContainerStyle={globalStyles.scrollCenter}>
          <Text style={[globalStyles.sectionTitle, { textAlign: 'center', marginBottom: 20 }]}>
            Symptôme {currentSymptom + 1} sur {SYMPTOMS_LIST.length}
          </Text>
          <SymptomForm
            key={currentSymptomName}
            symptom={currentSymptomName}
            onSubmit={handleSubmit}
            onBack={handleBack}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
}