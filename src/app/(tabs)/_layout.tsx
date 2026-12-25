import React, { useCallback } from 'react';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBuild } from '../../context/BuildContext';

type TabBarProps = {
  state?: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigation?: {
    navigate: (name: string) => void;
    emit?: (event: { type: string; target?: string; canPreventDefault?: boolean }) => {
      defaultPrevented: boolean;
    };
  };
};

function CustomTabBar({ state, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const {
    totalPrice,
    filledCount,
    language,
    formatCompactRupiah,
    requestBenchmark,
    triggerHaptic,
  } = useBuild();

  const isEn = language === 'en';
  const currentRouteName =
    state?.routes?.[state.index]?.name ??
    (pathname.includes('explore')
      ? 'explore'
      : pathname.includes('simulation')
        ? 'simulation'
        : pathname.includes('profile')
          ? 'profile'
          : 'index');
  const isBuildTab = currentRouteName === 'index';
  const isExploreTab = currentRouteName === 'explore';
  const isSimTab = currentRouteName === 'simulation';
  const isProfileTab = currentRouteName === 'profile';

  const navigateToTab = (routeName: string) => {
    if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate(routeName);
      return;
    }
    const targetPath = routeName === 'index' ? '/(tabs)' : `/(tabs)/${routeName}`;
    router.navigate(targetPath as any);
  };

  const tabs = [
    {
      key: 'build',
      label: isEn ? 'Build PC' : 'Rakit PC',
      routeName: 'index',
      active: isBuildTab || isExploreTab,
      icon: 'grid-view' as const,
    },
    {
      key: 'simulation',
      label: isEn ? 'Simulate' : 'Simulasi',
      routeName: 'simulation',
      active: isSimTab,
      icon: 'auto-awesome' as const,
    },
    {
      key: 'profile',
      label: isEn ? 'Settings' : 'Setting',
      routeName: 'profile',
      active: isProfileTab,
      icon: 'settings' as const,
    },
  ];

  const handleTabPress = (routeName: string, isCurrentlyFocused: boolean) => {
    void triggerHaptic('light');
    if (isCurrentlyFocused && routeName === 'index' && isExploreTab) {
      navigateToTab('index');
      return;
    }
    if (!isCurrentlyFocused || currentRouteName !== routeName) {
      navigateToTab(routeName);
    }
  };

  // Dynamic Blaze Orange right-side CTA matching the PC Mate reference layout
  let ctaLabel = formatCompactRupiah(totalPrice);
  let handleCtaPress = () => {
    void triggerHaptic('light');
    navigateToTab('explore');
  };

  if (isExploreTab) {
    ctaLabel = filledCount > 0 ? 'Invoice' : isEn ? 'Pick Parts' : 'Pilih Part';
    handleCtaPress = () => {
      void triggerHaptic('light');
      if (filledCount > 0) {
        router.push('/invoice');
      } else {
        navigateToTab('index');
      }
    };
  } else if (isSimTab) {
    ctaLabel = 'Benchmark';
    handleCtaPress = () => {
      requestBenchmark();
    };
  } else if (isProfileTab) {
    ctaLabel = isEn ? 'Summary' : 'Ringkasan';
    handleCtaPress = () => {
      void triggerHaptic('light');
      navigateToTab('explore');
    };
  }

  return (
    <View
      className="absolute bottom-0 left-0 right-0 z-50"
      pointerEvents="box-none"
      style={{
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: Math.max(insets.bottom, 14),
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
      }}
    >
      <View className="w-full max-w-[460px] self-center flex-row items-center gap-2.5">
        {/* Woodsmoke (#1A1A1A) Floating Pill Navigation */}
        <View
          className="flex-1 h-[56px] rounded-full bg-[#1A1A1A] px-1.5 flex-row items-center justify-between"
          style={{
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.14,
            shadowRadius: 14,
            elevation: 8,
          }}
        >
          {tabs.map((tab) => {
            if (tab.active) {
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.85}
                  onPress={() => handleTabPress(tab.routeName, true)}
                  className="h-[44px] px-4 rounded-full bg-white flex-row items-center justify-center gap-1.5"
                >
                  <MaterialIcons name={tab.icon} size={18} color="#FE6900" />
                  <Text className="text-[13px] font-semibold text-[#1A1A1A]" numberOfLines={1}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            }

            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.75}
                onPress={() => handleTabPress(tab.routeName, false)}
                accessibilityLabel={tab.label}
                className="w-[44px] h-[44px] rounded-full items-center justify-center"
              >
                <MaterialIcons name={tab.icon} size={20} color="#FFFFFF" />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Blaze Orange (#FE6900) Dynamic Total / Action Pill */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleCtaPress}
          className="h-[56px] min-w-[126px] px-5 rounded-full bg-[#FE6900] items-center justify-center"
          style={{
            shadowColor: '#FE6900',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.28,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <Text className="text-[15px] font-bold text-white tracking-tight" numberOfLines={1}>
            {ctaLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { language } = useBuild();
  const isEn = language === 'en';
  const renderTabBar = useCallback((props: any) => <CustomTabBar {...props} />, []);

  return (
    <Tabs
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        lazy: false,
        sceneStyle: { backgroundColor: '#FFFFFF' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: isEn ? 'Build PC' : 'Rakit PC' }} />
      <Tabs.Screen name="explore" options={{ title: isEn ? 'Summary' : 'Ringkasan' }} />
      <Tabs.Screen name="simulation" options={{ title: isEn ? 'Simulate' : 'Simulasi' }} />
      <Tabs.Screen name="profile" options={{ title: isEn ? 'Settings' : 'Setting' }} />
    </Tabs>
  );
}
