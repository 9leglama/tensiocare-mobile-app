import { useTheme } from '@/styles/ThemeContext';
import { API_URL, getToken } from '@/utils/api';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';

interface Mesure {
  systolique: number;
  diastolique: number;
  pouls: number;
  dateHeure: string;
  heure: string;
  timestamp: number;
}

type PeriodKey = '7d' | '30d' | '90d';

// Defines selectable timeframe filters displayed beneath the chart
const PERIOD_OPTIONS: { key: PeriodKey; label: string; days: number }[] = [
  { key: '7d', label: '7 jours', days: 7 },
  { key: '30d', label: '30 jours', days: 30 },
  { key: '90d', label: '3 mois', days: 90 },
];

// Limits the number of X-axis date labels shown on the chart
const MAX_LABELS = 5;

// Renders a systolic and diastolic blood pressure trend chart from historical logs
export default function Graphique() {
  const { colors, globalStyles } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [mesures, setMesures] = useState<Mesure[]>([]);
  const [period, setPeriod] = useState<PeriodKey>('30d');
  const [loading, setLoading] = useState(true);
  const [containerWidth, setContainerWidth] = useState(Math.max(windowWidth - 76, 260));

  useEffect(() => {
    setContainerWidth(Math.max(windowWidth - 76, 260));
  }, [windowWidth]);

  useFocusEffect(
  useCallback(() => {
    let isActive = true;

    const fetchHistory = async () => {
      try {
        const token = await getToken();
        if (!token) return;

        const res = await fetch(`${API_URL}/logs`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) return;

        const data = await res.json();
        const rawLogs = Array.isArray(data) ? data : data.logs || [];

        const parsed: Mesure[] = rawLogs
          .filter((item: any) => item?.tension)
          .reverse()
          .map((item: any) => {
            const t = item.tension;
            const date = new Date(item.recordedAt || item.createdAt || t.timestamp || Date.now());
            const validDate = !Number.isNaN(date.getTime());

            return {
              systolique: Number(t.systolique) || 0,
              diastolique: Number(t.dyastolique ?? t.diastolique) || 0,
              pouls: Number(t.pouls) || 0,
              dateHeure: validDate ? date.toLocaleString() : '',
              heure: validDate
                ? date.toLocaleDateString([], { day: '2-digit', month: '2-digit' })
                : '',
              timestamp: validDate ? date.getTime() : 0,
            };
          });

        if (isActive) {
          setMesures(parsed);
        }
      } catch (err) {
        console.error('Error fetching blood pressure history:', err);
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchHistory();

    return () => {
      isActive = false;
    };
  }, [])
);

  const primary = colors?.primary || '#20C3AF';
  const secondary = colors?.secondary || '#E05A47';
  const surface = colors?.surface || '#FFFFFF';
  const surfaceTint = colors?.surfaceTint || surface;
  const textMuted = colors?.textMuted || '#838391';
  const border = colors?.border || '#E2E2E8';

  if (loading) {
    return (
      <View
        style={[
          globalStyles.card,
          { height: 240, justifyContent: 'center', alignItems: 'center', marginBottom: 0 },
        ]}
      >
        <ActivityIndicator color={primary} />
      </View>
    );
  }

  const selectedDays = PERIOD_OPTIONS.find((p) => p.key === period)?.days ?? 30;
  const cutoffMs = Date.now() - selectedDays * 24 * 60 * 60 * 1000;
  const filteredMesures = mesures.filter((m) => m.timestamp >= cutoffMs);

  const isEmpty = filteredMesures.length === 0;

  let rawLabels = filteredMesures.map((m) => m.heure);
  let systData = filteredMesures.map((m) => m.systolique);
  let diastData = filteredMesures.map((m) => m.diastolique);

  if (filteredMesures.length === 1) {
    rawLabels = [filteredMesures[0].heure, filteredMesures[0].heure];
    systData = [filteredMesures[0].systolique, filteredMesures[0].systolique];
    diastData = [filteredMesures[0].diastolique, filteredMesures[0].diastolique];
  }

  // Thin out X-axis labels so they stay readable as values grow
  const step = Math.max(1, Math.ceil(rawLabels.length / MAX_LABELS));
  const labels = rawLabels.map((label, index) => {
    const isLast = index === rawLabels.length - 1;
    const isStep = index % step === 0 && index < rawLabels.length - step / 2;
    return index === 0 || isLast || isStep ? label : '';
  });

  const strokeWidth = filteredMesures.length > 20 ? 2 : 3;
  const dotRadius = filteredMesures.length > 15 ? '2' : '4';

  const chartData = isEmpty
    ? {
        labels: ['--/--', '--/--'],
        datasets: [
          {
            data: [60, 140],
            color: () => 'rgba(0, 0, 0, 0)',
            strokeWidth: 0,
          },
        ],
      }
    : {
        labels,
        datasets: [
          {
            data: systData,
            color: () => secondary,
            strokeWidth,
          },
          {
            data: diastData,
            color: () => primary,
            strokeWidth,
          },
        ],
      };

  return (
    <View
      style={[globalStyles.card, { paddingHorizontal: 14, paddingVertical: 18, marginBottom: 0 }]}
      onLayout={(e) => {
        const innerWidth = Math.floor(e.nativeEvent.layout.width - 28);
        if (innerWidth > 100 && Math.abs(innerWidth - containerWidth) > 4) {
          setContainerWidth(innerWidth);
        }
      }}
    >
      <View style={[globalStyles.row, { marginBottom: 14, paddingHorizontal: 4 }]}>
        <Text style={[globalStyles.sectionTitle, { marginBottom: 0 }]}>
          Évolution de la tension
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, backgroundColor: secondary }} />
            <Text style={{ fontSize: 12, color: textMuted }}>SYS</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, backgroundColor: primary }} />
            <Text style={{ fontSize: 12, color: textMuted }}>DIA</Text>
          </View>
        </View>
      </View>

      <LineChart
        data={chartData}
        width={containerWidth}
        height={210}
        withDots={!isEmpty && filteredMesures.length <= 25}
        withShadow={false}
        chartConfig={{
          backgroundColor: surfaceTint,
          backgroundGradientFrom: surfaceTint,
          backgroundGradientTo: surfaceTint,
          decimalPlaces: 0,
          color: () => primary,
          labelColor: () => textMuted,
          propsForBackgroundLines: {
            strokeDasharray: '',
            stroke: border,
          },
          propsForDots: {
            r: dotRadius,
            strokeWidth: '2',
            stroke: surface,
          },
        }}
        bezier={!isEmpty}
        style={{ borderRadius: 0 }}
      />

      {isEmpty && (
        <Text style={[globalStyles.body, { textAlign: 'center', marginTop: 6, fontSize: 13 }]}>
          {mesures.length === 0
            ? 'Aucune mesure enregistrée'
            : 'Aucune mesure sur cette période'}
        </Text>
      )}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {PERIOD_OPTIONS.map((opt) => {
          const isSelected = period === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.75}
              onPress={() => setPeriod(opt.key)}
              style={{
                flex: 1,
                height: 34,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isSelected ? primary : surface,
                borderWidth: 1,
                borderColor: isSelected ? primary : border,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: isSelected ? '#FFFFFF' : textMuted,
                }}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}