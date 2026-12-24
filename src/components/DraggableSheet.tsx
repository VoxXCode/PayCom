import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface DraggableSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  defaultHeightRatio?: number;
  maxDefaultHeight?: number;
  maxHeightRatio?: number;
  maxExpandedHeight?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export default function DraggableSheet({
  visible,
  onClose,
  title,
  defaultHeightRatio = 0.5,
  maxDefaultHeight = 420,
  maxHeightRatio = 0.72,
  maxExpandedHeight = 580,
  footer,
  children,
}: DraggableSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const defaultHeight = Math.min(Math.round(windowHeight * defaultHeightRatio), maxDefaultHeight);
  const maxHeight = Math.min(Math.round(windowHeight * maxHeightRatio), maxExpandedHeight);

  const sheetHeight = useRef(new Animated.Value(defaultHeight)).current;
  const sheetTranslateY = useRef(new Animated.Value(defaultHeight)).current;
  const currentHeightRef = useRef(defaultHeight);
  const dragStartHeightRef = useRef(defaultHeight);
  const scrollOffsetRef = useRef(0);
  const isClosingRef = useRef(false);

  useEffect(() => {
    const id = sheetHeight.addListener(({ value }) => {
      currentHeightRef.current = value;
    });
    return () => {
      sheetHeight.removeListener(id);
    };
  }, [sheetHeight]);

  useEffect(() => {
    if (!visible) return;

    isClosingRef.current = false;
    scrollOffsetRef.current = 0;
    currentHeightRef.current = defaultHeight;
    sheetHeight.setValue(defaultHeight);
    sheetTranslateY.setValue(defaultHeight);

    Animated.spring(sheetTranslateY, {
      toValue: 0,
      tension: 68,
      friction: 12,
      useNativeDriver: false,
    }).start();
  }, [visible, defaultHeight, sheetHeight, sheetTranslateY]);

  const animateClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    Animated.timing(sheetTranslateY, {
      toValue: currentHeightRef.current + 40,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        onClose();
      } else {
        isClosingRef.current = false;
      }
    });
  }, [onClose, sheetTranslateY]);

  const snapToHeight = useCallback(
    (targetHeight: number) => {
      Animated.parallel([
        Animated.spring(sheetTranslateY, {
          toValue: 0,
          tension: 68,
          friction: 12,
          useNativeDriver: false,
        }),
        Animated.spring(sheetHeight, {
          toValue: targetHeight,
          tension: 68,
          friction: 12,
          useNativeDriver: false,
        }),
      ]).start();
    },
    [sheetHeight, sheetTranslateY]
  );

  const toggleExpand = useCallback(() => {
    const midpoint = (defaultHeight + maxHeight) / 2;
    const nextHeight = currentHeightRef.current > midpoint ? defaultHeight : maxHeight;
    snapToHeight(nextHeight);
  }, [defaultHeight, maxHeight, snapToHeight]);

  const handleRelease = useCallback(
    (dy: number, vy: number) => {
      const projectedHeight = dragStartHeightRef.current - dy;
      const midpoint = (defaultHeight + maxHeight) / 2;

      if (vy > 0.65 || projectedHeight < defaultHeight - 90) {
        animateClose();
        return;
      }

      if (vy < -0.5 || projectedHeight > midpoint) {
        snapToHeight(maxHeight);
        return;
      }

      snapToHeight(defaultHeight);
    },
    [animateClose, defaultHeight, maxHeight, snapToHeight]
  );

  const applyDragDelta = useCallback(
    (dy: number) => {
      const targetHeight = dragStartHeightRef.current - dy;

      if (targetHeight >= defaultHeight) {
        const clamped =
          targetHeight > maxHeight
            ? maxHeight + (targetHeight - maxHeight) * 0.2
            : targetHeight;
        sheetTranslateY.setValue(0);
        sheetHeight.setValue(clamped);
      } else {
        sheetHeight.setValue(defaultHeight);
        sheetTranslateY.setValue(defaultHeight - targetHeight);
      }
    },
    [defaultHeight, maxHeight, sheetHeight, sheetTranslateY]
  );

  const headerPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          sheetHeight.stopAnimation();
          sheetTranslateY.stopAnimation();
          dragStartHeightRef.current = currentHeightRef.current;
        },
        onPanResponderMove: (_, gesture) => {
          applyDragDelta(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          handleRelease(gesture.dy, gesture.vy);
        },
        onPanResponderTerminate: (_, gesture) => {
          handleRelease(gesture.dy, gesture.vy);
        },
      }),
    [applyDragDelta, handleRelease, sheetHeight, sheetTranslateY]
  );

  const bodyPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          scrollOffsetRef.current <= 0 &&
          gesture.dy > 8 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          sheetHeight.stopAnimation();
          sheetTranslateY.stopAnimation();
          dragStartHeightRef.current = currentHeightRef.current;
        },
        onPanResponderMove: (_, gesture) => {
          applyDragDelta(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          handleRelease(gesture.dy, gesture.vy);
        },
        onPanResponderTerminate: (_, gesture) => {
          handleRelease(gesture.dy, gesture.vy);
        },
      }),
    [applyDragDelta, handleRelease, sheetHeight, sheetTranslateY]
  );

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={animateClose}
    >
      <View style={styles.overlayRoot} pointerEvents="box-none">
        <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              height: sheetHeight,
              paddingBottom: Math.max(insets.bottom, 20) + 8,
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          <View {...headerPanResponder.panHandlers}>
            <TouchableOpacity
              onPress={toggleExpand}
              activeOpacity={0.8}
              accessibilityLabel={`Tarik atau ketuk untuk ubah tinggi ${title}`}
              className="items-center pt-2.5 pb-2"
            >
              <View className="w-11 h-1.5 rounded-full bg-[#D4D4D4]" />
            </TouchableOpacity>

            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-[17px] font-semibold text-[#1A1A1A]">{title}</Text>
              <TouchableOpacity
                onPress={animateClose}
                className="w-10 h-10 rounded-full bg-[#F5F5F5] items-center justify-center"
              >
                <MaterialIcons name="close" size={20} color="#1A1A1A" />
              </TouchableOpacity>
            </View>
          </View>

          <View className="flex-1" {...bodyPanResponder.panHandlers}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={(e) => {
                scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
              }}
            >
              {children}
            </ScrollView>
          </View>

          {footer}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    zIndex: 60,
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#EAEAEA',
    paddingHorizontal: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 20,
  },
});
