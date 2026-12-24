import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import PayComLogo from './PayComLogo';

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 550);
    const hideTimer = setTimeout(() => setVisible(false), 950);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <View
      style={[
        styles.splashOverlay,
        {
          opacity: fading ? 0 : 1,
          // Smooth Blaze Orange center glow fading softly to white at top and bottom
          backgroundImage:
            'radial-gradient(ellipse 95% 48% at 50% 50%, #FE6900 0%, #FF8C3B 38%, rgba(254,105,0,0.22) 68%, #FFFFFF 100%)',
          transition: 'opacity 380ms ease-out',
        } as any,
      ]}
      pointerEvents="none"
    >
      <PayComLogo variant="white" size="lg" />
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
    zIndex: 1000,
  },
});
