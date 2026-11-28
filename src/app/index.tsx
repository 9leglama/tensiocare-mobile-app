import { useTheme } from '@/styles/ThemeContext';
import { getToken } from '@/utils/api';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

// Checks for a saved auth token on launch and redirects to home or login
export default function Index() {
  const { colors } = useTheme();

  useEffect(() => {
    const checkAuth = async () => {
      const token = await getToken();
      if (token) {
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    };
    checkAuth();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}