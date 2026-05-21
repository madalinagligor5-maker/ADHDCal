import { useRouter } from 'expo-router';
import { Bell, Plus } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, MoodFace, Mascot, Plant, Screen, Text, WeekStrip } from '@/components';
import { QuickAddTaskSheet, TaskRow, activeDates, tasksForDate } from '@/features/tasks';
import type { MoodLevel } from '@/components';
import { useMoodStore } from '@/store/moodStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useTasksStore } from '@/store/tasksStore';
import { useTheme } from '@/theme';
import { toISODate } from '@/utils/date';

function greetingKey(): 'morning' | 'afternoon' | 'evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86_400_000);
}

const MOOD_LEVELS: MoodLevel[] = [1, 2, 3, 4, 5];

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation(['home', 'common']);

  const name = useSettingsStore((s) => s.name);
  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const toggleTask = useTasksStore((s) => s.toggleTask);
  const addMood = useMoodStore((s) => s.addEntry);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [addVisible, setAddVisible] = useState(false);
  const [moodLogged, setMoodLogged] = useState(false);

  useEffect(() => {
    if (!moodLogged) return;
    const id = setTimeout(() => setMoodLogged(false), 2800);
    return () => clearTimeout(id);
  }, [moodLogged]);

  const logMood = (level: MoodLevel) => {
    void addMood({ level });
    setMoodLogged(true);
  };

  const tod = greetingKey();
  const greeting = name ? t(`home:greeting.${tod}`, { name }) : t(`home:greeting.${tod}NoName`);

  const intentions = t('home:intentions', { returnObjects: true }) as string[];
  const intention = intentions[dayOfYear(new Date()) % intentions.length] ?? intentions[0];

  const dayTasks = useMemo(() => tasksForDate(tasks, selectedDate), [tasks, selectedDate]);
  const marked = useMemo(() => activeDates(tasks), [tasks]);

  return (
    <Screen scroll>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="h2">{greeting}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home:notifications')}
          hitSlop={10}
          onPress={() => router.push('/settings')}
          style={[
            styles.bell,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <Bell size={20} color={theme.colors.text} />
        </Pressable>
      </View>

      <Card style={styles.intention} elevation="sm">
        <View style={styles.intentionRow}>
          <Mascot mood="encouraging" size={56} />
          <View style={styles.intentionText}>
            <Text variant="caption" color="primary" style={styles.intentionLabel}>
              {t('home:intentionTitle')}
            </Text>
            <Text variant="bodyStrong">{intention}</Text>
          </View>
        </View>
      </Card>

      <View style={styles.weekStrip}>
        <WeekStrip selectedDate={selectedDate} onSelectDay={setSelectedDate} activeDates={marked} />
      </View>

      <View style={styles.planHeader}>
        <Text variant="title">{t('home:todaysPlan.title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home:todaysPlan.addTask')}
          onPress={() => setAddVisible(true)}
          style={styles.addBtn}
        >
          <Plus size={18} color={theme.colors.primary} />
          <Text variant="bodyStrong" color="primary">
            {t('home:todaysPlan.addTask')}
          </Text>
        </Pressable>
      </View>

      {dayTasks.length === 0 ? (
        <Card elevation="none" style={styles.emptyCard}>
          <Text variant="bodyStrong">{t('home:todaysPlan.empty.title')}</Text>
          <Text variant="body" color="textMuted" style={styles.emptyMsg}>
            {t('home:todaysPlan.empty.message')}
          </Text>
        </Card>
      ) : (
        <Card elevation="sm" style={styles.taskList}>
          {dayTasks.map((task, index) => (
            <View key={task.id}>
              {index > 0 ? (
                <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
              ) : null}
              <TaskRow task={task} onToggle={toggleTask} />
            </View>
          ))}
        </Card>
      )}

      <View style={styles.quickRow}>
        <Card style={styles.quickCard} onPress={() => router.push('/focus')}>
          <Plant stage={2} size={64} />
          <Text variant="bodyStrong" style={styles.quickTitle}>
            {t('home:quickFocus.title')}
          </Text>
          <Text variant="caption" color="textMuted">
            {t('home:quickFocus.subtitle')}
          </Text>
        </Card>

        <Card style={styles.quickCard} onPress={() => router.push('/mood')}>
          <Text variant="bodyStrong">{t('home:quickMood.title')}</Text>
          {moodLogged ? (
            <Text variant="caption" color="success" style={styles.quickMoodSub}>
              {t('home:quickMood.thanks')}
            </Text>
          ) : (
            <>
              <Text variant="caption" color="textMuted" style={styles.quickMoodSub}>
                {t('home:quickMood.subtitle')}
              </Text>
              <View style={styles.moodRow}>
                {MOOD_LEVELS.map((level) => (
                  <MoodFace key={level} level={level} size={34} onPress={() => logMood(level)} />
                ))}
              </View>
            </>
          )}
        </Card>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/calendar')}
        style={styles.calendarLink}
      >
        <Text variant="bodyStrong" color="primary" center>
          {t('home:viewCalendar')}
        </Text>
      </Pressable>

      <QuickAddTaskSheet
        visible={addVisible}
        onClose={() => setAddVisible(false)}
        onSubmit={addTask}
        defaultDueDate={toISODate(selectedDate)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1 },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  intention: { marginTop: 16 },
  intentionRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  intentionText: { flex: 1, gap: 4 },
  intentionLabel: { textTransform: 'uppercase', letterSpacing: 0.8 },
  weekStrip: { marginTop: 20 },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 8,
  },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  emptyCard: { gap: 0 },
  emptyMsg: { marginTop: 6 },
  taskList: { paddingVertical: 4 },
  divider: { height: StyleSheet.hairlineWidth },
  quickRow: { flexDirection: 'row', gap: 14, marginTop: 20 },
  quickCard: { flex: 1, gap: 4 },
  quickTitle: { marginTop: 8 },
  quickMoodSub: { marginTop: 4 },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  calendarLink: { marginTop: 20, paddingVertical: 8 },
});
