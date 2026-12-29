import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Clock } from 'lucide-react-native';
import api, { getApiError } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { Card, StatusBadge } from '../components/UI';

export default function ChallengesScreen({ navigation }) {
  const { colors } = useTheme();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    api
      .get(`/challenges?${params.toString()}`)
      .then((res) => {
        setItems(res.data.items || []);
        if (res.data.categories?.length) setCategories(res.data.categories);
      })
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgMain }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>Practical Challenges</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Submit real evidence from your phone — verify live on Web.
        </Text>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search challenges..."
          placeholderTextColor={colors.textMuted}
          style={[
            styles.search,
            { backgroundColor: colors.bgCard, borderColor: colors.border, color: colors.textPrimary },
          ]}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
          {['all', ...categories].map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.cyanBg : colors.bgCard,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.primary : colors.textSecondary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {cat === 'all' ? 'All' : cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {error ? (
          <Card style={{ backgroundColor: colors.coralBg }}>
            <Text style={{ color: colors.error, fontSize: 13 }}>{error}</Text>
          </Card>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 30 }} />
        ) : (
          items.map((ch) => (
            <TouchableOpacity
              key={ch.id}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('ChallengeDetail', { id: ch.id })}
            >
              <Card style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                    {ch.category.toUpperCase()}
                  </Text>
                  <StatusBadge label={ch.difficulty} />
                </View>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.textPrimary, marginTop: 6 }}>
                  {ch.title}
                </Text>
                <Text
                  numberOfLines={2}
                  style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}
                >
                  {ch.description}
                </Text>
                <View style={styles.cardFooter}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <StatusBadge label={ch.student_status} />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                      <Clock size={12} color={colors.textMuted} />
                      <Text style={{ fontSize: 11, color: colors.textMuted }}>{ch.estimated_hours}h</Text>
                    </View>
                  </View>
                  <ArrowRight size={17} color={colors.secondary} />
                </View>
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 32 },
  heading: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  search: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginRight: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
});
