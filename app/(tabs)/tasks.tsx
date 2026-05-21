import { useRouter } from 'expo-router';
import { FolderPlus, Plus } from 'lucide-react-native';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { EmptyState, Screen, SegmentedToggle, Text } from '@/components';
import {
  BrainDumpCard,
  QuickAddTaskSheet,
  SwipeableTaskRow,
  projectGroups,
  subtaskProgress,
  tasksForDate,
  upcomingGroups,
  type Task,
} from '@/features/tasks';
import { NewProjectSheet } from '@/features/projects';
import { useProjectsStore } from '@/store/projectsStore';
import { useTasksStore } from '@/store/tasksStore';
import { useTheme } from '@/theme';
import { formatLongDate } from '@/utils/date';

type View3 = 'today' | 'upcoming' | 'projects';

export default function TasksScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t, i18n } = useTranslation(['tasks', 'common']);

  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const toggleTask = useTasksStore((s) => s.toggleTask);
  const snoozeTask = useTasksStore((s) => s.snoozeTask);
  const projects = useProjectsStore((s) => s.projects);
  const addProject = useProjectsStore((s) => s.addProject);

  const [view, setView] = useState<View3>('today');
  const [addVisible, setAddVisible] = useState(false);
  const [projectVisible, setProjectVisible] = useState(false);

  const today = useMemo(() => tasksForDate(tasks, new Date()), [tasks]);
  const upcoming = useMemo(() => upcomingGroups(tasks), [tasks]);
  const grouped = useMemo(() => projectGroups(tasks), [tasks]);
  const projectName = (id: string | null) =>
    id ? (projects.find((p) => p.id === id)?.name ?? t('inbox')) : t('inbox');

  const renderRow = (task: Task) => {
    const progress = subtaskProgress(tasks, task.id);
    return (
      <SwipeableTaskRow
        key={task.id}
        task={task}
        onToggle={toggleTask}
        onSnooze={snoozeTask}
        onPress={(tk) => router.push({ pathname: '/task/[id]', params: { id: tk.id } })}
        subtaskDone={progress.done}
        subtaskTotal={progress.total}
      />
    );
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text variant="h1">{t('title')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('quickAdd.title')}
          onPress={() => setAddVisible(true)}
          style={[styles.iconBtn, { backgroundColor: theme.colors.primary }]}
        >
          <Plus size={22} color={theme.colors.onPrimary} />
        </Pressable>
      </View>

      <View style={styles.brainDump}>
        <BrainDumpCard onAdd={addTask} />
      </View>

      <SegmentedToggle
        options={[
          { value: 'today', label: t('views.today') },
          { value: 'upcoming', label: t('views.upcoming') },
          { value: 'projects', label: t('views.projects') },
        ]}
        value={view}
        onChange={setView}
      />

      <View style={styles.content}>
        {view === 'today' &&
          (today.length === 0 ? (
            <EmptyState
              title={t('empty.today.title')}
              message={t('empty.today.message')}
              mood="calm"
            />
          ) : (
            <Section>{today.map(renderRow)}</Section>
          ))}

        {view === 'upcoming' &&
          (upcoming.length === 0 ? (
            <EmptyState
              title={t('empty.upcoming.title')}
              message={t('empty.upcoming.message')}
              mood="happy"
            />
          ) : (
            upcoming.map((group) => (
              <View key={group.date} style={styles.group}>
                <Text variant="caption" color="textMuted" style={styles.groupLabel}>
                  {formatLongDate(new Date(`${group.date}T00:00:00`), i18n.language)}
                </Text>
                <Section>{group.tasks.map(renderRow)}</Section>
              </View>
            ))
          ))}

        {view === 'projects' && (
          <>
            {grouped.every((g) => g.tasks.length === 0) ? (
              <EmptyState
                title={t('empty.projects.title')}
                message={t('empty.projects.message')}
                mood="encouraging"
              />
            ) : (
              grouped
                .filter((g) => g.tasks.length > 0)
                .map((group) => (
                  <View key={group.projectId ?? 'inbox'} style={styles.group}>
                    <Text variant="caption" color="textMuted" style={styles.groupLabel}>
                      {projectName(group.projectId)}
                    </Text>
                    <Section>{group.tasks.map(renderRow)}</Section>
                  </View>
                ))
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => setProjectVisible(true)}
              style={styles.newProject}
            >
              <FolderPlus size={18} color={theme.colors.primary} />
              <Text variant="bodyStrong" color="primary">
                {t('projects.newProject')}
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <QuickAddTaskSheet
        visible={addVisible}
        onClose={() => setAddVisible(false)}
        onSubmit={addTask}
      />
      <NewProjectSheet
        visible={projectVisible}
        onClose={() => setProjectVisible(false)}
        onSubmit={addProject}
      />
    </Screen>
  );
}

function Section({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const items = Array.isArray(children) ? children : [children];
  return (
    <View
      style={[
        styles.section,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      {items.map((child, index) => (
        <Fragment key={index}>
          {index > 0 ? (
            <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
          ) : null}
          {child}
        </Fragment>
      ))}
    </View>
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
  brainDump: { marginTop: 16, marginBottom: 20 },
  content: { marginTop: 20, gap: 4 },
  group: { marginBottom: 20 },
  groupLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
  },
  section: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  newProject: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    marginTop: 4,
  },
});
