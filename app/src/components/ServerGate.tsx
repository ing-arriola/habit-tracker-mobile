import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { API_URL, pingHealth } from '@/lib/api';
import { onReachable } from '@/lib/reachability';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

type Mode = 'booting' | 'ready' | 'offline';

export function ServerGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const [mode, setMode] = useState<Mode>('booting');
  const [attempts, setAttempts] = useState(0);
  const pulse = useSharedValue(0.45);
  const dot = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: 0.92 + pulse.value * 0.16 }],
  }));

  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 900 }), -1, true));
  }, [pulse]);

  useEffect(() => {
    if (!API_URL) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      const ok = await pingHealth();
      if (cancelled) return;
      if (ok) {
        setMode('ready');
        return;
      }
      setAttempts((count) => count + 1);
      timer = setTimeout(() => {
        void tick();
      }, 2000);
    };
    void tick();
    const unsubscribe = onReachable((up) => {
      if (up) setMode('ready');
      else setMode((current) => (current === 'booting' ? 'booting' : 'offline'));
    });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  if (!API_URL) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 28, gap: 12 }}>
        <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 40 }}>Ritual</Text>
        <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 16, lineHeight: 22 }}>
          This build has no API URL. Set EXPO_PUBLIC_API_URL and export again.
        </Text>
      </View>
    );
  }

  if (mode === 'booting') {
    const waiting = attempts >= 4;
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 32, gap: 18 }}>
        <Animated.View
          style={[
            {
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: colors.accent,
            },
            dot,
          ]}
        />
        <Text style={{ color: colors.text, fontFamily: font.display, fontSize: 42, letterSpacing: -0.8 }}>
          {waiting ? 'Still warming up' : 'Waking the server'}
        </Text>
        <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 16, lineHeight: 23 }}>
          {waiting
            ? 'Render’s free plan sleeps after about 15 quiet minutes, and Neon pauses too. A cold start can take a little longer. You can keep waiting, or open anything saved on this device.'
            : 'The API is on Render’s free plan and sleeps after about 15 quiet minutes. This usually takes a few seconds.'}
        </Text>
        {attempts >= 2 ? (
          <Pressable accessibilityRole="button" onPress={() => setMode('offline')}>
            <Text style={{ color: colors.text, fontFamily: font.semibold, fontSize: 15 }}>Browse saved data</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {mode === 'offline' ? (
        <View style={{ backgroundColor: colors.surface2, paddingVertical: 8, paddingHorizontal: 16 }}>
          <Text style={{ color: colors.text, fontFamily: font.medium, fontSize: 13, textAlign: 'center' }}>
            Render is waking up, or the network dropped. Saved habits stay visible.
          </Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}
