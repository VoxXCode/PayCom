import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import PayComLogo from './PayComLogo';

const { width, height } = Dimensions.get('screen');
const DURATION = 850;

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const splashKeyframe = new Keyframe({
    0: {
      opacity: 1,
    },
    55: {
      opacity: 1,
    },
    100: {
      opacity: 0,
      easing: Easing.out(Easing.cubic),
    },
  });

  const content = (
    <>
      {/* Soft warm orange radial-like layered aura melting to white at top and bottom */}
      <View
        style={{
          position: 'absolute',
          width: width * 1.4,
          height: height * 0.56,
          borderRadius: width * 0.8,
          backgroundColor: '#FE6900',
          opacity: 0.92,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: width * 1.65,
          height: height * 0.72,
          borderRadius: width,
          backgroundColor: '#FF8A33',
          opacity: 0.35,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: -height * 0.12,
          width: width * 1.5,
          height: height * 0.34,
          borderRadius: width,
          backgroundColor: '#FFFFFF',
          opacity: 0.85,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: -height * 0.12,
          width: width * 1.5,
          height: height * 0.34,
          borderRadius: width,
          backgroundColor: '#FFFFFF',
          opacity: 0.85,
        }}
      />
      <PayComLogo variant="white" size="lg" />
    </>
  );

  return animate ? (
    <Animated.View
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}
    >
      {content}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}
    >
      {content}
    </View>
  );
}

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <PayComLogo variant="orange" size="md" />
    </View>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 64,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 1000,
  },
});
