
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/study-sessions/';

export default function StudyTrackerScreen({ accessToken, onBack }) {
  const [sessions, setSessions] = useState([]);
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadSessions = async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setSessions(Array.isArray(data) ? data : data.results || []);
      } else {
        setMessage('Unable to load study sessions.');
      }
    } catch {
      setMessage('Cannot connect to the server.');
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const addSession = async () => {
    const minutes = Number(duration);

    if (!subject.trim() || !duration.trim()) {
      setMessage('Please enter a subject and duration.');
      return;
    }

    if (!Number.isInteger(minutes) || minutes <= 0) {
      setMessage('Duration must be a positive whole number of minutes.');
      return;
    }

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          subject: subject.trim(),
          duration_minutes: minutes,
          study_date: date,
          notes,
        }),
      });

      if (response.ok) {
        setSubject('');
        setDuration('');
        setNotes('');
        setMessage('Study session saved!');
        loadSessions();
      } else {
        const error = await response.json();
        setMessage(JSON.stringify(error));
      }
    } catch {
      setMessage('Could not save study session.');
    }
  };

  const deleteSession = async id => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        setMessage('Session deleted.');
        loadSessions();
      } else {
        setMessage('Could not delete session.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  const totalMinutes = sessions.reduce(
    (sum, item) => sum + Number(item.duration_minutes || 0), 0
  );

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>Study Tracker</Text>
      <Text style={styles.subtitle}>
        Build consistency, one study session at a time.
      </Text>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Total study time</Text>
        <Text style={styles.total}>
          {hours}h {minutes}m
        </Text>
        <Text style={styles.summaryLabel}>
          Across {sessions.length} study sessions
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Record a study session</Text>

        <TextInput
          style={styles.input}
          placeholder="Subject (e.g. Java, Python, DSA)"
          value={subject}
          onChangeText={setSubject}
        />

        <TextInput
          style={styles.input}
          placeholder="Duration in minutes"
          value={duration}
          onChangeText={setDuration}
          keyboardType="numeric"
        />

        <TextInput
          style={styles.input}
          placeholder="Study date (YYYY-MM-DD)"
          value={date}
          onChangeText={setDate}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="What did you study? (optional)"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <TouchableOpacity style={styles.button} onPress={addSession}>
          <Text style={styles.buttonText}>+ Save Study Session</Text>
        </TouchableOpacity>

        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>

      <Text style={styles.sectionTitle}>
        Study History ({sessions.length})
      </Text>

      {sessions.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.cardTitle}>No study sessions yet</Text>
          <Text style={styles.subtitle}>
            Record your first session to start tracking your progress.
          </Text>
        </View>
      ) : (
        sessions.map(session => (
          <View key={session.id} style={styles.sessionCard}>
            <View style={styles.sessionInfo}>
              <Text style={styles.subject}>{session.subject}</Text>
              <Text style={styles.meta}>
                {session.study_date} • {session.duration_minutes} minutes
              </Text>
              {!!session.notes && (
                <Text style={styles.notes}>{session.notes}</Text>
              )}
            </View>

            <TouchableOpacity onPress={() => deleteSession(session.id)}>
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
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
  summary: { backgroundColor: '#7654C8', padding: 23, borderRadius: 17, marginBottom: 22 },
  summaryLabel: { color: '#EAE3FA', fontSize: 13 },
  total: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', marginVertical: 8 },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 18, marginBottom: 25 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#302944', marginBottom: 15 },
  input: { backgroundColor: '#F7F5FC', padding: 13, borderRadius: 10, marginBottom: 12, color: '#302944' },
  multiline: { minHeight: 75, textAlignVertical: 'top' },
  button: { backgroundColor: '#7654C8', padding: 14, borderRadius: 11, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
  message: { color: '#7654C8', marginTop: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#302944', marginBottom: 13 },
  empty: { backgroundColor: '#FFFFFF', padding: 25, borderRadius: 15, alignItems: 'center' },
  sessionCard: { backgroundColor: '#FFFFFF', padding: 17, borderRadius: 14, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  sessionInfo: { flex: 1 },
  subject: { color: '#302944', fontSize: 16, fontWeight: '700' },
  meta: { color: '#938BA0', marginTop: 7, fontSize: 12 },
  notes: { color: '#777184', marginTop: 8 },
  deleteText: { color: '#D95365', fontWeight: '700' },
});
