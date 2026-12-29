import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import api, { getApiError } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Card, ProgressBar, StatTile, StatusBadge } from '../components/UI';

export default function DashboardScreen({ navigation }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError('');
    try {
      const endpoint = user?.role === 'mentor' || user?.role === 'admin' ? '/mentor/dashboard' : '/students/dashboard';
      const res = await api.get(endpoint);
      setData(res.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.role]);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => load(false));
    return unsub;
  }, [navigation, load]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bgMain }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isStudent = user?.role === 'student';
  const stats = data?.stats || {};

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />
        }
      >
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          {isStudent ? 'STUDENT WORKSPACE' : 'MENTOR / EVALUATOR'}
        </Text>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          Hi, {user?.full_name?.split(' ')[0]}
        </Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {isStudent
            ? `Target role: ${data?.target_role || 'Junior Python Developer'}`
            : 'Review pending submissions and verify real student skills.'}
        </Text>

        {error ? (
          <Card style={{ backgroundColor: colors.coralBg, borderColor: colors.error, marginTop: 12 }}>
            <Text style={{ color: colors.error, fontSize: 13 }}>{error}</Text>
          </Card>
        ) : null}

        {isStudent ? (
          <>
            <Card style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
                  ROLE READINESS SCORE
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.success }}>
                  {stats.readiness_score ?? 0}%
                </Text>
              </View>
              <ProgressBar percent={stats.readiness_score ?? 0} color={colors.success} />
            </Card>

            <View style={styles.statGrid}>
              <StatTile label="Verified Skills" value={stats.verified_skills ?? 0} accent={colors.success} />
              <StatTile label="Avg Score" value={stats.average_score ?? 0} accent={colors.primary} />
            </View>
            <View style={styles.statGrid}>
              <StatTile label="Completed" value={stats.challenges_completed ?? 0} accent={colors.secondary} />
              <StatTile label="Pending" value={stats.pending_assessments ?? 0} accent={colors.warning} />
            </View>

            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Recent Evaluations
            </Text>
            {(data?.recent_evaluations || []).map((item) => (
              <Card key={item.submission_id} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>
                    {item.challenge_title}
                  </Text>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary }}>
                    {item.overall_score ?? '—'}
                  </Text>
                </View>
                <View style={{ marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <StatusBadge label={item.status} />
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>{item.category}</Text>
                </View>
              </Card>
            ))}

            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Top Matched Opportunity
            </Text>
            {(data?.recommended_opportunities || []).slice(0, 2).map((opp) => (
              <TouchableOpacity key={opp.id} onPress={() => navigation.navigate('Opportunities')}>
                <Card style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                        {opp.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        {opp.organization}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: colors.emeraldBg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: colors.success }}>
                        {opp.match_score}%
                      </Text>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <>
            <View style={styles.statGrid}>
              <StatTile label="Pending Reviews" value={stats.pending_reviews ?? 0} accent={colors.warning} />
              <StatTile label="Verified" value={stats.verified_submissions ?? 0} accent={colors.success} />
            </View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Pending Verification Queue
            </Text>
            {(data?.pending_queue || []).map((s) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => navigation.navigate('Reviews')}
              >
                <Card style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>
                        {s.challenge_title}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        {s.student_name} · Prelim: {s.overall_score ?? '—'}/100
                      </Text>
                    </View>
                    <ArrowRight size={18} color={colors.primary} />
                  </View>
                  <View style={{ marginTop: 8 }}>
                    <StatusBadge label={s.status} />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 18, paddingBottom: 32 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heading: { fontSize: 28, fontWeight: '800', marginTop: 4 },
  sub: { fontSize: 13, marginTop: 2 },
  statGrid: { flexDirection: 'row', gap: 10, marginTop: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 22, marginBottom: 10 },
});
