import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react-native';
import api, { getApiError } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { Card, PrimaryButton } from '../components/UI';

export default function OpportunitiesScreen({ navigation }) {
  const { colors } = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await api.get('/opportunities/recommendations');
      setItems(res.data.items || []);
    } catch (err) {
      Alert.alert('Error', getApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => load(false));
    return unsub;
  }, [navigation, load]);

  const saveInterest = async (opp) => {
    try {
      const res = await api.post(`/opportunities/${opp.id}/apply`, {
        note: `Saved from mobile (${opp.match_score}% match).`,
      });
      Alert.alert('Saved!', res.data.message);
      load(false);
    } catch (err) {
      Alert.alert('Error', getApiError(err));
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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />
        }
      >
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Opportunities</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Tap any missing skill to jump straight to the challenge that proves it.
        </Text>

        {items.map((opp) => (
          <Card key={opp.id} style={{ marginTop: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.secondary }}>
                  {opp.opportunity_type.toUpperCase()}
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
                  {opp.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                  {opp.organization} · {opp.location}
                </Text>
              </View>
              <View style={{ backgroundColor: colors.emeraldBg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.success }}>
                  {opp.match_score}%
                </Text>
                <Text style={{ fontSize: 9, fontWeight: '700', color: colors.success }}>MATCH</Text>
              </View>
            </View>

            <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 10, lineHeight: 19 }}>
              {opp.description}
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
              {(opp.matched_skills || []).map((sk) => (
                <View key={sk.skill_id} style={[styles.pill, { backgroundColor: colors.emeraldBg }]}>
                  <CheckCircle2 size={11} color={colors.success} />
                  <Text style={{ fontSize: 11, color: colors.success, fontWeight: '700' }}>{sk.name}</Text>
                </View>
              ))}
              {(opp.missing_skills || []).map((sk) => (
                <TouchableOpacity
                  key={sk.skill_id}
                  disabled={!sk.suggested_challenge_id}
                  onPress={() => navigation.navigate('ChallengeDetail', { id: sk.suggested_challenge_id })}
                  style={[styles.pill, { backgroundColor: colors.coralBg }]}
                >
                  <AlertTriangle size={11} color={colors.error} />
                  <Text style={{ fontSize: 11, color: colors.error, fontWeight: '700' }}>
                    Prove {sk.name}
                  </Text>
                  {sk.suggested_challenge_id ? <ArrowRight size={11} color={colors.error} /> : null}
                </TouchableOpacity>
              ))}
            </View>

            {opp.has_applied ? (
              <View style={{ marginTop: 14, backgroundColor: colors.emeraldBg, borderRadius: 10, padding: 10, alignItems: 'center' }}>
                <Text style={{ color: colors.success, fontWeight: '700', fontSize: 13 }}>
                  ✓ {opp.application_status}
                </Text>
              </View>
            ) : (
              <PrimaryButton
                title="Save Demo Interest"
                onPress={() => saveInterest(opp)}
                style={{ marginTop: 14, paddingVertical: 11 }}
              />
            )}
          </Card>
        ))}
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
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
});
