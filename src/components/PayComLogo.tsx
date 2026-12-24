import React from 'react';
import { View, Text } from 'react-native';

interface PayComLogoProps {
  variant?: 'orange' | 'white';
  size?: 'sm' | 'md' | 'lg';
}

export default function PayComLogo({ variant = 'orange', size = 'md' }: PayComLogoProps) {
  const isWhite = variant === 'white';
  const primaryColor = isWhite ? '#FFFFFF' : '#FE6900';

  const fontSize = {
    sm: 19,
    md: 23,
    lg: 34,
  }[size];

  return (
    <View className="flex-row items-center">
      <Text
        style={{
          color: primaryColor,
          fontSize,
          fontWeight: '800',
          letterSpacing: -0.9,
          lineHeight: Math.round(fontSize * 1.15),
        }}
      >
        paycom
      </Text>
    </View>
  );
}
