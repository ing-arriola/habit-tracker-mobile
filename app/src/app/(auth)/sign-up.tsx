import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Button, Header, Screen, TextField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/tokens';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      await signUp(name.trim(), email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the account.');
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen bottomInset>
        <Header title="Create account" subtitle="Eight characters is enough for the password." />
        <TextField label="Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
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
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        {error ? <Text style={{ color: colors.danger, fontFamily: font.medium }}>{error}</Text> : null}
        <Button label="Create account" onPress={() => void submit()} loading={loading} />
        <Link href="/sign-in" asChild>
          <Pressable>
            <Text style={{ color: colors.muted, fontFamily: font.medium, textAlign: 'center' }}>Already have an account</Text>
          </Pressable>
        </Link>
      </Screen>
    </KeyboardAvoidingView>
  );
}
