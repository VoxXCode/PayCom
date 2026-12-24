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
  const { triggerHaptic, setPaymentProofPhoto, setSetupPhoto, language } = useBuild();
  const isEn = language === 'en';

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
        isEn ? 'Failed to Take Photo' : 'Gagal Mengambil Foto',
        error?.message || (isEn ? 'An error occurred while capturing.' : 'Terjadi kesalahan saat memotret.')
      );
    } finally {
      setIsCapturing(false);
    }
  };

  // 1. Permission loading
  if (!permission) {
    return (
      <View className="flex-1 bg-white items-center justify-center px-6">
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color="#FE6900" />
        <Text className="text-[13px] text-[#6A6A6A] mt-3 font-medium">
          {isEn ? 'Checking camera permission...' : 'Memeriksa izin kamera...'}
        </Text>
      </View>
    );
  }

  // 2. Permission not granted
  if (!permission.granted) {
    return (
      <View
        className="flex-1 bg-white px-6 justify-center items-center"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <StatusBar style="dark" />
        <View className="w-full max-w-[360px] p-6 rounded-[28px] bg-[#F5F5F5] items-center gap-4">
          <View className="w-16 h-16 rounded-2xl bg-[#FFF3EB] items-center justify-center">
            <MaterialIcons name="photo-camera" size={32} color="#FE6900" />
          </View>

          <View className="items-center gap-1.5">
            <Text className="text-[19px] font-bold text-[#1A1A1A] text-center">
              {isEn ? 'Camera Permission Required' : 'Izin Kamera Diperlukan'}
            </Text>
            <Text className="text-[13px] text-[#6A6A6A] text-center leading-relaxed">
              {isEn
                ? 'PayCom needs camera access to capture your PC setup or payment proof directly.'
                : 'PayCom membutuhkan akses kamera untuk memotret setup PC atau bukti transaksi secara langsung.'}
            </Text>
          </View>

          <View className="w-full gap-2.5 pt-2">
            <TouchableOpacity
              onPress={requestPermission}
              activeOpacity={0.85}
              className="w-full h-[52px] rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
            >
              <MaterialIcons name="check-circle" size={18} color="#FFFFFF" />
              <Text className="text-[14px] font-bold text-white">
                {isEn ? 'Allow Camera' : 'Izinkan Kamera'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleClose}
              className="w-full h-[48px] rounded-full bg-white border border-[#E5E5E5] items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                {isEn ? 'Back' : 'Kembali'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // 3. Preview captured photo
  if (capturedUri) {
    return (
      <View
        className="flex-1 bg-white"
        style={{ paddingTop: Math.max(insets.top, 14), paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <StatusBar style="dark" />
        <View className="w-full max-w-[460px] self-center flex-1">
          <View className="h-14 px-5 flex-row items-center justify-between">
            <TouchableOpacity
              onPress={() => setCapturedUri(null)}
              className="h-11 px-3.5 rounded-full bg-[#F5F5F5] items-center justify-center flex-row gap-1.5"
            >
              <MaterialIcons name="refresh" size={18} color="#1A1A1A" />
              <Text className="text-[13px] font-semibold text-[#1A1A1A]">
                {isEn ? 'Retake' : 'Ulangi'}
              </Text>
            </TouchableOpacity>

            <Text className="text-[17px] font-semibold text-[#1A1A1A]">
              {isEn ? 'Photo Preview' : 'Hasil Foto'}
            </Text>

            <View className="w-20" />
          </View>

          <View className="flex-1 px-5 pt-2">
            <View className="flex-1 rounded-[24px] overflow-hidden bg-[#F2F2F2]">
              <Image
                source={{ uri: capturedUri }}
                className="w-full h-full"
                style={{ resizeMode: 'cover' }}
              />
            </View>

            <View className="mt-3 p-3.5 rounded-2xl bg-[#F5F5F5]">
              <Text className="text-[10px] text-[#6A6A6A] uppercase font-semibold">File URI</Text>
              <Text className="text-[11px] text-[#1A1A1A] mt-0.5" numberOfLines={2}>
                {capturedUri}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleUsePhoto}
              activeOpacity={0.88}
              className="mt-4 w-full h-[54px] rounded-full bg-[#FE6900] items-center justify-center flex-row gap-2"
            >
              <MaterialIcons name="check" size={19} color="#FFFFFF" />
              <Text className="text-[14px] font-bold text-white">
                {target === 'invoice'
                  ? isEn
                    ? 'Attach to Invoice'
                    : 'Lampirkan ke Invoice'
                  : isEn
                    ? 'Use This Photo'
                    : 'Gunakan Foto Ini'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // 4. Main CameraView (sibling absolute overlay, zero children warning)
  return (
    <View style={{ flex: 1, backgroundColor: '#111111' }}>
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
          className="px-5 flex-row items-center justify-between"
          style={{ paddingTop: Math.max(insets.top, 16) }}
        >
          <TouchableOpacity
            onPress={handleClose}
            className="h-11 px-4 rounded-full bg-[#1A1A1A]/80 flex-row items-center gap-1.5"
          >
            <MaterialIcons name="chevron-left" size={22} color="#FFFFFF" />
            <Text className="text-[13px] font-semibold text-white">
              {isEn ? 'Back' : 'Kembali'}
            </Text>
          </TouchableOpacity>

          <View className="h-10 px-4 rounded-full bg-[#1A1A1A]/80 items-center justify-center">
            <Text className="text-[12px] font-semibold text-[#FE6900]">
              {facing === 'back'
                ? isEn
                  ? 'Rear Camera'
                  : 'Kamera Belakang'
                : isEn
                  ? 'Front Camera'
                  : 'Kamera Depan'}
            </Text>
          </View>
        </View>

        {/* Bottom Shutter Controls */}
        <View
          className="px-6 flex-row items-center justify-around"
          style={{ paddingBottom: Math.max(insets.bottom, 24) + 12 }}
        >
          <View className="w-12" />

          <TouchableOpacity
            onPress={handleTakePicture}
            disabled={isCapturing}
            accessibilityLabel="Ambil Foto"
            className="w-20 h-20 rounded-full bg-white/25 border-4 border-white items-center justify-center"
          >
            {isCapturing ? (
              <ActivityIndicator size="small" color="#FE6900" />
            ) : (
              <View className="w-14 h-14 rounded-full bg-[#FE6900]" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleCameraFacing}
            accessibilityLabel="Balik Kamera"
            className="w-12 h-12 rounded-full bg-[#1A1A1A]/80 items-center justify-center"
          >
            <MaterialIcons name="flip-camera-ios" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
