import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Modal, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useBuild, CatalogItem } from '../../context/BuildContext';
import { useAuth } from '../../context/AuthContext';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();

  const {
    slots,
    CATALOG,
    filledCount,
    totalPrice,
    totalWattage,
    capacityPercent,
    bottleneckText,
    setSlotItem,
    removeSlotItem,
    quickFill,
    resetSlots,
    formatRupiah
  } = useBuild();

  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [modalSearch, setModalSearch] = useState<string>('');
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  const displayName =
    (user?.user_metadata?.full_name as string) ||
    user?.email?.split('@')[0] ||
    'Builder';

  const toggleFavorite = (id: string) => {
    setFavorites(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const activeSlot = slots.find(s => s.id === activeSlotId);
  const availableItems = activeSlot ? CATALOG[activeSlot.category] || [] : [];

  const filteredModalItems = availableItems.filter(item =>
    item.name.toLowerCase().includes(modalSearch.toLowerCase()) ||
    item.specs.toLowerCase().includes(modalSearch.toLowerCase()) ||
    item.badges.some(b => b.toLowerCase().includes(modalSearch.toLowerCase()))
  );

  const handleOpenPicker = (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    setActiveSlotId(slotId);
    setModalSearch('');
    setIsModalOpen(true);
    if (slot) {
      (router as any).setParams({ slot: slot.category });
    }
  };

  const handleClosePicker = () => {
    setIsModalOpen(false);
    (router as any).setParams({ slot: '' });
  };

  const handleSelectComponent = (item: CatalogItem) => {
    if (!activeSlotId) return;
    setSlotItem(activeSlotId, item);
    handleClosePicker();
  };

  const handleRemoveComponent = (slotId: string) => {
    removeSlotItem(slotId);
  };

  const handleQuickFill = () => {
    quickFill();
  };

  const displayedSlots = searchQuery.trim()
    ? slots.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (s.selectedItem?.name.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
      )
    : slots;

  return (
    <View className="flex-1 bg-[#0b132b] relative">
      <StatusBar style="light" />

      {/* Main Navy Header + Search Bar */}
      <View className="w-full z-40 bg-[#0f172a] border-b border-[#1e293b]">
        <View className="h-14 px-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <View className="w-9 h-9 rounded-xl bg-[#2563eb]/20 border border-[#3b82f6]/50 items-center justify-center">
              <MaterialIcons name="memory" size={20} color="#60a5fa" />
            </View>
            <View>
              <Text className="text-[17px] font-extrabold tracking-tight text-white">
                PAY<Text className="text-[#60a5fa]">COM</Text>
              </Text>
              <Text className="text-[9px] text-[#94a3b8] -mt-0.5">
                Build Your Ultimate Rig
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/explore')}
              className="w-9 h-9 items-center justify-center rounded-xl bg-[#131d3b] border border-[#3b82f6]/40 relative"
            >
              <MaterialIcons name="shopping-cart" size={18} color="#e2e8f0" />
              {filledCount > 0 && (
                <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2563eb] items-center justify-center">
                  <Text className="text-[9px] font-bold text-white">{filledCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/(tabs)/profile')}
              className="w-9 h-9 items-center justify-center rounded-xl bg-[#131d3b] border border-[#3b82f6]/40"
            >
              <MaterialIcons name="person-outline" size={20} color="#e2e8f0" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View className="px-4 pb-3">
          <View className="h-11 pl-3.5 rounded-xl bg-[#0b132b] border border-[#3b82f6]/40 flex-row items-center overflow-hidden">
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari komponen, kategori, atau part..."
              placeholderTextColor="#64748b"
              className="flex-1 h-full text-white text-[13px]"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} className="px-2">
                <MaterialIcons name="close" size={18} color="#94a3b8" />
              </TouchableOpacity>
            )}
            <View className="h-full w-11 bg-[#2563eb] items-center justify-center">
              <MaterialIcons name="search" size={20} color="#ffffff" />
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1 w-full bg-[#0b132b]"
        contentContainerStyle={{
          paddingBottom: 40 + 64 + Math.max(insets.bottom, 16),
          paddingTop: 14,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Banner */}
        <View className="px-4 mb-5">
          <View className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/60 p-5 relative overflow-hidden">
            {/* Promo Badge top right */}
            <View className="absolute right-4 top-4 w-16 h-16 rounded-full bg-[#0b132b] border border-[#3b82f6]/60 items-center justify-center">
              <Text className="text-[8px] font-bold text-[#94a3b8] uppercase">Hemat</Text>
              <Text className="text-[14px] font-extrabold text-[#60a5fa] leading-tight">25%</Text>
              <Text className="text-[8px] font-bold text-[#94a3b8] uppercase">Promo</Text>
            </View>

            <View className="w-[74%]">
              <Text className="text-[10px] font-bold text-[#60a5fa] uppercase tracking-wider mb-1">
                Build Series 2026
              </Text>
              <Text className="text-[22px] font-extrabold text-white leading-tight">
                Powerful Components.
              </Text>
              <Text className="text-[20px] font-extrabold text-[#60a5fa] leading-tight">
                Limitless Performance.
              </Text>
              <Text className="text-[12px] text-[#cbd5e1] mt-2 leading-relaxed">
                Rakit PC impian dengan komponen terkurasi dan performa maksimal.
              </Text>

              <View className="flex-row items-center gap-2.5 mt-4">
                <TouchableOpacity
                  onPress={handleQuickFill}
                  activeOpacity={0.85}
                  className="px-4 py-2.5 rounded-lg bg-[#2563eb] flex-row items-center gap-1.5"
                >
                  <Text className="text-white text-[12px] font-bold">Rakit Otomatis</Text>
                  <MaterialIcons name="arrow-forward" size={14} color="#ffffff" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/explore')}
                  activeOpacity={0.85}
                  className="px-4 py-2.5 rounded-lg bg-[#0b132b] border border-[#3b82f6]/50"
                >
                  <Text className="text-[#e2e8f0] text-[12px] font-bold">Ringkasan</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Section Header: Component Slots */}
        <View className="px-4 flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-[16px] font-extrabold text-white uppercase tracking-tight">
              Slot Komponen
            </Text>
            <Text className="text-[11px] text-[#cbd5e1] mt-0.5">
              Pilih hardware terbaik untuk PC rakitanmu
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {filledCount > 0 ? (
              <TouchableOpacity
                onPress={resetSlots}
                className="px-3 py-1.5 rounded-lg bg-[#131d3b] border border-[#3b82f6]/50"
              >
                <Text className="text-[11px] font-bold text-[#e2e8f0]">Reset</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={handleQuickFill}
                className="px-3 py-1.5 rounded-lg bg-[#2563eb]/20 border border-[#3b82f6]/50"
              >
                <Text className="text-[11px] font-bold text-[#60a5fa]">Auto Fill</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Product Cards for Component Slots */}
        <View className="px-4 gap-3">
          {displayedSlots.map((slot) => {
            const isFilled = slot.selectedItem !== null;
            const isFav = favorites[slot.id];

            if (!isFilled) {
              return (
                <TouchableOpacity
                  key={slot.id}
                  onPress={() => handleOpenPicker(slot.id)}
                  activeOpacity={0.8}
                  className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 p-4 flex-row items-center gap-3.5 shadow-sm"
                >
                  <View className="w-16 h-16 rounded-xl bg-[#0b132b] border border-[#1e293b] items-center justify-center">
                    <MaterialIcons name={slot.icon} size={28} color="#60a5fa" />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Text className="text-[14px] font-bold text-white">{slot.name}</Text>
                      <View className="px-2 py-0.5 rounded-full bg-[#0b132b] border border-[#1e293b]">
                        <Text className="text-[10px] font-semibold text-[#94a3b8]">{slot.category}</Text>
                      </View>
                    </View>
                    <Text className="text-[12px] text-[#cbd5e1] mt-1">Belum dipilih • Klik untuk memilih</Text>
                  </View>
                  <View className="px-3 py-2 rounded-lg bg-[#2563eb] flex-row items-center gap-1">
                    <MaterialIcons name="add" size={16} color="#ffffff" />
                    <Text className="text-[11px] font-bold text-white">Pilih</Text>
                  </View>
                </TouchableOpacity>
              );
            }

            const item = slot.selectedItem!;
            return (
              <View
                key={slot.id}
                className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 p-4 relative overflow-hidden shadow-sm"
              >
                {/* Top Row: Category tag & Heart icon */}
                <View className="flex-row items-center justify-between mb-2.5">
                  <View className="flex-row items-center gap-2">
                    <View className="px-2.5 py-0.5 rounded-full bg-[#2563eb]/20 border border-[#3b82f6]/50">
                      <Text className="text-[10px] font-bold text-[#60a5fa] uppercase">
                        {slot.name}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-0.5 bg-[#0b132b] border border-[#1e293b] px-1.5 py-0.5 rounded">
                      <MaterialIcons name="star" size={12} color="#facc15" />
                      <Text className="text-[10px] font-bold text-white">4.9</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => toggleFavorite(slot.id)}
                    className="w-8 h-8 rounded-full bg-[#0b132b] border border-[#1e293b] items-center justify-center"
                  >
                    <Ionicons
                      name={isFav ? "heart" : "heart-outline"}
                      size={16}
                      color={isFav ? "#f43f5e" : "#94a3b8"}
                    />
                  </TouchableOpacity>
                </View>

                {/* Main Content: Thumbnail & Details */}
                <View className="flex-row gap-3.5">
                  <View className="w-20 h-20 rounded-xl bg-[#0b132b] border border-[#1e293b] overflow-hidden items-center justify-center shrink-0">
                    <Image
                      source={{ uri: item.image }}
                      className="w-full h-full"
                      style={{ resizeMode: 'cover' }}
                    />
                  </View>

                  <View className="flex-1 justify-between">
                    <View>
                      <Text className="text-[14px] font-bold text-white leading-snug" numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text className="text-[11px] text-[#cbd5e1] mt-1" numberOfLines={2}>
                        {item.specs}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-1 mt-1.5 flex-wrap">
                      {item.badges.slice(0, 2).map((b, i) => (
                        <View key={i} className="px-2 py-0.5 rounded bg-[#0b132b] border border-[#1e293b]">
                          <Text className="text-[9px] font-semibold text-[#94a3b8]">{b}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>

                {/* Bottom Bar: Price & Action Buttons */}
                <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-[#1e293b]">
                  <View>
                    <Text className="text-[10px] text-[#94a3b8]">Harga Komponen</Text>
                    <Text className="text-[15px] font-extrabold text-[#60a5fa]">
                      {formatRupiah(item.price)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <TouchableOpacity
                      onPress={() => handleRemoveComponent(slot.id)}
                      className="w-9 h-9 rounded-lg bg-[#0b132b] border border-[#1e293b] items-center justify-center"
                    >
                      <MaterialIcons name="delete-outline" size={18} color="#94a3b8" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleOpenPicker(slot.id)}
                      className="px-3.5 py-2 rounded-lg bg-[#2563eb] flex-row items-center gap-1.5"
                    >
                      <MaterialIcons name="swap-horiz" size={16} color="#ffffff" />
                      <Text className="text-white text-[12px] font-bold">Ganti</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Telemetry Status Card */}
        <View className="px-4 mt-5">
          <View className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/50 p-4 shadow-sm">
            <View className="flex-row items-center justify-between pb-3 border-b border-[#1e293b]">
              <View className="flex-row items-center gap-2">
                <View className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]" />
                <Text className="text-[13px] font-bold text-white">Status Rakitan</Text>
                <View className="px-2 py-0.5 rounded-full bg-[#2563eb]/25 border border-[#3b82f6]/40">
                  <Text className="text-[10px] font-bold text-[#60a5fa]">{filledCount}/5 Terpasang</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/explore')}
                className="flex-row items-center gap-0.5"
              >
                <Text className="text-[12px] font-semibold text-[#60a5fa]">Detail</Text>
                <MaterialIcons name="chevron-right" size={16} color="#60a5fa" />
              </TouchableOpacity>
            </View>

            <View className="flex-row gap-2.5 pt-3">
              <View className="flex-1 bg-[#0b132b] p-3 rounded-xl border border-[#1e293b]">
                <View className="flex-row items-center gap-1.5 mb-1">
                  <MaterialIcons name="bolt" size={15} color="#60a5fa" />
                  <Text className="text-[11px] font-medium text-[#cbd5e1]">Konsumsi Daya</Text>
                </View>
                <Text className="text-[14px] font-extrabold text-white">
                  {totalWattage}W <Text className="text-[10px] font-normal text-[#94a3b8]">/ 750W</Text>
                </Text>
                <Text className="text-[10px] text-[#60a5fa] font-semibold mt-0.5">
                  {filledCount > 0 ? `${capacityPercent}% Kapasitas (Aman)` : 'Belum ada beban'}
                </Text>
              </View>

              <View className="flex-1 bg-[#0b132b] p-3 rounded-xl border border-[#1e293b]">
                <View className="flex-row items-center gap-1.5 mb-1">
                  <MaterialIcons name="speed" size={15} color="#60a5fa" />
                  <Text className="text-[11px] font-medium text-[#cbd5e1]">Indeks Kinerja</Text>
                </View>
                <Text className="text-[14px] font-extrabold text-white" numberOfLines={1}>
                  {bottleneckText}
                </Text>
                <Text className="text-[10px] text-[#94a3b8] font-medium mt-0.5">
                  Kompatibilitas OK
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Subtotal Summary Banner */}
        {filledCount > 0 && (
          <View className="px-4 mt-5">
            <View className="rounded-2xl bg-[#131d3b] border border-[#3b82f6]/60 p-4 flex-row items-center justify-between shadow-sm">
              <View>
                <Text className="text-[11px] text-[#cbd5e1] font-medium">
                  Total Estimasi ({filledCount} Komponen)
                </Text>
                <Text className="text-[18px] font-extrabold text-white mt-0.5">
                  {formatRupiah(totalPrice)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => router.push('/(tabs)/explore')}
                activeOpacity={0.85}
                className="px-4 py-2.5 rounded-lg bg-[#2563eb] flex-row items-center gap-1.5"
              >
                <Text className="text-white text-[13px] font-bold">Checkout</Text>
                <MaterialIcons name="arrow-forward" size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating Camera Button */}
      <TouchableOpacity
        onPress={() => router.push('/camera')}
        activeOpacity={0.85}
        accessibilityLabel="Buka Kamera"
        className="w-14 h-14 rounded-full bg-[#2563eb] border-2 border-[#60a5fa] items-center justify-center shadow-lg z-30"
        style={{
          position: 'absolute',
          right: 20,
          bottom: 64 + Math.max(insets.bottom, 16) + 14,
          elevation: 8,
        }}
      >
        <MaterialIcons name="photo-camera" size={26} color="#ffffff" />
      </TouchableOpacity>

      {/* Component Picker Modal */}
      <Modal
        visible={isModalOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={handleClosePicker}
      >
        <Pressable
          className="flex-1 bg-black/70 justify-end"
          onPress={handleClosePicker}
        >
          <Pressable
            className="bg-[#0f172a] rounded-t-3xl max-h-[80%] w-full overflow-hidden border-t border-[#3b82f6]/50"
            onPress={(e) => e.stopPropagation()}
          >
            {/* Grab handle */}
            <View className="w-12 h-1.5 bg-[#334155] rounded-full self-center my-3" />

            {/* Modal Header */}
            <View className="px-4 pb-3 border-b border-[#1e293b] flex-row items-center justify-between">
              <View>
                <Text className="text-[17px] font-bold text-white">
                  Pilih {activeSlot?.name}
                </Text>
                <Text className="text-[12px] text-[#94a3b8] mt-0.5">
                  {availableItems.length} opsi komponen kompatibel
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleClosePicker}
                className="w-8 h-8 rounded-full bg-[#131d3b] items-center justify-center"
              >
                <MaterialIcons name="close" size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Modal Search Input */}
            <View className="px-4 pt-3 pb-1">
              <View className="h-10 px-3 rounded-xl bg-[#0b132b] border border-[#3b82f6]/40 flex-row items-center gap-2">
                <MaterialIcons name="search" size={18} color="#64748b" />
                <TextInput
                  value={modalSearch}
                  onChangeText={setModalSearch}
                  placeholder={`Cari dalam kategori ${activeSlot?.category}...`}
                  placeholderTextColor="#64748b"
                  className="flex-1 h-full text-white text-[12px]"
                />
                {modalSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setModalSearch('')}>
                    <MaterialIcons name="close" size={16} color="#94a3b8" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Component List */}
            <ScrollView
              className="px-4 py-3"
              contentContainerStyle={{ gap: 10, paddingBottom: Math.max(insets.bottom, 20) + 16 }}
              showsVerticalScrollIndicator={false}
            >
              {filteredModalItems.length === 0 ? (
                <View className="py-8 items-center justify-center">
                  <MaterialIcons name="search-off" size={36} color="#64748b" />
                  <Text className="text-[13px] text-[#94a3b8] mt-2">Tidak ada komponen ditemukan</Text>
                </View>
              ) : (
                filteredModalItems.map((item) => {
                  const isCurrent = activeSlot?.selectedItem?.id === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => handleSelectComponent(item)}
                      activeOpacity={0.8}
                      className={`rounded-2xl p-3.5 flex-row gap-3.5 border ${
                        isCurrent
                          ? 'border-[#3b82f6] bg-[#2563eb]/20'
                          : 'border-[#3b82f6]/40 bg-[#131d3b]'
                      }`}
                    >
                      <Image
                        source={{ uri: item.image }}
                        className="w-16 h-16 rounded-xl bg-[#0b132b] border border-[#1e293b] shrink-0"
                        style={{ resizeMode: 'cover' }}
                      />
                      <View className="flex-1 justify-between">
                        <View>
                          <Text className="text-[13px] font-bold text-white" numberOfLines={1}>
                            {item.name}
                          </Text>
                          <Text className="text-[11px] text-[#cbd5e1] mt-0.5" numberOfLines={1}>
                            {item.specs}
                          </Text>
                          <View className="flex-row flex-wrap items-center gap-1 mt-1.5">
                            {item.badges.map((badge, idx) => (
                              <View key={idx} className="px-1.5 py-0.5 rounded bg-[#0b132b] border border-[#1e293b]">
                                <Text className="text-[9px] text-[#94a3b8] font-medium">{badge}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                        <View className="flex-row items-center justify-between mt-2 pt-1.5 border-t border-[#1e293b]">
                          <Text className="text-[13px] font-extrabold text-[#60a5fa]">
                            {formatRupiah(item.price)}
                          </Text>
                          <View className={`px-3 py-1 rounded-full ${
                            isCurrent ? 'bg-[#2563eb]' : 'bg-[#0b132b] border border-[#3b82f6]/50'
                          }`}>
                            <Text className={`text-[11px] font-bold ${
                              isCurrent ? 'text-white' : 'text-[#60a5fa]'
                            }`}>
                              {isCurrent ? 'Terpasang' : 'Pilih'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
