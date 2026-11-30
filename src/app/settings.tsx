import { useTheme } from '@/styles/ThemeContext';
import { API_URL, deleteToken, getToken } from '@/utils/api';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// Maps risk group codes to their full French titles
const GROUP_TITLES: Record<string, string> = {
  A: 'Groupe A · Prévention',
  B: 'Groupe B · Surveillance accrue',
  C: 'Groupe C · HTA connue suivie',
  D: 'Groupe D · Risque élevé',
  E1: 'Groupe E1 · Grossesse standard',
  E2: 'Groupe E2 · Grossesse à risque élevé',
  E3: 'Groupe E3 · Post-partum',
};

// Displays account details, risk group, theme switcher, logout, and icon credits
export default function SettingsScreen() {
  const { theme, setTheme, colors, globalStyles } = useTheme();
  const [email, setEmail] = useState('');
  const [groupTitle, setGroupTitle] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = await getToken();
        if (!token) {
          router.replace('/login');
          return;
        }

        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          await deleteToken();
          router.replace('/login');
          return;
        }

        const data = await res.json();
        setEmail(data.email || '');
        setGroupTitle(GROUP_TITLES[data.group] || data.group || 'Non défini');
      } catch (err) {
        console.error('Failed to load user info:', err);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const handleLogout = async () => {
    await deleteToken();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={globalStyles.screen}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 40 }}>
        <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 24 }]}>
          Paramètres
        </Text>

        <Text style={[globalStyles.label, { marginTop: 4 }]}>Compte</Text>
        <View style={[globalStyles.card, { marginBottom: 10 }]}>
          <Text style={globalStyles.label}>Courriel</Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
          ) : (
            <Text style={[globalStyles.sectionTitle, { marginBottom: 0 }]}>{email || '—'}</Text>
          )}
        </View>
        <TouchableOpacity
          style={[
            globalStyles.buttonOutline,
            { marginTop: 0, marginBottom: 20, borderColor: colors.danger },
          ]}
          activeOpacity={0.75}
          onPress={handleLogout}
        >
          <Text style={[globalStyles.buttonOutlineText, { color: colors.danger }]}>
            Se déconnecter
          </Text>
        </TouchableOpacity>

        <Text style={globalStyles.label}>Mon suivi</Text>
        <View style={[globalStyles.card, { marginBottom: 10 }]}>
          <Text style={globalStyles.label}>Votre groupe</Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
          ) : (
            <Text style={[globalStyles.sectionTitle, { marginBottom: 0 }]}>{groupTitle || '—'}</Text>
          )}
        </View>
        
        <Text style={globalStyles.label}>Thème</Text>
        <View style={[globalStyles.row, { marginBottom: 20 }]}>
          <TouchableOpacity
            style={[
              theme === 'light' ? globalStyles.button : globalStyles.buttonOutline,
              globalStyles.buttonCompact,
              { flex: 1, marginTop: 0 },
            ]}
            activeOpacity={0.75}
            onPress={() => setTheme('light')}
          >
            <Text
              style={
                theme === 'light' ? globalStyles.buttonText : globalStyles.buttonOutlineText
              }
            >
              Clair
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              theme === 'dark' ? globalStyles.button : globalStyles.buttonOutline,
              globalStyles.buttonCompact,
              { flex: 1, marginTop: 0 },
            ]}
            activeOpacity={0.75}
            onPress={() => setTheme('dark')}
          >
            <Text
              style={
                theme === 'dark' ? globalStyles.buttonText : globalStyles.buttonOutlineText
              }
            >
              Sombre
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[globalStyles.button, { marginTop: 24 }]}
          activeOpacity={0.75}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        >
          <Text style={globalStyles.buttonText}>Retour</Text>
        </TouchableOpacity>
          <View style={[globalStyles.card, { marginTop: 16 , marginBottom: 16}]}>
            <Text style={[globalStyles.sectionTitle, { marginBottom: 8 }]}>Crédits</Text>
            <Text style={[globalStyles.body, { fontSize: 13, marginBottom: 6 }]}>
              Icônes des symptômes créées par Magnific sur Flaticon.
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => Linking.openURL('https://www.flaticon.com/authors/magnific')}
            >
              <Text
                style={{
                  fontSize: 13,
                  color: colors.primary,
                  textDecorationLine: 'underline',
                }}
              >
                flaticon.com/authors/magnific
              </Text>
            </TouchableOpacity>
          </View>
      </ScrollView>
    </SafeAreaView>
  );
}