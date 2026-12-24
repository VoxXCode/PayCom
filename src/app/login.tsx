import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import PayComLogo from '../components/PayComLogo';

const BIOMETRIC_CRED_KEY = 'paycom_biometric_credentials';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [biometricLabel, setBiometricLabel] = useState<string>('Fingerprint / Face ID');

  useEffect(() => {
    const checkBiometricType = async () => {
      if (Platform.OS === 'web') return;
      try {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        const hasFace = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
        const hasFingerprint = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
        if (hasFace && hasFingerprint) {
          setBiometricLabel('Fingerprint / Face ID');
        } else if (hasFace) {
          setBiometricLabel('Face ID');
        } else if (hasFingerprint) {
          setBiometricLabel('Fingerprint');
        }
      } catch {
        // Biarkan label default
      }
    };
    void checkBiometricType();
  }, []);

  const handleSignIn = async () => {
    if (isSubmitting) return;

    const cleanEmail = email.trim();
    setErrorMessage(null);

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Konfigurasi Supabase belum diisi. Lengkapi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY di file .env.'
      );
      return;
    }

    if (!cleanEmail || !password) {
      setErrorMessage('Email dan kata sandi wajib diisi.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (Platform.OS !== 'web') {
        try {
          await SecureStore.setItemAsync(
            BIOMETRIC_CRED_KEY,
            JSON.stringify({ email: cleanEmail, password })
          );
        } catch {
          // Abaikan jika penyimpanan aman gagal
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBiometricSignIn = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);

    if (Platform.OS === 'web') {
      setErrorMessage(
        'Login Fingerprint / Face ID hanya tersedia di perangkat mobile (Android / iOS).'
      );
      return;
    }

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Konfigurasi Supabase belum diisi. Lengkapi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY di file .env.'
      );
      return;
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        setErrorMessage('Perangkat ini tidak mendukung sensor Fingerprint atau Face ID.');
        return;
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        setErrorMessage(
          'Belum ada Fingerprint atau Face ID yang terdaftar di pengaturan perangkat.'
        );
        return;
      }

      const savedRaw = await SecureStore.getItemAsync(BIOMETRIC_CRED_KEY);
      if (!savedRaw) {
        setErrorMessage(
          'Silakan masuk dengan Email & Password satu kali terlebih dahulu untuk mengaktifkan login biometrik.'
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Masuk ke PayCom dengan Biometrik',
        fallbackLabel: 'Gunakan PIN / Passcode',
        cancelLabel: 'Batal',
      });

      if (!result.success) {
        if (result.error !== 'user_cancel' && result.error !== 'system_cancel') {
          setErrorMessage('Autentikasi biometrik gagal. Silakan coba lagi.');
        }
        return;
      }

      const { email: savedEmail, password: savedPassword } = JSON.parse(savedRaw);
      setIsSubmitting(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: savedEmail,
        password: savedPassword,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal melakukan autentikasi biometrik.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      Alert.alert('Lupa Kata Sandi', 'Masukkan alamat email kamu terlebih dahulu.');
      return;
    }
    if (!isSupabaseConfigured) {
      Alert.alert('Supabase Belum Dikonfigurasi', 'Lengkapi file .env terlebih dahulu.');
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
    if (error) {
      Alert.alert('Gagal Reset Sandi', error.message);
      return;
    }
    Alert.alert('Cek Email Kamu', `Tautan reset kata sandi dikirim ke ${cleanEmail}.`);
  };

  const handleSocialPress = (provider: string) => {
    Alert.alert(
      `Masuk dengan ${provider}`,
      `OAuth ${provider} belum diaktifkan. Silakan masuk menggunakan Email dan Kata Sandi.`
    );
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      <ScrollView
        className="flex-1 w-full bg-white"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: Math.max(insets.top, 24) + 16,
          paddingBottom: Math.max(insets.bottom, 24) + 16,
          paddingHorizontal: 24,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-[400px] self-center">
          <View className="items-center mb-8">
            <PayComLogo variant="orange" size="lg" />
            <Text className="text-[26px] font-bold text-[#1A1A1A] tracking-tight text-center mt-6">
              Masuk ke <Text className="text-[#FE6900]">Akunmu</Text>
            </Text>
            <Text className="text-[13px] text-[#6A6A6A] text-center mt-2 leading-relaxed">
              Selamat datang kembali, lanjutkan rakitan PC impianmu.
            </Text>
          </View>

          {!isSupabaseConfigured && (
            <View className="mb-4 p-3.5 rounded-2xl bg-[#FFF3EB] border border-[#FFD1B0] flex-row items-start gap-2.5">
              <MaterialIcons name="warning-amber" size={18} color="#FE6900" />
              <Text className="flex-1 text-[12px] text-[#9A3412] leading-relaxed">
                Isi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY di file .env.
              </Text>
            </View>
          )}

          {errorMessage && (
            <View className="mb-4 p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] flex-row items-start gap-2.5">
              <MaterialIcons name="error-outline" size={18} color="#DC2626" />
              <Text className="flex-1 text-[12px] text-[#991B1B] leading-relaxed">
                {errorMessage}
              </Text>
            </View>
          )}

          <View className="gap-4">
            <View>
              <Text className="text-[13px] font-medium text-[#1A1A1A] mb-1.5">Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                editable={!isSubmitting}
                placeholder="nama@email.com"
                placeholderTextColor="#6A6A6A"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                className="h-[52px] px-4 rounded-2xl bg-[#F2F2F2] text-[#1A1A1A] text-[14px]"
              />
            </View>

            <View>
              <Text className="text-[13px] font-medium text-[#1A1A1A] mb-1.5">Kata Sandi</Text>
              <View className="h-[52px] pl-4 pr-1.5 rounded-2xl bg-[#F2F2F2] flex-row items-center">
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  editable={!isSubmitting}
                  placeholder="••••••••••••"
                  placeholderTextColor="#6A6A6A"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  className="flex-1 h-full text-[#1A1A1A] text-[14px]"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  accessibilityLabel="Tampilkan atau sembunyikan kata sandi"
                  className="w-11 h-11 items-center justify-center"
                >
                  <MaterialIcons
                    name={showPassword ? 'visibility' : 'visibility-off'}
                    size={20}
                    color="#6A6A6A"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleForgotPassword}
                disabled={isSubmitting}
                className="self-end mt-2 py-1"
              >
                <Text className="text-[12px] font-semibold text-[#FE6900]">
                  Lupa Kata Sandi?
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSignIn}
            disabled={isSubmitting}
            activeOpacity={0.88}
            className="w-full h-[54px] rounded-full mt-6 bg-[#FE6900] flex-row items-center justify-center gap-2"
            style={{
              opacity: isSubmitting ? 0.65 : 1,
              shadowColor: '#FE6900',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 12,
              elevation: 6,
            }}
          >
            {isSubmitting ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text className="text-white text-[15px] font-bold">Memproses...</Text>
              </>
            ) : (
              <Text className="text-white text-[15px] font-bold">Masuk</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleBiometricSignIn}
            disabled={isSubmitting}
            activeOpacity={0.82}
            className="w-full h-[52px] rounded-full mt-3 bg-[#1A1A1A] flex-row items-center justify-center gap-2"
          >
            <MaterialIcons name="fingerprint" size={20} color="#FE6900" />
            <Text className="text-white text-[13px] font-semibold">
              Masuk dengan {biometricLabel}
            </Text>
          </TouchableOpacity>

          <View className="flex-row items-center my-7">
            <View className="flex-1 h-[1px] bg-[#EAEAEA]" />
            <Text className="px-3 text-[12px] text-[#6A6A6A]">Atau masuk dengan</Text>
            <View className="flex-1 h-[1px] bg-[#EAEAEA]" />
          </View>

          <View className="flex-row items-center justify-center gap-4">
            <TouchableOpacity
              onPress={() => handleSocialPress('Apple')}
              disabled={isSubmitting}
              className="w-14 h-14 rounded-full bg-[#F2F2F2] items-center justify-center"
            >
              <FontAwesome name="apple" size={22} color="#1A1A1A" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSocialPress('Google')}
              disabled={isSubmitting}
              className="w-14 h-14 rounded-full bg-[#F2F2F2] items-center justify-center"
            >
              <FontAwesome name="google" size={20} color="#1A1A1A" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSocialPress('Facebook')}
              disabled={isSubmitting}
              className="w-14 h-14 rounded-full bg-[#F2F2F2] items-center justify-center"
            >
              <FontAwesome name="facebook" size={20} color="#1A1A1A" />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center justify-center gap-1 mt-8">
            <Text className="text-[13px] text-[#6A6A6A]">Belum punya akun?</Text>
            <TouchableOpacity
              onPress={() => {
                setErrorMessage(null);
                router.push('/register');
              }}
              disabled={isSubmitting}
              className="py-1 px-1"
            >
              <Text className="text-[13px] font-bold text-[#FE6900] underline">Daftar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
