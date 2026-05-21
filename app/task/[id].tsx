import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Card, Checkbox, Chip, Screen, Text } from '@/components';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  subtasksOf,
  type TaskCategory,
  type TaskPriority,
} from '@/features/tasks';
import { useProjectsStore } from '@/store/projectsStore';
import { useTasksStore } from '@/store/tasksStore';
import { useTheme } from '@/theme';
import { addDays, startOfDay, toISODate } from '@/utils/date';

type DurationKey = 'none' | 'm15' | 'm30' | 'm60' | 'm120';
type DueKey = 'today' | 'tomorrow' | 'weekend' | 'nextWeek' | 'none';

const DURATIONS: { key: DurationKey; minutes: number | null }[] = [
  { key: 'none', minutes: null },
  { key: 'm15', minutes: 15 },
  { key: 'm30', minutes: 30 },
  { key: 'm60', minutes: 60 },
  { key: 'm120', minutes: 120 },
];

function dueOptions(): { key: DueKey; iso: string | null }[] {
  const today = startOfDay(new Date());
  const day = today.getDay();
  const untilSaturday = (6 - day + 7) % 7;
  return [
    { key: 'today', iso: toISODate(today) },
    { key: 'tomorrow', iso: toISODate(addDays(today, 1)) },
    { key: 'weekend', iso: toISODate(addDays(today, untilSaturday)) },
    { key: 'nextWeek', iso: toISODate(addDays(today, 7)) },
    { key: 'none', iso: null },
  ];
}

export default function TaskDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('tasks');

  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const toggleTask = useTasksStore((s) => s.toggleTask);
  const editTask = useTasksStore((s) => s.editTask);
  const removeTask = useTasksStore((s) => s.removeTask);
  const projects = useProjectsStore((s) => s.projects);

  const task = tasks.find((tk) => tk.id === id);
  const subtasks = useMemo(() => (id ? subtasksOf(tasks, id) : []), [tasks, id]);

  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [newStep, setNewStep] = useState('');
  const dueChoices = useMemo(() => dueOptions(), []);

  // If the task is deleted, leave the screen.
  useEffect(() => {
    if (id && !task) router.back();
  }, [id, task, router]);

  if (!task) return null;

  const addStep = () => {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    void addTask({ title: trimmed, parentId: task.id, category: task.category, priority: 'low' });
    setNewStep('');
  };

  const onDelete = () => {
    void removeTask(task.id);
    router.back();
  };

  return (
    <Screen scroll edges={[]}>
      <Stack.Screen options={{ title: task.title }} />

      <TextInput
        value={title}
        onChangeText={setTitle}
        onBlur={() => editTask(task.id, { title: title.trim() || task.title })}
        placeholder={t('detail.titlePlaceholder')}
        placeholderTextColor={theme.colors.textMuted}
        style={[styles.titleInput, theme.typography.h2, { color: theme.colors.text }]}
        multiline
      />

      <Label text={t('detail.category')} />
      <View style={styles.chips}>
        {TASK_CATEGORIES.map((c: TaskCategory) => (
          <Chip
            key={c}
            label={t(`categories.${c}`)}
            selected={task.category === c}
            onPress={() => editTask(task.id, { category: c })}
          />
        ))}
      </View>

      <Label text={t('detail.priority')} />
      <View style={styles.chips}>
        {TASK_PRIORITIES.map((p: TaskPriority) => (
          <Chip
            key={p}
            label={t(`priorities.${p}`)}
            selected={task.priority === p}
            onPress={() => editTask(task.id, { priority: p })}
          />
        ))}
      </View>

      <Label text={t('detail.dueDate')} />
      <View style={styles.chips}>
        {dueChoices.map((choice) => (
          <Chip
            key={choice.key}
            label={t(`due.${choice.key}`)}
            selected={task.dueDate === choice.iso}
            onPress={() => editTask(task.id, { dueDate: choice.iso })}
          />
        ))}
      </View>

      <Label text={t('detail.duration')} />
      <View style={styles.chips}>
        {DURATIONS.map((d) => (
          <Chip
            key={d.key}
            label={t(`duration.${d.key}`)}
            selected={(task.estimatedMinutes ?? null) === d.minutes}
            onPress={() => editTask(task.id, { estimatedMinutes: d.minutes })}
          />
        ))}
      </View>

      {projects.length > 0 ? (
        <>
          <Label text={t('detail.project')} />
          <View style={styles.chips}>
            <Chip
              label={t('projects.none')}
              selected={task.projectId === null}
              onPress={() => editTask(task.id, { projectId: null })}
            />
            {projects.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={task.projectId === p.id}
                onPress={() => editTask(task.id, { projectId: p.id })}
              />
            ))}
          </View>
        </>
      ) : null}

      <Label text={t('detail.notes')} />
      <TextInput
        value={notes}
        onChangeText={setNotes}
        onBlur={() => editTask(task.id, { notes: notes.trim() || null })}
        placeholder={t('detail.notesPlaceholder')}
        placeholderTextColor={theme.colors.textMuted}
        multiline
        style={[
          styles.notes,
          theme.typography.body,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.text,
          },
        ]}
      />

      <Label text={t('subtasks.title')} />
      <Card elevation="sm" style={styles.subCard}>
        {subtasks.length === 0 ? (
          <Text variant="body" color="textMuted">
            {t('subtasks.empty')}
          </Text>
        ) : (
          subtasks.map((sub, index) => (
            <View
              key={sub.id}
              style={[
                styles.subRow,
                index > 0 && {
                  borderTopColor: theme.colors.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Checkbox
                checked={sub.completed}
                onChange={() => toggleTask(sub.id)}
                accessibilityLabel={sub.title}
                size={22}
              />
              <Text
                variant="body"
                color={sub.completed ? 'textMuted' : 'text'}
                style={[styles.subTitle, sub.completed && styles.done]}
              >
                {sub.title}
              </Text>
            </View>
          ))
        )}
        <View style={[styles.addStep, { borderTopColor: theme.colors.border }]}>
          <Plus size={18} color={theme.colors.primary} />
          <TextInput
            value={newStep}
            onChangeText={setNewStep}
            onSubmitEditing={addStep}
            placeholder={t('subtasks.addPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            returnKeyType="done"
            blurOnSubmit={false}
            style={[styles.addStepInput, theme.typography.body, { color: theme.colors.text }]}
          />
        </View>
      </Card>

      <Pressable accessibilityRole="button" onPress={onDelete} style={styles.delete}>
        <Trash2 size={18} color={theme.colors.danger} />
        <Text variant="bodyStrong" color="danger">
          {t('detail.delete')}
        </Text>
      </Pressable>
    </Screen>
  );
}

function Label({ text }: { text: string }) {
  return (
    <Text variant="caption" color="textMuted" style={styles.label}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  titleInput: { marginTop: 8 },
  label: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 10,
    marginLeft: 4,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  notes: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 88,
    textAlignVertical: 'top',
  },
  subCard: { gap: 0 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  subTitle: { flex: 1 },
  done: { textDecorationLine: 'line-through' },
  addStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    marginTop: 4,
  },
  addStepInput: { flex: 1, paddingVertical: 4 },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    paddingVertical: 12,
  },
});
