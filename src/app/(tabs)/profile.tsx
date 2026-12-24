import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  Switch,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useBuild, AppLanguage } from '../../context/BuildContext';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { SavedBuild } from '../../types/build';
import { deleteSavedBuild, fetchSavedBuilds } from '../../services/buildService';
import ErrorMessage from '../../components/ErrorMessage';
import PayComLogo from '../../components/PayComLogo';
import DraggableSheet from '../../components/DraggableSheet';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { user, signOut } = useAuth();
  const {
    filledCount,
    hapticsEnabled,
    setHapticsEnabled,
    language,
    setLanguage,
    triggerHaptic,
    setupPhoto,
    setSetupPhoto,
    resetSlots,
    loadSlots,
    formatRupiah,
  } = useBuild();

  const isEn = language === 'en';

  const initialName =
    (user?.user_metadata?.full_name as string) ||
    user?.email?.split('@')[0] ||
    'Builder PayCom';
  const initialEmail = user?.email || '-';
  const initialBio =
    (user?.user_metadata?.bio as string) || 'PC Enthusiast & Custom Rig Builder';

  const [userName, setUserName] = useState<string>(initialName);
  const [userEmail, setUserEmail] = useState<string>(initialEmail);
  const [userBio, setUserBio] = useState<string>(initialBio);

  const [isLanguageSheetOpen, setIsLanguageSheetOpen] = useState<boolean>(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isCloudSheetOpen, setIsCloudSheetOpen] = useState<boolean>(false);
  const [isPhotoSheetOpen, setIsPhotoSheetOpen] = useState<boolean>(false);
  const [isPrefsSheetOpen, setIsPrefsSheetOpen] = useState<boolean>(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);

  const [editName, setEditName] = useState<string>(userName);
  const [editBio, setEditBio] = useState<string>(userBio);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);

  const [cloudSync, setCloudSync] = useState<boolean>(true);
  const [bottleneckAlert, setBottleneckAlert] = useState<boolean>(true);
  const [promoNotification, setPromoNotification] = useState<boolean>(false);

  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>([]);
  const [isLoadingBuilds, setIsLoadingBuilds] = useState<boolean>(true);
  const [buildsError, setBuildsError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  useEffect(() => {
    setUserName(
      (user?.user_metadata?.full_name as string) ||
        user?.email?.split('@')[0] ||
        'Builder PayCom'
    );
    setUserEmail(user?.email || '-');
    setUserBio(
      (user?.user_metadata?.bio as string) || 'PC Enthusiast & Custom Rig Builder'
    );
  }, [user]);

  const loadCloudBuilds = useCallback(async () => {
    setIsLoadingBuilds(true);
    setBuildsError(null);
    try {
      const data = await fetchSavedBuilds();
      setSavedBuilds(data);
    } catch (err: any) {
      setBuildsError(
        err?.message ||
          (isEn ? 'Failed to load cloud build drafts.' : 'Gagal memuat daftar draft rakitan dari cloud.')
      );
    } finally {
      setIsLoadingBuilds(false);
    }
  }, [isEn]);

  useEffect(() => {
    if (user?.id) {
      void loadCloudBuilds();
    } else {
      setSavedBuilds([]);
      setIsLoadingBuilds(false);
    }
  }, [user?.id, loadCloudBuilds]);

  const handleOpenEdit = () => {
    setEditName(userName);
    setEditBio(userBio);
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    const cleanName = editName.trim();
    if (!cleanName) {
      Alert.alert(
        isEn ? 'Warning' : 'Peringatan',
        isEn ? 'Full name cannot be empty.' : 'Nama lengkap tidak boleh kosong.'
      );
      return;
    }

    setIsSavingProfile(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: cleanName,
          bio: editBio.trim() || 'PC Enthusiast & Custom Rig Builder',
        },
      });

      if (error) {
        Alert.alert(isEn ? 'Save Failed' : 'Gagal Menyimpan', error.message);
        return;
      }

      setUserName(cleanName);
      setUserBio(editBio.trim() || 'PC Enthusiast & Custom Rig Builder');
      setIsEditModalOpen(false);
      Alert.alert(
        isEn ? 'Success' : 'Sukses',
        isEn ? 'Profile updated in Supabase!' : 'Profil berhasil diperbarui di Supabase!'
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || (isEn ? 'Failed to update profile.' : 'Gagal memperbarui profil.'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
      setIsLogoutModalOpen(false);
      router.replace('/login');
    } catch (err: any) {
      Alert.alert(
        isEn ? 'Sign Out Error' : 'Error Keluar',
        err?.message || (isEn ? 'Failed to end session.' : 'Gagal keluar dari sesi.')
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleLoadSavedBuild = (build: SavedBuild) => {
    if (!Array.isArray(build.slots_json) || build.slots_json.length === 0) {
      Alert.alert(
        isEn ? 'Empty Data' : 'Data Kosong',
        isEn ? 'Component configuration in this draft is invalid.' : 'Konfigurasi komponen pada draft ini tidak valid.'
      );
      return;
    }
    loadSlots(build.slots_json);
    setIsCloudSheetOpen(false);
    Alert.alert(
      isEn ? 'Draft Loaded' : 'Draft Dimuat',
      isEn
        ? `"${build.build_name}" has been loaded into your active PC builder.`
        : `"${build.build_name}" berhasil dimuat ke perakit aktif.`,
      [{ text: isEn ? 'View Build' : 'Lihat Rakitan', onPress: () => router.push('/(tabs)') }]
    );
  };

  const handleDeleteSavedBuild = (build: SavedBuild) => {
    Alert.alert(
      isEn ? 'Delete Cloud Draft' : 'Hapus Draft Cloud',
      isEn
        ? `Are you sure you want to delete "${build.build_name}" from cloud?`
        : `Yakin ingin menghapus "${build.build_name}" dari cloud?`,
      [
        { text: isEn ? 'Cancel' : 'Batal', style: 'cancel' },
        {
          text: isEn ? 'Delete' : 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const previousBuilds = savedBuilds;
            setSavedBuilds((prev) => prev.filter((item) => item.id !== build.id));
            try {
              await deleteSavedBuild(build.id);
            } catch (err: any) {
              setSavedBuilds(previousBuilds);
              Alert.alert(
                isEn ? 'Delete Failed' : 'Gagal Menghapus',
                err?.message || (isEn ? 'Cloud operation failed.' : 'Operasi cloud gagal.')
              );
            }
          },
        },
      ]
    );
  };

  const handleResetBuild = () => {
    Alert.alert(
      isEn ? 'Reset Build' : 'Reset Rakitan',
      isEn
        ? 'All selected components will be cleared. Continue?'
        : 'Semua komponen yang telah dipilih akan dikosongkan. Lanjutkan?',
      [
        { text: isEn ? 'Cancel' : 'Batal', style: 'cancel' },
        {
          text: isEn ? 'Clear' : 'Kosongkan',
          style: 'destructive',
          onPress: () => {
            resetSlots();
            setIsPrefsSheetOpen(false);
            Alert.alert(
              isEn ? 'Success' : 'Sukses',
              isEn ? 'Build has been reset.' : 'Rakitan berhasil direset.'
            );
          },
        },
      ]
    );
  };

  const handleSelectLanguage = (nextLang: AppLanguage) => {
    void triggerHaptic('light');
    setLanguage(nextLang);
    setIsLanguageSheetOpen(false);
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      {/* Minimalist Top Header — Left-aligned Logo only, matching reference */}
      <View
        className="w-full bg-white"
        style={{ paddingTop: Math.max(insets.top, 16) }}
      >
        <View className="w-full max-w-[460px] self-center h-14 px-5 flex-row items-center justify-between">
          <PayComLogo variant="orange" size="md" />
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-white"
        contentContainerStyle={{
          paddingTop: 10,
          paddingBottom: 116 + Math.max(insets.bottom, 14),
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[460px] self-center">
          <View className="p-3.5 rounded-[20px] bg-[#F5F5F5] flex-row items-center gap-3.5 mb-5">
            <View className="w-14 h-14 rounded-full bg-[#FE6900] items-center justify-center shrink-0">
              <Text className="text-[22px] font-bold text-white">
                {userName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View className="flex-1">
              <Text className="text-[16px] font-bold text-[#1A1A1A]" numberOfLines={1}>
                {userName}
              </Text>
              <Text className="text-[12px] text-[#6A6A6A] mt-0.5" numberOfLines={1}>
                {userEmail}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                void triggerHaptic('light');
                handleOpenEdit();
              }}
              activeOpacity={0.8}
              accessibilityLabel={isEn ? 'Edit Profile' : 'Edit Profil'}
              className="w-10 h-10 rounded-full bg-white border border-[#EAEAEA] items-center justify-center shrink-0"
            >
              <MaterialIcons name="edit" size={18} color="#FE6900" />
            </TouchableOpacity>
          </View>

          <View className="gap-2.5">
            {/* 1. Language & Currency Selector */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                setIsLanguageSheetOpen(true);
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="language" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'Language' : 'Bahasa'}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 pr-1">
                <Text className="text-[13px] font-medium text-[#1A1A1A]">
                  {isEn ? '🇺🇸 English ($)' : '🇮🇩 Indonesia (Rp)'}
                </Text>
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 2. Data -> Data Cloud with Backup | Restore white buttons */}
            <View className="min-h-[60px] px-3 py-2 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="cloud-queue" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'Cloud Data' : 'Data Cloud'}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  onPress={() => {
                    void triggerHaptic('light');
                    router.push('/(tabs)/explore');
                  }}
                  activeOpacity={0.8}
                  className="h-10 px-3.5 rounded-xl bg-white items-center justify-center"
                >
                  <Text className="text-[13px] font-medium text-[#1A1A1A]">Backup</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    void triggerHaptic('light');
                    void loadCloudBuilds();
                    setIsCloudSheetOpen(true);
                  }}
                  activeOpacity={0.8}
                  className="h-10 px-3.5 rounded-xl bg-white items-center justify-center"
                >
                  <Text className="text-[13px] font-medium text-[#1A1A1A]">Restore</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 4. Foto Setup PC (Camera Integration) */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                setIsPhotoSheetOpen(true);
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3 flex-1 pr-2">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="photo-camera" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'PC Setup Photo' : 'Foto Setup PC'}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 pr-1">
                {setupPhoto && (
                  <View className="px-2.5 py-0.5 rounded-full bg-[#FFF3EB]">
                    <Text className="text-[10px] font-semibold text-[#FE6900]">
                      {isEn ? 'Attached' : 'Terlampir'}
                    </Text>
                  </View>
                )}
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 5. Pusat Notifikasi & Push (Modul 6) */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                router.push('/notifications' as any);
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="notifications-none" size={20} color="#FE6900" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  Notifikasi & Push
                </Text>
              </View>
              <View className="pr-1">
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 6. Preferensi & Haptics */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                setIsPrefsSheetOpen(true);
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="tune" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'App Preferences' : 'Preferensi Aplikasi'}
                </Text>
              </View>
              <View className="pr-1">
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 6. Syarat & Kebijakan Privasi */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                Alert.alert(
                  isEn ? 'PayCom Policies & Terms' : 'Kebijakan & Ketentuan PayCom',
                  isEn
                    ? 'Your account data and PC build drafts are securely stored in Supabase with per-user Row Level Security (RLS) isolation.'
                    : 'Data akun dan draft rakitan PC Anda tersimpan secara aman di Supabase dengan isolasi Row Level Security (RLS) per pengguna.'
                );
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="description" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  {isEn ? 'Policies & Terms' : 'Kebijakan & Ketentuan'}
                </Text>
              </View>
              <View className="pr-1">
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* Keluar dari Akun */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                setIsLogoutModalOpen(true);
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#FEF2F2] border border-[#FECACA] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="logout" size={20} color="#DC2626" />
                </View>
                <Text className="text-[14px] font-semibold text-[#DC2626]">
                  {isEn ? 'Sign Out' : 'Keluar dari Akun'}
                </Text>
              </View>
              <View className="pr-1">
                <MaterialIcons name="chevron-right" size={20} color="#DC2626" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Centered Version Footer matching Screenshot */}
          <View className="items-center mt-8">
            <Text className="text-[13px] font-medium text-[#6A6A6A]">PayCom Studio</Text>
            <Text className="text-[12px] text-[#8E8E8E] mt-0.5">
              {isEn ? 'Version 2.0.0' : 'Versi 2.0.0'}
            </Text>
          </View>
        </View>
      </ScrollView>


      {/* Cloud Drafts Restore Sheet */}
      <Modal
        visible={isCloudSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsCloudSheetOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end"
          onPress={() => setIsCloudSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] border-t border-x border-[#EAEAEA] p-5 max-h-[75%]"
            style={{
              paddingBottom: Math.max(insets.bottom, 24),
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.12,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            <View className="flex-row items-center justify-between pb-3 border-b border-[#EFEFEF] mb-3">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="cloud-done" size={20} color="#FE6900" />
                <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Cloud Build Drafts' : 'Draft Rakitan Cloud'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsCloudSheetOpen(false)}
                className="w-11 h-11 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {isLoadingBuilds ? (
                <View className="py-10 items-center justify-center">
                  <ActivityIndicator size="small" color="#FE6900" />
                  <Text className="text-[12px] text-[#6A6A6A] mt-2">
                    {isEn ? 'Loading build drafts...' : 'Memuat draft rakitan...'}
                  </Text>
                </View>
              ) : buildsError ? (
                <ErrorMessage message={buildsError} onRetry={() => loadCloudBuilds()} />
              ) : savedBuilds.length === 0 ? (
                <View className="py-10 items-center justify-center bg-[#F5F5F5] rounded-2xl">
                  <MaterialIcons name="cloud-queue" size={32} color="#6A6A6A" />
                  <Text className="text-[13px] font-medium text-[#1A1A1A] mt-2">
                    {isEn ? 'No saved drafts yet' : 'Belum ada draft tersimpan'}
                  </Text>
                  <Text className="text-[11px] text-[#6A6A6A] mt-0.5">
                    {isEn
                      ? 'Save a build from the Summary page first.'
                      : 'Simpan rakitan dari halaman Ringkasan terlebih dahulu.'}
                  </Text>
                </View>
              ) : (
                <View className="gap-2.5">
                  {savedBuilds.map((b) => (
                    <View
                      key={b.id}
                      className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between gap-2"
                    >
                      <View className="flex-1">
                        <Text
                          className="text-[14px] font-semibold text-[#1A1A1A]"
                          numberOfLines={1}
                        >
                          {b.build_name}
                        </Text>
                        <Text className="text-[11px] text-[#6A6A6A] mt-0.5">
                          {b.filled_count} {isEn ? 'parts' : 'part'} • {b.total_wattage}W • {formatRupiah(b.total_price)}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1.5">
                        <TouchableOpacity
                          onPress={() => handleLoadSavedBuild(b)}
                          className="h-10 px-4 rounded-xl bg-[#1A1A1A] items-center justify-center"
                        >
                          <Text className="text-[12px] font-semibold text-white">
                            {isEn ? 'Load' : 'Muat'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeleteSavedBuild(b)}
                          className="w-10 h-10 rounded-xl bg-[#FEF2F2] items-center justify-center"
                        >
                          <MaterialIcons name="delete-outline" size={18} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Foto Setup PC Sheet */}
      <Modal
        visible={isPhotoSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsPhotoSheetOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end"
          onPress={() => setIsPhotoSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] border-t border-x border-[#EAEAEA] p-5 gap-4"
            style={{
              paddingBottom: Math.max(insets.bottom, 24),
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.12,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                {isEn ? 'PC Setup Photo' : 'Foto Setup PC'}
              </Text>
              <TouchableOpacity
                onPress={() => setIsPhotoSheetOpen(false)}
                className="w-11 h-11 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            {setupPhoto ? (
              <View className="w-full h-52 rounded-2xl overflow-hidden bg-[#F2F2F2]">
                <Image
                  source={{ uri: setupPhoto }}
                  className="w-full h-full"
                  style={{ resizeMode: 'cover' }}
                />
              </View>
            ) : (
              <View className="py-10 rounded-2xl bg-[#F5F5F5] items-center justify-center gap-2">
                <MaterialIcons name="photo-camera" size={32} color="#6A6A6A" />
                <Text className="text-[13px] text-[#6A6A6A]">
                  {isEn ? 'No PC setup photo taken yet.' : 'Belum ada foto setup PC yang diambil.'}
                </Text>
              </View>
            )}

            <View className="flex-row gap-2.5">
              {setupPhoto && (
                <TouchableOpacity
                  onPress={() => setSetupPhoto(null)}
                  className="flex-1 h-12 rounded-full bg-[#FEF2F2] items-center justify-center"
                >
                  <Text className="text-[13px] font-semibold text-[#DC2626]">
                    {isEn ? 'Delete Photo' : 'Hapus Foto'}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => {
                  setIsPhotoSheetOpen(false);
                  router.push({ pathname: '/camera', params: { target: 'setup' } });
                }}
                className="flex-[1.5] h-12 rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
              >
                <MaterialIcons name="photo-camera" size={18} color="#FFFFFF" />
                <Text className="text-[13px] font-bold text-white">
                  {setupPhoto
                    ? isEn
                      ? 'Retake Photo'
                      : 'Ambil Ulang Foto'
                    : isEn
                      ? 'Open Camera'
                      : 'Buka Kamera'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Language & Currency Selector Sheet */}
      <DraggableSheet
        visible={isLanguageSheetOpen}
        onClose={() => setIsLanguageSheetOpen(false)}
        title={isEn ? 'Select Language' : 'Pilih Bahasa'}
        defaultHeightRatio={0.34}
        maxDefaultHeight={290}
        maxHeightRatio={0.44}
        maxExpandedHeight={360}
      >
        <View className="gap-2.5 pb-2">
          {[
            {
              code: 'id' as AppLanguage,
              flag: '🇮🇩',
              name: 'Bahasa Indonesia',
              desc: isEn
                ? 'Indonesian UI • Rupiah currency (Rp / IDR)'
                : 'Tampilan Indonesia • Mata uang Rupiah (Rp / IDR)',
            },
            {
              code: 'en' as AppLanguage,
              flag: '🇺🇸',
              name: 'English',
              desc: isEn
                ? 'English UI • US Dollar currency ($ / USD)'
                : 'Tampilan Inggris • Mata uang Dolar AS ($ / USD)',
            },
          ].map((option) => {
            const active = language === option.code;
            return (
              <TouchableOpacity
                key={option.code}
                activeOpacity={0.8}
                onPress={() => handleSelectLanguage(option.code)}
                className="p-3.5 rounded-2xl flex-row items-center justify-between border"
                style={{
                  backgroundColor: active ? '#FFF3EB' : '#F5F5F5',
                  borderColor: active ? '#FE6900' : 'transparent',
                }}
              >
                <View className="flex-row items-center gap-3 flex-1 pr-3">
                  <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                    <Text className="text-[19px]">{option.flag}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                      {option.name}
                    </Text>
                    <Text className="text-[11px] text-[#6A6A6A] mt-0.5">{option.desc}</Text>
                  </View>
                </View>

                <View
                  className="w-6 h-6 rounded-full items-center justify-center"
                  style={{
                    backgroundColor: active ? '#FE6900' : '#E5E5E5',
                  }}
                >
                  {active && <MaterialIcons name="check" size={15} color="#FFFFFF" />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </DraggableSheet>

      {/* Preferences Sheet */}
      <DraggableSheet
        visible={isPrefsSheetOpen}
        onClose={() => setIsPrefsSheetOpen(false)}
        title={isEn ? 'App Preferences' : 'Preferensi Aplikasi'}
        defaultHeightRatio={filledCount > 0 ? 0.48 : 0.43}
        maxDefaultHeight={filledCount > 0 ? 410 : 360}
        maxHeightRatio={0.58}
        maxExpandedHeight={460}
      >
        <View className="gap-3 pb-2">
          <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-medium text-[#1A1A1A]">
                {isEn ? 'Cloud Sync' : 'Sinkronisasi Cloud'}
              </Text>
              <Text className="text-[11px] text-[#6A6A6A]">
                {isEn ? 'Auto-save to Supabase' : 'Simpan otomatis ke Supabase'}
              </Text>
            </View>
            <Switch
              value={cloudSync}
              onValueChange={setCloudSync}
              thumbColor="#FFFFFF"
              trackColor={{ false: '#D4D4D4', true: '#FE6900' }}
            />
          </View>

          <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-medium text-[#1A1A1A]">
                {isEn ? 'Bottleneck Alert' : 'Peringatan Bottleneck'}
              </Text>
              <Text className="text-[11px] text-[#6A6A6A]">
                {isEn ? 'CPU/GPU balance notifications' : 'Notifikasi keseimbangan CPU/GPU'}
              </Text>
            </View>
            <Switch
              value={bottleneckAlert}
              onValueChange={setBottleneckAlert}
              thumbColor="#FFFFFF"
              trackColor={{ false: '#D4D4D4', true: '#FE6900' }}
            />
          </View>

          <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-medium text-[#1A1A1A]">
                {isEn ? 'Haptic Feedback' : 'Efek Getar (Haptics)'}
              </Text>
              <Text className="text-[11px] text-[#6A6A6A]">
                {isEn ? 'Subtle vibration on interaction' : 'Getaran halus saat interaksi'}
              </Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={(val) => {
                setHapticsEnabled(val);
                if (val) {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                }
              }}
              thumbColor="#FFFFFF"
              trackColor={{ false: '#D4D4D4', true: '#FE6900' }}
            />
          </View>

          <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-[14px] font-medium text-[#1A1A1A]">
                {isEn ? 'Promo Notifications' : 'Notifikasi Promo'}
              </Text>
              <Text className="text-[11px] text-[#6A6A6A]">
                {isEn ? 'Latest part voucher updates' : 'Info voucher komponen terbaru'}
              </Text>
            </View>
            <Switch
              value={promoNotification}
              onValueChange={setPromoNotification}
              thumbColor="#FFFFFF"
              trackColor={{ false: '#D4D4D4', true: '#FE6900' }}
            />
          </View>

          {filledCount > 0 && (
            <TouchableOpacity
              onPress={handleResetBuild}
              className="h-12 rounded-full bg-[#FEF2F2] items-center justify-center mt-1"
            >
              <Text className="text-[13px] font-semibold text-[#DC2626]">
                {isEn ? 'Reset Active Build' : 'Reset Rakitan Aktif'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </DraggableSheet>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end"
          onPress={() => !isSavingProfile && setIsEditModalOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] border-t border-x border-[#EAEAEA] p-5 gap-4"
            style={{
              paddingBottom: Math.max(insets.bottom, 24),
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: -8 },
              shadowOpacity: 0.12,
              shadowRadius: 24,
              elevation: 20,
            }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                {isEn ? 'Edit Profile' : 'Edit Profil'}
              </Text>
              <TouchableOpacity
                onPress={() => setIsEditModalOpen(false)}
                className="w-11 h-11 items-center justify-center rounded-full bg-[#F2F2F2]"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <View className="gap-3">
              <View>
                <Text className="text-[12px] font-semibold text-[#6A6A6A] mb-1.5">
                  {isEn ? 'Full Name' : 'Nama Lengkap'}
                </Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  className="h-12 px-4 rounded-2xl bg-[#F5F5F5] border border-[#E5E5E5] text-[#1A1A1A] text-[14px]"
                />
              </View>

              <View>
                <Text className="text-[12px] font-semibold text-[#6A6A6A] mb-1.5">
                  Bio / Status
                </Text>
                <TextInput
                  value={editBio}
                  onChangeText={setEditBio}
                  multiline
                  className="h-20 px-4 py-3 rounded-2xl bg-[#F5F5F5] border border-[#E5E5E5] text-[#1A1A1A] text-[14px]"
                />
              </View>
            </View>

            <View className="flex-row gap-2.5 pt-2">
              <TouchableOpacity
                onPress={() => setIsEditModalOpen(false)}
                disabled={isSavingProfile}
                className="flex-1 h-12 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Cancel' : 'Batal'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={isSavingProfile}
                className="flex-1 h-12 rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
              >
                {isSavingProfile && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text className="text-[14px] font-bold text-white">
                  {isSavingProfile
                    ? isEn
                      ? 'Saving...'
                      : 'Menyimpan...'
                    : isEn
                      ? 'Save'
                      : 'Simpan'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={isLogoutModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setIsLogoutModalOpen(false)}
      >
        <Pressable
          className="flex-1 items-center justify-center px-6"
          onPress={() => !isLoggingOut && setIsLogoutModalOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[340px] bg-white rounded-[28px] border border-[#EAEAEA] p-6 gap-4"
            style={{
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.14,
              shadowRadius: 24,
              elevation: 16,
            }}
          >
            <View className="w-14 h-14 rounded-2xl bg-[#FEF2F2] items-center justify-center self-center">
              <MaterialIcons name="logout" size={26} color="#DC2626" />
            </View>

            <View className="items-center">
              <Text className="text-[18px] font-bold text-[#1A1A1A] text-center">
                {isEn ? 'Sign Out?' : 'Keluar dari Akun?'}
              </Text>
              <Text className="text-[13px] text-[#6A6A6A] text-center mt-1.5 leading-relaxed">
                {isEn
                  ? 'Your session will end. You can sign back in anytime.'
                  : 'Sesi akun akan diakhiri. Kamu dapat masuk kembali kapan saja.'}
              </Text>
            </View>

            <View className="flex-row gap-2.5 pt-2">
              <TouchableOpacity
                onPress={() => setIsLogoutModalOpen(false)}
                disabled={isLoggingOut}
                className="flex-1 h-12 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  {isEn ? 'Cancel' : 'Batal'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmLogout}
                disabled={isLoggingOut}
                className="flex-1 h-12 rounded-full bg-[#DC2626] items-center justify-center flex-row gap-2"
              >
                {isLoggingOut && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text className="text-[14px] font-bold text-white">
                  {isLoggingOut
                    ? isEn
                      ? 'Signing out...'
                      : 'Keluar...'
                    : isEn
                      ? 'Sign Out'
                      : 'Keluar'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
