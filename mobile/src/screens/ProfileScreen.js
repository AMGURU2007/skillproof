import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getActiveApiUrl, setCustomApiUrl } from '../services/api';
import { BrandHeaderLogo, Card, PrimaryButton, StatusBadge } from '../components/UI';
import ThemeSwitcher from '../components/ThemeSwitcher';

export default function ProfileScreen() {
  const { colors, theme, resolvedTheme } = useTheme();
  const { user, logout } = useAuth();
  const [serverUrl, setServerUrl] = useState(getActiveApiUrl());

  const handleSaveServer = async () => {
    await setCustomApiUrl(serverUrl);
    Alert.alert('Saved', `API server updated to:\n${serverUrl}`);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <BrandHeaderLogo height={40} />
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          Prove Your Skills. Unlock Your Future.
        </Text>

        <Card style={{ marginTop: 14 }}>
          <StatusBadge label={user?.role} />
          <Text style={[styles.name, { color: colors.textPrimary }]}>{user?.full_name}</Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>{user?.email}</Text>
          {user?.is_demo ? (
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.warning, marginTop: 6 }}>
              LOCAL DEMO ACCOUNT
            </Text>
          ) : null}
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>Appearance</Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 12 }}>
            Mode: {theme} (active: {resolvedTheme})
          </Text>
          <ThemeSwitcher showLabels />
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>Backend API Server URL</Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 8 }}>
            For Expo Go on a phone, enter your laptop LAN IP (e.g., http://192.168.1.10:8000/api).
          </Text>
          <TextInput
            value={serverUrl}
            onChangeText={setServerUrl}
            autoCapitalize="none"
            style={[
              styles.input,
              { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary },
            ]}
          />
          <PrimaryButton
            title="Update Server URL"
            onPress={handleSaveServer}
            color={colors.primary}
            style={{ marginTop: 10, paddingVertical: 10 }}
          />
        </Card>

        <PrimaryButton
          title="Sign Out"
          onPress={logout}
          color={colors.error}
          style={{ marginTop: 18 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 34 },
  tagline: { textAlign: 'center', fontSize: 11, fontWeight: '600', marginTop: 8 },
  name: { fontSize: 22, fontWeight: '800', marginTop: 8 },
  label: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
});
