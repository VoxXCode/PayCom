import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useBuild, CATALOG, DEFAULT_SLOTS, BuildSlot, CatalogItem } from '../context/BuildContext';

type BuildTemplate = {
  id: string;
  title: string;
  titleEn: string;
  tag: string;
  tagEn: string;
  subtitle: string;
  items: {
    CPU: CatalogItem;
    MOBO: CatalogItem;
    RAM: CatalogItem;
    GPU: CatalogItem;
    SSD: CatalogItem;
  };
};

const BUILD_TEMPLATES: BuildTemplate[] = [
  {
    id: 'gaming-1440p',
    title: 'Paket Gaming 1440p Ultra',
    titleEn: '1440p Ultra Gaming Bundle',
    tag: 'Populer',
    tagEn: 'Popular',
    subtitle: 'Ryzen 7 7800X3D • RTX 4070 Ti Super • 32GB DDR5',
    items: {
      CPU: CATALOG.CPU[0],
      MOBO: CATALOG.MOBO[0],
      RAM: CATALOG.RAM[0],
      GPU: CATALOG.GPU[0],
      SSD: CATALOG.SSD[0],
    },
  },
  {
    id: 'workstation-4k',
    title: 'Paket Workstation & AI 4K',
    titleEn: '4K Workstation & AI Bundle',
    tag: 'Performa Tinggi',
    tagEn: 'High Performance',
    subtitle: 'Intel Core i7-14700K • RTX 4080 Super • 32GB DDR5',
    items: {
      CPU: CATALOG.CPU[1],
      MOBO: CATALOG.MOBO[1],
      RAM: CATALOG.RAM[1],
      GPU: CATALOG.GPU[1],
      SSD: CATALOG.SSD[0],
    },
  },
  {
    id: 'esports-value',
    title: 'Paket Esports & Produktif',
    titleEn: 'Esports & Productivity Bundle',
    tag: 'Hemat',
    tagEn: 'Best Value',
    subtitle: 'Ryzen 5 7600X • RTX 4070 Ti Super • SSD 1TB',
    items: {
      CPU: CATALOG.CPU[2],
      MOBO: CATALOG.MOBO[0],
      RAM: CATALOG.RAM[1],
      GPU: CATALOG.GPU[0],
      SSD: CATALOG.SSD[1],
    },
  },
];

export default function RecommendationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { loadSlots, triggerHaptic, formatRupiah, language } = useBuild();
  const isEn = language === 'en';

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleApplyTemplate = (template: BuildTemplate) => {
    void triggerHaptic('success');
    const nextSlots: BuildSlot[] = DEFAULT_SLOTS.map((slot) => ({
      ...slot,
      selectedItem:
        template.items[slot.category as keyof BuildTemplate['items']] ?? null,
    }));
    loadSlots(nextSlots);
    handleClose();
  };

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: Math.max(insets.top, 14) }}>
      <StatusBar style="dark" />

      <View className="w-full max-w-[460px] self-center flex-1">
        {/* Clean Header */}
        <View className="h-14 px-5 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={handleClose}
            accessibilityLabel="Kembali"
            className="w-11 h-11 rounded-full bg-[#F5F5F5] items-center justify-center"
          >
            <MaterialIcons name="chevron-left" size={26} color="#1A1A1A" />
          </TouchableOpacity>

          <Text className="text-[17px] font-semibold text-[#1A1A1A]">
            {isEn ? (
              <>
                PC Build <Text className="text-[#FE6900]">Recommendations</Text>
              </>
            ) : (
              <>
                Rekomendasi <Text className="text-[#FE6900]">Rakitan PC</Text>
              </>
            )}
          </Text>

          <View className="w-11" />
        </View>

        {/* Simple Clean List Only */}
        <ScrollView
          className="flex-1 px-5 pt-2"
          contentContainerStyle={{
            gap: 12,
            paddingBottom: Math.max(insets.bottom, 24) + 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          {BUILD_TEMPLATES.map((tpl) => {
            const parts = Object.values(tpl.items);
            const totalPrice = parts.reduce((sum, p) => sum + p.price, 0);
            const totalWatt = parts.reduce((sum, p) => sum + p.wattage, 0) + 50;

            return (
              <View
                key={tpl.id}
                className="rounded-[20px] bg-[#F5F5F5] p-4 gap-3"
              >
                <View className="flex-row items-start justify-between gap-2">
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2 mb-1">
                      <View className="px-2.5 py-0.5 rounded-full bg-[#FFF3EB]">
                        <Text className="text-[10px] font-semibold text-[#FE6900]">
                          {isEn ? tpl.tagEn : tpl.tag}
                        </Text>
                      </View>
                      <Text className="text-[11px] font-medium text-[#6A6A6A]">
                        {totalWatt}W • {isEn ? '5 Parts' : '5 Komponen'}
                      </Text>
                    </View>
                    <Text className="text-[16px] font-semibold text-[#1A1A1A]">
                      {isEn ? tpl.titleEn : tpl.title}
                    </Text>
                    <Text className="text-[12px] text-[#6A6A6A] mt-0.5 leading-snug">
                      {tpl.subtitle}
                    </Text>
                  </View>
                </View>

                {/* Compact part thumbnails */}
                <View className="flex-row items-center gap-2">
                  {parts.map((part) => (
                    <View
                      key={part.id}
                      className="w-11 h-11 rounded-xl bg-white p-1 items-center justify-center"
                    >
                      <Image
                        source={{ uri: part.image }}
                        className="w-full h-full rounded-lg"
                        style={{ resizeMode: 'cover' }}
                      />
                    </View>
                  ))}
                </View>

                <View className="flex-row items-center justify-between pt-1">
                  <Text className="text-[16px] font-bold text-[#1A1A1A]">
                    {formatRupiah(totalPrice)}
                  </Text>

                  <TouchableOpacity
                    onPress={() => handleApplyTemplate(tpl)}
                    activeOpacity={0.85}
                    className="h-11 px-4 rounded-xl bg-[#1A1A1A] flex-row items-center justify-center gap-1.5"
                  >
                    <MaterialIcons name="add" size={17} color="#FFFFFF" />
                    <Text className="text-[13px] font-semibold text-white">
                      {isEn ? 'Apply Build' : 'Pasang Build'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}
