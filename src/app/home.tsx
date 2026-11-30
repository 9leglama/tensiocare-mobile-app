import { useTheme } from '@/styles/ThemeContext';
import { API_URL, getToken } from '@/utils/api';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Graphique from '../components/graphique';
import RiskCard from '../components/riskCard';

// Maps each patient risk group to its recommended number of daily measurements
const DAILY_TARGETS: Record<string, number> = {
  A: 2,
  B: 2,
  C: 2,
  D: 3,
  E1: 2,
  E2: 2,
  E3: 2,
};

// Sets how often the unread doctor message count refreshes while the dashboard is open
const MESSAGES_REFRESH_MS = 15000;

// Checks whether a timestamp falls on the user's current local calendar day
function isToday(rawDate: unknown): boolean {
  if (!rawDate) return false;
  const date = new Date(String(rawDate));
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

// Renders the main dashboard with risk status, trend chart, doctor messages, and navigation buttons
export default function Home() {
  const { colors, globalStyles } = useTheme();
  const [dailyProgress, setDailyProgress] = useState<{ count: number; target: number } | null>(
    null
  );
  const [unreadMessages, setUnreadMessages] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadProgress = async () => {
        try {
          const token = await getToken();
          if (!token) return;

          const headers = { Authorization: `Bearer ${token}` };
          const [meRes, logsRes] = await Promise.all([
            fetch(`${API_URL}/auth/me`, { headers }),
            fetch(`${API_URL}/logs`, { headers }),
          ]);

          if (!isActive || !meRes.ok || !logsRes.ok) return;

          const meData = await meRes.json();
          const logsData = await logsRes.json();
          const logs = Array.isArray(logsData) ? logsData : logsData.logs || [];

          const group = typeof meData?.group === 'string' ? meData.group.toUpperCase() : '';
          const target = DAILY_TARGETS[group] ?? 1;
          const count = logs.filter((item: any) =>
            isToday(item?.recordedAt || item?.createdAt || item?.tension?.timestamp)
          ).length;

          if (isActive) {
            setDailyProgress({ count, target });
          }
        } catch (err) {
          console.error('Failed to load daily measurement progress:', err);
        }
      };

      const loadUnreadMessages = async () => {
        try {
          const token = await getToken();
          if (!token) return;

          const res = await fetch(`${API_URL}/messages/mine/unread-count`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!isActive || !res.ok) return;

          const data = await res.json();
          setUnreadMessages(Number(data?.count) || 0);
        } catch (err) {
          console.error('Failed to load unread message count:', err);
        }
      };

      loadProgress();
      loadUnreadMessages();
      const messagesTimer = setInterval(loadUnreadMessages, MESSAGES_REFRESH_MS);

      return () => {
        isActive = false;
        clearInterval(messagesTimer);
      };
    }, [])
  );

  const buttonLabel = dailyProgress
    ? `Prendre ma tension (${dailyProgress.count}/${dailyProgress.target})`
    : 'Prendre ma tension';

  const messagesLabel =
    unreadMessages > 0 ? `Messages du médecin (${unreadMessages})` : 'Messages du médecin';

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
          <Text style={globalStyles.buttonText}>{buttonLabel}</Text>
        </TouchableOpacity>

        <View style={{ width: '100%', marginBottom: 16 }}>
          <Graphique />
        </View>

        <TouchableOpacity
          style={[
            globalStyles.buttonOutline,
            globalStyles.buttonCompact,
            { marginBottom: 14 },
            unreadMessages > 0 && { borderColor: colors.primary },
          ]}
          activeOpacity={0.75}
          onPress={() => router.push('/messages')}
        >
          <Text
            style={[
              globalStyles.buttonOutlineText,
              unreadMessages > 0 && { color: colors.primary },
            ]}
          >
            {messagesLabel}
          </Text>
        </TouchableOpacity>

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