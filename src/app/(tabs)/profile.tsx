import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useBuild } from '../../context/BuildContext';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { SavedBuild } from '../../types/build';
import { deleteSavedBuild, fetchSavedBuilds } from '../../services/buildService';
import ErrorMessage from '../../components/ErrorMessage';
import PayComLogo from '../../components/PayComLogo';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { user, signOut } = useAuth();
  const {
    filledCount,
    totalPrice,
    totalWattage,
    hapticsEnabled,
    setHapticsEnabled,
    triggerHaptic,
    setupPhoto,
    setSetupPhoto,
    resetSlots,
    loadSlots,
    formatRupiah,
  } = useBuild();

  const initialName =
    (user?.user_metadata?.full_name as string) ||
    user?.email?.split('@')[0] ||
    'Builder PayCom';
  const initialEmail = user?.email || '-';
  const userUid = user?.id || '-';
  const initialBio =
    (user?.user_metadata?.bio as string) || 'PC Enthusiast & Custom Rig Builder';

  const [userName, setUserName] = useState<string>(initialName);
  const [userEmail, setUserEmail] = useState<string>(initialEmail);
  const [userBio, setUserBio] = useState<string>(initialBio);

  // Modal sheets state
  const [isAccountSheetOpen, setIsAccountSheetOpen] = useState<boolean>(false);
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
  const [uidCopied, setUidCopied] = useState<boolean>(false);
  const uidTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (uidTimerRef.current) clearTimeout(uidTimerRef.current);
    };
  }, []);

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
      setBuildsError(err?.message || 'Gagal memuat daftar draft rakitan dari cloud.');
    } finally {
      setIsLoadingBuilds(false);
    }
  }, []);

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
    setIsAccountSheetOpen(false);
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    const cleanName = editName.trim();
    if (!cleanName) {
      Alert.alert('Peringatan', 'Nama lengkap tidak boleh kosong.');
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
        Alert.alert('Gagal Menyimpan', error.message);
        return;
      }

      setUserName(cleanName);
      setUserBio(editBio.trim() || 'PC Enthusiast & Custom Rig Builder');
      setIsEditModalOpen(false);
      Alert.alert('Sukses', 'Profil berhasil diperbarui di Supabase!');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Gagal memperbarui profil.');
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
      Alert.alert('Error Keluar', err?.message || 'Gagal keluar dari sesi.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleLoadSavedBuild = (build: SavedBuild) => {
    if (!Array.isArray(build.slots_json) || build.slots_json.length === 0) {
      Alert.alert('Data Kosong', 'Konfigurasi komponen pada draft ini tidak valid.');
      return;
    }
    loadSlots(build.slots_json);
    setIsCloudSheetOpen(false);
    Alert.alert('Draft Dimuat', `"${build.build_name}" berhasil dimuat ke perakit aktif.`, [
      { text: 'Lihat Rakitan', onPress: () => router.push('/(tabs)') },
    ]);
  };

  const handleDeleteSavedBuild = (build: SavedBuild) => {
    Alert.alert(
      'Hapus Draft Cloud',
      `Yakin ingin menghapus "${build.build_name}" dari cloud?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            const previousBuilds = savedBuilds;
            setSavedBuilds((prev) => prev.filter((item) => item.id !== build.id));
            try {
              await deleteSavedBuild(build.id);
            } catch (err: any) {
              setSavedBuilds(previousBuilds);
              Alert.alert('Gagal Menghapus', err?.message || 'Operasi cloud gagal.');
            }
          },
        },
      ]
    );
  };

  const handleResetBuild = () => {
    Alert.alert(
      'Reset Rakitan',
      'Semua komponen yang telah dipilih akan dikosongkan. Lanjutkan?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kosongkan',
          style: 'destructive',
          onPress: () => {
            resetSlots();
            setIsPrefsSheetOpen(false);
            Alert.alert('Sukses', 'Rakitan berhasil direset.');
          },
        },
      ]
    );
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
          {/* 7 Clean Concrete Rows matching Screenshot Reference */}
          <View className="gap-2.5">
            {/* 1. Pricing Region -> Wilayah Harga */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                Alert.alert(
                  'Wilayah Harga',
                  'Harga komponen ditampilkan dalam Rupiah (IDR) mengikuti katalog resmi Indonesia.'
                );
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="payments" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Wilayah Harga</Text>
              </View>
              <View className="flex-row items-center gap-1.5 pr-1">
                <Text className="text-[13px] font-medium text-[#1A1A1A]">🇮🇩 Indonesia</Text>
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 2. Data -> Data Cloud with Backup | Restore white buttons */}
            <View className="min-h-[60px] px-3 py-2 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="cloud-queue" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Data Cloud</Text>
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

            {/* 3. Akun & Profil (Profile, UID, Edit, Logout) */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                setIsAccountSheetOpen(true);
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3 flex-1 pr-2">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="info-outline" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Akun & Profil</Text>
              </View>
              <View className="flex-row items-center gap-1 pr-1">
                <Text className="text-[12px] text-[#6A6A6A] max-w-[120px]" numberOfLines={1}>
                  {userName}
                </Text>
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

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
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Foto Setup PC</Text>
              </View>
              <View className="flex-row items-center gap-1.5 pr-1">
                {setupPhoto && (
                  <View className="px-2.5 py-0.5 rounded-full bg-[#FFF3EB]">
                    <Text className="text-[10px] font-semibold text-[#FE6900]">Terlampir</Text>
                  </View>
                )}
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 5. Preferensi & Haptics */}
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
                  Preferensi Aplikasi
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
                  'Kebijakan & Ketentuan PayCom',
                  'Data akun dan draft rakitan PC Anda tersimpan secara aman di Supabase dengan isolasi Row Level Security (RLS) per pengguna.'
                );
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="description" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  Kebijakan & Ketentuan
                </Text>
              </View>
              <View className="pr-1">
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>

            {/* 7. Lihat Benchmark Part (navigates to Simulasi) */}
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                void triggerHaptic('light');
                router.push('/(tabs)/simulation');
              }}
              className="min-h-[60px] px-3 rounded-[16px] bg-[#F5F5F5] flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-white items-center justify-center">
                  <MaterialIcons name="bar-chart" size={20} color="#1A1A1A" />
                </View>
                <Text className="text-[14px] font-medium text-[#1A1A1A]">
                  Lihat Benchmark Part
                </Text>
              </View>
              <View className="pr-1">
                <MaterialIcons name="chevron-right" size={20} color="#6A6A6A" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Centered Version Footer matching Screenshot */}
          <View className="items-center mt-8">
            <Text className="text-[13px] font-medium text-[#6A6A6A]">PayCom Studio</Text>
            <Text className="text-[12px] text-[#8E8E8E] mt-0.5">Versi 2.0.0</Text>
          </View>
        </View>
      </ScrollView>

      {/* Account & Profile Bottom Sheet */}
      <Modal
        visible={isAccountSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsAccountSheetOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/45 justify-end"
          onPress={() => setIsAccountSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] p-5 gap-4"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">Akun & Profil</Text>
              <TouchableOpacity
                onPress={() => setIsAccountSheetOpen(false)}
                className="w-11 h-11 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <View className="rounded-2xl bg-[#F5F5F5] p-4 gap-3">
              <View className="flex-row items-center gap-3.5">
                <View className="w-14 h-14 rounded-2xl bg-[#FE6900] items-center justify-center shrink-0">
                  <Text className="text-[22px] font-bold text-white">
                    {userName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-[16px] font-bold text-[#1A1A1A]">{userName}</Text>
                  <Text className="text-[12px] text-[#6A6A6A] mt-0.5">{userEmail}</Text>
                  <Text className="text-[11px] text-[#6A6A6A] italic mt-1" numberOfLines={1}>
                    "{userBio}"
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-2 pt-2 border-t border-[#E5E5E5]">
                <Text className="flex-1 text-[11px] text-[#6A6A6A] font-mono" numberOfLines={1}>
                  UID: {userUid}
                </Text>
                <TouchableOpacity
                  onPress={async () => {
                    if (!user?.id) return;
                    await Clipboard.setStringAsync(user.id);
                    await triggerHaptic('success');
                    setUidCopied(true);
                    if (uidTimerRef.current) clearTimeout(uidTimerRef.current);
                    uidTimerRef.current = setTimeout(() => setUidCopied(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white flex-row items-center gap-1"
                >
                  <MaterialIcons
                    name={uidCopied ? 'check' : 'content-copy'}
                    size={13}
                    color={uidCopied ? '#22C55E' : '#1A1A1A'}
                  />
                  <Text
                    className="text-[11px] font-semibold"
                    style={{ color: uidCopied ? '#22C55E' : '#1A1A1A' }}
                  >
                    {uidCopied ? 'Disalin' : 'Salin UID'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between">
              <Text className="text-[13px] font-medium text-[#1A1A1A]">Rakitan Aktif</Text>
              <Text className="text-[13px] font-semibold text-[#FE6900]">
                {filledCount}/5 Part • {totalWattage}W • {formatRupiah(totalPrice)}
              </Text>
            </View>

            <View className="flex-row gap-2.5">
              <TouchableOpacity
                onPress={handleOpenEdit}
                className="flex-1 h-12 rounded-full bg-[#1A1A1A] items-center justify-center flex-row gap-1.5"
              >
                <MaterialIcons name="edit" size={17} color="#FFFFFF" />
                <Text className="text-[13px] font-semibold text-white">Edit Profil</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsAccountSheetOpen(false);
                  setIsLogoutModalOpen(true);
                }}
                className="flex-1 h-12 rounded-full bg-[#FEF2F2] border border-[#FECACA] items-center justify-center flex-row gap-1.5"
              >
                <MaterialIcons name="logout" size={17} color="#DC2626" />
                <Text className="text-[13px] font-semibold text-[#DC2626]">Keluar</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Cloud Drafts Restore Sheet */}
      <Modal
        visible={isCloudSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsCloudSheetOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/45 justify-end"
          onPress={() => setIsCloudSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] p-5 max-h-[75%]"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-3 border-b border-[#EFEFEF] mb-3">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="cloud-done" size={20} color="#FE6900" />
                <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                  Draft Rakitan Cloud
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
                    Memuat draft rakitan...
                  </Text>
                </View>
              ) : buildsError ? (
                <ErrorMessage message={buildsError} onRetry={() => loadCloudBuilds()} />
              ) : savedBuilds.length === 0 ? (
                <View className="py-10 items-center justify-center bg-[#F5F5F5] rounded-2xl">
                  <MaterialIcons name="cloud-queue" size={32} color="#6A6A6A" />
                  <Text className="text-[13px] font-medium text-[#1A1A1A] mt-2">
                    Belum ada draft tersimpan
                  </Text>
                  <Text className="text-[11px] text-[#6A6A6A] mt-0.5">
                    Simpan rakitan dari halaman Ringkasan terlebih dahulu.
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
                          {b.filled_count} part • {b.total_wattage}W • {formatRupiah(b.total_price)}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1.5">
                        <TouchableOpacity
                          onPress={() => handleLoadSavedBuild(b)}
                          className="h-10 px-4 rounded-xl bg-[#1A1A1A] items-center justify-center"
                        >
                          <Text className="text-[12px] font-semibold text-white">Muat</Text>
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
          className="flex-1 bg-black/45 justify-end"
          onPress={() => setIsPhotoSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] p-5 gap-4"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">Foto Setup PC</Text>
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
                  Belum ada foto setup PC yang diambil.
                </Text>
              </View>
            )}

            <View className="flex-row gap-2.5">
              {setupPhoto && (
                <TouchableOpacity
                  onPress={() => setSetupPhoto(null)}
                  className="flex-1 h-12 rounded-full bg-[#FEF2F2] items-center justify-center"
                >
                  <Text className="text-[13px] font-semibold text-[#DC2626]">Hapus Foto</Text>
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
                  {setupPhoto ? 'Ambil Ulang Foto' : 'Buka Kamera'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Preferences Sheet */}
      <Modal
        visible={isPrefsSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsPrefsSheetOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/45 justify-end"
          onPress={() => setIsPrefsSheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] p-5 gap-3"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">
                Preferensi Aplikasi
              </Text>
              <TouchableOpacity
                onPress={() => setIsPrefsSheetOpen(false)}
                className="w-11 h-11 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <View className="p-3.5 rounded-2xl bg-[#F5F5F5] flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Sinkronisasi Cloud</Text>
                <Text className="text-[11px] text-[#6A6A6A]">Simpan otomatis ke Supabase</Text>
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
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Peringatan Bottleneck</Text>
                <Text className="text-[11px] text-[#6A6A6A]">Notifikasi keseimbangan CPU/GPU</Text>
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
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Efek Getar (Haptics)</Text>
                <Text className="text-[11px] text-[#6A6A6A]">Getaran halus saat interaksi</Text>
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
                <Text className="text-[14px] font-medium text-[#1A1A1A]">Notifikasi Promo</Text>
                <Text className="text-[11px] text-[#6A6A6A]">Info voucher komponen terbaru</Text>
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
                  Reset Rakitan Aktif
                </Text>
              </TouchableOpacity>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/45">
          <View
            className="w-full max-w-[460px] self-center bg-white rounded-t-[28px] p-5 gap-4"
            style={{ paddingBottom: Math.max(insets.bottom, 24) }}
          >
            <View className="flex-row items-center justify-between pb-2 border-b border-[#EFEFEF]">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">Edit Profil</Text>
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
                  Nama Lengkap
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
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={isSavingProfile}
                className="flex-1 h-12 rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
              >
                {isSavingProfile && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text className="text-[14px] font-bold text-white">
                  {isSavingProfile ? 'Menyimpan...' : 'Simpan'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={isLogoutModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setIsLogoutModalOpen(false)}
      >
        <View className="flex-1 bg-black/45 items-center justify-center px-6">
          <View className="w-full max-w-[340px] bg-white rounded-[28px] p-6 gap-4">
            <View className="w-14 h-14 rounded-2xl bg-[#FEF2F2] items-center justify-center self-center">
              <MaterialIcons name="logout" size={26} color="#DC2626" />
            </View>

            <View className="items-center">
              <Text className="text-[18px] font-bold text-[#1A1A1A] text-center">
                Keluar dari Akun?
              </Text>
              <Text className="text-[13px] text-[#6A6A6A] text-center mt-1.5 leading-relaxed">
                Sesi akun akan diakhiri. Kamu dapat masuk kembali kapan saja.
              </Text>
            </View>

            <View className="flex-row gap-2.5 pt-2">
              <TouchableOpacity
                onPress={() => setIsLogoutModalOpen(false)}
                disabled={isLoggingOut}
                className="flex-1 h-12 rounded-full bg-[#F2F2F2] items-center justify-center"
              >
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmLogout}
                disabled={isLoggingOut}
                className="flex-1 h-12 rounded-full bg-[#DC2626] items-center justify-center flex-row gap-2"
              >
                {isLoggingOut && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text className="text-[14px] font-bold text-white">
                  {isLoggingOut ? 'Keluar...' : 'Keluar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
