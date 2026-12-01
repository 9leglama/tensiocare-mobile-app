import { useTheme } from '@/styles/ThemeContext';
import Slider from '@react-native-community/slider';
import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

interface SymptomFormValues {
  symptom: string;
  onSubmit: (data: { symptom: string; hasSymptom: boolean | null; severity: number }) => void;
  onBack: () => void;
}

// Maps each symptom name to its local Flaticon illustration
const SYMPTOM_ICONS: Record<string, any> = {
  'Maux de tête': require('@/assets/images/symptoms/headache.png'),
  Vertiges: require('@/assets/images/symptoms/dizzy.png'),
  'Troubles de la vision': require('@/assets/images/symptoms/conjuctivitis.png'),
  'Fatigue musculaire': require('@/assets/images/symptoms/muscle-pain.png'),
  Picotements: require('@/assets/images/symptoms/skin-rash.png'),
  'Difficulté à parler': require('@/assets/images/symptoms/inability-to-speak.png'),
  Confusion: require('@/assets/images/symptoms/confusion.png'),
  "Perte d'équilibre": require('@/assets/images/symptoms/weakness.png'),
};

// Renders a single symptom step with Yes/No selection and severity slider
function SymptomForm({ symptom, onSubmit, onBack }: SymptomFormValues) {
  const { colors, globalStyles } = useTheme();
  const { width } = useWindowDimensions();
  const [hasSymptom, setHasSymptom] = useState<boolean | null>(null);
  const [severity, setSeverity] = useState<number>(1);

  const isSliderActive = hasSymptom === true;
  const isValid = hasSymptom !== null;
  const iconSize = Math.min(170, Math.round(width * 0.42));

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const backAction = () => {
      onBack();
      return true;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [onBack]);

  const handleSubmit = () => {
    if (!isValid) return;

    onSubmit({
      symptom,
      hasSymptom,
      severity: isSliderActive ? severity : 0,
    });
  };

  return (
    <View style={{ width: '100%' }}>
      {/* Open Hero Icon + Title */}
      <View style={globalStyles.iconPlaceholder}>
        <Image
          source={SYMPTOM_ICONS[symptom]}
          style={{ width: iconSize, height: iconSize }}
          resizeMode="contain"
        />
      </View>

      <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 24 }]}>
        {symptom}
      </Text>

      {/* Sharp Rectangular Yes / No Selection */}
      <View style={[globalStyles.row, { marginBottom: 20 }]}>
        <TouchableOpacity
          style={[
            hasSymptom === true ? globalStyles.buttonDanger : globalStyles.buttonOutline,
            globalStyles.buttonCompact,
            { flex: 1 },
          ]}
          activeOpacity={0.75}
          onPress={() => setHasSymptom(true)}
        >
          <Text
            style={hasSymptom === true ? globalStyles.buttonText : globalStyles.buttonOutlineText}
          >
            Oui
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            hasSymptom === false ? globalStyles.button : globalStyles.buttonOutline,
            globalStyles.buttonCompact,
            { flex: 1 },
          ]}
          activeOpacity={0.75}
          onPress={() => setHasSymptom(false)}
        >
          <Text
            style={hasSymptom === false ? globalStyles.buttonText : globalStyles.buttonOutlineText}
          >
            Non
          </Text>
        </TouchableOpacity>
      </View>

      {/* Flat Gray Severity Block */}
      <View style={[globalStyles.card, { marginBottom: 24 }]}>
        <View style={globalStyles.row}>
          <Text
            style={[
              globalStyles.sectionTitle,
              { marginBottom: 0 },
              !isSliderActive && { color: colors.disabledText },
            ]}
          >
            Intensité
          </Text>
          <Text
            style={[
              globalStyles.severityValue,
              { color: isSliderActive ? colors.danger : colors.disabledText },
            ]}
          >
            {isSliderActive ? severity : 0}
          </Text>
        </View>

        <Slider
          style={globalStyles.slider}
          minimumValue={1}
          maximumValue={10}
          step={1}
          value={severity}
          onValueChange={(value) => setSeverity(value)}
          disabled={!isSliderActive}
          minimumTrackTintColor={isSliderActive ? colors.danger : colors.disabled}
          maximumTrackTintColor={colors.border}
          thumbTintColor={isSliderActive ? colors.danger : colors.disabled}
        />
      </View>

      {/* 50/50 Split Bottom Action Bar */}
      <View style={globalStyles.row}>
        <TouchableOpacity
          style={[globalStyles.buttonOutline, globalStyles.buttonCompact, { flex: 1 }]}
          activeOpacity={0.75}
          onPress={onBack}
        >
          <Text style={globalStyles.buttonOutlineText}>Retour</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            globalStyles.button,
            globalStyles.buttonCompact,
            { flex: 1 },
            !isValid && globalStyles.buttonDisabled,
          ]}
          activeOpacity={0.75}
          disabled={!isValid}
          onPress={handleSubmit}
        >
          <Text style={globalStyles.buttonText}>Continuer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default SymptomForm;