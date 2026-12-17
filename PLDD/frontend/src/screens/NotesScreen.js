
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/notes/';

export default function NotesScreen({ accessToken, onBack }) {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadNotes = async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setNotes(Array.isArray(data) ? data : data.results || []);
      } else {
        setMessage('Unable to load notes.');
      }
    } catch {
      setMessage('Cannot connect to the server.');
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const saveNote = async () => {
    if (!title.trim() || !content.trim()) {
      setMessage('Please enter both a title and note content.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const url = editingId ? `${API}${editingId}/` : API;

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
        }),
      });

      if (response.ok) {
        setTitle('');
        setContent('');
        setEditingId(null);
        setMessage(editingId ? 'Note updated!' : 'Note saved!');
        loadNotes();
      } else {
        const error = await response.json();
        setMessage(JSON.stringify(error));
      }
    } catch {
      setMessage('Could not save note.');
    } finally {
      setLoading(false);
    }
  };

  const editNote = note => {
    setTitle(note.title);
    setContent(note.content);
    setEditingId(note.id);
    setMessage('Editing selected note.');
  };

  const cancelEdit = () => {
    setTitle('');
    setContent('');
    setEditingId(null);
    setMessage('');
  };

  const deleteNote = async id => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        if (editingId === id) cancelEdit();
        setMessage('Note deleted.');
        loadNotes();
      } else {
        setMessage('Could not delete note.');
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

      <Text style={styles.heading}>My Notes</Text>
      <Text style={styles.subtitle}>
        Keep your thoughts, ideas and important information in one place.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit your note' : 'Create a new note'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Note title"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Write your thoughts here..."
          value={content}
          onChangeText={setContent}
          multiline
        />

        <TouchableOpacity
          style={styles.button}
          onPress={saveNote}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading
              ? 'Saving...'
              : editingId
                ? 'Update Note'
                : '+ Save Note'}
          </Text>
        </TouchableOpacity>

        {editingId !== null && (
          <TouchableOpacity style={styles.cancelButton} onPress={cancelEdit}>
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </TouchableOpacity>
        )}

        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>

      <Text style={styles.sectionTitle}>
        Saved Notes ({notes.length})
      </Text>

      {notes.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.cardTitle}>No notes yet</Text>
          <Text style={styles.subtitle}>
            Your saved notes will appear here.
          </Text>
        </View>
      ) : (
        notes.map(note => (
          <View key={note.id} style={styles.noteCard}>
            <Text style={styles.noteTitle}>{note.title}</Text>
            <Text style={styles.noteContent}>{note.content}</Text>

            <View style={styles.actions}>
              <TouchableOpacity onPress={() => editNote(note)}>
                <Text style={styles.editText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => deleteNote(note.id)}>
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
  multiline: { minHeight: 160, textAlignVertical: 'top' },
  button: { backgroundColor: '#7654C8', padding: 14, borderRadius: 11, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
  cancelButton: { padding: 12, alignItems: 'center' },
  cancelText: { color: '#7654C8', fontWeight: '700' },
  message: { color: '#7654C8', marginTop: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#302944', marginBottom: 13 },
  empty: { backgroundColor: '#FFFFFF', padding: 25, borderRadius: 15, alignItems: 'center' },
  noteCard: { backgroundColor: '#FFFFFF', padding: 18, borderRadius: 15, marginBottom: 13 },
  noteTitle: { color: '#302944', fontSize: 17, fontWeight: '800' },
  noteContent: { color: '#777184', marginTop: 10, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: 20, marginTop: 17 },
  editText: { color: '#7654C8', fontWeight: '700' },
  deleteText: { color: '#D95365', fontWeight: '700' },
});
