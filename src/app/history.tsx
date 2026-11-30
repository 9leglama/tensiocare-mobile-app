import { useTheme } from '@/styles/ThemeContext';
import { API_URL, deleteToken, getToken } from '@/utils/api';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface SymptomEntry {
  symptom: string;
  hasSymptom: boolean | null;
  severity: number;
}

interface HealthLog {
  _id?: string;
  recordedAt?: string;
  createdAt?: string;
  riskLevel?: 'normal' | 'modere' | 'eleve' | 'urgence' | null;
  alertSent?: boolean;
  tension?: {
    systolique?: number;
    dyastolique?: number;
    diastolique?: number;
    pouls?: number;
    timestamp?: string;
  };
  symptoms?: SymptomEntry[];
}

// Sets how many readings load per page in the history list
const PAGE_SIZE = 20;

// Formats a reading timestamp into a readable French-Canadian date and time
function formatDate(item: HealthLog): string {
  const raw = item.recordedAt || item.createdAt || item.tension?.timestamp;
  if (!raw) return 'Date inconnue';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return String(raw);

  const datePart = date.toLocaleDateString('fr-CA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${datePart} · ${hours}:${minutes}`;
}

// Displays a paginated list of past blood pressure readings, symptoms, and alert flags
export default function HistoryScreen() {
  const { colors, globalStyles } = useTheme();
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const primary = colors?.primary || '#20C3AF';
  const textMuted = colors?.textMuted || '#838391';

  const fetchLogs = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      const res = await fetch(`${API_URL}/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        await deleteToken();
        router.replace('/login');
        return;
      }

      if (!res.ok) return;

      const data = await res.json();
      const rawLogs: HealthLog[] = Array.isArray(data) ? data : data.logs || [];
      setLogs(rawLogs);
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const onRefresh = () => {
    setRefreshing(true);
    setVisibleCount(PAGE_SIZE);
    fetchLogs();
  };

  const visibleLogs = logs.slice(0, visibleCount);
  const remaining = logs.length - visibleCount;

  const renderCard = ({ item }: { item: HealthLog }) => {
    const sys = item.tension?.systolique ?? '—';
    const dia = item.tension?.dyastolique ?? item.tension?.diastolique ?? '—';
    const pulse = item.tension?.pouls ?? '—';
    const activeSymptoms = (item.symptoms || []).filter((s) => s.hasSymptom === true);
    const alertColor =
      item.riskLevel === 'urgence' ? colors.danger : item.riskLevel === 'eleve' ? '#E07A2F' : undefined;

    return (
      <View
        style={[
          globalStyles.card,
          { marginBottom: 12, paddingVertical: 14 },
          item.alertSent && alertColor ? { borderLeftWidth: 4, borderLeftColor: alertColor } : null,
        ]}
      >
        {/* Date & Pulse */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          <Text style={[globalStyles.label, { marginBottom: 0 }]}>{formatDate(item)}</Text>
          <Text style={{ fontSize: 14, color: textMuted }}>{pulse} bpm</Text>
        </View>

        {/* Blood Pressure */}
        <Text style={[globalStyles.title, { fontSize: 24, marginBottom: 8 }]}>
          {sys} / {dia}{' '}
          <Text style={{ fontSize: 14, fontWeight: '400', color: textMuted }}>mmHg</Text>
        </Text>

        {/* Symptoms */}
        {activeSymptoms.length === 0 ? (
          <Text style={{ fontSize: 13, color: textMuted }}>Aucun symptôme</Text>
        ) : (
          <Text style={[globalStyles.body, { fontSize: 14 }]}>
            {activeSymptoms.map((s) => `${s.symptom} (${s.severity}/10)`).join(' · ')}
          </Text>
        )}

        {item.alertSent && (
          <Text
            style={{
              fontSize: 12,
              fontWeight: '600',
              color: alertColor || '#E07A2F',
              marginTop: 8,
            }}
          >
            Alerte envoyée au médecin
          </Text>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.screen}>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 24 }}>
        <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 20 }]}>
          Historique
        </Text>

        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={primary} />
          </View>
        ) : (
          <FlatList
            data={visibleLogs}
            keyExtractor={(item, index) => item._id || String(index)}
            renderItem={renderCard}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20, flexGrow: 1 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primary} />
            }
            ListFooterComponent={
              remaining > 0 ? (
                <TouchableOpacity
                  style={[globalStyles.buttonOutline, { marginTop: 4, marginBottom: 8 }]}
                  activeOpacity={0.75}
                  onPress={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  <Text style={globalStyles.buttonOutlineText}>
                    Voir plus ({remaining} restant{remaining > 1 ? 's' : ''})
                  </Text>
                </TouchableOpacity>
              ) : null
            }
            ListEmptyComponent={
              <View style={[globalStyles.card, { alignItems: 'center', paddingVertical: 32 }]}>
                <Text style={[globalStyles.body, { textAlign: 'center', marginBottom: 16 }]}>
                  Aucune mesure enregistrée pour le moment.
                </Text>
                <TouchableOpacity
                  style={[globalStyles.button, globalStyles.buttonCompact]}
                  activeOpacity={0.75}
                  onPress={() => router.push('/form')}
                >
                  <Text style={globalStyles.buttonText}>Prendre ma tension</Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}

        <View style={{ paddingVertical: 14 }}>
          <TouchableOpacity
            style={[globalStyles.button, { marginTop: 0 }]}
            activeOpacity={0.75}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          >
            <Text style={globalStyles.buttonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}