import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import PayComLogo from '../components/PayComLogo';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = async () => {
    if (isSubmitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    setErrorMessage(null);

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Konfigurasi Supabase belum diisi. Lengkapi EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_ANON_KEY di file .env.'
      );
      return;
    }

    if (!cleanName || !cleanEmail || !password) {
      setErrorMessage('Nama, email, dan kata sandi wajib diisi.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Harap setujui Syarat & Ketentuan terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            role: 'builder',
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.session) {
        Alert.alert('Akun Berhasil Dibuat', `Selamat datang di PayCom, ${cleanName}!`);
      } else {
        Alert.alert(
          'Akun Berhasil Dibuat',
          'Akun kamu berhasil didaftarkan. Silakan masuk untuk melanjutkan.',
          [{ text: 'Masuk', onPress: () => router.replace('/login') }]
        );
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialPress = (provider: string) => {
    Alert.alert(
      `Daftar dengan ${provider}`,
      `OAuth ${provider} belum diaktifkan. Silakan daftar menggunakan Email dan Kata Sandi.`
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
          <View className="items-center mb-7">
            <PayComLogo variant="orange" size="lg" />
            <Text className="text-[26px] font-bold text-[#1A1A1A] tracking-tight text-center mt-5">
              Buat Akun <Text className="text-[#FE6900]">PayCom</Text>
            </Text>
            <Text className="text-[13px] text-[#6A6A6A] text-center mt-2 leading-relaxed max-w-[280px]">
              Lengkapi data di bawah untuk mulai merakit dan menyimpan konfigurasi PC ke cloud.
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
              <Text className="text-[13px] font-medium text-[#1A1A1A] mb-1.5">Nama Lengkap</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                editable={!isSubmitting}
                placeholder="Nama lengkap kamu"
                placeholderTextColor="#6A6A6A"
                autoCapitalize="words"
                className="h-[52px] px-4 rounded-2xl bg-[#F2F2F2] text-[#1A1A1A] text-[14px]"
              />
            </View>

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
                  placeholder="Minimal 6 karakter"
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
            </View>

            <View className="flex-row items-center gap-2.5 pt-1">
              <TouchableOpacity
                onPress={() => setAgreeTerms((prev) => !prev)}
                disabled={isSubmitting}
                className="w-6 h-6 rounded-md items-center justify-center border"
                style={{
                  backgroundColor: agreeTerms ? '#FE6900' : '#F2F2F2',
                  borderColor: agreeTerms ? '#FE6900' : '#D4D4D4',
                }}
              >
                {agreeTerms && <MaterialIcons name="check" size={16} color="#FFFFFF" />}
              </TouchableOpacity>
              <View className="flex-row items-center flex-wrap flex-1">
                <TouchableOpacity
                  onPress={() => setAgreeTerms((prev) => !prev)}
                  disabled={isSubmitting}
                >
                  <Text className="text-[13px] text-[#6A6A6A]">Saya menyetujui </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(
                      'Syarat & Ketentuan',
                      'Dengan mendaftar di PayCom Studio, data akun dan draft rakitan PC disimpan secara aman di Supabase dan hanya dapat diakses oleh akun Anda.'
                    )
                  }
                >
                  <Text className="text-[13px] font-semibold text-[#FE6900] underline">
                    Syarat & Ketentuan
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSignUp}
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
                <Text className="text-white text-[15px] font-bold">Mendaftarkan...</Text>
              </>
            ) : (
              <Text className="text-white text-[15px] font-bold">Daftar</Text>
            )}
          </TouchableOpacity>

          <View className="flex-row items-center my-7">
            <View className="flex-1 h-[1px] bg-[#EAEAEA]" />
            <Text className="px-3 text-[12px] text-[#6A6A6A]">Atau daftar dengan</Text>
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
            <Text className="text-[13px] text-[#6A6A6A]">Sudah punya akun?</Text>
            <TouchableOpacity
              onPress={() => {
                setErrorMessage(null);
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/login');
                }
              }}
              disabled={isSubmitting}
              className="py-1 px-1"
            >
              <Text className="text-[13px] font-bold text-[#FE6900] underline">Masuk</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
