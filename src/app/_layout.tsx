import '../global.css';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, Text, TextInput, View } from 'react-native';
import { DefaultTheme, ThemeProvider, Stack, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import PayComLogo from '@/components/PayComLogo';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { BuildProvider } from '../context/BuildContext';
import {
  configureNotificationHandler,
  routeFromNotificationData,
} from '../services/notificationService';

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

const PayComLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#FE6900',
    background: '#FFFFFF',
    card: '#FFFFFF',
    text: '#1A1A1A',
    border: '#EAEAEA',
    notification: '#FE6900',
  },
};

function RootLayoutNav() {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const handledColdStartIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    const inAuthScreen = segments[0] === 'login' || segments[0] === 'register';

    if (!session && !inAuthScreen) {
      router.replace('/login');
    } else if (session && inAuthScreen) {
      router.replace('/(tabs)');
    }
  }, [session, isLoading, segments, router]);

  // Siklus Hidup Notifikasi & Deep Linking (Foreground, Background, Cold-Start)
  useEffect(() => {
    if (Platform.OS === 'web' || isLoading || !session) return;

    let isMounted = true;

    // 1. Cold-Start: cek apakah app dibuka dari ketukan notifikasi saat mati total
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!isMounted || !response) return;
      const notifId = response.notification.request.identifier;
      if (handledColdStartIdRef.current === notifId) return;
      handledColdStartIdRef.current = notifId;

      const data = response.notification.request.content.data as Record<string, unknown>;
      routeFromNotificationData(data, (targetRoute) => {
        router.push(targetRoute as any);
      });
    });

    // 2. Foreground: listener saat notifikasi tiba ketika aplikasi sedang dibuka
    const notificationListener = Notifications.addNotificationReceivedListener((notification) => {
      console.log('[PayCom Foreground Notification]', notification.request.content.title);
    });

    // 3. Background / Tap: listener saat pengguna mengetuk banner notifikasi
    const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown>;
      routeFromNotificationData(data, (targetRoute) => {
        router.push(targetRoute as any);
      });
    });

    // Cleanup wajib untuk mencegah memory leak & zombie listener
    return () => {
      isMounted = false;
      notificationListener.remove();
      responseListener.remove();
    };
  }, [session, isLoading, router]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-white items-center justify-center gap-4">
        <PayComLogo variant="orange" size="lg" />
        <ActivityIndicator size="small" color="#FE6900" />
        <Text className="text-[13px] text-[#6A6A6A] font-medium">
          Memulihkan sesi akun PayCom...
        </Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FFFFFF' },
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{
          title: 'PayCom Studio',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="invoice"
        options={{
          title: 'Invoice Rakitan PC',
          presentation: 'modal',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="camera"
        options={{
          title: 'Kamera PayCom',
          presentation: 'modal',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="recommendations"
        options={{
          title: 'Rekomendasi Rakitan PC',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          title: 'Pusat Notifikasi',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="login"
        options={{
          title: 'Masuk Akun PayCom',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="register"
        options={{
          title: 'Daftar Akun PayCom',
          headerShown: false,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter: require('../../assets/fonts/Inter-Regular.ttf'),
    'Inter-Regular': require('../../assets/fonts/Inter-Regular.ttf'),
    'Inter-Medium': require('../../assets/fonts/Inter-Medium.ttf'),
    'Inter-SemiBold': require('../../assets/fonts/Inter-SemiBold.ttf'),
    'Inter-Bold': require('../../assets/fonts/Inter-Bold.ttf'),
  });

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync('#FFFFFF');
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      if (fontsLoaded) {
        const textAny = Text as any;
        textAny.defaultProps = textAny.defaultProps || {};
        textAny.defaultProps.style = [{ fontFamily: 'Inter-Regular' }, textAny.defaultProps.style];

        const inputAny = TextInput as any;
        inputAny.defaultProps = inputAny.defaultProps || {};
        inputAny.defaultProps.style = [{ fontFamily: 'Inter-Regular' }, inputAny.defaultProps.style];
      }
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider value={PayComLightTheme}>
      <StatusBar style="dark" />
      <AuthProvider>
        <BuildProvider>
          <AnimatedSplashOverlay />
          <RootLayoutNav />
        </BuildProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
