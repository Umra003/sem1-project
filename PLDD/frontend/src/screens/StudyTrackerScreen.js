
import React, { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
const TIMER_STORAGE_KEY = 'lifesync_study_timer_v1';

const getLocalDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function StudyTrackerScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [sessions, setSessions] = useState([]);
  const [subject, setSubject] = useState('Java');
  const [notes, setNotes] = useState('');
  const [duration, setDuration] = useState('');
  const [date, setDate] = useState(getLocalDate());

  const [seconds, setSeconds] = useState(0);
  const [elapsedBeforeStart, setElapsedBeforeStart] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSubject, setTimerSubject] = useState('');
  const [timerReady, setTimerReady] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [showManualForm, setShowManualForm] = useState(false);

  // MIDNIGHT BLUE + TEAL THEME
  const colors = darkMode
    ? {
        background: '#111B27',
        card: '#1C2A38',
        input: '#162331',
        heading: '#F1F5F9',
        text: '#D6E0EA',
        muted: '#A8B7C7',
        border: '#344456',
        primary: '#2DD4BF',
        primaryLight: '#173E43',
        accent: '#2DD4BF',
        grid: '#344456',
        white: '#FFFFFF',
        danger: '#F19AB0',
        success: '#65D6A4',
        warning: '#F2B66D',
        buttonText: '#102A35',
      }
    : {
        background: '#F4F7FA',
        card: '#FFFFFF',
        input: '#F8FAFC',
        heading: '#172B3A',
        text: '#334155',
        muted: '#64748B',
        border: '#E2E8F0',
        primary: '#123B50',
        primaryLight: '#E5EEF2',
        accent: '#0D9488',
        grid: '#E7EDF2',
        white: '#FFFFFF',
        danger: '#C65C68',
        success: '#16845D',
        warning: '#C27A32',
        buttonText: '#FFFFFF',
      };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  // LOAD STUDY SESSIONS
  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        const result = Array.isArray(data)
          ? data
          : data.results || [];

        setSessions(result);
      } else {
        setMessage('Unable to load study sessions.');
      }
    } catch (error) {
      setMessage('Cannot connect to the server.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  // RESTORE TIMER AFTER NAVIGATION OR REFRESH
  useEffect(() => {
    let active = true;

    const restoreTimer = async () => {
      try {
        const saved = await AsyncStorage.getItem(TIMER_STORAGE_KEY);

        if (!saved || !active) {
          if (active) setTimerReady(true);
          return;
        }

        const timer = JSON.parse(saved);

        const savedElapsed = Math.max(
          0,
          Number(timer.elapsedSeconds) || 0
        );

        const savedStartedAt = timer.startedAt
          ? Number(timer.startedAt)
          : null;

        const isRunning = Boolean(
          timer.timerRunning && savedStartedAt
        );

        setElapsedBeforeStart(savedElapsed);
        setStartedAt(isRunning ? savedStartedAt : null);
        setTimerRunning(isRunning);
        setTimerSubject(timer.timerSubject || '');

        setSeconds(
          isRunning
            ? savedElapsed +
                Math.max(
                  0,
                  Math.floor(
                    (Date.now() - savedStartedAt) / 1000
                  )
                )
            : savedElapsed
        );

        if (typeof timer.notes === 'string') {
          setNotes(timer.notes);
        }
      } catch (error) {
        console.warn('Could not restore study timer:', error);
      } finally {
        if (active) setTimerReady(true);
      }
    };

    restoreTimer();

    return () => {
      active = false;
    };
  }, []);

  // TIMESTAMP-BASED TIMER
  useEffect(() => {
    if (!timerRunning || !startedAt) return;

    const updateDisplay = () => {
      setSeconds(
        elapsedBeforeStart +
          Math.max(
            0,
            Math.floor((Date.now() - startedAt) / 1000)
          )
      );
    };

    updateDisplay();

    const interval = setInterval(updateDisplay, 500);

    return () => clearInterval(interval);
  }, [timerRunning, startedAt, elapsedBeforeStart]);

  // SAVE TIMER STATE
  useEffect(() => {
    if (!timerReady) return;

    const timerState = {
      elapsedSeconds: elapsedBeforeStart,
      startedAt,
      timerRunning,
      timerSubject,
      notes,
    };

    AsyncStorage.setItem(
      TIMER_STORAGE_KEY,
      JSON.stringify(timerState)
    ).catch(error => {
      console.warn('Could not save study timer:', error);
    });
  }, [
    timerReady,
    elapsedBeforeStart,
    startedAt,
    timerRunning,
    timerSubject,
    notes,
  ]);

  // FORMAT TIMER
  const formatTimer = value => {
    const hrs = Math.floor(value / 3600);
    const mins = Math.floor((value % 3600) / 60);
    const secs = value % 60;

    return [
      String(hrs).padStart(2, '0'),
      String(mins).padStart(2, '0'),
      String(secs).padStart(2, '0'),
    ].join(':');
  };

  // START OR RESUME TIMER
  const startSession = () => {
    if (!timerReady || saving) return;

    if (!timerSubject && !subject.trim()) {
      setMessage('Please enter a subject first.');
      return;
    }

    if (!timerSubject) {
      setTimerSubject(subject.trim());
    }

    setStartedAt(Date.now());
    setTimerRunning(true);
    setMessage('');
  };

  // PAUSE TIMER
  const pauseSession = () => {
    if (!timerRunning || !startedAt) return;

    const totalSeconds =
      elapsedBeforeStart +
      Math.max(
        0,
        Math.floor((Date.now() - startedAt) / 1000)
      );

    setElapsedBeforeStart(totalSeconds);
    setSeconds(totalSeconds);
    setStartedAt(null);
    setTimerRunning(false);
  };

  // RESET TIMER
  const resetSession = async () => {
    if (saving) return;

    setTimerRunning(false);
    setStartedAt(null);
    setElapsedBeforeStart(0);
    setSeconds(0);
    setTimerSubject('');

    await AsyncStorage.removeItem(TIMER_STORAGE_KEY);

    setMessage('Timer reset.');
  };

  // SAVE TIMER SESSION
  const endSession = async () => {
    if ((!timerRunning && seconds <= 0) || saving) return;

    const totalSeconds =
      timerRunning && startedAt
        ? elapsedBeforeStart +
          Math.max(
            0,
            Math.floor((Date.now() - startedAt) / 1000)
          )
        : elapsedBeforeStart;

    const sessionSubject = timerSubject || subject.trim();

    if (!sessionSubject) {
      setMessage('Please enter a subject first.');
      return;
    }

    setTimerRunning(false);
    setStartedAt(null);
    setElapsedBeforeStart(totalSeconds);
    setSeconds(totalSeconds);
    setSaving(true);

    const minutes = Math.max(
      1,
      Math.round(totalSeconds / 60)
    );

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          subject: sessionSubject,
          duration_minutes: minutes,
          study_date: getLocalDate(),
          notes: notes.trim(),
        }),
      });

      if (response.ok) {
        setSeconds(0);
        setElapsedBeforeStart(0);
        setStartedAt(null);
        setTimerSubject('');
        setNotes('');

        await AsyncStorage.removeItem(TIMER_STORAGE_KEY);

        setMessage('Your study session has been saved!');

        await loadSessions();
      } else {
        const error = await response.json();

        setMessage(
          error.detail || 'Could not save the study session.'
        );
      }
    } catch {
      setMessage('Connection error while saving session.');
    } finally {
      setSaving(false);
    }
  };

  // MANUAL SESSION
  const addManualSession = async () => {
    const minutes = Number(duration);

    if (!subject.trim() || !duration.trim()) {
      setMessage('Please enter a subject and duration.');
      return;
    }

    if (!Number.isInteger(minutes) || minutes <= 0) {
      setMessage('Enter a valid duration in whole minutes.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setMessage('Enter the date in YYYY-MM-DD format.');
      return;
    }

    setSaving(true);
    setMessage('');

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
        setDuration('');
        setNotes('');
        setShowManualForm(false);

        setMessage('Study session saved successfully!');

        await loadSessions();
      } else {
        const error = await response.json();
        setMessage(JSON.stringify(error));
      }
    } catch {
      setMessage('Could not save study session.');
    } finally {
      setSaving(false);
    }
  };

  // DELETE SESSION
  const deleteSession = async id => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        setMessage('Study session deleted.');
        await loadSessions();
      } else {
        setMessage('Could not delete this session.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  // SUMMARY
  const totalMinutes = sessions.reduce(
    (sum, item) =>
      sum + Number(item.duration_minutes || 0),
    0
  );

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  const averageMinutes =
    sessions.length > 0
      ? Math.round(totalMinutes / sessions.length)
      : 0;

  // LAST SEVEN DAYS
  const weeklyData = [];

  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setDate(day.getDate() - i);

    const dayString = [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, '0'),
      String(day.getDate()).padStart(2, '0'),
    ].join('-');

    const dayMinutes = sessions
      .filter(item => item.study_date === dayString)
      .reduce(
        (sum, item) =>
          sum + Number(item.duration_minutes || 0),
        0
      );

    weeklyData.push({
      label: day.toLocaleDateString('en-IN', {
        weekday: 'short',
      }),
      minutes: dayMinutes,
      hours: dayMinutes / 60,
    });
  }

  const maxHours = Math.max(
    1,
    ...weeklyData.map(item => item.hours)
  );

  const weeklyTotal = weeklyData.reduce(
    (sum, item) => sum + item.minutes,
    0
  );

  // FORMAT DURATION
  const formatDuration = value => {
    const hrs = Math.floor(value / 60);
    const mins = value % 60;

    if (hrs === 0) return `${mins} min`;
    if (mins === 0) return `${hrs} hr`;

    return `${hrs}h ${mins}m`;
  };

  // FORMAT DATE
  const formatDate = value => {
    if (!value) return '—';

    const parsed = new Date(`${value}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return value;

    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const sortedSessions = [...sessions].sort((a, b) =>
    String(b.study_date || '').localeCompare(
      String(a.study_date || '')
    )
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* PAGE HEADER */}
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.eyebrow}>PERSONAL WORKSPACE</Text>
          <Text style={styles.heading}>Study Tracker</Text>
          <Text style={styles.subtitle}>
            Track focused time and build consistent study habits.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={loadSessions}
        >
          <Text style={styles.refreshText}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* TOP SUMMARY CARDS */}
      <View style={styles.topCards}>
        <View style={styles.focusCard}>
          <View style={styles.focusHeadingRow}>
            <View>
              <Text style={styles.cardTitle}>Focus session</Text>
              <Text style={styles.cardSubtitle}>
                Make time for what matters.
              </Text>
            </View>

            <View style={styles.liveBadge}>
              <View style={[
                styles.liveDot,
                timerRunning && styles.liveDotActive,
              ]} />
              <Text style={styles.liveBadgeText}>
                {timerRunning ? 'RUNNING' : 'FOCUS'}
              </Text>
            </View>
          </View>

          <Text style={styles.timer}>
            {formatTimer(seconds)}
          </Text>

          <TextInput
            style={styles.subjectInput}
            placeholder="Enter your study subject..."
            placeholderTextColor={colors.muted}
            value={subject}
            onChangeText={setSubject}
            editable={!timerRunning && !timerSubject}
          />

          <View style={styles.timerActions}>
            {!timerRunning ? (
              <TouchableOpacity
                style={styles.startButton}
                onPress={startSession}
                disabled={saving || !timerReady}
              >
                <Text style={styles.startButtonText}>
                  {seconds > 0 ? '▶ Resume' : '▶ Start Session'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.pauseButton}
                onPress={pauseSession}
                disabled={saving}
              >
                <Text style={styles.pauseButtonText}>
                  Ⅱ Pause
                </Text>
              </TouchableOpacity>
            )}

            {(seconds > 0 || timerSubject) && (
              <TouchableOpacity
                style={styles.endButton}
                onPress={endSession}
                disabled={saving}
              >
                <Text style={styles.primaryButtonText}>
                  ■ Save Session
                </Text>
              </TouchableOpacity>
            )}

            {(seconds > 0 || timerSubject) && (
              <TouchableOpacity
                style={styles.resetButton}
                onPress={resetSession}
                disabled={saving}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>

          {!!timerSubject && (
            <Text style={styles.runningText}>
              {timerRunning
                ? 'Currently studying: '
                : 'Paused: '}
              {timerSubject}
            </Text>
          )}

          {!timerReady && (
            <ActivityIndicator
              color={colors.accent}
              style={{ marginTop: 10 }}
            />
          )}

          {saving && (
            <ActivityIndicator
              color={colors.accent}
              style={{ marginTop: 10 }}
            />
          )}
        </View>

        <View style={styles.hoursCard}>
          <View style={styles.statIcon}>
            <Text style={styles.statIconText}>◷</Text>
          </View>

          <Text style={styles.statLabel}>Total study hours</Text>

          <Text style={styles.statValue}>
            {totalHours}h {remainingMinutes}m
          </Text>

          <Text style={styles.statFoot}>
            {sessions.length} logged sessions
          </Text>

          <View style={styles.statDivider} />

          <View style={styles.averageRow}>
            <View>
              <Text style={styles.averageLabel}>Average session</Text>
              <Text style={styles.averageValue}>
                {formatDuration(averageMinutes)}
              </Text>
            </View>

            <View style={styles.averageIcon}>
              <Text style={styles.averageIconText}>↗</Text>
            </View>
          </View>
        </View>
      </View>

      {/* MESSAGE */}
      {!!message && (
        <View style={styles.messageBox}>
          <Text style={styles.messageText}>{message}</Text>

          <TouchableOpacity onPress={() => setMessage('')}>
            <Text style={styles.dismissText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* WEEKLY CHART */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Study progress</Text>
            <Text style={styles.sectionSubtitle}>
              Hours logged by day · Last 7 days
            </Text>
          </View>

          <View style={styles.weekBadge}>
            <Text style={styles.weekBadgeText}>7 days</Text>
          </View>
        </View>

        <View style={styles.chart}>
          <View style={styles.chartYAxis}>
            {[4, 3, 2, 1, 0].map(value => (
              <Text style={styles.axisLabel} key={value}>
                {value}
              </Text>
            ))}
          </View>

          <View style={styles.chartMain}>
            <View style={styles.chartGrid}>
              {[0, 1, 2, 3, 4].map(value => (
                <View
                  key={value}
                  style={styles.gridLine}
                />
              ))}
            </View>

            <View style={styles.barsRow}>
              {weeklyData.map((item, index) => {
                const height = Math.max(
                  item.minutes > 0 ? 5 : 0,
                  (item.hours / Math.max(4, maxHours)) * 150
                );

                return (
                  <View
                    key={index}
                    style={styles.barColumn}
                  >
                    <Text style={styles.barValue}>
                      {item.minutes > 0
                        ? formatDuration(item.minutes)
                        : ''}
                    </Text>

                    <View style={styles.barArea}>
                      <View
                        style={[
                          styles.bar,
                          { height },
                        ]}
                      />
                    </View>

                    <Text style={styles.barLabel}>
                      {item.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.chartLegend}>
          <View style={styles.legendDot} />
          <Text style={styles.legendText}>Study hours</Text>

          <Text style={styles.weekTotal}>
            This week: {formatDuration(weeklyTotal)}
          </Text>
        </View>
      </View>

      {/* STUDY HISTORY */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Study history</Text>
            <Text style={styles.sectionSubtitle}>
              Your recently recorded study sessions
            </Text>
          </View>

          <TouchableOpacity
            style={styles.logButton}
            onPress={() => setShowManualForm(!showManualForm)}
          >
            <Text style={styles.logButtonText}>
              {showManualForm ? 'Close' : '+ Log Session'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* MANUAL LOG FORM */}
        {showManualForm && (
          <View style={styles.manualForm}>
            <Text style={styles.formTitle}>
              Record a study session
            </Text>

            <Text style={styles.fieldLabel}>Subject</Text>

            <TextInput
              style={styles.formInput}
              placeholder="e.g. Java, Python, DSA"
              placeholderTextColor={colors.muted}
              value={subject}
              onChangeText={setSubject}
            />

            <Text style={styles.fieldLabel}>
              Duration in minutes
            </Text>

            <TextInput
              style={styles.formInput}
              placeholder="e.g. 60"
              placeholderTextColor={colors.muted}
              value={duration}
              onChangeText={setDuration}
              keyboardType="numeric"
            />

            <Text style={styles.fieldLabel}>Study date</Text>

            <TextInput
              style={styles.formInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.muted}
              value={date}
              onChangeText={setDate}
            />

            <Text style={styles.fieldLabel}>
              Notes (optional)
            </Text>

            <TextInput
              style={[styles.formInput, styles.notesInput]}
              placeholder="What did you study?"
              placeholderTextColor={colors.muted}
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={addManualSession}
              disabled={saving}
            >
              <Text style={styles.startButtonText}>
                {saving ? 'Saving...' : 'Save Study Session'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.accent}
            style={{ padding: 35 }}
          />
        ) : sessions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>◷</Text>

            <Text style={styles.emptyTitle}>
              No study sessions yet
            </Text>

            <Text style={styles.emptyText}>
              Start your first focus session to see your study
              progress here.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.historyHeader}>
              <Text style={[styles.tableHeading, { flex: 1.4 }]}>
                SUBJECT
              </Text>

              <Text style={[styles.tableHeading, { flex: 1 }]}>
                DATE
              </Text>

              <Text style={[styles.tableHeading, { flex: 0.8 }]}>
                DURATION
              </Text>

              <Text style={[styles.tableHeading, { width: 65 }]}>
                ACTIONS
              </Text>
            </View>

            {sortedSessions.map(session => (
              <View
                key={session.id}
                style={styles.historyRow}
              >
                <View style={{ flex: 1.4 }}>
                  <Text style={styles.historySubject}>
                    {session.subject}
                  </Text>

                  {!!session.notes && (
                    <Text
                      style={styles.historyNotes}
                      numberOfLines={1}
                    >
                      {session.notes}
                    </Text>
                  )}
                </View>

                <Text style={[styles.historyText, { flex: 1 }]}>
                  {formatDate(session.study_date)}
                </Text>

                <Text style={[styles.durationText, { flex: 0.8 }]}>
                  {formatDuration(
                    Number(session.duration_minutes || 0)
                  )}
                </Text>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteSession(session.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </View>

      {/* BACK BUTTON */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
      >
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// STYLES
const createStyles = c => StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: c.background,
  },

  content: {
    width: '100%',
    maxWidth: 1150,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 55,
  },

  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 15,
    marginBottom: 25,
  },

  eyebrow: {
    color: c.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 7,
  },

  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: c.heading,
  },

  subtitle: {
    fontSize: 13,
    color: c.muted,
    marginTop: 6,
  },

  refreshButton: {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 9,
  },

  refreshText: {
    color: c.text,
    fontSize: 12,
    fontWeight: '600',
  },

  topCards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 15,
  },

  focusCard: {
    flex: 1.2,
    minWidth: 280,
    backgroundColor: c.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: c.border,
    padding: 20,
  },

  hoursCard: {
    flex: 1,
    minWidth: 250,
    backgroundColor: c.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: c.border,
    padding: 20,
  },

  focusHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },

  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: c.muted,
  },

  liveDotActive: {
    backgroundColor: c.accent,
  },

  liveBadgeText: {
    color: c.primary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  cardTitle: {
    color: c.heading,
    fontSize: 16,
    fontWeight: '800',
  },

  cardSubtitle: {
    color: c.muted,
    fontSize: 11,
    marginTop: 5,
  },

  timer: {
    fontSize: 38,
    fontWeight: '800',
    color: c.heading,
    marginTop: 22,
    marginBottom: 16,
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },

  subjectInput: {
    height: 44,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.input,
    borderRadius: 9,
    paddingHorizontal: 13,
    color: c.heading,
    fontSize: 12,
    outlineStyle: 'none',
  },

  timerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  startButton: {
    backgroundColor: c.primary,
    borderRadius: 9,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },

  startButtonText: {
    color: c.buttonText,
    fontSize: 12,
    fontWeight: '800',
  },

  endButton: {
    backgroundColor: c.danger,
    borderRadius: 9,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },

  pauseButton: {
    backgroundColor: c.warning,
    borderRadius: 9,
    paddingHorizontal: 17,
    paddingVertical: 12,
  },

  pauseButtonText: {
    color: '#172B3A',
    fontSize: 12,
    fontWeight: '800',
  },

  resetButton: {
    backgroundColor: c.input,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  resetButtonText: {
    color: c.text,
    fontSize: 12,
    fontWeight: '800',
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  runningText: {
    color: c.accent,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 12,
  },

  statIcon: {
    width: 39,
    height: 39,
    borderRadius: 11,
    backgroundColor: c.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  statIconText: {
    color: c.accent,
    fontSize: 22,
  },

  statLabel: {
    color: c.muted,
    fontSize: 12,
  },

  statValue: {
    color: c.heading,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 8,
  },

  statFoot: {
    color: c.muted,
    fontSize: 11,
    marginTop: 8,
  },

  statDivider: {
    height: 1,
    backgroundColor: c.border,
    marginTop: 17,
    marginBottom: 14,
  },

  averageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  averageLabel: {
    color: c.muted,
    fontSize: 11,
  },

  averageValue: {
    color: c.heading,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 5,
  },

  averageIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: c.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  averageIconText: {
    color: c.accent,
    fontSize: 19,
    fontWeight: '800',
  },

  messageBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: c.primaryLight,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    padding: 13,
    marginBottom: 15,
  },

  messageText: {
    color: c.heading,
    fontSize: 12,
    flex: 1,
  },

  dismissText: {
    color: c.muted,
    paddingHorizontal: 8,
  },

  sectionCard: {
    backgroundColor: c.card,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: c.border,
    padding: 20,
    marginTop: 14,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: c.heading,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: c.muted,
    marginTop: 5,
  },

  weekBadge: {
    backgroundColor: c.primaryLight,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  weekBadgeText: {
    color: c.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  chart: {
    height: 195,
    flexDirection: 'row',
  },

  chartYAxis: {
    width: 23,
    height: 170,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 1,
  },

  axisLabel: {
    color: c.muted,
    fontSize: 10,
  },

  chartMain: {
    flex: 1,
    height: 195,
    position: 'relative',
  },

  chartGrid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 170,
    justifyContent: 'space-between',
  },

  gridLine: {
    height: 1,
    backgroundColor: c.grid,
    width: '100%',
  },

  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    height: 195,
    zIndex: 1,
  },

  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },

  barValue: {
    color: c.muted,
    fontSize: 8,
    height: 17,
  },

  barArea: {
    height: 153,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },

  bar: {
    width: 15,
    maxHeight: 150,
    backgroundColor: c.accent,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  barLabel: {
    color: c.muted,
    fontSize: 10,
    marginTop: 7,
  },

  chartLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    gap: 7,
    flexWrap: 'wrap',
  },

  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: c.accent,
  },

  legendText: {
    color: c.muted,
    fontSize: 10,
  },

  weekTotal: {
    color: c.accent,
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 15,
  },

  logButton: {
    backgroundColor: c.primaryLight,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
  },

  logButtonText: {
    color: c.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  manualForm: {
    backgroundColor: c.input,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    marginBottom: 18,
  },

  formTitle: {
    fontSize: 15,
    color: c.heading,
    fontWeight: '800',
    marginBottom: 16,
  },

  fieldLabel: {
    color: c.text,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 7,
  },

  formInput: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    padding: 12,
    color: c.heading,
    fontSize: 12,
    marginBottom: 14,
    outlineStyle: 'none',
  },

  notesInput: {
    minHeight: 65,
    textAlignVertical: 'top',
  },

  saveButton: {
    backgroundColor: c.primary,
    padding: 14,
    alignItems: 'center',
    borderRadius: 8,
  },

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primaryLight,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 7,
    gap: 8,
  },

  tableHeading: {
    color: c.primary,
    fontSize: 9,
    fontWeight: '800',
  },

  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    gap: 8,
  },

  historySubject: {
    color: c.heading,
    fontSize: 11,
    fontWeight: '700',
  },

  historyNotes: {
    color: c.muted,
    fontSize: 9,
    marginTop: 4,
  },

  historyText: {
    color: c.text,
    fontSize: 10,
  },

  durationText: {
    color: c.heading,
    fontSize: 10,
    fontWeight: '700',
  },

  deleteButton: {
    width: 65,
    alignItems: 'center',
  },

  deleteText: {
    color: c.danger,
    fontSize: 10,
    fontWeight: '700',
  },

  emptyState: {
    padding: 35,
    alignItems: 'center',
  },

  emptyIcon: {
    fontSize: 35,
    color: c.accent,
    marginBottom: 12,
  },

  emptyTitle: {
    color: c.heading,
    fontSize: 15,
    fontWeight: '800',
  },

  emptyText: {
    color: c.muted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 7,
    maxWidth: 300,
  },

  backButton: {
    alignSelf: 'flex-start',
    marginTop: 23,
    paddingVertical: 10,
  },

  backText: {
    color: c.accent,
    fontSize: 12,
    fontWeight: '700',
  },
});
