import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../services/api';
import { BrandHeaderLogo, Card, PrimaryButton } from '../components/UI';
import ThemeSwitcher from '../components/ThemeSwitcher';

const DEMOS = [
  { label: 'Student', email: 'student@skillproof.demo', pass: 'DemoPassword123!' },
  { label: 'Mentor', email: 'mentor@skillproof.demo', pass: 'DemoPassword123!' },
  { label: 'Admin', email: 'admin@skillproof.demo', pass: 'DemoPassword123!' },
];

export default function LoginScreen({ navigation }) {
  const { colors } = useTheme();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.themeBar}>
            <ThemeSwitcher showLabels={false} />
          </View>

          <BrandHeaderLogo height={58} />
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Prove Your Skills. Unlock Your Future.
          </Text>

          <Card style={styles.formCard}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Sign In</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Live-connected to the SkillProof AI FastAPI backend.
            </Text>

            {error ? (
              <View style={[styles.errBox, { backgroundColor: colors.coralBg }]}>
                <Text style={{ color: colors.error, fontSize: 12 }}>{error}</Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: colors.textSecondary }]}>EMAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="student@skillproof.demo"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>PASSWORD</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Enter password"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary },
              ]}
            />

            <PrimaryButton title="Sign In" onPress={handleLogin} loading={loading} style={{ marginTop: 18 }} />

            <Text style={[styles.demoHeading, { color: colors.textMuted }]}>
              QUICK FILL — LOCAL DEMO ACCOUNTS
            </Text>
            <View style={styles.demoRow}>
              {DEMOS.map((d) => (
                <TouchableOpacity
                  key={d.label}
                  onPress={() => {
                    setEmail(d.email);
                    setPassword(d.pass);
                    setError('');
                  }}
                  style={[
                    styles.demoPill,
                    { backgroundColor: colors.bgElevated, borderColor: colors.border },
                  ]}
                >
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                    {d.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate('Register')}
              style={{ marginTop: 18, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                New student?{' '}
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Create Account</Text>
              </Text>
            </TouchableOpacity>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, justifyContent: 'center', flexGrow: 1 },
  themeBar: { alignItems: 'flex-end', marginBottom: 14 },
  tagline: { textAlign: 'center', fontSize: 13, fontWeight: '600', marginTop: 10, marginBottom: 20 },
  formCard: { padding: 20 },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: 14 },
  errBox: { borderRadius: 10, padding: 10, marginBottom: 12 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 10, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  demoHeading: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, textAlign: 'center', marginTop: 20, marginBottom: 8 },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoPill: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
});
