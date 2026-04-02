import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors } from '../theme/colors';
import { RootStackParamList } from '../types';

const { width, height } = Dimensions.get('window');

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Landing'>;
};

export default function LandingScreen({ navigation }: Props) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const ring1Anim = useRef(new Animated.Value(1)).current;
  const ring2Anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Fade + slide in content
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse the logo icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Expanding rings
    const createRingAnimation = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 2.4,
            duration: 2200,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );

    createRingAnimation(ring1Anim, 0).start();
    createRingAnimation(ring2Anim, 1100).start();
  }, []);

  return (
    <LinearGradient
      colors={['#060B18', '#0A1535', '#060B18']}
      locations={[0, 0.5, 1]}
      style={styles.container}
    >
      {/* Background grid dots */}
      <View style={styles.gridOverlay} pointerEvents="none" />

      {/* Logo area */}
      <Animated.View
        style={[styles.logoArea, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
      >
        {/* Pulsing rings */}
        <View style={styles.ringContainer}>
          <Animated.View
            style={[
              styles.ring,
              { transform: [{ scale: ring1Anim }], opacity: ring1Anim.interpolate({ inputRange: [1, 2.4], outputRange: [0.4, 0] }) },
            ]}
          />
          <Animated.View
            style={[
              styles.ring,
              styles.ring2,
              { transform: [{ scale: ring2Anim }], opacity: ring2Anim.interpolate({ inputRange: [1, 2.4], outputRange: [0.3, 0] }) },
            ]}
          />

          {/* Icon */}
          <Animated.View
            style={[styles.iconContainer, { transform: [{ scale: pulseAnim }] }]}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconGradient}
            >
              <Ionicons name="flash" size={52} color={Colors.textPrimary} />
            </LinearGradient>
          </Animated.View>
        </View>

        {/* App name */}
        <Text style={styles.appName}>PowerFlex</Text>
        <Text style={styles.tagline}>Your EV Charging, Simplified</Text>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <StatBadge icon="battery-charging" label="Smart Charging" />
          <StatBadge icon="analytics" label="Live Analytics" />
          <StatBadge icon="settings" label="Preferences" />
        </View>
      </Animated.View>

      {/* CTA */}
      <Animated.View
        style={[
          styles.ctaContainer,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => navigation.replace('Main')}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}
          >
            <Text style={styles.ctaText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={20} color={Colors.textPrimary} style={{ marginLeft: 8 }} />
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.versionText}>v1.0.0 • PowerFlex Inc.</Text>
      </Animated.View>
    </LinearGradient>
  );
}

function StatBadge({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.badge}>
      <Ionicons name={icon} size={18} color={Colors.primary} />
      <Text style={styles.badgeLabel}>{label}</Text>
    </View>
  );
}

const ICON_SIZE = 120;
const RING_SIZE = 160;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 80,
    paddingHorizontal: 24,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.04,
    backgroundColor: 'transparent',
  },
  logoArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  ring: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  ring2: {
    width: RING_SIZE * 0.85,
    height: RING_SIZE * 0.85,
    borderRadius: (RING_SIZE * 0.85) / 2,
    borderColor: Colors.secondary,
  },
  iconContainer: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 24,
    elevation: 12,
  },
  iconGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 42,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 1.5,
    marginTop: 8,
  },
  tagline: {
    fontSize: 16,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  ctaContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  ctaButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  ctaText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  versionText: {
    color: Colors.textMuted,
    fontSize: 12,
  },
});
