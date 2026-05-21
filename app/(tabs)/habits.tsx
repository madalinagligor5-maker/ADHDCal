import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { EmptyState, Screen, SegmentedToggle, Text } from '@/components';
import { AddHabitSheet, HabitCard, type NewHabitInput } from '@/features/habits';
import { syncReminders } from '@/features/notifications';
import { useHabitsStore } from '@/store/habitsStore';
import { useTheme } from '@/theme';

type HabitView = 'week' | 'month';

export default function HabitsScreen() {
  const theme = useTheme();
  const { t } = useTranslation('habits');

  const habits = useHabitsStore((s) => s.habits);
  const logs = useHabitsStore((s) => s.logs);
  const addHabit = useHabitsStore((s) => s.addHabit);
  const removeHabit = useHabitsStore((s) => s.removeHabit);
  const toggleLog = useHabitsStore((s) => s.toggleLog);

  // Re-schedule habit nudges whenever habits change.
  const onAddHabit = async (input: NewHabitInput) => {
    await addHabit(input);
    void syncReminders();
  };
  const onRemoveHabit = async (id: string) => {
    await removeHabit(id);
    void syncReminders();
  };

  const [view, setView] = useState<HabitView>('week');
  const [addVisible, setAddVisible] = useState(false);

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text variant="h1">{t('title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('add.title')}
          onPress={() => setAddVisible(true)}
          style={[styles.iconBtn, { backgroundColor: theme.colors.primary }]}
        >
          <Plus size={22} color={theme.colors.onPrimary} />
        </Pressable>
      </View>

      {habits.length === 0 ? (
        <View style={styles.empty}>
          <EmptyState title={t('empty.title')} message={t('empty.message')} mood="encouraging" />
        </View>
      ) : (
        <>
          <View style={styles.toggle}>
            <SegmentedToggle<HabitView>
              options={[
                { value: 'week', label: t('views.week') },
                { value: 'month', label: t('views.month') },
              ]}
              value={view}
              onChange={setView}
            />
          </View>

          <View style={styles.list}>
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                logs={logs}
                view={view}
                onToggle={toggleLog}
                onDelete={onRemoveHabit}
              />
            ))}
          </View>
        </>
      )}

      <AddHabitSheet
        visible={addVisible}
        onClose={() => setAddVisible(false)}
        onSubmit={onAddHabit}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { marginTop: 40 },
  toggle: { marginTop: 20 },
  list: { marginTop: 20, gap: 16 },
});
