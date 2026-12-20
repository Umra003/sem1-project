
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/notes/';

export default function NotesScreen({ accessToken, onBack, darkMode = false }) {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const colors = darkMode ? {
    background: '#10111B',
    card: '#191B29',
    input: '#242638',
    text: '#F3F0FA',
    muted: '#A5A1B5',
    border: '#303247',
    accent: '#A58BFA',
    buttonLight: '#29263B',
  } : {
    background: '#F7F5FC',
    card: '#FFFFFF',
    input: '#F7F5FC',
    text: '#302944',
    muted: '#898397',
    border: '#E9E3F5',
    accent: '#7654C8',
    buttonLight: '#F0EDF7',
  };

  const styles = createStyles(colors);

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
        const wasEditing = editingId !== null;

        setTitle('');
        setContent('');
        setEditingId(null);
        setMessage(wasEditing ? 'Note updated!' : 'Note saved!');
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
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
    >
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
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Write your thoughts here..."
          placeholderTextColor={colors.muted}
          value={content}
          onChangeText={setContent}
          multiline
        />

        <TouchableOpacity
          style={[
            styles.button,
            loading && styles.disabledButton,
          ]}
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
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={cancelEdit}
          >
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </TouchableOpacity>
        )}

        {!!message && (
          <Text style={styles.message}>{message}</Text>
        )}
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
    minHeight: 160,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: colors.accent,
    padding: 14,
    borderRadius: 11,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cancelButton: {
    padding: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: colors.accent,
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
  noteCard: {
    backgroundColor: colors.card,
    padding: 18,
    borderRadius: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  noteContent: {
    color: colors.muted,
    marginTop: 10,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 17,
  },
  editText: {
    color: colors.accent,
    fontWeight: '700',
  },
  deleteText: {
    color: '#E66B79',
    fontWeight: '700',
  },
});
