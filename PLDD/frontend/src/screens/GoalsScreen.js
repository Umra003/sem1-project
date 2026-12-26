import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/goals/';

export default function GoalsScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [progress, setProgress] = useState('0');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const colors = darkMode
    ? {
        background: '#10111B',
        card: '#191B29',
        input: '#242638',
        text: '#F3F0FA',
        muted: '#A5A1B5',
        border: '#303247',
        accent: '#A58BFA',
        accentLight: '#302747',
        progressBg: '#303047',
        success: '#55C99A',
        danger: '#F07886',
        white: '#FFFFFF',
      }
    : {
        background: '#F8F7FC',
        card: '#FFFFFF',
        input: '#FCFAFD',
        text: '#29233A',
        muted: '#817A8D',
        border: '#E9E3F0',
        accent: '#7046A5',
        accentLight: '#EEE7F7',
        progressBg: '#EEEAF3',
        success: '#269B72',
        danger: '#DF6475',
        white: '#FFFFFF',
      };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadGoals = useCallback(async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setGoals(Array.isArray(data) ? data : data.results || []);
        setMessage('');
      } else {
        setMessage('Unable to load your goals.');
      }
    } catch {
      setMessage('Cannot connect to the server.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const totalGoals = goals.length;

  const completedGoals = goals.filter(
    goal => goal.is_completed || Number(goal.progress) >= 100
  ).length;

  const activeGoals = totalGoals - completedGoals;

  const averageProgress = totalGoals
    ? Math.round(
        goals.reduce(
          (total, goal) => total + Number(goal.progress || 0),
          0
        ) / totalGoals
      )
    : 0;

  const addGoal = async () => {
    if (!title.trim()) {
      setMessage('Please enter a goal title.');
      return;
    }

    if (!description.trim()) {
      setMessage('Please enter a goal description.');
      return;
    }

    if (!targetDate.trim()) {
      setMessage('Please select a target date.');
      return;
    }

    if (progress.trim() === '') {
      setMessage('Please enter starting progress.');
      return;
    }

    const value = Number(progress);

    if (!Number.isInteger(value) || value < 0 || value > 100) {
      setMessage('Progress must be a whole number from 0 to 100.');
      return;
    }

    const date = targetDate.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setMessage('Please enter the date in YYYY-MM-DD format.');
      return;
    }

    const parsedDate = new Date(`${date}T00:00:00`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      setMessage('Please enter a valid target date.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          target_date: date,
          progress: value,
          is_completed: value === 100,
        }),
      });

      if (response.ok) {
        setTitle('');
        setDescription('');
        setTargetDate('');
        setProgress('0');
        setMessage('Goal created successfully!');
        await loadGoals();
      } else {
        const error = await response.json();

        setMessage(
          typeof error === 'object'
            ? Object.values(error).flat().join(' ')
            : 'Could not create goal.'
        );
      }
    } catch {
      setMessage('Could not create goal. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateProgress = async (goal, amount) => {
    const currentProgress = Number(goal.progress || 0);

    const newProgress = Math.max(
      0,
      Math.min(100, currentProgress + amount)
    );

    try {
      const response = await fetch(`${API}${goal.id}/`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          progress: newProgress,
          is_completed: newProgress === 100,
        }),
      });

      if (response.ok) {
        setMessage('');
        await loadGoals();
      } else {
        setMessage('Could not update progress.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  const deleteGoal = async id => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        setMessage('Goal deleted successfully.');
        await loadGoals();
      } else {
        setMessage('Could not delete goal.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  const getGoalStatus = goal => {
    if (goal.is_completed || Number(goal.progress) >= 100) {
      return 'Completed';
    }

    if (Number(goal.progress) > 0) {
      return 'In progress';
    }

    return 'Not started';
  };

  const getStatusColor = goal => {
    if (getGoalStatus(goal) === 'Completed') return colors.success;
    if (getGoalStatus(goal) === 'In progress') return colors.accent;
    return colors.muted;
  };

  const RequiredLabel = ({ children }) => (
    <Text style={styles.label}>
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
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.back}>←  Dashboard</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>My Goals</Text>
          <Text style={styles.subtitle}>
            Small steps today, big achievements tomorrow.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Text style={styles.headerEmoji}>🎯</Text>
        </View>
      </View>

      {/* Statistics */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🏆</Text>
          <Text style={styles.statValue}>{totalGoals}</Text>
          <Text style={styles.statLabel}>Total goals</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>⚡</Text>
          <Text style={styles.statValue}>{activeGoals}</Text>
          <Text style={styles.statLabel}>Active goals</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>✓</Text>
          <Text style={[styles.statValue, { color: colors.success }]}>
            {completedGoals}
          </Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Overall progress */}
      <View style={styles.overallCard}>
        <View style={styles.overallTop}>
          <View>
            <Text style={styles.cardTitle}>Overall progress</Text>
            <Text style={styles.mutedSmall}>
              Your progress across all goals
            </Text>
          </View>

          <Text style={styles.overallPercentage}>
            {averageProgress}%
          </Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              { width: `${averageProgress}%` },
            ]}
          />
        </View>

        <Text style={styles.overallFooter}>
          {completedGoals} of {totalGoals} goals completed
        </Text>
      </View>

      {/* Create goal */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Create a goal</Text>
        <Text style={styles.sectionCaption}>What's next for you?</Text>
      </View>

      <View style={styles.formCard}>
        <RequiredLabel>Goal title</RequiredLabel>

        <TextInput
          style={styles.input}
          placeholder="e.g. Complete Java fundamentals"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <RequiredLabel>Description</RequiredLabel>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Add a few details about your goal..."
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <RequiredLabel>Target date</RequiredLabel>

        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.muted}
          value={targetDate}
          onChangeText={setTargetDate}
        />

        <RequiredLabel>Starting progress (%)</RequiredLabel>

        <TextInput
          style={styles.input}
          placeholder="Enter progress (0-100)"
          placeholderTextColor={colors.muted}
          value={progress}
          onChangeText={setProgress}
          keyboardType="numeric"
        />

        <TouchableOpacity
          style={[
            styles.createButton,
            saving && styles.disabledButton,
          ]}
          onPress={addGoal}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.createButtonText}>
              +  Create Goal
            </Text>
          )}
        </TouchableOpacity>

        {!!message && (
          <Text style={styles.message}>{message}</Text>
        )}
      </View>

      {/* Goal list */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your goals</Text>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{totalGoals}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.emptyText}>Loading your goals...</Text>
        </View>
      ) : goals.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🌱</Text>

          <Text style={styles.emptyTitle}>
            Your journey starts here
          </Text>

          <Text style={styles.emptyText}>
            You haven't created any goals yet. Add your first goal above
            and start tracking your progress.
          </Text>
        </View>
      ) : (
        goals.map(goal => {
          const currentProgress = Math.max(
            0,
            Math.min(100, Number(goal.progress || 0))
          );

          return (
            <View key={goal.id} style={styles.goalCard}>
              <View style={styles.goalTop}>
                <View style={styles.goalTitleArea}>
                  <Text style={styles.goalTitle}>
                    {goal.title}
                  </Text>

                  {!!goal.description && (
                    <Text style={styles.description}>
                      {goal.description}
                    </Text>
                  )}
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        getStatusColor(goal) + '18',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      { color: getStatusColor(goal) },
                    ]}
                  >
                    {getGoalStatus(goal)}
                  </Text>
                </View>
              </View>

              <View style={styles.progressInfo}>
                <Text style={styles.progressLabel}>
                  Your progress
                </Text>

                <Text style={styles.progressPercentage}>
                  {currentProgress}%
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${currentProgress}%`,
                      backgroundColor: getStatusColor(goal),
                    },
                  ]}
                />
              </View>

              {!!goal.target_date && (
                <View style={styles.dateRow}>
                  <Text style={styles.dateIcon}>📅</Text>

                  <Text style={styles.dateText}>
                    Target date: {goal.target_date}
                  </Text>
                </View>
              )}

              <View style={styles.goalActions}>
                <TouchableOpacity
                  style={styles.adjustButton}
                  onPress={() => updateProgress(goal, -10)}
                  disabled={currentProgress <= 0}
                >
                  <Text
                    style={[
                      styles.adjustText,
                      currentProgress <= 0 && styles.disabledText,
                    ]}
                  >
                    − 10%
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.adjustButtonPrimary}
                  onPress={() => updateProgress(goal, 10)}
                  disabled={currentProgress >= 100}
                >
                  <Text
                    style={[
                      styles.adjustTextPrimary,
                      currentProgress >= 100 && styles.disabledText,
                    ]}
                  >
                    + 10%
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteGoal(goal.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const createStyles = c =>
  StyleSheet.create({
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
      alignSelf: 'flex-start',
      marginBottom: 25,
    },
    back: {
      color: c.accent,
      fontSize: 14,
      fontWeight: '700',
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 25,
    },
    heading: {
      fontSize: 30,
      fontWeight: '800',
      color: c.text,
    },
    subtitle: {
      fontSize: 14,
      color: c.muted,
      marginTop: 7,
    },
    headerIcon: {
      width: 55,
      height: 55,
      borderRadius: 17,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerEmoji: {
      fontSize: 27,
    },
    statsGrid: {
      flexDirection: 'row',
      gap: 13,
      marginBottom: 17,
    },
    statCard: {
      flex: 1,
      minWidth: 0,
      backgroundColor: c.card,
      borderRadius: 17,
      padding: 16,
      borderWidth: 1,
      borderColor: c.border,
    },
    statIcon: {
      fontSize: 19,
      marginBottom: 12,
    },
    statValue: {
      fontSize: 25,
      fontWeight: '800',
      color: c.text,
    },
    statLabel: {
      fontSize: 12,
      color: c.muted,
      marginTop: 5,
    },
    overallCard: {
      backgroundColor: c.card,
      borderRadius: 18,
      padding: 21,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 30,
    },
    overallTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 18,
    },
    cardTitle: {
      color: c.text,
      fontSize: 17,
      fontWeight: '800',
    },
    mutedSmall: {
      color: c.muted,
      fontSize: 12,
      marginTop: 5,
    },
    overallPercentage: {
      color: c.accent,
      fontSize: 26,
      fontWeight: '800',
    },
    progressBackground: {
      height: 9,
      backgroundColor: c.progressBg,
      borderRadius: 20,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: c.accent,
      borderRadius: 20,
    },
    overallFooter: {
      color: c.muted,
      fontSize: 12,
      marginTop: 12,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 15,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: c.text,
    },
    sectionCaption: {
      color: c.muted,
      fontSize: 12,
      marginLeft: 'auto',
    },
    formCard: {
      backgroundColor: c.card,
      borderRadius: 18,
      padding: 21,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 30,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      color: c.text,
      marginBottom: 8,
    },
    required: {
      color: c.danger,
      fontSize: 15,
      fontWeight: '800',
    },
    input: {
      backgroundColor: c.input,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderRadius: 13,
      color: c.text,
      fontSize: 14,
      marginBottom: 17,
      outlineStyle: 'none',
    },
    multiline: {
      minHeight: 85,
      textAlignVertical: 'top',
    },
    createButton: {
      backgroundColor: c.accent,
      padding: 15,
      borderRadius: 14,
      alignItems: 'center',
      marginTop: 3,
    },
    disabledButton: {
      opacity: 0.65,
    },
    createButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    message: {
      color: c.accent,
      fontSize: 13,
      marginTop: 13,
    },
    countBadge: {
      backgroundColor: c.accentLight,
      paddingHorizontal: 11,
      paddingVertical: 4,
      borderRadius: 20,
    },
    countText: {
      color: c.accent,
      fontWeight: '800',
      fontSize: 12,
    },
    goalCard: {
      backgroundColor: c.card,
      borderRadius: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 14,
    },
    goalTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 20,
    },
    goalTitleArea: {
      flex: 1,
    },
    goalTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: c.text,
    },
    description: {
      fontSize: 13,
      color: c.muted,
      lineHeight: 19,
      marginTop: 7,
    },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 20,
    },
    statusText: {
      fontSize: 11,
      fontWeight: '800',
    },
    progressInfo: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 9,
    },
    progressLabel: {
      color: c.muted,
      fontSize: 12,
      fontWeight: '600',
    },
    progressPercentage: {
      color: c.accent,
      fontSize: 15,
      fontWeight: '800',
    },
    dateRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 14,
      gap: 7,
    },
    dateIcon: {
      fontSize: 13,
    },
    dateText: {
      color: c.muted,
      fontSize: 12,
    },
    goalActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      marginTop: 19,
      flexWrap: 'wrap',
    },
    adjustButton: {
      backgroundColor: c.input,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: 9,
      paddingHorizontal: 14,
      borderRadius: 12,
    },
    adjustText: {
      color: c.text,
      fontSize: 12,
      fontWeight: '700',
    },
    adjustButtonPrimary: {
      backgroundColor: c.accentLight,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 12,
    },
    adjustTextPrimary: {
      color: c.accent,
      fontSize: 12,
      fontWeight: '800',
    },
    disabledText: {
      opacity: 0.35,
    },
    deleteButton: {
      marginLeft: 'auto',
      padding: 9,
    },
    deleteText: {
      color: c.danger,
      fontSize: 12,
      fontWeight: '700',
    },
    emptyCard: {
      backgroundColor: c.card,
      borderRadius: 20,
      padding: 30,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.border,
    },
    emptyEmoji: {
      fontSize: 35,
      marginBottom: 12,
    },
    emptyTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
      marginBottom: 8,
    },
    emptyText: {
      color: c.muted,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 10,
    },
  });