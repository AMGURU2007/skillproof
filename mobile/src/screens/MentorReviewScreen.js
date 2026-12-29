import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api, { getApiError } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { Card, PrimaryButton, StatusBadge } from '../components/UI';

export default function MentorReviewScreen({ navigation }) {
  const { colors } = useTheme();
  const [submissions, setSubmissions] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState('85');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        api.get('/mentor/submissions'),
        api.get('/evaluations/criteria'),
      ]);
      const list = sRes.data.items || [];
      setSubmissions(list);
      setCriteria(cRes.data.items || []);
      const pending = list.find((s) => ['Evaluated', 'Under Review', 'Submitted'].includes(s.status));
      setSelected(pending || list[0] || null);
    } catch (err) {
      Alert.alert('Error', getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation, load]);

  const handleVerify = async (decision) => {
    if (!selected) return;
    if (feedback.trim().length < 10) {
      Alert.alert('Feedback Required', 'Enter at least 10 characters of constructive feedback.');
      return;
    }
    const numeric = Math.max(0, Math.min(100, Number(score) || 80));
    setSaving(true);
    try {
      await api.put(`/mentor/submissions/${selected.id}/review`, {
        decision,
        criterion_scores: criteria.map((c) => ({
          key: c.key,
          score: numeric,
          rationale: `Mobile mentor review (${numeric}/100).`,
        })),
        feedback: feedback.trim(),
        strengths: ['Reviewed via SkillProof AI Mentor Mobile'],
        improvements: [],
        verify_skills: decision === 'Approved',
      });
      Alert.alert('Saved!', `Submission marked ${decision}.`);
      setFeedback('');
      load();
    } catch (err) {
      Alert.alert('Error', getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bgMain }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
      >
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Submission Reviews</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Approve and verify student skills live from mobile.
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
          {submissions.map((s) => {
            const active = selected?.id === s.id;
            return (
              <TouchableOpacity
                key={s.id}
                onPress={() => setSelected(s)}
                style={[
                  styles.queueChip,
                  {
                    backgroundColor: active ? colors.cyanBg : colors.bgCard,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                  {s.student_name}
                </Text>
                <Text style={{ fontSize: 10, color: colors.textSecondary }}>{s.status}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selected ? (
          <Card>
            <StatusBadge label={selected.status} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginTop: 8 }}>
              {selected.challenge_title}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
              By {selected.student_name} · Prelim Score: {selected.overall_score ?? '—'}/100
            </Text>

            <View style={{ backgroundColor: colors.bgElevated, borderRadius: 12, padding: 12, marginTop: 12 }}>
              <Text style={{ fontSize: 12, color: colors.textPrimary, lineHeight: 18 }}>
                {selected.answer_text}
              </Text>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>SCORE (0–100)</Text>
            <TextInput
              value={score}
              onChangeText={setScore}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary }]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>MENTOR FEEDBACK *</Text>
            <TextInput
              value={feedback}
              onChangeText={setFeedback}
              multiline
              numberOfLines={3}
              placeholder="Write constructive feedback..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { minHeight: 80, backgroundColor: colors.bgElevated, borderColor: colors.border, color: colors.textPrimary },
              ]}
            />

            <PrimaryButton
              title="Approve & Verify Skills"
              onPress={() => handleVerify('Approved')}
              loading={saving}
              color={colors.success}
              style={{ marginTop: 14 }}
            />
            <PrimaryButton
              title="Request Revision"
              onPress={() => handleVerify('Revision Requested')}
              loading={saving}
              color={colors.warning}
              style={{ marginTop: 8 }}
            />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 18, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2 },
  queueChip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, fontSize: 14 },
});
