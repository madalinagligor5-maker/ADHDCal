import { useRouter } from 'expo-router';
import {
  CalendarDays,
  Settings as SettingsIcon,
  Smile,
  Sparkles,
  Trophy,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { QuickActionRow, Screen, Text } from '@/components';
import { useTheme } from '@/theme';

export default function MoreScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation('more');
  const iconColor = theme.colors.primary;

  const sections = [
    {
      key: 'wellbeing',
      items: [
        {
          key: 'mood',
          icon: <Smile size={22} color={iconColor} />,
          route: '/mood',
        },
        {
          key: 'coach',
          icon: <Sparkles size={22} color={iconColor} />,
          route: '/coach',
        },
      ],
    },
    {
      key: 'planning',
      items: [
        {
          key: 'calendar',
          icon: <CalendarDays size={22} color={iconColor} />,
          route: '/calendar',
        },
      ],
    },
    {
      key: 'you',
      items: [
        {
          key: 'stats',
          icon: <Trophy size={22} color={iconColor} />,
          route: '/stats',
        },
        {
          key: 'settings',
          icon: <SettingsIcon size={22} color={iconColor} />,
          route: '/settings',
        },
      ],
    },
  ] as const;

  return (
    <Screen scroll>
      <Text variant="h1" style={styles.title}>
        {t('title')}
      </Text>

      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          <Text variant="caption" color="textMuted" style={styles.sectionLabel}>
            {t(`sections.${section.key}`)}
          </Text>
          <View style={styles.group}>
            {section.items.map((item) => (
              <QuickActionRow
                key={item.key}
                icon={item.icon}
                title={t(`items.${item.key}.title`)}
                subtitle={t(`items.${item.key}.subtitle`)}
                onPress={() => router.push(item.route)}
              />
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 12 },
  section: { marginTop: 20 },
  sectionLabel: { textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10, marginLeft: 4 },
  group: { gap: 10 },
});
