import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <View className="my-3 p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] gap-3">
      <View className="flex-row items-start gap-3">
        <View className="w-9 h-9 rounded-xl bg-white items-center justify-center shrink-0">
          <MaterialIcons name="error-outline" size={20} color="#DC2626" />
        </View>
        <View className="flex-1">
          <Text className="text-[13px] font-bold text-[#B91C1C]">Terjadi Kesalahan</Text>
          <Text className="text-[12px] text-[#7F1D1D] mt-0.5 leading-relaxed">
            {message}
          </Text>
        </View>
      </View>

      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          activeOpacity={0.85}
          className="self-end h-11 px-4 rounded-xl bg-[#1A1A1A] flex-row items-center gap-1.5"
        >
          <MaterialIcons name="refresh" size={16} color="#FFFFFF" />
          <Text className="text-[12px] font-semibold text-white">Coba Lagi</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
