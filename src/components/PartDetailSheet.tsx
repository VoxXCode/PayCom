import React, { useMemo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { CatalogItem, useBuild } from '../context/BuildContext';
import DraggableSheet from './DraggableSheet';

interface DetailTarget {
  item: CatalogItem;
  slotId: string;
  slotName: string;
}

interface PartDetailSheetProps {
  detailTarget: DetailTarget | null;
  onClose: () => void;
  onSelect: (item: CatalogItem, slotId: string) => void;
  formatRupiah: (price: number) => string;
}

export default function PartDetailSheet({
  detailTarget,
  onClose,
  onSelect,
  formatRupiah,
}: PartDetailSheetProps) {
  const { language } = useBuild();
  const isEn = language === 'en';

  const detailSpecRows = useMemo(() => {
    if (!detailTarget) return [];
    const { item, slotName } = detailTarget;
    const parts = item.specs
      .split('•')
      .map((p) => p.trim())
      .filter(Boolean);

    const rows: { label: string; value: string }[] = [
      { label: isEn ? 'Category' : 'Kategori', value: slotName },
      { label: isEn ? 'Official Price' : 'Harga Resmi', value: formatRupiah(item.price) },
      { label: isEn ? 'Estimated Power (TDP)' : 'Estimasi Daya (TDP)', value: `${item.wattage}W` },
    ];

    parts.forEach((part, idx) => {
      rows.push({
        label:
          idx === 0
            ? isEn
              ? 'Main Configuration'
              : 'Konfigurasi Utama'
            : idx === 1
              ? isEn
                ? 'Performance / Speed'
                : 'Performa / Kecepatan'
              : `${isEn ? 'Specification' : 'Spesifikasi'} ${idx + 1}`,
        value: part,
      });
    });

    if (item.badges.length > 0) {
      rows.push({
        label: isEn ? 'Supported Features' : 'Dukungan Fitur',
        value: item.badges.join(', '),
      });
    }

    return rows;
  }, [detailTarget, formatRupiah, isEn]);

  return (
    <DraggableSheet
      visible={detailTarget !== null}
      onClose={onClose}
      title={detailTarget ? `${detailTarget.slotName} ${isEn ? 'Details' : ''}`.trim() : ''}
      footer={
        detailTarget ? (
          <View className="flex-row gap-2.5 pt-2">
            <TouchableOpacity
              onPress={onClose}
              className="flex-1 h-[50px] rounded-full bg-[#F2F2F2] items-center justify-center"
            >
              <Text className="text-[14px] font-semibold text-[#1A1A1A]">
                {isEn ? 'Close' : 'Tutup'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onSelect(detailTarget.item, detailTarget.slotId)}
              className="flex-[1.5] h-[50px] rounded-full bg-[#1A1A1A] items-center justify-center flex-row gap-1.5"
            >
              <MaterialIcons name="check" size={18} color="#FFFFFF" />
              <Text className="text-[14px] font-semibold text-white">
                {isEn ? 'Select Part' : 'Pilih Komponen'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null
      }
    >
      {detailTarget && (
        <>
          <View className="flex-row items-center gap-4 mb-5">
            <View className="w-[84px] h-[84px] rounded-2xl bg-[#F2F2F2] p-2 items-center justify-center shrink-0">
              <Image
                source={{ uri: detailTarget.item.image }}
                style={{ width: '100%', height: '100%', borderRadius: 12 }}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            </View>
            <View className="flex-1">
              <Text className="text-[16px] font-semibold text-[#1A1A1A] leading-snug">
                {detailTarget.item.name}
              </Text>
              <Text className="text-[15px] font-bold text-[#FE6900] mt-1">
                {formatRupiah(detailTarget.item.price)}
              </Text>
            </View>
          </View>

          <Text className="text-[13px] font-semibold text-[#1A1A1A] mb-2.5">
            {isEn ? 'Specifications' : 'Spesifikasi'}
          </Text>

          <View className="rounded-2xl overflow-hidden border border-[#F0F0F0] mb-5">
            {detailSpecRows.map((row, index) => (
              <View
                key={`${row.label}-${index}`}
                className="px-3.5 py-3 flex-row items-center justify-between gap-3"
                style={{
                  backgroundColor: index % 2 === 0 ? '#F5F5F5' : '#FFFFFF',
                }}
              >
                <Text className="text-[13px] text-[#6A6A6A] flex-1">{row.label}</Text>
                <Text className="text-[13px] font-medium text-[#1A1A1A] text-right flex-1">
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </DraggableSheet>
  );
}
