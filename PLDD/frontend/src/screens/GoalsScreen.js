
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/goals/';

export default function GoalsScreen({ accessToken, onBack, darkMode = false }) {
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [progress, setProgress] = useState('0');
  const [message, setMessage] = useState('');

  const colors = darkMode ? {
    background: '#10111B',
    card: '#191B29',
    input: '#242638',
    text: '#F3F0FA',
    muted: '#A5A1B5',
    border: '#303247',
    accent: '#A58BFA',
    progressBg: '#303047',
    buttonLight: '#29263B',
  } : {
    background: '#F7F5FC',
    card: '#FFFFFF',
    input: '#F7F5FC',
    text: '#302944',
    muted: '#898397',
    border: '#E9E3F5',
    accent: '#7654C8',
    progressBg: '#E9E3F5',
    buttonLight: '#F0EDF7',
  };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadGoals = async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setGoals(Array.isArray(data) ? data : data.results || []);
      } else {
        setMessage('Unable to load goals.');
      }
    } catch {
      setMessage('Cannot connect to the server.');
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const addGoal = async () => {
    if (!title.trim()) {
      setMessage('Please enter a goal title.');
      return;
    }

    const value = Number(progress);

    if (!Number.isInteger(value) || value < 0 || value > 100) {
      setMessage('Progress must be a whole number from 0 to 100.');
      return;
    }

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          description,
          target_date: targetDate.trim() || null,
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
        loadGoals();
      } else {
        const error = await response.json();
        setMessage(JSON.stringify(error));
      }
    } catch {
      setMessage('Could not create goal.');
    }
  };

  const updateProgress = async (goal, amount) => {
    const newProgress = Math.max(
      0,
      Math.min(100, goal.progress + amount)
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
        loadGoals();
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
        setMessage('Goal deleted.');
        loadGoals();
      } else {
        setMessage('Could not delete goal.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>My Goals</Text>
      <Text style={styles.subtitle}>
        Turn your plans into progress.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Create a new goal</Text>

        <TextInput
          style={styles.input}
          placeholder="What do you want to achieve?"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Description"
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TextInput
          style={styles.input}
          placeholder="Target date (YYYY-MM-DD)"
          placeholderTextColor={colors.muted}
          value={targetDate}
          onChangeText={setTargetDate}
        />

        <TextInput
          style={styles.input}
          placeholder="Starting progress (0-100)"
          placeholderTextColor={colors.muted}
          value={progress}
          onChangeText={setProgress}
          keyboardType="numeric"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={addGoal}
        >
          <Text style={styles.buttonText}>+ Create Goal</Text>
        </TouchableOpacity>

        {!!message && (
          <Text style={styles.message}>{message}</Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>
        Your Goals ({goals.length})
      </Text>

      {goals.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.goalTitle}>
            No goals created yet
          </Text>
          <Text style={styles.subtitle}>
            Start by adding something you want to achieve.
          </Text>
        </View>
      ) : (
        goals.map(goal => (
          <View key={goal.id} style={styles.goalCard}>
            <Text style={styles.goalTitle}>
              {goal.title}
            </Text>

            {!!goal.description && (
              <Text style={styles.description}>
                {goal.description}
              </Text>
            )}

            <Text style={styles.progressText}>
              Progress: {goal.progress}%
            </Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${goal.progress}%` },
                ]}
              />
            </View>

            {!!goal.target_date && (
              <Text style={styles.meta}>
                Target: {goal.target_date}
              </Text>
            )}

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => updateProgress(goal, -10)}
              >
                <Text style={styles.smallButtonText}>
                  -10%
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => updateProgress(goal, 10)}
              >
                <Text style={styles.smallButtonText}>
                  +10%
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => deleteGoal(goal.id)}
              >
                <Text style={styles.deleteText}>
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const createStyles = colors => StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 22,
    paddingBottom: 50,
    maxWidth: 900,
    width: '100%',
    alignSelf: 'center',
  },
  back: {
    color: colors.accent,
    fontWeight: '700',
    marginBottom: 22,
  },
  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: colors.card,
    padding: 20,
    borderRadius: 18,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 15,
  },
  input: {
    backgroundColor: colors.input,
    padding: 13,
    borderRadius: 10,
    marginBottom: 12,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  multiline: {
    minHeight: 75,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: colors.accent,
    padding: 14,
    borderRadius: 11,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  message: {
    color: colors.accent,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 13,
  },
  empty: {
    backgroundColor: colors.card,
    padding: 25,
    borderRadius: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  goalCard: {
    backgroundColor: colors.card,
    padding: 18,
    borderRadius: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  goalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  description: {
    color: colors.muted,
    marginTop: 7,
  },
  progressText: {
    color: colors.accent,
    fontWeight: '700',
    marginTop: 17,
    marginBottom: 8,
  },
  progressBackground: {
    height: 10,
    borderRadius: 10,
    backgroundColor: colors.progressBg,
    overflow: 'hidden',
  },
  progressFill: {
    height: 10,
    backgroundColor: colors.accent,
    borderRadius: 10,
  },
  meta: {
    color: colors.muted,
    marginTop: 10,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 17,
    flexWrap: 'wrap',
  },
  smallButton: {
    backgroundColor: colors.buttonLight,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 9,
  },
  smallButtonText: {
    color: colors.accent,
    fontWeight: '700',
  },
  deleteText: {
    color: '#E66B79',
    fontWeight: '700',
  },
});
