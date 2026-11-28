import { useTheme } from '@/styles/ThemeContext';
import { API_URL, saveToken } from '@/utils/api';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Validates basic email format before submission
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Renders the login screen and stores the JWT token after authentication
export default function Login() {
  const { globalStyles } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const isPasswordValid = password.trim().length >= 8;
  const isValid = isEmailValid && isPasswordValid;

  const showEmailError = email.trim() !== '' && !isEmailValid;
  const showPasswordError = password.trim() !== '' && !isPasswordValid;

  const handleLogin = async () => {
    if (!isValid || isSubmitting) return;
    setIsSubmitting(true);
    setServerError('');

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || 'Courriel ou mot de passe incorrect.');
        return;
      }

      await saveToken(data.token);
      router.replace('/home');
    } catch (err: any) {
      console.error('Login error:', err);
      setServerError('Impossible de se connecter au serveur.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.screen}>
      <ScrollView contentContainerStyle={globalStyles.scrollCenter} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', alignItems: 'center', marginBottom: 28 }}>
          <Image
            source={require('@/assets/images/logo.png')}
            style={{ width: 200, height: 200, marginBottom: 16 }}
            resizeMode="contain"
          />
          <Text style={[globalStyles.title, { textAlign: 'center', marginBottom: 10 }]}>
            Connexion
          </Text>
          <Text style={[globalStyles.body, { textAlign: 'center' }]}>
            Connectez-vous pour accéder à votre suivi de tension.
          </Text>
        </View>

        <View style={{ width: '100%', marginBottom: 24 }}>
          <View style={globalStyles.field}>
            <Text style={globalStyles.label}>Courriel</Text>
            <TextInput
              style={globalStyles.input}
              value={email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(t) => {
                setEmail(t);
                if (serverError) setServerError('');
              }}
            />
          </View>

          <View style={globalStyles.field}>
            <Text style={globalStyles.label}>Mot de passe</Text>
            <TextInput
              style={globalStyles.input}
              value={password}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              onChangeText={(t) => {
                setPassword(t);
                if (serverError) setServerError('');
              }}
            />
          </View>

          {showEmailError && (
            <Text style={globalStyles.errorText}>Entrez une adresse courriel valide.</Text>
          )}
          {showPasswordError && (
            <Text style={globalStyles.errorText}>
              Le mot de passe doit contenir au moins 8 caractères.
            </Text>
          )}
          {serverError ? <Text style={globalStyles.errorText}>{serverError}</Text> : null}
        </View>

        <TouchableOpacity
          style={[
            globalStyles.button,
            (!isValid || isSubmitting) && globalStyles.buttonDisabled,
          ]}
          activeOpacity={0.75}
          disabled={!isValid || isSubmitting}
          onPress={handleLogin}
        >
          <Text style={globalStyles.buttonText}>
            {isSubmitting ? 'Connexion...' : 'Se connecter'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={globalStyles.buttonOutline}
          activeOpacity={0.75}
          onPress={() => router.push('/registration')}
        >
          <Text style={globalStyles.buttonOutlineText}>Créer un compte</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}