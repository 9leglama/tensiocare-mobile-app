import { useTheme } from '@/styles/ThemeContext';
import { API_URL, getToken } from '@/utils/api';
import { evaluateRisk, RiskResult } from '@/utils/riskEvaluation';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

interface PatientAlert {
  _id: string;
  healthLogId: string;
  status: 'unread' | 'read' | 'acknowledged' | 'resolved';
  doctorNote?: string;
}

// Maps MongoDB alert statuses to French labels displayed on the risk card
const ALERT_STATUS_LABELS: Record<PatientAlert['status'], string> = {
  unread: 'Notification envoyée au médecin (en attente)',
  read: 'Notification vue par votre médecin',
  acknowledged: 'Prise en charge par votre médecin',
  resolved: 'Alerte résolue par votre médecin',
};

// Displays the latest reading's risk level and live doctor alert status on the home screen
export default function RiskCard() {
  const { colors, globalStyles } = useTheme();
  const [risk, setRisk] = useState<RiskResult | null>(null);
  const [derniereTension, setDerniereTension] = useState<string>('');
  const [latestAlert, setLatestAlert] = useState<PatientAlert | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchLatest = async () => {
        try {
          const token = await getToken();
          if (!token) return;

          const authHeaders = { Authorization: `Bearer ${token}` };
          const [logsRes, meRes, alertsRes] = await Promise.all([
            fetch(`${API_URL}/logs`, { headers: authHeaders }),
            fetch(`${API_URL}/auth/me`, { headers: authHeaders }),
            fetch(`${API_URL}/alerts/mine`, { headers: authHeaders }),
          ]);
          if (!logsRes.ok) return;

          const data = await logsRes.json();
          const logs = Array.isArray(data) ? data : data.logs || [];
          const latest = logs.find((item: any) => item?.tension);

          let userGroup: string | undefined;
          if (meRes.ok) {
            const meData = await meRes.json();
            userGroup = meData?.group;
          }

          let alerts: PatientAlert[] = [];
          if (alertsRes.ok) {
            const alertsData = await alertsRes.json();
            if (Array.isArray(alertsData)) alerts = alertsData;
          }

          if (!isActive) return;

          if (!latest) {
            setRisk(null);
            setDerniereTension('');
            setLatestAlert(null);
            return;
          }

          const sys = Number(latest.tension.systolique) || 0;
          const dia = Number(latest.tension.dyastolique ?? latest.tension.diastolique) || 0;

          const matchedAlert =
            alerts.find(
              (a) =>
                (latest._id && a.healthLogId === latest._id) ||
                (latest.alertId && a._id === latest.alertId)
            ) || null;

          setDerniereTension(`${sys} / ${dia} mmHg`);
          setRisk(evaluateRisk(sys, dia, latest.symptoms || [], userGroup));
          setLatestAlert(matchedAlert);
        } catch (err) {
          console.error('Erreur lors de la récupération du risque :', err);
        } finally {
          if (isActive) setLoading(false);
        }
      };

      fetchLatest();
      return () => {
        isActive = false;
      };
    }, [])
  );

  if (loading) {
    return (
      <View style={[globalStyles.card, { alignItems: 'center', paddingVertical: 20 }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!risk) {
    return (
      <View style={[globalStyles.card, { marginBottom: 0 }]}>
        <Text style={[globalStyles.sectionTitle, { marginBottom: 4 }]}>Niveau de risque</Text>
        <Text style={[globalStyles.body, { fontSize: 14, color: colors.textMuted }]}>
          Enregistrez une première mesure pour évaluer votre niveau de risque.
        </Text>
      </View>
    );
  }

  const accentColor = risk.level === 'urgence' ? colors.danger : risk.color;

  return (
    <View
      style={[
        globalStyles.card,
        {
          marginBottom: 0,
          borderLeftWidth: 5,
          borderLeftColor: accentColor,
        },
      ]}
    >
      <View style={[globalStyles.row, { marginBottom: 6 }]}>
        <Text style={[globalStyles.sectionTitle, { marginBottom: 0 }]}>{risk.title}</Text>
        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textMuted }}>
          {derniereTension}
        </Text>
      </View>

      <Text style={[globalStyles.body, { fontSize: 14 }]}>{risk.message}</Text>

      {latestAlert && (
        <View style={{ marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.danger }}>
            {ALERT_STATUS_LABELS[latestAlert.status] || 'Notification envoyée au médecin'}
          </Text>
          {latestAlert.doctorNote ? (
            <Text style={[globalStyles.body, { fontSize: 14, marginTop: 4 }]}>
              Note du médecin : {latestAlert.doctorNote}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}