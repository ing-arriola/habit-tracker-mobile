import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Button, Screen, Segmented } from '@/components/ui';
import { useArchivedHabits } from '@/hooks/useTracker';
import { requestNotificationPermission, notificationPermission } from '@/lib/notifications';
import { useTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { colors, preference, setPreference } = useTheme();
  const archived = useArchivedHabits();
  const [note, setNote] = useState<string | null>(null);

  const enableReminders = async () => {
    if (Platform.OS === 'web') {
      setNote('Reminders are scheduled when you open Ritual on a phone.');
      return;
    }
    const granted = await requestNotificationPermission();
    const status = await notificationPermission();
    setNote(granted || status === 'granted' ? 'Reminders are on for this device.' : 'Notifications are still off in system settings.');
  };

  return (
    <Screen tabBar>
      <Text style={{ color: colors.text, fontFamily: font.displayItalic, fontSize: 48, marginTop: 12 }}>You</Text>
      <View style={{ backgroundColor: colors.surface, borderRadius: 22, padding: 18, gap: 4 }}>
        <Text style={{ color: colors.text, fontFamily: font.semibold, fontSize: 18 }}>{user?.name}</Text>
        <Text style={{ color: colors.muted, fontFamily: font.regular }}>{user?.email}</Text>
        {user?.is_demo ? (
          <Text style={{ color: colors.faint, fontFamily: font.regular, fontSize: 13, marginTop: 8, lineHeight: 18 }}>
            This demo is temporary and private. It is removed automatically after a couple of days.
          </Text>
        ) : null}
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ color: colors.muted, fontFamily: font.medium, fontSize: 13 }}>Appearance</Text>
        <Segmented<ThemePreference>
          value={preference}
          onChange={setPreference}
          options={[
            { value: 'system', label: 'System' },
            { value: 'dark', label: 'Dark' },
            { value: 'light', label: 'Light' },
          ]}
        />
      </View>

      <Pressable
        onPress={() => router.push('/archived' as Href)}
        style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text, fontFamily: font.medium }}>Archived</Text>
        <Text style={{ color: colors.muted, fontFamily: font.medium }}>{archived.data?.length ?? 0}</Text>
      </Pressable>

      <Pressable
        onPress={() => void enableReminders()}
        style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 16, gap: 4 }}>
        <Text style={{ color: colors.text, fontFamily: font.medium }}>Reminders</Text>
        <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 13 }}>
          Local notifications on this phone. No remote push.
        </Text>
      </Pressable>
      {note ? <Text style={{ color: colors.muted, fontFamily: font.regular }}>{note}</Text> : null}

      <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
      <Text style={{ color: colors.faint, fontFamily: font.regular, fontSize: 12, textAlign: 'center' }}>Ritual · portfolio</Text>
    </Screen>
  );
}
