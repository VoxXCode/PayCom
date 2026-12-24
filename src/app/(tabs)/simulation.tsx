import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  AppState,
  AppStateStatus,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

import { useBuild } from '../../context/BuildContext';
import { RigBenchmarkReport } from '../../types/hardware';
import { runFullBenchmarkChained } from '../../services/hardwareService';

import ErrorMessage from '../../components/ErrorMessage';
import PayComLogo from '../../components/PayComLogo';

export default function SimulationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { filledCount, totalWattage, bottleneckText, benchmarkTrigger } = useBuild();

  const [isBenchmarking, setIsBenchmarking] = useState<boolean>(false);
  const [benchmarkProgressText, setBenchmarkProgressText] = useState<string>(
    'Siap menjalankan uji beban CPU, GPU, RAM & stabilitas daya PSU.'
  );
  const [benchmarkReport, setBenchmarkReport] = useState<RigBenchmarkReport | null>(null);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [liveFps, setLiveFps] = useState<number>(60);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  const lastTriggerRef = useRef<number>(benchmarkTrigger);
  const isMountedRef = useRef<boolean>(true);

  // Track mount status so async Promise callbacks never update an unmounted screen
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Resource cleanup: AppState listener removed cleanly on unmount
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (isMountedRef.current) {
        setAppState(nextState);
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Live FPS Performance Monitor (paused when app is backgrounded, cleaned up on unmount)
  useEffect(() => {
    if (appState !== 'active') return;

    let frameCount = 0;
    let lastSampleTime = Date.now();
    let rafId = 0;

    const measureFrame = () => {
      frameCount += 1;
      const now = Date.now();
      const elapsed = now - lastSampleTime;

      if (elapsed >= 1000) {
        const measured = Math.min(60, Math.round((frameCount * 1000) / elapsed));
        if (isMountedRef.current) {
          setLiveFps(measured);
        }
        frameCount = 0;
        lastSampleTime = now;
      }

      rafId = requestAnimationFrame(measureFrame);
    };

    rafId = requestAnimationFrame(measureFrame);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [appState]);

  const handleStartBenchmark = useCallback(() => {
    if (isBenchmarking) return;

    if (filledCount === 0) {
      Alert.alert(
        'Komponen Belum Dipilih',
        'Silakan pasang komponen di tab Rakit PC terlebih dahulu sebelum memulai simulasi benchmark.',
        [
          { text: 'Pilih Komponen', onPress: () => router.push('/(tabs)') },
          { text: 'Tutup', style: 'cancel' },
        ]
      );
      return;
    }

    setIsBenchmarking(true);
    setBenchmarkError(null);
    setBenchmarkReport(null);

    runFullBenchmarkChained(totalWattage, filledCount, 750, (_stageNumber, stageName) => {
      if (isMountedRef.current) {
        setBenchmarkProgressText(stageName);
      }
    })
      .then((report: RigBenchmarkReport) => {
        if (!isMountedRef.current) return;
        setBenchmarkReport(report);
        setBenchmarkProgressText('Simulasi benchmark selesai dengan sukses.');
      })
      .catch((err: any) => {
        if (!isMountedRef.current) return;
        setBenchmarkError(err?.message || 'Simulasi pengujian dihentikan.');
        setBenchmarkProgressText('Pengujian dihentikan karena kesalahan.');
      })
      .finally(() => {
        if (isMountedRef.current) {
          setIsBenchmarking(false);
        }
      });
  }, [filledCount, isBenchmarking, router, totalWattage]);

  useEffect(() => {
    if (benchmarkTrigger > lastTriggerRef.current) {
      lastTriggerRef.current = benchmarkTrigger;
      handleStartBenchmark();
    }
  }, [benchmarkTrigger, handleStartBenchmark]);

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      {/* Clean Top Header */}
      <View
        className="w-full bg-white"
        style={{ paddingTop: Math.max(insets.top, 14) }}
      >
        <View className="w-full max-w-[460px] self-center h-14 px-5 flex-row items-center justify-between">
          <PayComLogo variant="orange" size="md" />
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-white"
        contentContainerStyle={{
          paddingTop: 12,
          paddingBottom: 116 + Math.max(insets.bottom, 14),
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[460px] self-center">
          {/* AI / Benchmark Hero Centerpiece */}
          <View className="items-center mb-6">
            <View
              className="w-16 h-16 rounded-full bg-[#FE6900] items-center justify-center mb-4"
              style={{
                shadowColor: '#FE6900',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.35,
                shadowRadius: 16,
                elevation: 8,
              }}
            >
              {isBenchmarking ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialIcons name="auto-awesome" size={30} color="#FFFFFF" />
              )}
            </View>

            <Text className="text-[23px] font-bold text-[#1A1A1A] text-center leading-tight tracking-tight">
              Simulasi <Text className="text-[#FE6900]">PayCom AI</Text>
              {'\n'}untuk rakitanmu
            </Text>
          </View>

          {/* 3 Editorial Telemetry Cards */}
          <View className="gap-3 mb-4">
            <View className="p-3.5 rounded-[18px] bg-white border border-[#ECECEC] flex-row items-center gap-3.5">
              <View className="w-11 h-11 rounded-xl bg-[#F2F2F2] items-center justify-center shrink-0">
                <MaterialIcons name="bolt" size={21} color="#1A1A1A" />
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  Status Slot & Beban Daya
                </Text>
                <Text className="text-[12px] text-[#6A6A6A] mt-0.5 leading-snug">
                  {filledCount}/5 komponen terpasang • Estimasi {totalWattage}W dari kapasitas PSU 750W.
                </Text>
              </View>
            </View>

            <View className="p-3.5 rounded-[18px] bg-white border border-[#ECECEC] flex-row items-center gap-3.5">
              <View className="w-11 h-11 rounded-xl bg-[#F2F2F2] items-center justify-center shrink-0">
                <MaterialIcons name="tune" size={21} color="#1A1A1A" />
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  Analisis Keseimbangan Rig
                </Text>
                <Text className="text-[12px] text-[#6A6A6A] mt-0.5 leading-snug">
                  Indeks bottleneck aktif: {bottleneckText} • Performa UI {liveFps} FPS ({appState}).
                </Text>
              </View>
            </View>

            <View className="p-3.5 rounded-[18px] bg-white border border-[#ECECEC] flex-row items-center gap-3.5">
              <View className="w-11 h-11 rounded-xl bg-[#F2F2F2] items-center justify-center shrink-0">
                {isBenchmarking ? (
                  <ActivityIndicator size="small" color="#FE6900" />
                ) : (
                  <MaterialIcons name="insights" size={21} color="#1A1A1A" />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                  Simulasi Stress Test
                </Text>
                <Text className="text-[12px] text-[#6A6A6A] mt-0.5 leading-snug">
                  {benchmarkProgressText}
                </Text>
              </View>
            </View>
          </View>

          {/* Benchmark Control */}
          <View className="mb-5">
            <TouchableOpacity
              disabled={isBenchmarking}
              onPress={handleStartBenchmark}
              activeOpacity={0.85}
              className="w-full h-12 rounded-full bg-[#1A1A1A] flex-row items-center justify-center gap-1.5"
              style={{ opacity: isBenchmarking ? 0.6 : 1 }}
            >
              <MaterialIcons name="play-arrow" size={19} color="#FFFFFF" />
              <Text className="text-[13px] font-semibold text-white">
                {isBenchmarking ? 'Menjalankan...' : 'Mulai Benchmark'}
              </Text>
            </TouchableOpacity>
          </View>

          {benchmarkError && (
            <ErrorMessage message={benchmarkError} onRetry={handleStartBenchmark} />
          )}

          {/* Benchmark Score Report Card */}
          {benchmarkReport && (
            <View className="p-4 rounded-[20px] bg-[#F5F5F5] mb-6 gap-3">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-[11px] font-semibold text-[#FE6900] uppercase">
                    Skor Benchmark Rig
                  </Text>
                  <Text className="text-[24px] font-bold text-[#1A1A1A] mt-0.5">
                    {benchmarkReport.overallScore.toLocaleString('id-ID')} Pts
                  </Text>
                </View>
                <View className="px-3.5 py-2 rounded-2xl bg-white items-end">
                  <Text className="text-[10px] text-[#6A6A6A]">Tier Kinerja</Text>
                  <Text className="text-[12px] font-bold text-[#FE6900]">
                    {benchmarkReport.tier}
                  </Text>
                </View>
              </View>

              <View className="p-3 rounded-xl bg-white">
                <Text className="text-[12px] text-[#1A1A1A] leading-relaxed">
                  {benchmarkReport.powerSafety}
                </Text>
              </View>

              <View className="rounded-xl overflow-hidden bg-white">
                {benchmarkReport.stages.map((stg, idx) => (
                  <View
                    key={idx}
                    className="flex-row items-center justify-between px-3.5 py-2.5"
                    style={{
                      backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8F8F8',
                    }}
                  >
                    <View className="flex-row items-center gap-2 flex-1 pr-2">
                      <MaterialIcons
                        name={stg.status === 'passed' ? 'check-circle' : 'warning'}
                        size={16}
                        color={stg.status === 'passed' ? '#22C55E' : '#DC2626'}
                      />
                      <Text className="text-[12px] font-medium text-[#1A1A1A]" numberOfLines={1}>
                        {stg.stageName}
                      </Text>
                    </View>
                    <Text className="text-[12px] font-bold text-[#FE6900]">
                      {stg.score.toLocaleString('id-ID')}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
