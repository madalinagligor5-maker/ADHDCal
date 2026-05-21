import {
  Award,
  CheckCircle2,
  Flame,
  Repeat,
  Smile,
  Timer,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, StyleSheet, View } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

import { Card, Plant, ProgressRing, Screen, Text } from '@/components';
import { computeBadges, computeStats, type BadgeId } from '@/features/gamification';
import { useFocusStore } from '@/store/focusStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useMoodStore } from '@/store/moodStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTasksStore } from '@/store/tasksStore';
import { useReduceMotion, useTheme } from '@/theme';

const { width } = Dimensions.get('window');
const GARDEN_MAX = 18;

const BADGE_ICONS: Record<BadgeId, LucideIcon> = {
  firstTask: CheckCircle2,
  firstFocus: Timer,
  streak3: Flame,
  streak7: Flame,
  focus10: Award,
  habit7: Repeat,
  mood7: Smile,
  tasks25: Trophy,
};

export default function StatsScreen() {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation('stats');

  const tasks = useTasksStore((s) => s.tasks);
  const focusSessions = useFocusStore((s) => s.sessions);
  const habits = useHabitsStore((s) => s.habits);
  const habitLogs = useHabitsStore((s) => s.logs);
  const moodEntries = useMoodStore((s) => s.entries);

  const stats = useMemo(
    () => computeStats({ tasks, focusSessions, habitLogs, moodEntries, habits }),
    [tasks, focusSessions, habitLogs, moodEntries, habits],
  );
  const badges = useMemo(() => computeBadges(stats), [stats]);
  const unlockedKey = badges
    .filter((b) => b.unlocked)
    .map((b) => b.id)
    .join(',');

  const [celebrate, setCelebrate] = useState(false);

  // Fire confetti only the first time a badge unlocks or a level is reached.
  useEffect(() => {
    const store = useSettingsStore.getState();
    const unlocked = unlockedKey ? unlockedKey.split(',') : [];
    const newBadges = unlocked.filter((id) => !store.celebratedBadges.includes(id));
    const leveledUp = stats.level > store.celebratedLevel;
    if (newBadges.length > 0 || leveledUp) {
      if (!reduceMotion) setCelebrate(true);
      store.setCelebratedBadges(unlocked);
      store.setCelebratedLevel(stats.level);
    }
  }, [unlockedKey, stats.level, reduceMotion]);

  useEffect(() => {
    if (!celebrate) return;
    const id = setTimeout(() => setCelebrate(false), 3000);
    return () => clearTimeout(id);
  }, [celebrate]);

  const streakText = (count: number) =>
    count > 0 ? t('streaks.days', { count }) : t('streaks.none');
  const gardenCount = Math.min(stats.focusCount, GARDEN_MAX);

  return (
    <Screen scroll edges={[]}>
      <Card elevation="sm" style={styles.levelCard}>
        <ProgressRing
          progress={stats.levelProgress}
          size={120}
          strokeWidth={10}
          color={theme.colors.primary}
        >
          <Text variant="h2">{stats.level}</Text>
          <Text variant="caption" color="textMuted">
            {t('level.label', { level: stats.level })}
          </Text>
        </ProgressRing>
        <View style={styles.levelText}>
          <Text variant="caption" color="textMuted">
            {t('level.progress', { current: stats.intoLevel, total: stats.levelSpan })}
          </Text>
          <Text variant="body" color="textMuted" style={styles.levelCaption}>
            {t('level.caption')}
          </Text>
        </View>
      </Card>

      <View style={styles.streaks}>
        <StreakCard
          icon={<Flame size={20} color={theme.colors.coral} />}
          label={t('streaks.activity')}
          value={streakText(stats.activityStreak)}
        />
        <StreakCard
          icon={<Timer size={20} color={theme.colors.success} />}
          label={t('streaks.focus')}
          value={streakText(stats.focusStreak)}
        />
        <StreakCard
          icon={<Repeat size={20} color={theme.colors.teal} />}
          label={t('streaks.habit')}
          value={streakText(stats.bestHabitStreak)}
        />
      </View>

      <Text variant="title" style={styles.section}>
        {t('garden.title')}
      </Text>
      <Card elevation="sm">
        {gardenCount === 0 ? (
          <Text variant="body" color="textMuted">
            {t('garden.empty')}
          </Text>
        ) : (
          <>
            <View style={styles.garden}>
              {Array.from({ length: gardenCount }).map((_, i) => (
                <Plant key={i} stage={4} size={48} />
              ))}
            </View>
            <Text variant="caption" color="textMuted" style={styles.gardenCaption}>
              {t('garden.caption', { count: stats.focusCount })}
            </Text>
          </>
        )}
      </Card>

      <Text variant="title" style={styles.section}>
        {t('badges.title')}
      </Text>
      <View style={styles.badges}>
        {badges.map((badge) => {
          const Icon = BADGE_ICONS[badge.id];
          return (
            <Card
              key={badge.id}
              elevation="none"
              style={[styles.badge, !badge.unlocked && styles.locked]}
            >
              <View
                style={[
                  styles.badgeIcon,
                  {
                    backgroundColor: badge.unlocked
                      ? theme.colors.primarySoft
                      : theme.colors.surfaceAlt,
                  },
                ]}
              >
                <Icon
                  size={22}
                  color={badge.unlocked ? theme.colors.primary : theme.colors.textMuted}
                />
              </View>
              <Text variant="bodyStrong" center numberOfLines={1}>
                {t(`badges.items.${badge.id}.title`)}
              </Text>
              <Text variant="caption" color="textMuted" center>
                {t(`badges.items.${badge.id}.desc`)}
              </Text>
            </Card>
          );
        })}
      </View>

      {celebrate ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <ConfettiCannon
            count={120}
            origin={{ x: width / 2, y: 0 }}
            autoStart
            fadeOut
            explosionSpeed={350}
          />
        </View>
      ) : null}
    </Screen>
  );
}

function StreakCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Card elevation="sm" style={styles.streakCard}>
      {icon}
      <Text variant="bodyStrong" center numberOfLines={1} style={styles.streakValue}>
        {value}
      </Text>
      <Text variant="caption" color="textMuted" center>
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  levelCard: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  levelText: { flex: 1, gap: 6 },
  levelCaption: {},
  streaks: { flexDirection: 'row', gap: 12, marginTop: 16 },
  streakCard: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 16, paddingHorizontal: 8 },
  streakValue: { marginTop: 2 },
  section: { marginTop: 28, marginBottom: 12 },
  garden: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'center' },
  gardenCaption: { marginTop: 12, textAlign: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { width: (width - 24 * 2 - 12) / 2, alignItems: 'center', gap: 6, paddingVertical: 18 },
  locked: { opacity: 0.55 },
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
