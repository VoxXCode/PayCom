import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';

interface LoadingProps {
  message?: string;
}

export default function Loading({ message = 'Memuat data dari External API...' }: LoadingProps) {
  return (
    <View className="py-10 px-4 items-center justify-center gap-3">
      <View className="w-14 h-14 rounded-2xl bg-[#F2F2F2] items-center justify-center">
        <ActivityIndicator size="large" color="#FE6900" />
      </View>
      <Text className="text-[13px] text-[#6A6A6A] text-center font-medium">
        {message}
      </Text>
    </View>
  );
}
