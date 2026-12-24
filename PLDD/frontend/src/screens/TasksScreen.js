
import React, { useEffect, useState, useRef } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/study-sessions/';

export default function StudyTrackerScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [sessions, setSessions] = useState([]);

  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState('');
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Timer states
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const timerRef = useRef(null);

  const colors = darkMode
    ? {
        background: '#10111B',
        card: '#191B29',
        input: '#242638',
        text: '#F3F0FA',
        muted: '#A5A1B5',
        border: '#303247',
        accent: '#A58BFA',
        accentLight: '#29243B',
        summary: '#35294E',
        success: '#5BC99A',
        danger: '#F07885',
        soft: '#242638',
      }
    : {
        background: '#F8F7FC',
        card: '#FFFFFF',
        input: '#F8F7FC',
        text: '#29233A',
        muted: '#817A8D',
        border: '#EAE6F1',
        accent: '#7046A5',
        accentLight: '#F0EAF7',
        summary: '#7046A5',
        success: '#239B70',
        danger: '#E56C78',
        soft: '#F2EEF8',
      };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  // Load study sessions
  const loadSessions = async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setSessions(
          Array.isArray(data) ? data : data.results || []
        );
      } else {
        showMessage('Unable to load study sessions.', 'error');
      }
    } catch {
      showMessage('Cannot connect to the server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [accessToken]);

  // Timer interval
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds(previous => previous + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [timerRunning]);

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  // Timer controls
  const startTimer = () => {
    setTimerRunning(true);
    showMessage('Study timer started.');
  };

  const pauseTimer = () => {
    setTimerRunning(false);
    showMessage('Study timer paused.');
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setElapsedSeconds(0);
    showMessage('Timer reset.');
  };

  const formatTimer = totalSeconds => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    return [
      String(hrs).padStart(2, '0'),
      String(mins).padStart(2, '0'),
      String(secs).padStart(2, '0'),
    ].join(':');
  };

  const useTimerDuration = () => {
    if (elapsedSeconds <= 0) {
      showMessage('Start the timer before using its duration.', 'error');
      return;
    }

    const calculatedMinutes = Math.ceil(elapsedSeconds / 60);

    setDuration(String(calculatedMinutes));
    setTimerRunning(false);

    showMessage(
      `${calculatedMinutes} minutes added to your duration field.`
    );
  };

  // Save study session
  const addSession = async () => {
    if (
      !subject.trim() ||
      !duration.trim() ||
      !date.trim() ||
      !notes.trim()
    ) {
      showMessage('Please fill in all required fields.', 'error');
      return;
    }

    const minutes = Number(duration);

    if (!Number.isInteger(minutes) || minutes <= 0) {
      showMessage(
        'Duration must be a positive whole number of minutes.',
        'error'
      );
      return;
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const parsedDate = new Date(`${date}T00:00:00`);

    if (
      !datePattern.test(date) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      showMessage('Please enter a valid date in YYYY-MM-DD format.', 'error');
      return;
    }

    if (subject.trim().length > 200) {
      showMessage('Subject cannot exceed 200 characters.', 'error');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          subject: subject.trim(),
          duration_minutes: minutes,
          study_date: date,
          notes: notes.trim(),
        }),
      });

      if (response.ok) {
        setSubject('');
        setDuration('');
        setDate(new Date().toISOString().slice(0, 10));
        setNotes('');

        setTimerRunning(false);
        setElapsedSeconds(0);

        showMessage('Your study session has been saved successfully!');
        await loadSessions();
      } else {
        const error = await response.json();
        showMessage(
          typeof error === 'object'
            ? Object.entries(error)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
                .join(' | ')
            : 'Could not save study session.',
          'error'
        );
      }
    } catch {
      showMessage('Could not connect to the server.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Delete session
  const deleteSession = async id => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok || response.status === 204) {
        showMessage('Study session deleted.');
        await loadSessions();
      } else {
        showMessage('Could not delete study session.', 'error');
      }
    } catch {
      showMessage('Connection error.', 'error');
    }
  };

  // Statistics
  const totalMinutes = sessions.reduce(
    (sum, item) => sum + Number(item.duration_minutes || 0),
    0
  );

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  const averageMinutes =
    sessions.length > 0
      ? Math.round(totalMinutes / sessions.length)
      : 0;

  const subjectCount = new Set(
    sessions.map(item => item.subject?.trim().toLowerCase()).filter(Boolean)
  ).size;

  const today = new Date().toISOString().slice(0, 10);

  const todayMinutes = sessions
    .filter(item => item.study_date === today)
    .reduce(
      (sum, item) => sum + Number(item.duration_minutes || 0),
      0
    );

  const formatDate = value => {
    if (!value) return '';

    const parts = value.split('-');

    if (parts.length !== 3) return value;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const FieldLabel = ({ children }) => (
    <Text style={styles.fieldLabel}>
      {children}
      <Text style={styles.required}> *</Text>
    </Text>
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Study Tracker</Text>
          <Text style={styles.subtitle}>
            Make every study session count.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>📚</Text>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summary}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL STUDY TIME</Text>
            <Text style={styles.total}>
              {totalHours}h {remainingMinutes}m
            </Text>
            <Text style={styles.summarySub}>
              Across {sessions.length} study sessions
            </Text>
          </View>

          <View style={styles.summaryIcon}>
            <Text style={styles.summaryIconText}>⏱</Text>
          </View>
        </View>
      </View>

      {/* Statistics */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📅</Text>
          <Text style={styles.statValue}>
            {todayMinutes >= 60
              ? `${Math.floor(todayMinutes / 60)}h ${todayMinutes % 60}m`
              : `${todayMinutes}m`}
          </Text>
          <Text style={styles.statLabel}>Today's study</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📖</Text>
          <Text style={styles.statValue}>{subjectCount}</Text>
          <Text style={styles.statLabel}>Subjects studied</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>⚡</Text>
          <Text style={styles.statValue}>
            {averageMinutes}m
          </Text>
          <Text style={styles.statLabel}>Average session</Text>
        </View>
      </View>

      {/* Timer */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.cardTitle}>Focus Timer</Text>
            <Text style={styles.cardSubtitle}>
              Track your current study session.
            </Text>
          </View>

          <View style={styles.timerIcon}>
            <Text style={styles.timerIconText}>⏱</Text>
          </View>
        </View>

        <View style={styles.timerDisplay}>
          <Text style={styles.timerText}>
            {formatTimer(elapsedSeconds)}
          </Text>

          <View style={styles.timerStatus}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: timerRunning
                    ? colors.success
                    : colors.muted,
                },
              ]}
            />
            <Text style={styles.timerStatusText}>
              {timerRunning ? 'Timer running' : 'Timer paused'}
            </Text>
          </View>
        </View>

        <View style={styles.timerButtons}>
          {timerRunning ? (
            <TouchableOpacity
              style={styles.pauseButton}
              onPress={pauseTimer}
            >
              <Text style={styles.pauseButtonText}>Ⅱ Pause</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.button}
              onPress={startTimer}
            >
              <Text style={styles.buttonText}>
                ▶ {elapsedSeconds > 0 ? 'Resume' : 'Start Timer'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.resetButton}
            onPress={resetTimer}
          >
            <Text style={styles.resetButtonText}>↻ Reset</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.useTimerButton}
          onPress={useTimerDuration}
        >
          <Text style={styles.useTimerText}>
            Use Timer Duration →
          </Text>
        </TouchableOpacity>
      </View>

      {/* Add session */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.cardTitle}>Record Study Session</Text>
            <Text style={styles.cardSubtitle}>
              Add the details of what you studied.
            </Text>
          </View>

          <View style={styles.formIcon}>
            <Text style={styles.formIconText}>✍️</Text>
          </View>
        </View>

        <FieldLabel>Subject</FieldLabel>
        <TextInput
          style={styles.input}
          placeholder="e.g. Java, Python, DSA"
          placeholderTextColor={colors.muted}
          value={subject}
          onChangeText={setSubject}
          maxLength={200}
        />

        <FieldLabel>Duration (minutes)</FieldLabel>
        <TextInput
          style={styles.input}
          placeholder="Enter study duration"
          placeholderTextColor={colors.muted}
          value={duration}
          onChangeText={setDuration}
          keyboardType="numeric"
        />

        <FieldLabel>Study Date</FieldLabel>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.muted}
          value={date}
          onChangeText={setDate}
        />

        <FieldLabel>Study Notes</FieldLabel>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Describe what you studied and what you learned..."
          placeholderTextColor={colors.muted}
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[
            styles.button,
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={addSession}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              + Save Study Session
            </Text>
          )}
        </TouchableOpacity>

        {!!message && (
          <View
            style={[
              styles.messageBox,
              {
                backgroundColor:
                  messageType === 'error'
                    ? darkMode
                      ? '#40232C'
                      : '#FCECEF'
                    : darkMode
                      ? '#20392F'
                      : '#E8F6EF',
              },
            ]}
          >
            <Text
              style={[
                styles.message,
                {
                  color:
                    messageType === 'error'
                      ? colors.danger
                      : colors.success,
                },
              ]}
            >
              {message}
            </Text>
          </View>
        )}
      </View>

      {/* Study History */}
      <View style={styles.historyHeader}>
        <View>
          <Text style={styles.sectionTitle}>Study History</Text>
          <Text style={styles.historySubtitle}>
            Your learning journey so far
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{sessions.length}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.emptyText}>Loading study sessions...</Text>
        </View>
      ) : sessions.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📚</Text>
          <Text style={styles.emptyTitle}>No study sessions yet</Text>
          <Text style={styles.emptySubtitle}>
            Your study history will appear here once you record your first session.
          </Text>
        </View>
      ) : (
        sessions.map(session => (
          <View key={session.id} style={styles.sessionCard}>
            <View style={styles.sessionIcon}>
              <Text style={styles.sessionIconText}>📘</Text>
            </View>

            <View style={styles.sessionInfo}>
              <Text style={styles.subjectText}>
                {session.subject}
              </Text>

              <Text style={styles.meta}>
                📅 {formatDate(session.study_date)}
              </Text>

              {!!session.notes && (
                <Text style={styles.notesText} numberOfLines={3}>
                  {session.notes}
                </Text>
              )}
            </View>

            <View style={styles.sessionRight}>
              <Text style={styles.durationText}>
                {session.duration_minutes}m
              </Text>

              <TouchableOpacity
                onPress={() => deleteSession(session.id)}
                style={styles.deleteButton}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const createStyles = c => StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: c.background,
  },

  content: {
    padding: 26,
    paddingBottom: 55,
    maxWidth: 1050,
    width: '100%',
    alignSelf: 'center',
  },

  backButton: {
    marginBottom: 22,
  },

  back: {
    color: c.accent,
    fontWeight: '700',
    fontSize: 14,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: c.text,
  },

  subtitle: {
    color: c.muted,
    marginTop: 7,
    fontSize: 14,
  },

  headerIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: c.accentLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerIconText: {
    fontSize: 25,
  },

  summary: {
    backgroundColor: c.summary,
    borderRadius: 20,
    padding: 25,
    marginBottom: 17,
  },

  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  summaryLabel: {
    color: '#E9DFFA',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },

  total: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
    marginVertical: 9,
  },

  summarySub: {
    color: '#E9DFFA',
    fontSize: 13,
  },

  summaryIcon: {
    width: 60,
    height: 60,
    borderRadius: 19,
    backgroundColor: '#FFFFFF22',
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryIconText: {
    fontSize: 28,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 23,
  },

  statCard: {
    flex: 1,
    backgroundColor: c.card,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    minWidth: 0,
  },

  statIcon: {
    fontSize: 20,
    marginBottom: 12,
  },

  statValue: {
    color: c.text,
    fontSize: 19,
    fontWeight: '800',
  },

  statLabel: {
    color: c.muted,
    fontSize: 11,
    marginTop: 5,
  },

  card: {
    backgroundColor: c.card,
    padding: 22,
    borderRadius: 19,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: c.border,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: c.text,
  },

  cardSubtitle: {
    color: c.muted,
    fontSize: 12,
    marginTop: 6,
  },

  timerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: c.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  timerIconText: {
    fontSize: 21,
  },

  timerDisplay: {
    backgroundColor: c.input,
    borderRadius: 17,
    padding: 25,
    alignItems: 'center',
    marginBottom: 18,
  },

  timerText: {
    fontSize: 43,
    fontWeight: '800',
    color: c.accent,
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },

  timerStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
  },

  timerStatusText: {
    fontSize: 12,
    color: c.muted,
  },

  timerButtons: {
    flexDirection: 'row',
    gap: 11,
  },

  button: {
    flex: 1,
    backgroundColor: c.accent,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },

  pauseButton: {
    flex: 1,
    backgroundColor: c.accentLight,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },

  pauseButtonText: {
    color: c.accent,
    fontWeight: '800',
  },

  resetButton: {
    padding: 15,
    borderRadius: 12,
    backgroundColor: c.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  resetButtonText: {
    color: c.text,
    fontWeight: '700',
  },

  useTimerButton: {
    alignItems: 'center',
    padding: 14,
    marginTop: 8,
  },

  useTimerText: {
    color: c.accent,
    fontWeight: '800',
    fontSize: 13,
  },

  formIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: c.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  formIconText: {
    fontSize: 20,
  },

  fieldLabel: {
    color: c.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 7,
  },

  required: {
    color: '#E56C78',
    fontWeight: '800',
  },

  input: {
    backgroundColor: c.input,
    padding: 14,
    borderRadius: 11,
    marginBottom: 12,
    color: c.text,
    borderWidth: 1,
    borderColor: c.border,
    fontSize: 13,
    outlineStyle: 'none',
  },

  multiline: {
    minHeight: 105,
    textAlignVertical: 'top',
  },

  saveButton: {
    marginTop: 8,
    minHeight: 49,
  },

  disabledButton: {
    opacity: 0.6,
  },

  messageBox: {
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
  },

  message: {
    fontSize: 12,
    fontWeight: '600',
  },

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  sectionTitle: {
    color: c.text,
    fontSize: 21,
    fontWeight: '800',
  },

  historySubtitle: {
    color: c.muted,
    fontSize: 12,
    marginTop: 5,
  },

  countBadge: {
    backgroundColor: c.accentLight,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
  },

  countText: {
    color: c.accent,
    fontWeight: '800',
  },

  empty: {
    backgroundColor: c.card,
    padding: 32,
    borderRadius: 17,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.border,
  },

  emptyIcon: {
    fontSize: 36,
    marginBottom: 13,
  },

  emptyTitle: {
    color: c.text,
    fontSize: 17,
    fontWeight: '800',
  },

  emptyText: {
    color: c.muted,
    marginTop: 12,
  },

  emptySubtitle: {
    color: c.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
  },

  sessionCard: {
    backgroundColor: c.card,
    padding: 17,
    borderRadius: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: c.border,
  },

  sessionIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: c.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sessionIconText: {
    fontSize: 20,
  },

  sessionInfo: {
    flex: 1,
    minWidth: 0,
  },

  subjectText: {
    color: c.text,
    fontSize: 15,
    fontWeight: '800',
  },

  meta: {
    color: c.muted,
    marginTop: 7,
    fontSize: 11,
  },

  notesText: {
    color: c.muted,
    marginTop: 8,
    fontSize: 12,
    lineHeight: 18,
  },

  sessionRight: {
    alignItems: 'flex-end',
    gap: 10,
  },

  durationText: {
    color: c.accent,
    fontSize: 15,
    fontWeight: '800',
  },

  deleteButton: {
    backgroundColor: darkMode => darkMode ? '#40232C' : '#FCECEF',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },

  deleteText: {
    color: '#E56C78',
    fontWeight: '700',
    fontSize: 11,
  },
});
