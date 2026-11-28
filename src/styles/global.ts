import { Platform, StyleSheet, TextStyle } from 'react-native';


// Defines shared font families and weights across platforms
export const typography = {
  regularFamily: Platform.select({ ios: 'System', android: 'Roboto', default: 'sans-serif' }),
  boldFamily: Platform.select({ ios: 'System', android: 'Roboto', default: 'sans-serif' }),
  boldWeight: '600' as TextStyle['fontWeight'],
  mediumWeight: '500' as TextStyle['fontWeight'],
};

// Defines the light mode color palette
export const lightColors = {
  primary: '#20C3AF',        // UI kit mint-teal
  primaryDark: '#199E8E',
  secondary: '#FFB19D',      // UI kit coral-peach accent

  background: '#FFFFFF',     // Pure white canvas
  surface: '#FFFFFF',
  surfaceTint: '#F7F7F7',    // Flat light-gray fill for inputs & blocks
  text: '#525464',           // Slate charcoal text
  textMuted: '#838391',      // Muted gray labels & secondary buttons
  border: '#E6E6EC',         // Crisp 1px hairline border
  disabled: '#D8D8E0',
  disabledText: '#B0B0C3',

  danger: '#E85D56',         // High-contrast coral-red
};

// Defines the dark mode color palette
export const darkColors: typeof lightColors = {
  primary: '#20C3AF',
  primaryDark: '#199E8E',
  secondary: '#FFB19D',

  background: '#111315',     // Neutral near-black (WhatsApp dark style)
  surface: '#1C1F22',
  surfaceTint: '#25292E',
  text: '#F1F3F5',
  textMuted: '#9BA1A6',
  border: '#2E3338',
  disabled: '#383E45',
  disabledText: '#6F767E',

  danger: '#F0645C',
};

export type ThemeColors = typeof lightColors;

// Builds the shared StyleSheet using the active theme colors
export const createGlobalStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    // --- LAYOUT ---
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    container: {
      flex: 1,
      backgroundColor: theme.background,
      padding: 24,
    },
    scrollCenter: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: 24,
      paddingBottom: 36,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 14,
    },

    // --- TYPOGRAPHY ---
    title: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.boldWeight,
      fontSize: 22,
      color: theme.text,
      marginBottom: 8,
    },
    sectionTitle: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.mediumWeight,
      fontSize: 16,
      color: theme.text,
      marginBottom: 12,
    },
    questionText: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.mediumWeight,
      fontSize: 18,
      color: theme.text,
      lineHeight: 26,
    },
    body: {
      fontFamily: typography.regularFamily,
      fontSize: 15,
      color: theme.textMuted,
      lineHeight: 22,
    },
    label: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.mediumWeight,
      fontSize: 14,
      color: theme.textMuted,
      marginBottom: 8,
    },
    errorText: {
      fontFamily: typography.regularFamily,
      fontSize: 13,
      color: theme.danger,
      marginTop: 6,
    },

    // --- FLAT RECTANGULAR BLOCKS & CARDS ---
    card: {
      backgroundColor: theme.surfaceTint,
      padding: 20,
      borderRadius: 0,
      width: '100%',
      marginBottom: 16,
    },
    outlinedBlock: {
      backgroundColor: theme.surface,
      padding: 18,
      borderRadius: 0,
      borderWidth: 1,
      borderColor: theme.border,
      width: '100%',
      marginBottom: 16,
    },

    // --- INPUTS (Flat gray sharp rectangle) ---
    field: {
      marginBottom: 14,
      width: '100%',
    },
    input: {
      fontFamily: typography.regularFamily,
      height: 54,
      backgroundColor: theme.surfaceTint,
      borderRadius: 0,
      paddingHorizontal: 18,
      fontSize: 15,
      color: theme.text,
    },

    // --- SHARP RECTANGULAR BUTTONS ---
    button: {
      backgroundColor: theme.primary,
      height: 54,
      paddingHorizontal: 20,
      borderRadius: 0,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      marginTop: 10,
    },
    buttonText: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.boldWeight,
      color: '#FFFFFF',
      fontSize: 15,
    },
    buttonOutline: {
      backgroundColor: theme.surface,
      height: 54,
      paddingHorizontal: 20,
      borderRadius: 0,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      marginTop: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    buttonOutlineText: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.mediumWeight,
      color: theme.textMuted,
      fontSize: 15,
    },
    buttonDanger: {
      backgroundColor: theme.danger,
      height: 54,
      paddingHorizontal: 20,
      borderRadius: 0,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      marginTop: 10,
    },
    buttonDisabled: {
      backgroundColor: theme.disabled,
    },
    buttonCompact: {
      height: 50,
      paddingHorizontal: 16,
      marginTop: 0,
    },

    // --- PROGRESS BAR ---
    progressTrack: {
      height: 4,
      backgroundColor: theme.surfaceTint,
      width: '100%',
    },
    progressFill: {
      height: 4,
      backgroundColor: theme.primary,
    },

    // --- RESULT CARDS ---
    resultTitle: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.boldWeight,
      fontSize: 19,
      color: theme.text,
      marginBottom: 10,
    },
    resultLine: {
      fontFamily: typography.regularFamily,
      fontSize: 15,
      color: theme.textMuted,
      lineHeight: 22,
      marginBottom: 6,
    },

    // --- SYMPTOM FORM ---
    iconPlaceholder: {
      width: 200,
      height: 200,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    severityValue: {
      fontFamily: typography.boldFamily,
      fontWeight: typography.boldWeight,
      fontSize: 26,
      color: theme.text,
    },
    slider: {
      width: '100%',
      height: 44,
      marginTop: 8,
      marginBottom: 4,
    },
  });

export const colors =lightColors;
export const globalStyles = createGlobalStyles(lightColors);