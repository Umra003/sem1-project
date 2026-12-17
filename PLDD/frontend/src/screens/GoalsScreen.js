
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/goals/';

export default function GoalsScreen({ accessToken, onBack }) {
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [progress, setProgress] = useState('0');
  const [message, setMessage] = useState('');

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
    const newProgress = Math.max(0, Math.min(100, goal.progress + amount));

    try {
      const response = await fetch(`${API}${goal.id}/`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          progress: newProgress,
          is_completed: newProgress === 100,
        }),
      });

      if (response.ok) loadGoals();
      else setMessage('Could not update progress.');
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
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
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
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Description"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TextInput
          style={styles.input}
          placeholder="Target date (YYYY-MM-DD)"
          value={targetDate}
          onChangeText={setTargetDate}
        />

        <TextInput
          style={styles.input}
          placeholder="Starting progress (0-100)"
          value={progress}
          onChangeText={setProgress}
          keyboardType="numeric"
        />

        <TouchableOpacity style={styles.button} onPress={addGoal}>
          <Text style={styles.buttonText}>+ Create Goal</Text>
        </TouchableOpacity>

        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>

      <Text style={styles.sectionTitle}>
        Your Goals ({goals.length})
      </Text>

      {goals.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.goalTitle}>No goals created yet</Text>
          <Text style={styles.subtitle}>
            Start by adding something you want to achieve.
          </Text>
        </View>
      ) : (
        goals.map(goal => (
          <View key={goal.id} style={styles.goalCard}>
            <Text style={styles.goalTitle}>{goal.title}</Text>

            {!!goal.description && (
              <Text style={styles.description}>{goal.description}</Text>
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
              <Text style={styles.meta}>Target: {goal.target_date}</Text>
            )}

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => updateProgress(goal, -10)}
              >
                <Text style={styles.smallButtonText}>-10%</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => updateProgress(goal, 10)}
              >
                <Text style={styles.smallButtonText}>+10%</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => deleteGoal(goal.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F5FC' },
  content: { padding: 22, paddingBottom: 50, maxWidth: 900, width: '100%', alignSelf: 'center' },
  back: { color: '#7654C8', fontWeight: '700', marginBottom: 22 },
  heading: { fontSize: 30, fontWeight: '800', color: '#29233B' },
  subtitle: { color: '#898397', marginTop: 6, marginBottom: 20 },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 18, marginBottom: 25 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#302944', marginBottom: 15 },
  input: { backgroundColor: '#F7F5FC', padding: 13, borderRadius: 10, marginBottom: 12, color: '#302944' },
  multiline: { minHeight: 75, textAlignVertical: 'top' },
  button: { backgroundColor: '#7654C8', padding: 14, borderRadius: 11, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
  message: { color: '#7654C8', marginTop: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#302944', marginBottom: 13 },
  empty: { backgroundColor: '#FFFFFF', padding: 25, borderRadius: 15, alignItems: 'center' },
  goalCard: { backgroundColor: '#FFFFFF', padding: 18, borderRadius: 15, marginBottom: 13 },
  goalTitle: { fontSize: 17, fontWeight: '700', color: '#302944' },
  description: { color: '#777184', marginTop: 7 },
  progressText: { color: '#7654C8', fontWeight: '700', marginTop: 17, marginBottom: 8 },
  progressBackground: { height: 10, borderRadius: 10, backgroundColor: '#E9E3F5', overflow: 'hidden' },
  progressFill: { height: 10, backgroundColor: '#8B6BD2', borderRadius: 10 },
  meta: { color: '#938BA0', marginTop: 10, fontSize: 12 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 17 },
  smallButton: { backgroundColor: '#F0EDF7', paddingVertical: 8, paddingHorizontal: 13, borderRadius: 9 },
  smallButtonText: { color: '#7654C8', fontWeight: '700' },
  deleteText: { color: '#D95365', fontWeight: '700' },
});
