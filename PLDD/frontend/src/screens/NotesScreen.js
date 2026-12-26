
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/notes/';

export default function NotesScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [search, setSearch] = useState('');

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
        danger: '#DF6475',
        white: '#FFFFFF',
      };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadNotes = useCallback(async () => {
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
    } finally {
      setInitialLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const filteredNotes = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return notes;

    return notes.filter(note =>
      `${note.title || ''} ${note.content || ''}`
        .toLowerCase()
        .includes(query)
    );
  }, [notes, search]);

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
        setMessage(wasEditing ? 'Note updated successfully!' : 'Note saved successfully!');

        await loadNotes();
      } else {
        const error = await response.json();
        setMessage(
          typeof error === 'object'
            ? Object.values(error).flat().join(' ')
            : 'Could not save note.'
        );
      }
    } catch {
      setMessage('Could not save note. Please try again.');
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

        setMessage('Note deleted successfully.');
        await loadNotes();
      } else {
        setMessage('Could not delete note.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  const getPreview = text => {
    if (!text) return '';
    return text.length > 180
      ? `${text.substring(0, 180)}...`
      : text;
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.back}>←  Dashboard</Text>
      </TouchableOpacity>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.heading}>My Notes</Text>
          <Text style={styles.subtitle}>
            Your thoughts, ideas and memories — all in one place.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Text style={styles.headerEmoji}>📝</Text>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <Text style={styles.summaryEmoji}>📚</Text>
        </View>

        <View style={styles.summaryDetails}>
          <Text style={styles.summaryValue}>{notes.length}</Text>
          <Text style={styles.summaryLabel}>Saved notes</Text>
        </View>

        <View style={styles.summaryDivider} />

        <View style={styles.summaryDetails}>
          <Text style={styles.summaryValue}>
            {filteredNotes.length}
          </Text>
          <Text style={styles.summaryLabel}>Showing</Text>
        </View>
      </View>

      {/* Create / Edit form */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {editingId !== null ? 'Edit your note' : 'Create a note'}
        </Text>
        <Text style={styles.sectionCaption}>Capture an idea</Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.label}>Title *</Text>

        <TextInput
          style={styles.input}
          placeholder="Give your note a title..."
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Content *</Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Write your thoughts here..."
          placeholderTextColor={colors.muted}
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.disabledButton]}
          onPress={saveNote}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              {editingId !== null ? '✓  Update Note' : '+  Save Note'}
            </Text>
          )}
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

      {/* Notes list */}
      <View style={styles.notesHeader}>
        <View style={styles.notesHeadingRow}>
          <Text style={styles.sectionTitle}>Your collection</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{notes.length}</Text>
          </View>
        </View>

        <Text style={styles.sectionCaption}>
          All your saved thoughts
        </Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search your notes..."
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
        />

        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {initialLoading ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.emptyText}>Loading your notes...</Text>
        </View>
      ) : filteredNotes.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>
            {search ? '🔍' : '✍️'}
          </Text>

          <Text style={styles.emptyTitle}>
            {search ? 'No matching notes' : 'Your notebook is empty'}
          </Text>

          <Text style={styles.emptyText}>
            {search
              ? 'Try another search term.'
              : 'Create your first note above. Your saved notes will appear here.'}
          </Text>
        </View>
      ) : (
        <View style={styles.notesGrid}>
          {filteredNotes.map((note, index) => (
            <View key={note.id} style={styles.noteCard}>
              <View style={styles.noteTop}>
                <View style={styles.noteIcon}>
                  <Text style={styles.noteEmoji}>
                    {['📌', '💡', '📖', '✏️'][index % 4]}
                  </Text>
                </View>

                <Text style={styles.noteNumber}>
                  NOTE {String(index + 1).padStart(2, '0')}
                </Text>
              </View>

              <Text style={styles.noteTitle}>{note.title}</Text>

              <Text style={styles.noteContent}>
                {getPreview(note.content)}
              </Text>

              <View style={styles.noteDivider} />

              <View style={styles.noteActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => editNote(note)}
                >
                  <Text style={styles.editText}>✎  Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteNote(note.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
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
    headerText: {
      flex: 1,
    },
    heading: {
      color: c.text,
      fontSize: 30,
      fontWeight: '800',
    },
    subtitle: {
      color: c.muted,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 7,
    },
    headerIcon: {
      width: 55,
      height: 55,
      borderRadius: 17,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 12,
    },
    headerEmoji: {
      fontSize: 27,
    },
    summaryCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 17,
      padding: 19,
      marginBottom: 30,
    },
    summaryIcon: {
      width: 46,
      height: 46,
      borderRadius: 14,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    summaryEmoji: {
      fontSize: 22,
    },
    summaryDetails: {
      flex: 1,
    },
    summaryValue: {
      color: c.text,
      fontSize: 23,
      fontWeight: '800',
    },
    summaryLabel: {
      color: c.muted,
      fontSize: 12,
      marginTop: 3,
    },
    summaryDivider: {
      width: 1,
      height: 37,
      backgroundColor: c.border,
      marginHorizontal: 18,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    sectionTitle: {
      color: c.text,
      fontSize: 20,
      fontWeight: '800',
    },
    sectionCaption: {
      color: c.muted,
      fontSize: 12,
    },
    formCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 18,
      padding: 21,
      marginBottom: 30,
    },
    label: {
      color: c.text,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 8,
    },
    input: {
      backgroundColor: c.input,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 11,
      padding: 14,
      color: c.text,
      fontSize: 14,
      marginBottom: 17,
      outlineStyle: 'none',
    },
    multiline: {
      minHeight: 145,
      textAlignVertical: 'top',
    },
    saveButton: {
      backgroundColor: c.accent,
      borderRadius: 11,
      padding: 15,
      alignItems: 'center',
      marginTop: 2,
    },
    disabledButton: {
      opacity: 0.6,
    },
    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    cancelButton: {
      padding: 12,
      alignItems: 'center',
    },
    cancelText: {
      color: c.accent,
      fontSize: 13,
      fontWeight: '700',
    },
    message: {
      color: c.accent,
      fontSize: 13,
      marginTop: 12,
    },
    notesHeader: {
      marginBottom: 15,
    },
    notesHeadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 5,
    },
    countBadge: {
      backgroundColor: c.accentLight,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
    },
    countText: {
      color: c.accent,
      fontSize: 12,
      fontWeight: '800',
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      marginBottom: 18,
    },
    searchIcon: {
      color: c.muted,
      fontSize: 25,
      marginRight: 9,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 14,
      color: c.text,
      fontSize: 13,
      outlineStyle: 'none',
    },
    clearSearch: {
      color: c.muted,
      fontSize: 15,
      padding: 5,
    },
    notesGrid: {
      gap: 13,
    },
    noteCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 17,
      padding: 19,
    },
    noteTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    noteIcon: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    noteEmoji: {
      fontSize: 17,
    },
    noteNumber: {
      color: c.muted,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
    },
    noteTitle: {
      color: c.text,
      fontSize: 17,
      fontWeight: '800',
    },
    noteContent: {
      color: c.muted,
      fontSize: 13,
      lineHeight: 21,
      marginTop: 9,
    },
    noteDivider: {
      height: 1,
      backgroundColor: c.border,
      marginTop: 17,
      marginBottom: 13,
    },
    noteActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    editButton: {
      backgroundColor: c.accentLight,
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 9,
    },
    editText: {
      color: c.accent,
      fontSize: 12,
      fontWeight: '800',
    },
    deleteButton: {
      padding: 9,
    },
    deleteText: {
      color: c.danger,
      fontSize: 12,
      fontWeight: '700',
    },
    emptyCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 17,
      padding: 30,
      alignItems: 'center',
    },
    emptyEmoji: {
      fontSize: 35,
      marginBottom: 12,
    },
    emptyTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
    },
    emptyText: {
      color: c.muted,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 9,
    },
  });
