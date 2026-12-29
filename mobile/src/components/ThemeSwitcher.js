import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Sun, Moon, Monitor } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

const ITEMS = [
  { key: 'light', label: 'Light', Icon: Sun },
  { key: 'dark', label: 'Dark', Icon: Moon },
  { key: 'system', label: 'System', Icon: Monitor },
];

export default function ThemeSwitcher({ showLabels = true }) {
  const { theme, setTheme, colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.bgElevated, borderColor: colors.border },
      ]}
      accessibilityRole="radiogroup"
      accessibilityLabel="Color theme mode"
    >
      {ITEMS.map(({ key, label, Icon }) => {
        const active = theme === key;
        return (
          <TouchableOpacity
            key={key}
            onPress={() => setTheme(key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${label} theme`}
            style={[
              styles.option,
              active && {
                backgroundColor: colors.bgCard,
                borderColor: colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <Icon size={15} color={active ? colors.primary : colors.textMuted} />
            {showLabels && (
              <Text
                style={[
                  styles.label,
                  { color: active ? colors.primary : colors.textSecondary },
                ]}
              >
                {label}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 9,
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
