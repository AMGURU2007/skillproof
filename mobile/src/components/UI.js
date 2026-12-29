import React from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Linking,
} from 'react-native';
import { ShieldCheck, Sparkles, Clock, AlertTriangle, X, ExternalLink } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

export function BrandHeaderLogo({ height = 42 }) {
  const { colors } = useTheme();
  const Image = require('react-native').Image;
  return (
    <View
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: colors.border,
        alignSelf: 'center',
      }}
    >
      <Image
        source={require('../../assets/skillproof-logo.jpg')}
        style={{ height, width: height * 2.1, resizeMode: 'contain' }}
      />
    </View>
  );
}

export function Card({ children, style }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.bgCard, borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function StatusBadge({ label }) {
  const { colors } = useTheme();
  let bg = colors.neutralBg;
  let fg = colors.textSecondary;
  let Icon = Clock;

  if (label === 'Verified' || label === 'Approved' || label === 'Beginner') {
    bg = colors.emeraldBg;
    fg = colors.success;
    Icon = ShieldCheck;
  } else if (label === 'Demonstrated' || label === 'Intermediate' || label === 'Evaluated') {
    bg = colors.cyanBg;
    fg = colors.primary;
    Icon = Sparkles;
  } else if (label === 'Under Review' || label === 'Revision Requested') {
    bg = colors.amberBg;
    fg = colors.warning;
    Icon = Clock;
  } else if (label === 'Advanced' || label === 'Submitted') {
    bg = colors.aiBg;
    fg = colors.ai;
    Icon = Sparkles;
  } else if (label === 'Missing') {
    bg = colors.coralBg;
    fg = colors.error;
    Icon = AlertTriangle;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Icon size={11} color={fg} />
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading, disabled, style, color }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.primaryBtn,
        { backgroundColor: color || colors.secondary, opacity: disabled || loading ? 0.55 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <Text style={styles.primaryBtnText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function StatTile({ label, value, accent }) {
  const { colors } = useTheme();
  const fg = accent || colors.primary;
  return (
    <Card style={styles.statTile}>
      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: fg }]}>{value}</Text>
    </Card>
  );
}

export function ProgressBar({ percent, color }) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <View style={[styles.progressTrack, { backgroundColor: colors.bgElevated }]}>
      <View
        style={[
          styles.progressFill,
          { width: `${clamped}%`, backgroundColor: color || colors.primary },
        ]}
      />
    </View>
  );
}

export function ProofModal({ skill, visible, onClose }) {
  const { colors } = useTheme();
  if (!skill) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: colors.bgCard, borderColor: colors.border },
          ]}
        >
          <View style={[styles.modalHeader, { borderColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                {skill.category?.toUpperCase()}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginTop: 2 }}>
                {skill.skill_name}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
              <X size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
            <View style={[styles.proofScoreRow, { backgroundColor: colors.bgElevated }]}>
              <View>
                <StatusBadge label={skill.status} />
                <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 6 }}>
                  Level: {skill.proficiency_level}
                </Text>
                {skill.verified_by_name ? (
                  <Text style={{ fontSize: 12, color: colors.success, marginTop: 3, fontWeight: '600' }}>
                    Verified by {skill.verified_by_name}
                  </Text>
                ) : null}
              </View>
              <Text style={{ fontSize: 32, fontWeight: '800', color: colors.primary }}>
                {skill.proficiency_score}
                <Text style={{ fontSize: 13, color: colors.textMuted }}>/100</Text>
              </Text>
            </View>

            {skill.mentor_note ? (
              <View style={{ backgroundColor: colors.emeraldBg, borderRadius: 12, padding: 12 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.success, marginBottom: 4 }}>
                  MENTOR VERIFICATION NOTE
                </Text>
                <Text style={{ fontSize: 13, color: colors.textPrimary }}>{skill.mentor_note}</Text>
              </View>
            ) : null}

            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted, marginTop: 4 }}>
              SUPPORTING EVIDENCE TRAIL
            </Text>
            {(skill.evidence || []).map((ev) => (
              <View
                key={ev.id}
                style={{
                  backgroundColor: colors.bgElevated,
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>
                    {ev.title}
                  </Text>
                  <StatusBadge label={ev.status} />
                </View>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 6 }}>
                  {ev.summary}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                    Score: {ev.score}/100
                  </Text>
                  {ev.artifact_url ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(ev.artifact_url)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    >
                      <ExternalLink size={13} color={colors.secondary} />
                      <Text style={{ fontSize: 12, color: colors.secondary, fontWeight: '600' }}>
                        Project Link
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  statTile: {
    flex: 1,
    minWidth: '45%',
    padding: 14,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    marginTop: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 9, 18, 0.72)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '84%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
  },
  proofScoreRow: {
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
