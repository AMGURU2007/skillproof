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
import { Card, ProgressBar, ProofModal, StatTile, StatusBadge } from '../components/UI';

export default function SkillProfileScreen({ navigation }) {
  const { colors } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError('');
    try {
      const res = await api.get('/students/skills');
      setData(res.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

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

  const summary = data?.summary || { total: 0, verified: 0, demonstrated: 0, under_review: 0 };
  const items = data?.items || [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />
        }
      >
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Skill Proof Profile</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Tap any Skill Proof Card to open its verified evidence trail.
        </Text>

        {error ? (
          <Card style={{ backgroundColor: colors.coralBg, marginBottom: 12 }}>
            <Text style={{ color: colors.error, fontSize: 13 }}>{error}</Text>
          </Card>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}>
          <StatTile label="Verified" value={summary.verified} accent={colors.success} />
          <StatTile label="Demonstrated" value={summary.demonstrated} accent={colors.primary} />
        </View>

        {items.length === 0 ? (
          <Card>
            <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center' }}>
              No skill proofs yet. Submit a practical challenge to get started!
            </Text>
          </Card>
        ) : (
          items.map((sk) => {
            const barColor =
              sk.status === 'Verified'
                ? colors.success
                : sk.status === 'Demonstrated'
                ? colors.primary
                : colors.warning;
            return (
              <TouchableOpacity
                key={sk.id}
                activeOpacity={0.85}
                onPress={() => setSelectedSkill(sk)}
              >
                <Card style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                      {sk.category.toUpperCase()}
                    </Text>
                    <StatusBadge label={sk.status} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: colors.textPrimary }}>
                      {sk.skill_name}
                    </Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: barColor }}>
                      {sk.proficiency_score}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2, marginBottom: 10 }}>
                    {sk.proficiency_level} · {sk.evidence_count} evidence artifact(s)
                  </Text>
                  <ProgressBar percent={sk.proficiency_score} color={barColor} />
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 10 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.secondary }}>
                      Inspect Proof
                    </Text>
                    <ArrowRight size={14} color={colors.secondary} />
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <ProofModal
        skill={selectedSkill}
        visible={Boolean(selectedSkill)}
        onClose={() => setSelectedSkill(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 18, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2 },
});
