import { useTheme } from '@/styles/ThemeContext';
import { API_URL, deleteToken, getToken } from '@/utils/api';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ChatMessage {
  _id: string;
  sender: 'patient' | 'doctor';
  text: string;
  doctorName?: string;
  readAt?: string | null;
  createdAt: string;
}

// Sets how often the conversation refreshes while the screen is open
const REFRESH_MS = 5000;

// Caps the length of a single message, matching the backend limit
const MAX_LENGTH = 1000;

// Formats a message date as "Aujourd'hui", "Hier", or a short French-Canadian date
function formatDay(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';

  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysAgo = Math.round((startOf(new Date()) - startOf(date)) / 86400000);
  if (daysAgo === 0) return "Aujourd'hui";
  if (daysAgo === 1) return 'Hier';

  return date.toLocaleDateString('fr-CA', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Formats a message timestamp as a 24-hour clock time
function formatTime(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Builds a short fingerprint of the conversation to skip re-rendering when nothing changed
function signature(list: ChatMessage[]): string {
  return list.map((m) => `${m._id}:${m.readAt ? 1 : 0}`).join('|');
}

// Displays the conversation between the patient and their doctor, with a message composer
export default function MessagesScreen() {
  const { colors, globalStyles } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const lastSignature = useRef('');

  const fetchMessages = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(`${API_URL}/messages/mine`, { headers });

      if (res.status === 401) {
        await deleteToken();
        router.replace('/login');
        return;
      }
      if (!res.ok) {
        setError('Impossible de charger les messages.');
        return;
      }

      const data = await res.json();
      const list: ChatMessage[] = Array.isArray(data) ? data : [];

      if (signature(list) !== lastSignature.current) {
        lastSignature.current = signature(list);
        setMessages(list);
      }
      setError('');

      // Tells the doctor portal that the patient has seen the doctor's messages
      if (list.some((m) => m.sender === 'doctor' && !m.readAt)) {
        fetch(`${API_URL}/messages/mine/read`, { method: 'PATCH', headers }).catch(() => {});
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
      setError('Impossible de se connecter au serveur.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMessages();
      const timer = setInterval(fetchMessages, REFRESH_MS);
      return () => clearInterval(timer);
    }, [fetchMessages])
  );

  const text = draft.trim();
  const canSend = text.length > 0 && !sending;

  const handleSend = async () => {
    if (!canSend) return;
    setSending(true);
    setError('');

    try {
      const token = await getToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      const res = await fetch(`${API_URL}/messages/mine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text }),
      });

      if (res.status === 401) {
        await deleteToken();
        router.replace('/login');
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Le message n'a pas pu être envoyé.");
        return;
      }

      setDraft('');
      await fetchMessages();
    } catch (err) {
      console.error('Failed to send message:', err);
      setError('Impossible de se connecter au serveur.');
    } finally {
      setSending(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  };

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
    const mine = item.sender === 'patient';
    const previous = messages[index - 1];
    const day = formatDay(item.createdAt);
    const showDay = !previous || formatDay(previous.createdAt) !== day;
    const showDoctorName = !mine && !!item.doctorName && (showDay || previous?.sender !== 'doctor');

    return (
      <View>
        {showDay && (
          <Text style={[globalStyles.label, { textAlign: 'center', marginTop: 8, marginBottom: 12 }]}>
            {day}
          </Text>
        )}

        <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
          {showDoctorName && (
            <Text style={[globalStyles.label, { fontSize: 12, marginBottom: 4 }]}>
              {item.doctorName}
            </Text>
          )}

          <View
            style={{
              maxWidth: '84%',
              paddingVertical: 10,
              paddingHorizontal: 14,
              backgroundColor: mine ? colors.primary : colors.surfaceTint,
            }}
          >
            <Text style={[globalStyles.body, { color: mine ? '#FFFFFF' : colors.text }]}>
              {item.text}
            </Text>
          </View>

          <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
            {formatTime(item.createdAt)}
            {mine && item.readAt ? ' · Lu' : ''}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.screen} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 24 }}>
          <View style={[globalStyles.row, { marginBottom: 12 }]}>
            <TouchableOpacity
              style={[globalStyles.buttonOutline, globalStyles.buttonCompact, { width: 96 }]}
              activeOpacity={0.75}
              onPress={handleBack}
            >
              <Text style={globalStyles.buttonOutlineText}>Retour</Text>
            </TouchableOpacity>

            <Text style={[globalStyles.title, { flex: 1, textAlign: 'center', marginBottom: 0 }]}>
              Messages
            </Text>

            {/* Balances the back button so the title stays centered */}
            <View style={{ width: 96 }} />
          </View>

          <Text style={[globalStyles.body, { fontSize: 13, textAlign: 'center', marginBottom: 12 }]}>
            Votre médecin vous répond dès que possible. En cas d&apos;urgence, appelez les secours.
          </Text>

          {loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <FlatList
              ref={listRef}
              style={{ flex: 1 }}
              data={messages}
              keyExtractor={(item) => item._id}
              renderItem={renderMessage}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 12, flexGrow: 1 }}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
              ListEmptyComponent={
                <View style={[globalStyles.card, { alignItems: 'center', paddingVertical: 32 }]}>
                  <Text style={[globalStyles.body, { textAlign: 'center' }]}>
                    Aucun message pour le moment. Écrivez à votre médecin : sa réponse
                    s&apos;affichera ici.
                  </Text>
                </View>
              }
            />
          )}

          {error ? <Text style={[globalStyles.errorText, { marginBottom: 6 }]}>{error}</Text> : null}

          <View style={[globalStyles.row, { gap: 10, paddingVertical: 14 }]}>
            <TextInput
              style={[globalStyles.input, { flex: 1 }]}
              value={draft}
              placeholder="Écrire un message"
              placeholderTextColor={colors.disabledText}
              maxLength={MAX_LENGTH}
              returnKeyType="send"
              onChangeText={setDraft}
              onSubmitEditing={handleSend}
            />

            <TouchableOpacity
              style={[
                globalStyles.button,
                { width: 110, marginTop: 0 },
                !canSend && globalStyles.buttonDisabled,
              ]}
              activeOpacity={0.75}
              disabled={!canSend}
              onPress={handleSend}
            >
              <Text style={globalStyles.buttonText}>{sending ? 'Envoi...' : 'Envoyer'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
