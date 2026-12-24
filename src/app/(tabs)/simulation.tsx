import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Modal, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

import { useBuild } from '../../context/BuildContext';
import { ExternalProduct, RigBenchmarkReport } from '../../types/hardware';
import {
  fetchExternalProducts,
  fetchHardwareWithPromise,
  validatePowerSafetyWithPromise,
  runFullBenchmarkChained,
} from '../../services/hardwareService';

import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import ExternalProductCard from '../../components/ExternalProductCard';

export default function SimulationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const {
    filledCount,
    totalWattage,
    bottleneckText,
  } = useBuild();

  const [externalProducts, setExternalProducts] = useState<ExternalProduct[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('laptops');
  const [isLoadingApi, setIsLoadingApi] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isGridView, setIsGridView] = useState<boolean>(true);
  const [sortOption, setSortOption] = useState<'default' | 'price-asc' | 'price-desc' | 'rating'>('default');
  const [isSortMenuOpen, setIsSortMenuOpen] = useState<boolean>(false);

  const [isBenchmarking, setIsBenchmarking] = useState<boolean>(false);
  const [benchmarkProgressText, setBenchmarkProgressText] = useState<string>('Siap menjalankan simulasi rakitan.');
  const [benchmarkReport, setBenchmarkReport] = useState<RigBenchmarkReport | null>(null);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [showBenchmarkSuite, setShowBenchmarkSuite] = useState<boolean>(true);

  useEffect(() => {
    loadExternalApiData(selectedCategory);
  }, [selectedCategory]);

  const loadExternalApiData = async (cat: string) => {
    setIsLoadingApi(true);
    setApiError(null);

    try {
      const products: ExternalProduct[] = await fetchExternalProducts(cat);
      setExternalProducts(products);
    } catch (err: any) {
      setApiError(err?.message || 'Gagal memuat data dari External API.');
    } finally {
      setIsLoadingApi(false);
    }
  };

  const handleReloadWithPromise = () => {
    setIsLoadingApi(true);
    setApiError(null);

    fetchHardwareWithPromise(selectedCategory)
      .then((items: ExternalProduct[]) => {
        setExternalProducts(items);
        Alert.alert('Sukses (.then)', `Berhasil mengambil ${items.length} data produk via Promise chaining .then()!`);
      })
      .catch((err: any) => {
        setApiError(err?.message || 'Error tertangkap pada .catch() Promise.');
      })
      .finally(() => {
        setIsLoadingApi(false);
      });
  };

  const handleStartBenchmark = () => {
    if (filledCount === 0) {
      Alert.alert(
        'Komponen Belum Dipilih',
        'Silakan pasang komponen di tab Komponen terlebih dahulu sebelum memulai simulasi benchmark.',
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

    runFullBenchmarkChained(
      totalWattage,
      filledCount,
      750,
      (_stageNumber, stageName) => {
        setBenchmarkProgressText(stageName);
      }
    )
      .then((report: RigBenchmarkReport) => {
        setBenchmarkReport(report);
        setBenchmarkProgressText('✅ Simulasi benchmark selesai!');
      })
      .catch((err: any) => {
        setBenchmarkError(err?.message || 'Simulasi pengujian dihentikan.');
        setBenchmarkProgressText('❌ Pengujian gagal.');
      })
      .finally(() => {
        setIsBenchmarking(false);
      });
  };

  const handleTestRejectCondition = () => {
    setIsBenchmarking(true);
    setBenchmarkError(null);

    validatePowerSafetyWithPromise(1100, 750)
      .then((msg) => {
        Alert.alert('Hasil .resolve()', msg);
      })
      .catch((err: any) => {
        setBenchmarkError(`[Demo .reject()] ${err.message}`);
        Alert.alert('Demonstrasi .reject()', `Fungsi reject() berhasil dipicu:\n\n${err.message}`);
      })
      .finally(() => {
        setIsBenchmarking(false);
      });
  };

  const categories = [
    { label: 'All', key: 'laptops' },
    { label: 'Laptops', key: 'laptops' },
    { label: 'Smartphones', key: 'smartphones' },
    { label: 'Tablets', key: 'tablets' },
  ];

  const sortedProducts = [...externalProducts].sort((a, b) => {
    if (sortOption === 'price-asc') return a.price - b.price;
    if (sortOption === 'price-desc') return b.price - a.price;
    if (sortOption === 'rating') return b.rating - a.rating;
    return 0;
  });

  return (
    <View className="flex-1 bg-[#0b132b] relative">
      <StatusBar style="light" />

      {/* Top Header */}
      <View
        className="w-full z-40 bg-[#0f172a] border-b border-[#1e293b]"
        style={{ paddingTop: Math.max(insets.top, 14) }}
      >
        <View className="h-14 px-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/(tabs)')}
              className="w-8 h-8 rounded-xl bg-[#131d3b] border border-[#3b82f6]/40 items-center justify-center"
            >
              <MaterialIcons name="arrow-back" size={18} color="#94a3b8" />
            </TouchableOpacity>
            <Text className="text-[17px] font-extrabold text-white">
              Hardware Collection
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => setIsSortMenuOpen(true)}
              className="h-8 px-2.5 rounded-xl bg-[#131d3b] border border-[#3b82f6]/40 flex-row items-center gap-1"
            >
              <Text className="text-[11px] font-semibold text-[#e2e8f0]">
                {sortOption === 'default' ? 'Sort' : sortOption === 'price-asc' ? 'Harga ↑' : sortOption === 'price-desc' ? 'Harga ↓' : 'Rating ★'}
              </Text>
              <MaterialIcons name={isSortMenuOpen ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={16} color="#94a3b8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsGridView(!isGridView)}
              className="w-8 h-8 rounded-xl bg-[#2563eb]/20 border border-[#3b82f6]/50 items-center justify-center"
            >
              <MaterialIcons name={isGridView ? "view-list" : "grid-view"} size={16} color="#60a5fa" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Category Pills */}
        <View className="pb-3 pt-1">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {categories.map((cat, idx) => {
              const isActive = selectedCategory === cat.key && (idx === 0 ? selectedCategory === 'laptops' : true);
              return (
                <TouchableOpacity
                  key={`${cat.key}-${idx}`}
                  onPress={() => setSelectedCategory(cat.key)}
                  activeOpacity={0.8}
                  className={`px-4 py-2 rounded-full border ${
                    isActive
                      ? 'bg-[#2563eb] border-[#2563eb]'
                      : 'bg-[#131d3b] border-[#3b82f6]/40'
                  }`}
                >
                  <Text className={`text-[12px] font-bold ${
                    isActive ? 'text-white' : 'text-[#cbd5e1]'
                  }`}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-[#0b132b]"
        contentContainerStyle={{
          paddingTop: 14,
          paddingBottom: 40 + 64 + Math.max(insets.bottom, 16),
          paddingHorizontal: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Benchmark Simulation Telemetry Card */}
        <View className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 p-4 mb-5 shadow-sm">
          <TouchableOpacity
            onPress={() => setShowBenchmarkSuite(!showBenchmarkSuite)}
            className="flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-xl bg-[#2563eb]/20 border border-[#3b82f6]/50 items-center justify-center">
                <MaterialIcons name="speed" size={18} color="#60a5fa" />
              </View>
              <View>
                <Text className="text-[14px] font-bold text-white">Simulasi Benchmark Rig</Text>
                <Text className="text-[11px] text-[#cbd5e1]">Uji beban performa & tegangan daya</Text>
              </View>
            </View>
            <MaterialIcons
              name={showBenchmarkSuite ? "expand-less" : "expand-more"}
              size={22}
              color="#94a3b8"
            />
          </TouchableOpacity>

          {showBenchmarkSuite && (
            <View className="mt-4 pt-3 border-t border-[#1e293b] gap-3">
              {/* Telemetry Stats */}
              <View className="flex-row gap-2">
                <View className="flex-1 bg-[#0b132b] p-2.5 rounded-xl border border-[#1e293b]">
                  <Text className="text-[10px] text-[#94a3b8]">Slot Rig</Text>
                  <Text className="text-[13px] font-bold text-white mt-0.5">{filledCount}/5 Terpasang</Text>
                </View>
                <View className="flex-1 bg-[#0b132b] p-2.5 rounded-xl border border-[#1e293b]">
                  <Text className="text-[10px] text-[#94a3b8]">Daya Sistem</Text>
                  <Text className="text-[13px] font-bold text-[#60a5fa] mt-0.5">{totalWattage} Watt</Text>
                </View>
                <View className="flex-1 bg-[#0b132b] p-2.5 rounded-xl border border-[#1e293b]">
                  <Text className="text-[10px] text-[#94a3b8]">Bottleneck</Text>
                  <Text className="text-[12px] font-bold text-white mt-0.5" numberOfLines={1}>{bottleneckText}</Text>
                </View>
              </View>

              {/* Status bar */}
              <View className="p-3 rounded-xl bg-[#0b132b] border border-[#1e293b] flex-row items-center gap-2.5">
                {isBenchmarking ? (
                  <ActivityIndicator size="small" color="#60a5fa" />
                ) : (
                  <MaterialIcons name="insights" size={18} color="#60a5fa" />
                )}
                <Text className="text-[11px] text-white font-medium flex-1">
                  {benchmarkProgressText}
                </Text>
              </View>

              {/* Action Buttons */}
              <View className="flex-row gap-2">
                <TouchableOpacity
                  disabled={isBenchmarking}
                  onPress={handleStartBenchmark}
                  activeOpacity={0.85}
                  className={`flex-1 py-3 px-3 rounded-xl flex-row items-center justify-center gap-1.5 bg-[#2563eb] ${
                    isBenchmarking ? 'opacity-60' : 'active:bg-blue-700'
                  }`}
                >
                  <MaterialIcons name="play-arrow" size={18} color="#ffffff" />
                  <Text className="text-white text-[12px] font-bold">
                    {isBenchmarking ? 'Menjalankan...' : 'Mulai Benchmark'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isBenchmarking}
                  onPress={handleTestRejectCondition}
                  className="px-3 py-3 rounded-xl bg-red-950/50 border border-red-500/40 flex-row items-center justify-center gap-1"
                >
                  <MaterialIcons name="warning" size={16} color="#f87171" />
                  <Text className="text-red-400 text-[11px] font-bold">Demo .reject()</Text>
                </TouchableOpacity>
              </View>

              {benchmarkError && (
                <ErrorMessage
                  message={benchmarkError}
                  onRetry={handleStartBenchmark}
                />
              )}

              {benchmarkReport && (
                <View className="p-3.5 rounded-xl bg-[#0b132b] border border-[#3b82f6]/50 gap-2">
                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="text-[10px] text-[#60a5fa] font-bold uppercase">Skor Benchmark Rig</Text>
                      <Text className="text-[20px] font-extrabold text-white mt-0.5">
                        {benchmarkReport.overallScore.toLocaleString('id-ID')} Pts
                      </Text>
                    </View>
                    <View className="px-3 py-1 rounded-xl bg-[#2563eb]/25 border border-[#3b82f6]/40 items-end">
                      <Text className="text-[9px] text-[#cbd5e1]">Tier Kinerja</Text>
                      <Text className="text-[12px] font-bold text-[#60a5fa]">{benchmarkReport.tier}</Text>
                    </View>
                  </View>

                  <Text className="text-[11px] text-[#e2e8f0] bg-[#131d3b] p-2 rounded-lg">
                    {benchmarkReport.powerSafety}
                  </Text>

                  <View className="gap-1 pt-1">
                    {benchmarkReport.stages.map((stg, idx) => (
                      <View key={idx} className="flex-row items-center justify-between py-1 border-t border-[#1e293b]">
                        <View className="flex-row items-center gap-1.5 flex-1 pr-2">
                          <MaterialIcons
                            name={stg.status === 'passed' ? 'check-circle' : 'warning'}
                            size={14}
                            color={stg.status === 'passed' ? '#60a5fa' : '#f87171'}
                          />
                          <Text className="text-[11px] text-white" numberOfLines={1}>
                            {stg.stageName}
                          </Text>
                        </View>
                        <Text className="text-[11px] font-mono font-bold text-[#60a5fa]">
                          {stg.score.toLocaleString('id-ID')}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Section Header: Hardware Catalog */}
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-[16px] font-extrabold text-white uppercase tracking-tight">
              Koleksi Hardware
            </Text>
            <Text className="text-[11px] text-[#cbd5e1]">
              Gunakan template langsung yang kita sediakan untuk membadingkan dengan komponenmu
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleReloadWithPromise}
            className="px-2.5 py-1.5 rounded-xl bg-[#131d3b] border border-[#3b82f6]/50 flex-row items-center gap-1"
          >
            <MaterialIcons name="sync" size={14} color="#60a5fa" />
            <Text className="text-[11px] text-[#60a5fa] font-bold">Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* Products Display */}
        {isLoadingApi ? (
          <Loading message={`Mengambil data katalog "${selectedCategory}"...`} />
        ) : apiError ? (
          <ErrorMessage
            message={apiError}
            onRetry={() => loadExternalApiData(selectedCategory)}
          />
        ) : isGridView ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>
            {sortedProducts.map((prod) => (
              <View key={prod.id} style={{ width: '50%', padding: 6 }}>
                <ExternalProductCard
                  product={prod}
                  isGrid={true}
                  onPress={() => {
                    Alert.alert(
                      prod.title,
                      `Brand: ${prod.brand || '-'}\nKategori: ${prod.category}\nHarga: $${prod.price}\nStok: ${prod.stock}\nRating: ⭐ ${prod.rating}\n\nDeskripsi:\n${prod.description}`,
                      [{ text: 'Tutup' }]
                    );
                  }}
                />
              </View>
            ))}
          </View>
        ) : (
          <View>
            {sortedProducts.map((prod) => (
              <ExternalProductCard
                key={prod.id}
                product={prod}
                isGrid={false}
                onPress={() => {
                  Alert.alert(
                    prod.title,
                    `Brand: ${prod.brand || '-'}\nKategori: ${prod.category}\nHarga: $${prod.price}\nStok: ${prod.stock}\nRating: ⭐ ${prod.rating}\n\nDeskripsi:\n${prod.description}`,
                    [{ text: 'Tutup' }]
                  );
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Sort Dropdown Menu Modal */}
      <Modal
        visible={isSortMenuOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsSortMenuOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/50"
          onPress={() => setIsSortMenuOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="self-end mr-4 w-60 rounded-2xl bg-[#0f172a] border border-[#3b82f6]/50 p-2 shadow-xl"
            style={{ marginTop: Math.max(insets.top, 14) + 56 }}
          >
            <View className="px-3 py-2 border-b border-[#1e293b] mb-1">
              <Text className="text-[11px] font-bold text-[#60a5fa] uppercase tracking-wider">
                Urutkan Produk
              </Text>
            </View>

            {[
              { id: 'default' as const, label: 'Default (Urutan Awal)', icon: 'sort' as const },
              { id: 'price-asc' as const, label: 'Harga: Terendah → Tinggi', icon: 'arrow-upward' as const },
              { id: 'price-desc' as const, label: 'Harga: Tertinggi → Rendah', icon: 'arrow-downward' as const },
              { id: 'rating' as const, label: 'Rating Tertinggi', icon: 'star' as const },
            ].map((opt) => {
              const isSelected = sortOption === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => {
                    setSortOption(opt.id);
                    setIsSortMenuOpen(false);
                  }}
                  activeOpacity={0.8}
                  className={`px-3 py-2.5 rounded-xl flex-row items-center justify-between mb-0.5 ${
                    isSelected ? 'bg-[#2563eb]/20 border border-[#3b82f6]/40' : ''
                  }`}
                >
                  <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                    <MaterialIcons
                      name={opt.icon}
                      size={16}
                      color={isSelected ? '#60a5fa' : '#94a3b8'}
                    />
                    <Text
                      className={`text-[12px] ${
                        isSelected ? 'text-white font-bold' : 'text-[#cbd5e1] font-medium'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </View>
                  {isSelected && (
                    <MaterialIcons name="check" size={16} color="#60a5fa" />
                  )}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
