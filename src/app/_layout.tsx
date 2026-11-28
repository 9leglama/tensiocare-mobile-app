import { ThemeProvider } from '@/styles/ThemeContext';
import { Stack } from 'expo-router';

// Wraps the Expo Router stack navigator with the app theme provider
export default function RootLayout() {
  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}