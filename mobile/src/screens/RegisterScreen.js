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

export default function RegisterScreen({ navigation }) {
  const { colors } = useTheme();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        institution: institution.trim() || null,
        target_role: 'Junior Python Developer',
      });
    } catch (err) {
      setError(getApiError(err, 'Could not create account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <BrandHeaderLogo height={48} />
          <Card style={{ marginTop: 18, padding: 20 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Create Account</Text>
            {error ? (
              <View style={{ backgroundColor: colors.coralBg, borderRadius: 10, padding: 10, marginTop: 10 }}>
                <Text style={{ color: colors.error, fontSize: 12 }}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.roleRow}>
              {['student', 'mentor'].map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setRole(r)}
                  style={[
                    styles.roleBtn,
                    {
                      backgroundColor: role === r ? colors.cyanBg : colors.bgElevated,
                      borderColor: role === r ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: role === r ? colors.primary : colors.textSecondary,
                      fontWeight: '700',
                      fontSize: 13,
                      textTransform: 'capitalize',
                    }}
                  >
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>FULL NAME</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g., Kavya Krishnan"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>EMAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@college.edu"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>PASSWORD</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Minimum 8 characters"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>INSTITUTION (OPTIONAL)</Text>
            <TextInput
              value={institution}
              onChangeText={setInstitution}
              placeholder="College / Organization"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <PrimaryButton title="Register" onPress={handleRegister} loading={loading} style={{ marginTop: 18 }} />

            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 16, alignItems: 'center' }}>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                Already have an account?{' '}
                <Text style={{ color: colors.primary, fontWeight: '700' }}>Sign In</Text>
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
  title: { fontSize: 22, fontWeight: '800' },
  roleRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  roleBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
});
