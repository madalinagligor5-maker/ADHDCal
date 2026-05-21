import { useRouter } from 'expo-router';
import { ListChecks, Send, Sparkles, Timer, Trophy, Zap } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Mascot, QuickActionRow, Screen, Text } from '@/components';
import {
  breakdownReply,
  createCoachService,
  quickActionReply,
  type CoachAction,
  type CoachMessage,
  type CoachReply,
  type QuickActionKind,
} from '@/features/coach';
import { activityDates, currentStreak } from '@/features/gamification';
import { tasksForDate } from '@/features/tasks';
import { useFocusStore } from '@/store/focusStore';
import { useHabitsStore } from '@/store/habitsStore';
import { useMoodStore } from '@/store/moodStore';
import { useTasksStore } from '@/store/tasksStore';
import { useTheme } from '@/theme';
import { createId } from '@/utils/id';
import { toISODate } from '@/utils/date';

const QUICK_ACTIONS: QuickActionKind[] = ['overwhelmed', 'motivation', 'planDay', 'brainDump'];

export default function CoachScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation('coach');
  const scrollRef = useRef<ScrollView>(null);
  const service = useMemo(() => createCoachService(), []);

  const tasks = useTasksStore((s) => s.tasks);
  const addTask = useTasksStore((s) => s.addTask);
  const focusSessions = useFocusStore((s) => s.sessions);
  const habitLogs = useHabitsStore((s) => s.logs);
  const moodEntries = useMoodStore((s) => s.entries);

  const streak = useMemo(
    () => currentStreak(activityDates({ tasks, focusSessions, habitLogs, moodEntries })),
    [tasks, focusSessions, habitLogs, moodEntries],
  );

  const [messages, setMessages] = useState<CoachMessage[]>([
    { id: 'greeting', role: 'coach', text: t('intro.greeting') },
  ]);
  const [input, setInput] = useState('');
  const [breakdownMode, setBreakdownMode] = useState(false);
  const [sending, setSending] = useState(false);

  const scrollToEnd = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd());

  const pushUser = (text: string) => {
    setMessages((m) => [...m, { id: createId(), role: 'user', text }]);
    scrollToEnd();
  };
  const pushCoach = (reply: CoachReply) => {
    setMessages((m) => [
      ...m,
      { id: createId(), role: 'coach', text: reply.text, actions: reply.actions },
    ]);
    scrollToEnd();
  };

  const onQuickAction = (kind: QuickActionKind) => {
    pushUser(t(`quickActions.${kind}.title`));
    const reply = quickActionReply(kind, { todayTasks: tasksForDate(tasks, new Date()) });
    if (kind === 'overwhelmed') setBreakdownMode(true);
    pushCoach(reply);
  };

  const onSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    pushUser(text);

    if (breakdownMode) {
      setBreakdownMode(false);
      pushCoach(breakdownReply(text));
      return;
    }

    const history: CoachMessage[] = [...messages, { id: createId(), role: 'user', text }];
    setSending(true);
    const reply = await service.sendMessage(history);
    setSending(false);
    pushCoach({ text: reply });
  };

  const onAction = async (action: CoachAction) => {
    if (action.type === 'focus') {
      router.push('/focus');
    } else if (action.type === 'tasks') {
      router.push('/tasks');
    } else {
      const parent = await addTask({
        title: action.title,
        category: 'personal',
        priority: 'medium',
        dueDate: toISODate(new Date()),
      });
      for (const step of action.steps) {
        await addTask({ title: step, parentId: parent.id, category: 'personal', priority: 'low' });
      }
      pushCoach({ text: t('actions.added') });
    }
  };

  const actionLabel = (action: CoachAction) =>
    action.type === 'focus'
      ? t('actions.focus')
      : action.type === 'tasks'
        ? t('actions.tasks')
        : t('breakdown.addAction');

  return (
    <Screen edges={[]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card elevation="sm" style={styles.streakCard}>
          <Trophy size={28} color={theme.colors.mustard} />
          <View style={styles.streakText}>
            <Text variant="title">{t('streak.days', { count: streak })}</Text>
            <Text variant="caption" color="textMuted">
              {streak > 0 ? t('streak.caption') : t('streak.captionZero')}
            </Text>
          </View>
        </Card>

        <View style={styles.quickActions}>
          {QUICK_ACTIONS.map((kind) => (
            <QuickActionRow
              key={kind}
              icon={<QuickIcon kind={kind} color={theme.colors.primary} />}
              title={t(`quickActions.${kind}.title`)}
              subtitle={t(`quickActions.${kind}.subtitle`)}
              onPress={() => onQuickAction(kind)}
            />
          ))}
        </View>

        <View style={styles.messages}>
          {messages.map((message) =>
            message.role === 'coach' ? (
              <View key={message.id} style={styles.coachRow}>
                <Mascot mood="happy" size={32} />
                <View style={styles.coachCol}>
                  <View style={[styles.bubble, { backgroundColor: theme.colors.surface }]}>
                    <Text variant="body">{message.text}</Text>
                  </View>
                  {message.actions?.length ? (
                    <View style={styles.actionList}>
                      {message.actions.map((action, i) => (
                        <Button
                          key={i}
                          label={actionLabel(action)}
                          variant="secondary"
                          fullWidth={false}
                          onPress={() => onAction(action)}
                        />
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            ) : (
              <View key={message.id} style={styles.userRow}>
                <View
                  style={[
                    styles.bubble,
                    styles.userBubble,
                    { backgroundColor: theme.colors.primary },
                  ]}
                >
                  <Text variant="body" color="onPrimary">
                    {message.text}
                  </Text>
                </View>
              </View>
            ),
          )}
        </View>
      </ScrollView>

      <View style={[styles.inputBar, { borderTopColor: theme.colors.border }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={t('inputPlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          onSubmitEditing={onSend}
          returnKeyType="send"
          style={[
            styles.input,
            theme.typography.body,
            {
              backgroundColor: theme.colors.surfaceAlt,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('send')}
          onPress={onSend}
          style={[styles.sendBtn, { backgroundColor: theme.colors.primary }]}
        >
          <Send size={20} color={theme.colors.onPrimary} />
        </Pressable>
      </View>
    </Screen>
  );
}

function QuickIcon({ kind, color }: { kind: QuickActionKind; color: string }) {
  const size = 22;
  if (kind === 'overwhelmed') return <Sparkles size={size} color={color} />;
  if (kind === 'motivation') return <Zap size={size} color={color} />;
  if (kind === 'planDay') return <ListChecks size={size} color={color} />;
  return <Timer size={size} color={color} />;
}

const styles = StyleSheet.create({
  content: { paddingBottom: 16, gap: 16 },
  streakCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  streakText: { flex: 1, gap: 2 },
  quickActions: { gap: 10 },
  messages: { gap: 16 },
  coachRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  coachCol: { flex: 1, gap: 8 },
  userRow: { alignItems: 'flex-end' },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '88%' },
  userBubble: { borderBottomRightRadius: 6 },
  actionList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
    maxHeight: 120,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
