import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

export type NotificationPayloadData = {
  screen?: string;
  orderId?: string;
  promoCode?: string;
  [key: string]: unknown;
};

/**
 * Konfigurasi agar notifikasi tetap muncul sebagai banner & bersuara
 * ketika aplikasi sedang dibuka (foreground).
 */
export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Memastikan Android Notification Channel tersedia (wajib Android 8.0+ / 13+)
 * sebelum meminta izin atau token push.
 */
export async function setupAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notifikasi PayCom',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FE6900',
      sound: 'default',
    });
  } catch (err) {
    // Beberapa versi Expo Go Android tidak menyediakan NotificationsChannelsProvider
    console.warn('[PayCom Notifications] setNotificationChannelAsync dilewati:', err);
  }
}

/**
 * Validasi perangkat fisik, meminta izin notifikasi,
 * dan mengambil ExponentPushToken unik untuk Push Jarak Jauh.
 */
export async function registerForPushNotificationsAsync(): Promise<{
  token: string | null;
  error: string | null;
}> {
  if (Platform.OS === 'web') {
    return {
      token: null,
      error: 'Push notification native hanya tersedia di perangkat fisik Android / iOS (Expo Go).',
    };
  }

  await setupAndroidNotificationChannel();

  if (!Device.isDevice) {
    return {
      token: null,
      error: 'Harus menggunakan perangkat fisik (HP) untuk mendapatkan ExponentPushToken.',
    };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return {
      token: null,
      error: 'Izin notifikasi ditolak oleh pengguna.',
    };
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    return {
      token: pushTokenData.data,
      error: null,
    };
  } catch (err: any) {
    return {
      token: null,
      error: err?.message || 'Gagal mengambil ExponentPushToken.',
    };
  }
}

/**
 * Memastikan izin notifikasi lokal sudah diberikan.
 */
export async function ensureLocalNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await setupAndroidNotificationChannel();
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Notifikasi Lokal Instan (trigger: null).
 */
export async function triggerInstantNotification(
  title: string,
  body: string,
  data?: NotificationPayloadData
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: data ?? {},
    },
    trigger: null,
  });
}

/**
 * Notifikasi Lokal Tertunda (mengembalikan notificationId untuk pembatalan).
 */
export async function scheduleDelayedNotification(
  title: string,
  body: string,
  seconds: number = 5,
  data?: NotificationPayloadData
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: data ?? {},
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
    },
  });
}

/**
 * Pengingat Harian Berulang (Codelab 1: SchedulableTriggerInputTypes.DAILY).
 */
export async function scheduleDailyReminder(
  hour: number,
  minute: number,
  title: string,
  body: string,
  data?: NotificationPayloadData
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: data ?? {},
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

/**
 * Membatalkan satu notifikasi terjadwal berdasarkan ID-nya (Codelab 2).
 */
export async function cancelNotificationById(notificationId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

/**
 * Membatalkan seluruh antrean notifikasi terjadwal & membersihkan tray.
 */
export async function clearAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

const ALLOWED_DEEP_ROUTES = new Set<string>([
  '/(tabs)',
  '/(tabs)/explore',
  '/(tabs)/simulation',
  '/(tabs)/profile',
  '/invoice',
  '/recommendations',
  '/notifications',
  '/camera',
]);

/**
 * Perutean dalam aplikasi saat notifikasi diketuk (Codelab 3).
 * Mengarahkan ke layar target dari payload `data.screen`, atau ke beranda jika kosong.
 */
export function routeFromNotificationData(
  data: Record<string, unknown> | undefined,
  navigate: (route: string) => void
): void {
  const targetScreen = typeof data?.screen === 'string' ? data.screen.trim() : '';
  if (targetScreen && ALLOWED_DEEP_ROUTES.has(targetScreen)) {
    navigate(targetScreen);
    return;
  }
  navigate('/(tabs)');
}
