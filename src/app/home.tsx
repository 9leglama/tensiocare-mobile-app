import { useTheme } from '@/styles/ThemeContext';
import { router } from 'expo-router';
import React from 'react';
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Graphique from '../components/graphique';
import RiskCard from '../components/riskCard';

// Renders the main dashboard with risk status, trend chart, and navigation buttons
export default function Home() {
  const { globalStyles } = useTheme();

  return (
    <SafeAreaView style={globalStyles.screen}>
      <ScrollView contentContainerStyle={globalStyles.scrollCenter}>
        <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 24 }]}>
          Accueil
        </Text>

        <View style={{ width: '100%', marginBottom: 16 }}>
          <RiskCard />
        </View>

        <TouchableOpacity
          style={[globalStyles.button, { marginBottom: 16 }]}
          activeOpacity={0.75}
          onPress={() => router.push('/form')}
        >
          <Text style={globalStyles.buttonText}>Prendre ma tension</Text>
        </TouchableOpacity>

        <View style={{ width: '100%', marginBottom: 16 }}>
          <Graphique />
        </View>

        <View style={globalStyles.row}>
          <TouchableOpacity
            style={[globalStyles.buttonOutline, globalStyles.buttonCompact, { flex: 1 }]}
            activeOpacity={0.75}
            onPress={() => router.push('/history')}
            >
            <Text style={globalStyles.buttonOutlineText}>Historique</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[globalStyles.buttonOutline, globalStyles.buttonCompact, { flex: 1 }]}
            activeOpacity={0.75}
            onPress={() => router.push('/settings')}
          >
            <Text style={globalStyles.buttonOutlineText}>Paramètres</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}