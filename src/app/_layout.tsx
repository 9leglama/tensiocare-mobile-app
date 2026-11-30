import { ThemeProvider } from '@/styles/ThemeContext';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';

// Wraps the Expo Router stack navigator with the app theme provider.
// The <Head> title only shows in the browser tab of the web build.
export default function RootLayout() {
  return (
    <ThemeProvider>
      <Head>
        <title>TensioCare</title>
      </Head>
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}