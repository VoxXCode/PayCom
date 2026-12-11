import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useBuild } from '../context/BuildContext';

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { target, from } = useLocalSearchParams<{ target?: string; from?: string }>();
  const { triggerHaptic, setPaymentProofPhoto, setSetupPhoto } = useBuild();

  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);

  const cameraRef = useRef<CameraView>(null);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (target === 'invoice') {
      router.replace('/invoice');
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const handleUsePhoto = () => {
    if (!capturedUri) return;
    void triggerHaptic('success');

    if (target === 'invoice') {
      setPaymentProofPhoto(capturedUri);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/invoice');
      }
      return;
    }

    setSetupPhoto(capturedUri);
    if (from === 'home' || !router.canGoBack()) {
      router.replace('/(tabs)/profile');
    } else {
      router.back();
    }
  };

  const toggleCameraFacing = () => {
    void triggerHaptic('light');
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const handleTakePicture = async () => {
    if (!cameraRef.current || isCapturing) return;

    setIsCapturing(true);
    void triggerHaptic('medium');
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
      }
    } catch (error: any) {
      Alert.alert(
        'Gagal Mengambil Foto',
        error?.message || 'Terjadi kesalahan saat memotret.'
      );
    } finally {
      setIsCapturing(false);
    }
  };

  // 1. Permission masih dimuat
  if (!permission) {
    return (
      <View className="flex-1 bg-[#0b0f19] items-center justify-center px-6">
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#38bdf8" />
        <Text className="text-[13px] text-[#94a3b8] mt-3">
          Memeriksa izin kamera...
        </Text>
      </View>
    );
  }

  // 2. Permission belum diberikan
  if (!permission.granted) {
    return (
      <View
        className="flex-1 bg-[#0b0f19] px-6 justify-center items-center"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <StatusBar style="light" />
        <View className="w-full max-w-[360px] p-6 rounded-3xl bg-[#151c2c] border border-[#222f46] items-center gap-4">
          <View className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 items-center justify-center">
            <MaterialIcons name="photo-camera" size={32} color="#38bdf8" />
          </View>

          <View className="items-center gap-1.5">
            <Text className="text-[18px] font-extrabold text-white text-center">
              Izin Kamera Diperlukan
            </Text>
            <Text className="text-[12px] text-[#94a3b8] text-center leading-relaxed">
              PayCom membutuhkan akses kamera untuk memotret setup PC atau bukti
              transaksi secara langsung.
            </Text>
          </View>

          <View className="w-full gap-2.5 pt-1">
            <TouchableOpacity
              onPress={requestPermission}
              className="w-full py-3.5 rounded-full bg-[#2563eb] items-center justify-center flex-row gap-2 shadow-lg shadow-blue-600/30"
            >
              <MaterialIcons name="check-circle" size={18} color="#ffffff" />
              <Text className="text-[13px] font-bold text-white">
                Izinkan Kamera
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleClose}
              className="w-full py-3 rounded-full bg-[#1e293b] items-center justify-center"
            >
              <Text className="text-[13px] font-bold text-[#94a3b8]">
                Kembali
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // 3. Preview foto hasil tangkapan
  if (capturedUri) {
    return (
      <View
        className="flex-1 bg-[#0b0f19]"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <StatusBar style="light" />
        <View className="h-14 px-4 flex-row items-center justify-between border-b border-[#1e293b]">
          <TouchableOpacity
            onPress={() => setCapturedUri(null)}
            className="h-8 px-3 rounded-xl bg-[#151c2c] border border-[#222f46] items-center justify-center flex-row gap-1"
          >
            <MaterialIcons name="refresh" size={16} color="#38bdf8" />
            <Text className="text-[12px] font-bold text-white">Foto Ulang</Text>
          </TouchableOpacity>
          <Text className="text-[15px] font-extrabold text-white">
            Hasil Foto
          </Text>
          <View className="w-20" />
        </View>

        <View className="flex-1 p-4">
          <View className="flex-1 rounded-3xl overflow-hidden border border-[#222f46] bg-[#151c2c]">
            <Image
              source={{ uri: capturedUri }}
              className="w-full h-full"
              style={{ resizeMode: 'cover' }}
            />
          </View>

          <View className="mt-3 p-3 rounded-2xl bg-[#151c2c] border border-[#222f46]">
            <Text className="text-[10px] text-[#64748b] uppercase font-bold">
              File URI
            </Text>
            <Text className="text-[11px] text-[#94a3b8] mt-0.5" numberOfLines={2}>
              {capturedUri}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleUsePhoto}
            className="mt-4 w-full py-3.5 rounded-full bg-[#2563eb] items-center justify-center flex-row gap-2 shadow-lg shadow-blue-600/30"
          >
            <MaterialIcons name="check" size={18} color="#ffffff" />
            <Text className="text-[14px] font-bold text-white">
              {target === 'invoice' ? 'Lampirkan ke Invoice' : 'Gunakan Foto Ini'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // 4. Main CameraView (tanpa children langsung, overlay sebagai sibling absolute)
  return (
    <View style={{ flex: 1, backgroundColor: '#0b0f19' }}>
      <StatusBar style="light" />
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
      />

      <View
        style={[StyleSheet.absoluteFill, { justifyContent: 'space-between' }]}
        pointerEvents="box-none"
      >
        {/* Top Overlay Header */}
        <View
          className="px-4 flex-row items-center justify-between"
          style={{ paddingTop: Math.max(insets.top, 16) }}
        >
          <TouchableOpacity
            onPress={handleClose}
            className="h-10 px-3.5 rounded-full bg-black/60 border border-white/15 flex-row items-center gap-1.5"
          >
            <MaterialIcons name="arrow-back" size={18} color="#ffffff" />
            <Text className="text-[12px] font-bold text-white">Kembali</Text>
          </TouchableOpacity>

          <View className="px-3 py-1.5 rounded-full bg-black/60 border border-white/15">
            <Text className="text-[11px] font-bold text-[#38bdf8] uppercase">
              {facing === 'back' ? 'Kamera Belakang' : 'Kamera Depan'}
            </Text>
          </View>
        </View>

        {/* Bottom Controls */}
        <View
          className="px-6 flex-row items-center justify-around"
          style={{ paddingBottom: Math.max(insets.bottom, 24) + 12 }}
        >
          <View className="w-12" />

          <TouchableOpacity
            onPress={handleTakePicture}
            disabled={isCapturing}
            className="w-20 h-20 rounded-full bg-white/20 border-4 border-white items-center justify-center"
          >
            {isCapturing ? (
              <ActivityIndicator size="small" color="#38bdf8" />
            ) : (
              <View className="w-14 h-14 rounded-full bg-[#2563eb]" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleCameraFacing}
            className="w-12 h-12 rounded-full bg-black/60 border border-white/20 items-center justify-center"
          >
            <MaterialIcons name="flip-camera-ios" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
