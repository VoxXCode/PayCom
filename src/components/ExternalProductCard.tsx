import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { ExternalProduct } from '../types/hardware';
import { useBuild, USD_EXCHANGE_RATE } from '../context/BuildContext';

interface ExternalProductCardProps {
  product: ExternalProduct;
  onPress?: () => void;
  isGrid?: boolean;
}

export default function ExternalProductCard({
  product,
  onPress,
  isGrid = false,
}: ExternalProductCardProps) {
  const { language } = useBuild();
  const [isFavorite, setIsFavorite] = useState(false);

  const formattedIdr =
    language === 'en'
      ? new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 0,
        }).format(Math.round(product.price))
      : new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0,
        }).format(Math.round(product.price * USD_EXCHANGE_RATE));

  if (isGrid) {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        className="w-full flex-1 rounded-[20px] bg-[#F5F5F5] p-3 justify-between relative"
      >
        <TouchableOpacity
          onPress={() => setIsFavorite(!isFavorite)}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white items-center justify-center"
          style={{
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.06,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={15}
            color={isFavorite ? '#FE6900' : '#6A6A6A'}
          />
        </TouchableOpacity>

        <View className="w-full h-32 rounded-2xl bg-white overflow-hidden items-center justify-center p-2.5 mb-2.5">
          {product.thumbnail ? (
            <Image
              source={{ uri: product.thumbnail }}
              className="w-full h-full"
              resizeMode="contain"
            />
          ) : (
            <MaterialIcons name="devices" size={32} color="#6A6A6A" />
          )}
        </View>

        <View className="flex-1 justify-between">
          <View>
            <Text className="text-[10px] font-semibold text-[#FE6900] uppercase tracking-wide">
              {product.brand || product.category}
            </Text>
            <Text
              className="text-[13px] font-semibold text-[#1A1A1A] mt-0.5 leading-snug"
              numberOfLines={2}
            >
              {product.title}
            </Text>
          </View>

          <View className="mt-2.5 pt-2 border-t border-[#E6E6E6] flex-row items-center justify-between">
            <Text className="text-[12px] font-bold text-[#1A1A1A]" numberOfLines={1}>
              {formattedIdr}
            </Text>
            <View className="flex-row items-center gap-0.5 bg-white px-1.5 py-0.5 rounded-full">
              <MaterialIcons name="star" size={11} color="#FE6900" />
              <Text className="text-[10px] font-semibold text-[#1A1A1A]">
                {product.rating}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className="p-3.5 rounded-[20px] bg-[#F5F5F5] mb-3 flex-row gap-3.5 items-center"
    >
      <View className="w-20 h-20 rounded-2xl bg-white overflow-hidden items-center justify-center p-2 shrink-0">
        {product.thumbnail ? (
          <Image
            source={{ uri: product.thumbnail }}
            className="w-full h-full"
            resizeMode="contain"
          />
        ) : (
          <MaterialIcons name="laptop" size={30} color="#6A6A6A" />
        )}
      </View>

      <View className="flex-1 justify-between">
        <View>
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-[10px] text-[#FE6900] font-semibold uppercase tracking-wide">
              {product.brand || product.category}
            </Text>
            <View className="flex-row items-center gap-0.5 bg-white px-2 py-0.5 rounded-full">
              <MaterialIcons name="star" size={12} color="#FE6900" />
              <Text className="text-[11px] font-semibold text-[#1A1A1A]">
                {product.rating}
              </Text>
            </View>
          </View>

          <Text className="text-[14px] font-semibold text-[#1A1A1A] mt-0.5" numberOfLines={1}>
            {product.title}
          </Text>
          <Text className="text-[12px] text-[#6A6A6A] mt-0.5" numberOfLines={1}>
            {product.description}
          </Text>
        </View>

        <View className="flex-row items-center justify-between pt-2 mt-1.5 border-t border-[#E6E6E6]">
          <Text className="text-[14px] font-bold text-[#1A1A1A]">{formattedIdr}</Text>
          <View className="px-2.5 py-1 rounded-full bg-white">
            <Text className="text-[10px] text-[#6A6A6A] font-medium">
              Stok {product.stock}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}
