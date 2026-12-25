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

  const {
    filledCount,
    totalWattage,
    capacityPercent,
    bottleneckText,
    benchmarkTrigger,
    language,
  } = useBuild();

  const isEn = language === 'en';

  const [isBenchmarking, setIsBenchmarking] = useState<boolean>(false);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [benchmarkProgressText, setBenchmarkProgressText] = useState<string>('');
  const [benchmarkReport, setBenchmarkReport] = useState<RigBenchmarkReport | null>(null);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [liveFps, setLiveFps] = useState<number>(60);
  const [appState, setAppState] = useState<AppStateStatus>(
    (AppState.currentState as AppStateStatus | null | undefined) ?? 'active'
  );

  useEffect(() => {
    if (!isBenchmarking && !benchmarkReport && !benchmarkError) {
      setBenchmarkProgressText(
        isEn
          ? 'Tap the Benchmark button at bottom right to test PSU, CPU, GPU & RAM.'
          : 'Tekan tombol Benchmark di kanan bawah untuk menguji PSU, CPU, GPU & RAM.'
      );
    }
  }, [isEn, isBenchmarking, benchmarkReport, benchmarkError]);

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
        isEn ? 'No Components Selected' : 'Komponen Belum Dipilih',
        isEn
          ? 'Please install components in the Build PC tab before starting the benchmark simulation.'
          : 'Silakan pasang komponen di tab Rakit PC terlebih dahulu sebelum memulai simulasi benchmark.',
        [
          { text: isEn ? 'Pick Components' : 'Pilih Komponen', onPress: () => router.push('/(tabs)') },
          { text: isEn ? 'Close' : 'Tutup', style: 'cancel' },
        ]
      );
      return;
    }

    setIsBenchmarking(true);
    setActiveStage(1);
    setBenchmarkError(null);
    setBenchmarkReport(null);

    runFullBenchmarkChained(
      totalWattage,
      filledCount,
      750,
      (stageNumber, stageName) => {
        if (isMountedRef.current) {
          setActiveStage(stageNumber);
          setBenchmarkProgressText(stageName);
        }
      },
      language
    )
      .then((report: RigBenchmarkReport) => {
        if (!isMountedRef.current) return;
        setActiveStage(5);
        setBenchmarkReport(report);
        setBenchmarkProgressText(
          isEn
            ? 'Benchmark simulation completed successfully.'
            : 'Simulasi benchmark selesai dengan sukses.'
        );
      })
      .catch((err: any) => {
        if (!isMountedRef.current) return;
        setActiveStage(0);
        setBenchmarkError(
          err?.message || (isEn ? 'Benchmark test was halted.' : 'Simulasi pengujian dihentikan.')
        );
        setBenchmarkProgressText(
          isEn ? 'Test stopped due to an error.' : 'Pengujian dihentikan karena kesalahan.'
        );
      })
      .finally(() => {
        if (isMountedRef.current) {
          setIsBenchmarking(false);
        }
      });
  }, [filledCount, isBenchmarking, isEn, language, router, totalWattage]);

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
              {isEn ? (
                <>
                  Simulate <Text className="text-[#FE6900]">PayCom AI</Text>
                  {'\n'}for your rig
                </>
              ) : (
                <>
                  Simulasi <Text className="text-[#FE6900]">PayCom AI</Text>
                  {'\n'}untuk rakitanmu
                </>
              )}
            </Text>
          </View>

          {/* 2x2 Compact Telemetry Grid + Stress Test Status Banner */}
          <View className="gap-3 mb-5">
            <View className="flex-row gap-3">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(tabs)')}
                className="flex-1 p-3.5 rounded-[18px] bg-white border border-[#ECECEC] justify-between"
              >
                <View className="flex-row items-center justify-between mb-2">
                  <View className="w-8 h-8 rounded-lg bg-[#F2F2F2] items-center justify-center">
                    <MaterialIcons name="memory" size={17} color="#1A1A1A" />
                  </View>
                  <Text className="text-[11px] font-medium text-[#6A6A6A]">
                    {isEn ? 'Part Slots' : 'Slot Part'}
                  </Text>
                </View>
                <Text className="text-[20px] font-bold text-[#1A1A1A] tracking-tight">
                  {filledCount}/5
                </Text>
                <Text className="text-[11px] text-[#6A6A6A] mt-0.5" numberOfLines={1}>
                  {filledCount === 5
                    ? isEn
                      ? 'All slots ready'
                      : 'Semua slot siap'
                    : filledCount === 0
                      ? isEn
                        ? 'Tap to select'
                        : 'Tap untuk pilih'
                      : isEn
                        ? `${5 - filledCount} empty slots`
                        : `${5 - filledCount} slot kosong`}
                </Text>
              </TouchableOpacity>

              <View className="flex-1 p-3.5 rounded-[18px] bg-white border border-[#ECECEC] justify-between">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="w-8 h-8 rounded-lg bg-[#F2F2F2] items-center justify-center">
                    <MaterialIcons
                      name="bolt"
                      size={18}
                      color={totalWattage > 750 ? '#DC2626' : '#FE6900'}
                    />
                  </View>
                  <Text className="text-[11px] font-medium text-[#6A6A6A]">
                    {isEn ? 'PSU Load' : 'Daya PSU'}
                  </Text>
                </View>
                <View className="flex-row items-baseline gap-1">
                  <Text className="text-[20px] font-bold text-[#1A1A1A] tracking-tight">
                    {totalWattage}W
                  </Text>
                  <Text className="text-[11px] text-[#6A6A6A]">/ 750W</Text>
                </View>
                <View className="mt-1.5">
                  <View className="w-full h-1.5 rounded-full bg-[#F2F2F2] overflow-hidden">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${capacityPercent}%`,
                        backgroundColor: totalWattage > 750 ? '#DC2626' : '#FE6900',
                      }}
                    />
                  </View>
                </View>
              </View>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 p-3.5 rounded-[18px] bg-white border border-[#ECECEC] justify-between">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="w-8 h-8 rounded-lg bg-[#F2F2F2] items-center justify-center">
                    <MaterialIcons name="tune" size={17} color="#1A1A1A" />
                  </View>
                  <Text className="text-[11px] font-medium text-[#6A6A6A]">Bottleneck</Text>
                </View>
                <Text className="text-[15px] font-bold text-[#1A1A1A]" numberOfLines={1}>
                  {bottleneckText}
                </Text>
                <Text className="text-[11px] text-[#6A6A6A] mt-0.5" numberOfLines={1}>
                  {isEn ? 'CPU/GPU balance' : 'Keseimbangan CPU/GPU'}
                </Text>
              </View>

              <View className="flex-1 p-3.5 rounded-[18px] bg-white border border-[#ECECEC] justify-between">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="w-8 h-8 rounded-lg bg-[#F2F2F2] items-center justify-center">
                    <MaterialIcons name="speed" size={17} color="#1A1A1A" />
                  </View>
                  <Text className="text-[11px] font-medium text-[#6A6A6A]">
                    {isEn ? 'UI Monitor' : 'Monitor UI'}
                  </Text>
                </View>
                <Text className="text-[20px] font-bold text-[#1A1A1A] tracking-tight">
                  {liveFps} FPS
                </Text>
                <View className="flex-row items-center gap-1.5 mt-0.5">
                  <View
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: appState === 'active' ? '#22C55E' : '#F59E0B' }}
                  />
                  <Text className="text-[11px] text-[#6A6A6A]">
                    {appState === 'active' ? (isEn ? 'Active' : 'Aktif') : 'Standby'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Stress Test Status Banner */}
            <View className="p-4 rounded-[20px] bg-[#F5F5F5] border border-[#ECECEC] gap-3">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                  <View className="w-9 h-9 rounded-xl bg-white items-center justify-center shrink-0">
                    {isBenchmarking ? (
                      <ActivityIndicator size="small" color="#FE6900" />
                    ) : (
                      <MaterialIcons
                        name={benchmarkReport ? 'verified' : 'insights'}
                        size={19}
                        color={benchmarkReport ? '#22C55E' : '#1A1A1A'}
                      />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                      {isEn ? 'Stress Test Simulation' : 'Simulasi Stress Test'}
                    </Text>
                    <Text className="text-[11px] text-[#6A6A6A] mt-0.5 leading-snug">
                      {benchmarkProgressText}
                    </Text>
                  </View>
                </View>

                <View
                  className="px-2.5 py-1 rounded-full"
                  style={{
                    backgroundColor: isBenchmarking
                      ? '#FFF0E5'
                      : benchmarkReport
                        ? '#DCFCE7'
                        : '#FFFFFF',
                  }}
                >
                  <Text
                    className="text-[10px] font-bold"
                    style={{
                      color: isBenchmarking
                        ? '#FE6900'
                        : benchmarkReport
                          ? '#16A34A'
                          : '#6A6A6A',
                    }}
                  >
                    {isBenchmarking
                      ? `${isEn ? 'Stage' : 'Tahap'} ${Math.min(activeStage, 4)}/4`
                      : benchmarkReport
                        ? isEn
                          ? 'Done'
                          : 'Selesai'
                        : isEn
                          ? 'Ready'
                          : 'Siap'}
                  </Text>
                </View>
              </View>

              <View className="flex-row gap-1.5">
                {[
                  { step: 1, label: 'PSU' },
                  { step: 2, label: 'CPU' },
                  { step: 3, label: 'GPU' },
                  { step: 4, label: 'RAM' },
                ].map((stage) => {
                  const isDone = activeStage > stage.step;
                  const isCurrent = isBenchmarking && activeStage === stage.step;
                  return (
                    <View
                      key={stage.step}
                      className="flex-1 py-1.5 px-2 rounded-xl flex-row items-center justify-center gap-1"
                      style={{
                        backgroundColor: isCurrent
                          ? '#FE6900'
                          : isDone
                            ? '#FFFFFF'
                            : '#ECECEC',
                      }}
                    >
                      {isDone && (
                        <MaterialIcons name="check-circle" size={12} color="#22C55E" />
                      )}
                      <Text
                        className="text-[11px] font-semibold"
                        style={{
                          color: isCurrent
                            ? '#FFFFFF'
                            : isDone
                              ? '#1A1A1A'
                              : '#6A6A6A',
                        }}
                      >
                        {stage.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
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
                    {isEn ? 'Rig Benchmark Score' : 'Skor Benchmark Rig'}
                  </Text>
                  <Text className="text-[24px] font-bold text-[#1A1A1A] mt-0.5">
                    {benchmarkReport.overallScore.toLocaleString(isEn ? 'en-US' : 'id-ID')} Pts
                  </Text>
                </View>
                <View className="px-3.5 py-2 rounded-2xl bg-white items-end">
                  <Text className="text-[10px] text-[#6A6A6A]">
                    {isEn ? 'Performance Tier' : 'Tier Kinerja'}
                  </Text>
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
                      {stg.score.toLocaleString(isEn ? 'en-US' : 'id-ID')}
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
