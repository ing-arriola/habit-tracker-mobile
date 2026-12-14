import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Button, Screen, TextField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { success } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function SignInScreen() {
  const { signIn, tryDemo } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<'in' | 'demo' | null>(null);

  const submit = async () => {
    setLoading('in');
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.');
      setLoading(null);
    }
  };

  const demo = async () => {
    setLoading('demo');
    setError(null);
    try {
      await tryDemo();
      success();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the demo.');
      setLoading(null);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen bottomInset>
        <View style={{ gap: 8, marginTop: 28 }}>
          <Text style={{ color: colors.text, fontFamily: font.displayItalic, fontSize: 56, letterSpacing: -1 }}>Ritual</Text>
          <Text style={{ color: colors.muted, fontFamily: font.regular, fontSize: 17, lineHeight: 24 }}>
            Small promises, kept daily.
          </Text>
        </View>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="password"
          textContentType="password"
          trailing={
            <Pressable onPress={() => setShowPassword((current) => !current)}>
              <Text style={{ color: colors.muted, fontFamily: font.medium }}>{showPassword ? 'Hide' : 'Show'}</Text>
            </Pressable>
          }
        />
        {error ? <Text style={{ color: colors.danger, fontFamily: font.medium }}>{error}</Text> : null}
        <Button label="Continue" onPress={() => void submit()} loading={loading === 'in'} disabled={loading !== null} />
        <Link href="/sign-up" asChild>
          <Pressable>
            <Text style={{ color: colors.muted, fontFamily: font.medium, textAlign: 'center' }}>
              New here? Create an account
            </Text>
          </Pressable>
        </Link>
        <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 4 }} />
        <Button label="Try the demo" variant="secondary" onPress={() => void demo()} loading={loading === 'demo'} disabled={loading !== null} />
        <Text style={{ color: colors.faint, fontFamily: font.regular, fontSize: 13, lineHeight: 18, textAlign: 'center' }}>
          A private sample with a few weeks of history. It is not shared with anyone else.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
