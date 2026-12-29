import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import api, { getApiError } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Card, PrimaryButton, StatusBadge } from '../components/UI';

export default function ChallengeDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { colors } = useTheme();
  const { user } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');

  useEffect(() => {
    api
      .get(`/challenges/${id}`)
      .then((res) => {
        setChallenge(res.data);
        setTitle(`${res.data.title} (Mobile Submission)`);
      })
      .catch((err) => Alert.alert('Error', getApiError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async () => {
    if (answerText.trim().length < 20) {
      Alert.alert('Validation', 'Please write at least 20 characters explaining your approach.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/submissions', {
        challenge_id: Number(id),
        title: title.trim() || `${challenge.title} Submission`,
        answer_text: answerText.trim(),
        repo_url: repoUrl.trim() || null,
        demo_url: demoUrl.trim() || null,
        save_as_draft: false,
        run_preliminary_evaluation: true,
      });
      Alert.alert(
        'Submitted & Evaluated!',
        `Preliminary rule-based score: ${res.data.overall_score}/100.\nStatus: ${res.data.status} (awaiting mentor verification).`,
        [{ text: 'View Skills', onPress: () => navigation.navigate('MainTabs', { screen: 'Skills' }) }]
      );
    } catch (err) {
      Alert.alert('Submission Failed', getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !challenge) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bgMain }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bgMain }}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <StatusBadge label={challenge.difficulty} />
            <StatusBadge label={challenge.student_status} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{challenge.title}</Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 20 }}>
            {challenge.description}
          </Text>

          <Text style={[styles.label, { color: colors.primary, marginTop: 14 }]}>INSTRUCTIONS</Text>
          <Text style={{ fontSize: 13, color: colors.textPrimary, lineHeight: 20 }}>
            {challenge.instructions}
          </Text>
        </Card>

        {user?.role === 'student' ? (
          <Card style={{ marginTop: 14 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.textPrimary }}>
              Submit Evidence
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
              Automated scoring is preliminary (weighted rubric). A mentor verifies your skills on Web or Mobile.
            </Text>

            <Text style={[styles.label, { color: colors.textSecondary }]}>SUBMISSION TITLE</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>SOLUTION WALKTHROUGH *</Text>
            <TextInput
              value={answerText}
              onChangeText={setAnswerText}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              placeholder="Explain architecture, key code logic, edge cases, and testing..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  minHeight: 130,
                  backgroundColor: colors.bgElevated,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>GITHUB REPO URL</Text>
            <TextInput
              value={repoUrl}
              onChangeText={setRepoUrl}
              autoCapitalize="none"
              placeholder="https://github.com/username/repo"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>LIVE DEMO URL (OPTIONAL)</Text>
            <TextInput
              value={demoUrl}
              onChangeText={setDemoUrl}
              autoCapitalize="none"
              placeholder="https://demo.example.com"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <PrimaryButton
              title="Submit & Run Preliminary Check"
              onPress={handleSubmit}
              loading={submitting}
              style={{ marginTop: 18 }}
            />
          </Card>
        ) : (
          <Card style={{ marginTop: 14, backgroundColor: colors.amberBg }}>
            <Text style={{ color: colors.warning, fontSize: 13 }}>
              Signed in as {user?.role}. Challenge submissions are enabled for student accounts.
            </Text>
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, paddingBottom: 34 },
  title: { fontSize: 21, fontWeight: '800', marginTop: 10, marginBottom: 6 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, fontSize: 14 },
});
