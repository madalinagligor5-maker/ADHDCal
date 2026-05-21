import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Screen, SegmentedToggle, Text } from '@/components';
import { DayView, MonthView, WeekView, getCalendarSync } from '@/features/calendar';
import type { Task } from '@/features/tasks';
import { useTasksStore } from '@/store/tasksStore';
import { useTheme } from '@/theme';
import {
  addDays,
  addMonths,
  formatLongDate,
  formatMonthYear,
  weekDays,
  weekStartsOnForLocale,
} from '@/utils/date';

type CalView = 'month' | 'week' | 'day';

export default function CalendarScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t, i18n } = useTranslation('calendar');
  const locale = i18n.language;

  const tasks = useTasksStore((s) => s.tasks);

  const [view, setView] = useState<CalView>('month');
  const [date, setDate] = useState(new Date());

  const openTask = (task: Task) => router.push({ pathname: '/task/[id]', params: { id: task.id } });
  const selectDay = (day: Date) => {
    setDate(day);
    setView('day');
  };

  const shift = (dir: 1 | -1) => {
    if (view === 'month') setDate(addMonths(date, dir));
    else if (view === 'week') setDate(addDays(date, dir * 7));
    else setDate(addDays(date, dir));
  };

  const periodLabel = () => {
    if (view === 'month') return formatMonthYear(date, locale);
    if (view === 'day') return formatLongDate(date, locale);
    const days = weekDays(date, weekStartsOnForLocale(locale));
    const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
    return `${fmt.format(days[0]!)} – ${fmt.format(days[6]!)}`;
  };

  return (
    <Screen scroll edges={[]}>
      <SegmentedToggle<CalView>
        options={[
          { value: 'month', label: t('views.month') },
          { value: 'week', label: t('views.week') },
          { value: 'day', label: t('views.day') },
        ]}
        value={view}
        onChange={setView}
      />

      <View style={styles.nav}>
        <Pressable
          accessibilityRole="button"
          hitSlop={10}
          onPress={() => shift(-1)}
          style={[
            styles.navBtn,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <ChevronLeft size={20} color={theme.colors.text} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setDate(new Date())}>
          <Text variant="title">{periodLabel()}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          hitSlop={10}
          onPress={() => shift(1)}
          style={[
            styles.navBtn,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <ChevronRight size={20} color={theme.colors.text} />
        </Pressable>
      </View>

      <View style={styles.content}>
        {view === 'month' && (
          <Card elevation="sm">
            <MonthView
              tasks={tasks}
              monthDate={date}
              selectedDate={date}
              locale={locale}
              onSelectDay={selectDay}
            />
          </Card>
        )}
        {view === 'week' && (
          <WeekView
            tasks={tasks}
            weekDate={date}
            locale={locale}
            onSelectDay={selectDay}
            onPressTask={openTask}
          />
        )}
        {view === 'day' && (
          <Card elevation="sm">
            <DayView tasks={tasks} date={date} locale={locale} onPressTask={openTask} />
          </Card>
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => void getCalendarSync().connect()}
        style={[styles.sync, { borderColor: theme.colors.border }]}
      >
        <RefreshCw size={20} color={theme.colors.textMuted} />
        <View style={styles.syncText}>
          <Text variant="bodyStrong">{t('sync.title')}</Text>
          <Text variant="caption" color="textMuted">
            {t('sync.subtitle')}
          </Text>
        </View>
        <Text variant="caption" color="textMuted">
          {t('sync.notConnected')}
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: { marginTop: 20 },
  sync: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    padding: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  syncText: { flex: 1, gap: 2 },
});
