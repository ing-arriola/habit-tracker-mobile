import { Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { light } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

const LABELS: Record<string, string> = {
  index: 'Today',
  calendar: 'Month',
  stats: 'Stats',
  settings: 'You',
};

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <RitualTabBar state={props.state} navigateToTab={props.navigateToTab} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Month' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
      <Tabs.Screen name="settings" options={{ title: 'You' }} />
    </Tabs>
  );
}

function RitualTabBar({
  state,
  navigateToTab,
}: {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.line,
        backgroundColor: colors.bg,
      }}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              if (!focused) {
                light();
                navigateToTab(route.key);
              }
            }}
            style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <Text style={{ color: focused ? colors.text : colors.faint, fontFamily: focused ? font.semibold : font.medium, fontSize: 13 }}>
              {LABELS[route.name] ?? route.name}
            </Text>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: focused ? colors.accent : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );
}
