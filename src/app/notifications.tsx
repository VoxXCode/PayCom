import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import { useBuild } from '../context/BuildContext';
import {
  ensureLocalNotificationPermission,
  triggerInstantNotification,
  scheduleDelayedNotification,
  scheduleDailyReminder,
  cancelNotificationById,
  clearAllNotifications,
  registerForPushNotificationsAsync,
} from '../services/notificationService';

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { filledCount, totalPrice, formatRupiah, triggerHaptic } = useBuild();

  const [scheduledId, setScheduledId] = useState<string | null>(null);
  const [dailyId, setDailyId] = useState<string | null>(null);
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [isFetchingToken, setIsFetchingToken] = useState<boolean>(false);
  const [tokenCopied, setTokenCopied] = useState<boolean>(false);
  const [jsonCopied, setJsonCopied] = useState<boolean>(false);
  const [lastForegroundNotif, setLastForegroundNotif] = useState<{
    title: string;
    body: string;
    data: string;
  } | null>(null);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jsonCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (jsonCopyTimerRef.current) clearTimeout(jsonCopyTimerRef.current);
    };
  }, []);

  // Dengarkan notifikasi yang masuk saat layar ini terbuka (Foreground)
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const content = notification.request.content;
      setLastForegroundNotif({
        title: content.title || 'Notifikasi Masuk',
        body: content.body || '-',
        data: JSON.stringify(content.data || {}),
      });
    });

    return () => {
      sub.remove();
    };
  }, []);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const handleTriggerInstant = useCallback(async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Khusus Perangkat Mobile',
        'Notifikasi lokal & push berjalan di Expo Go (Android / iOS).'
      );
      return;
    }

    try {
      const granted = await ensureLocalNotificationPermission();
      if (!granted) {
        Alert.alert('Izin Ditolak', 'Izinkan notifikasi di pengaturan perangkat.');
        return;
      }

      await triggerInstantNotification(
        'Promo Rakitan PayCom!',
        filledCount > 0
          ? `Rakitanmu (${filledCount} part, ${formatRupiah(totalPrice)}) siap checkout dengan voucher NEONPC2025.`
          : 'Voucher NEONPC2025 (-Rp 500.000) aktif untuk rakitan PC barumu!',
        { screen: '/(tabs)/explore', promoCode: 'NEONPC2025' }
      );
      void triggerHaptic('success');
    } catch (err: any) {
      Alert.alert('Gagal Mengirim Notifikasi', err?.message || 'Terjadi kesalahan pada modul notifikasi.');
    }
  }, [filledCount, formatRupiah, totalPrice, triggerHaptic]);

  const handleSchedule5Seconds = useCallback(async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Khusus Perangkat Mobile',
        'Penjadwalan notifikasi berjalan di Expo Go (Android / iOS).'
      );
      return;
    }

    try {
      const granted = await ensureLocalNotificationPermission();
      if (!granted) {
        Alert.alert('Izin Ditolak', 'Izinkan notifikasi di pengaturan perangkat.');
        return;
      }

      const id = await scheduleDelayedNotification(
        'Waktunya Cek Invoice PayCom',
        'Ketuk notifikasi ini untuk langsung membuka halaman Invoice #PC-8891.',
        5,
        { screen: '/invoice', orderId: 'PC-8891' }
      );
      setScheduledId(id);
      void triggerHaptic('light');
      Alert.alert(
        'Notifikasi Dijadwalkan',
        `Notifikasi akan muncul dalam 5 detik.\nID: ${id}`
      );
    } catch (err: any) {
      Alert.alert('Gagal Menjadwalkan', err?.message || 'Terjadi kesalahan pada modul notifikasi.');
    }
  }, [triggerHaptic]);

  const handleScheduleDaily = useCallback(async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Khusus Perangkat Mobile',
        'Pengingat harian berjalan di Expo Go (Android / iOS).'
      );
      return;
    }

    try {
      const granted = await ensureLocalNotificationPermission();
      if (!granted) {
        Alert.alert('Izin Ditolak', 'Izinkan notifikasi di pengaturan perangkat.');
        return;
      }

      const id = await scheduleDailyReminder(
        12,
        0,
        'Cek Update Harga Part PC',
        'Lihat rekomendasi rakitan PC terbaik hari ini di PayCom Studio.',
        { screen: '/recommendations' }
      );
      setDailyId(id);
      void triggerHaptic('success');
      Alert.alert(
        'Pengingat Harian Aktif',
        `Notifikasi harian diatur setiap pukul 12:00.\nID: ${id}`
      );
    } catch (err: any) {
      Alert.alert('Gagal Menjadwalkan Harian', err?.message || 'Terjadi kesalahan pada modul notifikasi.');
    }
  }, [triggerHaptic]);

  const handleCancelScheduled = useCallback(async () => {
    const targetId = scheduledId || dailyId;
    if (!targetId) {
      Alert.alert('Belum Ada Jadwal', 'Jadwalkan notifikasi 5 detik atau harian terlebih dahulu.');
      return;
    }
    await cancelNotificationById(targetId);
    if (targetId === scheduledId) setScheduledId(null);
    if (targetId === dailyId) setDailyId(null);
    void triggerHaptic('warning');
    Alert.alert('Dibatalkan', `Notifikasi terjadwal (${targetId}) berhasil dibatalkan.`);
  }, [dailyId, scheduledId, triggerHaptic]);

  const handleClearAll = useCallback(async () => {
    await clearAllNotifications();
    setScheduledId(null);
    setDailyId(null);
    void triggerHaptic('warning');
    Alert.alert('Bersih', 'Semua notifikasi terjadwal dan tray telah dibersihkan.');
  }, [triggerHaptic]);

  const handleRegisterPushToken = useCallback(async () => {
    if (isFetchingToken) return;
    setIsFetchingToken(true);
    setTokenError(null);

    try {
      const result = await registerForPushNotificationsAsync();
      if (result.error) {
        setTokenError(result.error);
        setExpoPushToken(null);
      } else if (result.token) {
        setExpoPushToken(result.token);
        void triggerHaptic('success');
      }
    } finally {
      setIsFetchingToken(false);
    }
  }, [isFetchingToken, triggerHaptic]);

  const handleCopyToken = useCallback(async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    await triggerHaptic('success');
    setTokenCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setTokenCopied(false), 2000);
  }, [expoPushToken, triggerHaptic]);

  const sampleJsonPayload = '{"screen":"/invoice","orderId":"PC-8891"}';

  const handleCopyJsonPayload = useCallback(async () => {
    await Clipboard.setStringAsync(sampleJsonPayload);
    await triggerHaptic('success');
    setJsonCopied(true);
    if (jsonCopyTimerRef.current) clearTimeout(jsonCopyTimerRef.current);
    jsonCopyTimerRef.current = setTimeout(() => setJsonCopied(false), 2000);
  }, [triggerHaptic]);

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: Math.max(insets.top, 14) }}>
      <StatusBar style="dark" />

      <View className="w-full max-w-[460px] self-center flex-1">
        {/* Header */}
        <View className="h-14 px-5 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={handleClose}
            accessibilityLabel="Kembali"
            className="w-11 h-11 rounded-full bg-[#F5F5F5] items-center justify-center"
          >
            <MaterialIcons name="chevron-left" size={26} color="#1A1A1A" />
          </TouchableOpacity>

          <Text className="text-[17px] font-semibold text-[#1A1A1A]">
            Pusat <Text className="text-[#FE6900]">Notifikasi</Text>
          </Text>

          <View className="w-11" />
        </View>

        <ScrollView
          className="flex-1 px-5 pt-2"
          contentContainerStyle={{
            gap: 14,
            paddingBottom: Math.max(insets.bottom, 24) + 20,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Section 1: Notifikasi Lokal & Terjadwal */}
          <View className="rounded-[20px] bg-[#F5F5F5] p-4 gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-[15px] font-semibold text-[#1A1A1A]">
                Notifikasi Lokal & Terjadwal
              </Text>
              {(scheduledId || dailyId) && (
                <View className="px-2.5 py-0.5 rounded-full bg-[#FFF3EB]">
                  <Text className="text-[10px] font-semibold text-[#FE6900]">Aktif</Text>
                </View>
              )}
            </View>

            <Text className="text-[12px] text-[#6A6A6A] leading-relaxed">
              Uji notifikasi instan, timer 5 detik (deep link ke Invoice), pengingat harian, dan pembatalan terjadwal.
            </Text>

            <TouchableOpacity
              onPress={handleTriggerInstant}
              activeOpacity={0.85}
              className="h-12 rounded-2xl bg-[#FE6900] items-center justify-center"
            >
              <Text className="text-[13px] font-bold text-white">Kirim Notifikasi Instan</Text>
            </TouchableOpacity>

            <View className="flex-row gap-2.5">
              <TouchableOpacity
                onPress={handleSchedule5Seconds}
                activeOpacity={0.85}
                className="flex-1 h-12 rounded-2xl bg-[#1A1A1A] items-center justify-center"
              >
                <Text className="text-[12px] font-semibold text-white">Tunda 5 Detik</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleScheduleDaily}
                activeOpacity={0.85}
                className="flex-1 h-12 rounded-2xl bg-white border border-[#E5E5E5] items-center justify-center"
              >
                <Text className="text-[12px] font-semibold text-[#1A1A1A]">Harian 12:00</Text>
              </TouchableOpacity>
            </View>

            {(scheduledId || dailyId) && (
              <View className="p-3 rounded-xl bg-white gap-1">
                <Text className="text-[10px] font-semibold text-[#6A6A6A] uppercase">
                  ID Notifikasi Terjadwal
                </Text>
                <Text className="text-[11px] font-mono text-[#1A1A1A]" numberOfLines={1}>
                  {scheduledId || dailyId}
                </Text>
              </View>
            )}

            <View className="flex-row gap-2.5">
              <TouchableOpacity
                onPress={handleCancelScheduled}
                activeOpacity={0.8}
                className="flex-1 h-11 rounded-xl bg-white border border-[#E5E5E5] items-center justify-center"
              >
                <Text className="text-[12px] font-semibold text-[#1A1A1A]">
                  Batalkan Terjadwal
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleClearAll}
                activeOpacity={0.8}
                className="flex-1 h-11 rounded-xl bg-[#FEF2F2] items-center justify-center"
              >
                <Text className="text-[12px] font-semibold text-[#DC2626]">
                  Bersihkan Semua
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Section 2: Remote Push & ExponentPushToken */}
          <View className="rounded-[20px] bg-[#F5F5F5] p-4 gap-3">
            <Text className="text-[15px] font-semibold text-[#1A1A1A]">
              Push Jarak Jauh (Expo Push)
            </Text>

            <Text className="text-[12px] text-[#6A6A6A] leading-relaxed">
              Daftarkan perangkat fisik untuk memperoleh ExponentPushToken unik dan uji lewat{' '}
              <Text className="font-semibold text-[#1A1A1A]">expo.dev/notifications</Text>.
            </Text>

            <TouchableOpacity
              onPress={handleRegisterPushToken}
              disabled={isFetchingToken}
              activeOpacity={0.85}
              className="h-12 rounded-2xl bg-[#1A1A1A] flex-row items-center justify-center gap-2"
              style={{ opacity: isFetchingToken ? 0.65 : 1 }}
            >
              {isFetchingToken && <ActivityIndicator size="small" color="#FFFFFF" />}
              <Text className="text-[13px] font-semibold text-white">
                {isFetchingToken ? 'Mengambil Token...' : 'Dapatkan ExponentPushToken'}
              </Text>
            </TouchableOpacity>

            {tokenError && (
              <View className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
                <Text className="text-[12px] text-[#B91C1C] leading-relaxed">{tokenError}</Text>
              </View>
            )}

            {expoPushToken && (
              <View className="p-3.5 rounded-2xl bg-white gap-2.5">
                <Text className="text-[10px] font-semibold text-[#6A6A6A] uppercase">
                  Token Perangkat Kamu
                </Text>
                <Text className="text-[12px] font-mono text-[#1A1A1A]" selectable>
                  {expoPushToken}
                </Text>
                <TouchableOpacity
                  onPress={handleCopyToken}
                  activeOpacity={0.82}
                  className="h-11 rounded-xl bg-[#FFF3EB] items-center justify-center"
                >
                  <Text
                    className="text-[12px] font-semibold"
                    style={{ color: tokenCopied ? '#22C55E' : '#FE6900' }}
                  >
                    {tokenCopied ? 'Token Disalin!' : 'Salin Token Push'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Single Clean Copyable Data (JSON string) Card */}
            <View className="p-3.5 rounded-2xl bg-white gap-2.5">
              <Text className="text-[11px] font-semibold text-[#6A6A6A] uppercase">
                Data (JSON string)
              </Text>
              <Text className="text-[12px] font-mono text-[#1A1A1A]" selectable>
                {sampleJsonPayload}
              </Text>
              <TouchableOpacity
                onPress={handleCopyJsonPayload}
                activeOpacity={0.82}
                className="h-11 rounded-xl items-center justify-center"
                style={{
                  backgroundColor: jsonCopied ? '#ECFDF5' : '#FFF3EB',
                }}
              >
                <Text
                  className="text-[12px] font-semibold"
                  style={{ color: jsonCopied ? '#22C55E' : '#FE6900' }}
                >
                  {jsonCopied ? 'JSON Disalin!' : 'Salin Data JSON'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Section 3: Foreground Notification Listener Log */}
          <View className="rounded-[20px] bg-white border border-[#ECECEC] p-4 gap-2">
            <Text className="text-[14px] font-semibold text-[#1A1A1A]">
              Notifikasi Terakhir Diterima
            </Text>
            {lastForegroundNotif ? (
              <View className="p-3 rounded-xl bg-[#F5F5F5] gap-1">
                <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                  {lastForegroundNotif.title}
                </Text>
                <Text className="text-[12px] text-[#6A6A6A]">{lastForegroundNotif.body}</Text>
                <Text className="text-[11px] font-mono text-[#FE6900] mt-1">
                  Data: {lastForegroundNotif.data}
                </Text>
              </View>
            ) : (
              <Text className="text-[12px] text-[#6A6A6A]">
                Belum ada notifikasi masuk di sesi ini. Coba kirim notifikasi instan atau tunda 5 detik.
              </Text>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
