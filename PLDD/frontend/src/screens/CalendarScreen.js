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

import AsyncStorage from '@react-native-async-storage/async-storage';

const API = 'http://127.0.0.1:8000/api/users/events/';
const REFRESH_API = 'http://127.0.0.1:8000/api/token/refresh/';

const ACCESS_KEY = 'lifesync_access';
const REFRESH_KEY = 'lifesync_refresh';

export default function CalendarScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [events, setEvents] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const colors = darkMode
    ? {
        background: '#10111B',
        card: '#191B29',
        input: '#242638',
        text: '#F3F0FA',
        muted: '#A5A1B5',
        border: '#303247',
        accent: '#A58BFA',
        soft: '#29263B',
        danger: '#FF7185',
        dangerBg: '#39232D',
        success: '#66D9A5',
      }
    : {
        background: '#F7F5FC',
        card: '#FFFFFF',
        input: '#F7F5FC',
        text: '#302944',
        muted: '#898397',
        border: '#E9E3F5',
        accent: '#7654C8',
        soft: '#F0EDF7',
        danger: '#D95365',
        dangerBg: '#FDECEF',
        success: '#249B70',
      };

  const styles = createStyles(colors);

  // GET ACCESS TOKEN
  const getToken = async () => {
    const storedToken = await AsyncStorage.getItem(ACCESS_KEY);
    const token = storedToken || accessToken;

    if (!token) {
      throw new Error('Please log in again.');
    }

    return token;
  };

  // REFRESH ACCESS TOKEN
  const refreshToken = async () => {
    const refresh = await AsyncStorage.getItem(REFRESH_KEY);

    if (!refresh) {
      throw new Error('Session expired. Please log in again.');
    }

    const response = await fetch(REFRESH_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh }),
    });

    const data = await response.json();

    if (!response.ok || !data.access) {
      await AsyncStorage.multiRemove([ACCESS_KEY, REFRESH_KEY]);
      throw new Error('Session expired. Please log in again.');
    }

    await AsyncStorage.setItem(ACCESS_KEY, data.access);

    if (data.refresh) {
      await AsyncStorage.setItem(REFRESH_KEY, data.refresh);
    }

    return data.access;
  };

  // COMMON API REQUEST
  const apiRequest = async (url, options = {}) => {
    let token = await getToken();

    const sendRequest = (currentToken) =>
      fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
          Authorization: `Bearer ${currentToken}`,
        },
      });

    let response = await sendRequest(token);

    if (response.status === 401) {
      token = await refreshToken();
      response = await sendRequest(token);
    }

    return response;
  };

  // LOAD EVENTS
  const loadEvents = useCallback(async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await apiRequest(API);

      if (!response.ok) {
        throw new Error(
          `Unable to load events. Status: ${response.status}`
        );
      }

      const data = await response.json();

      if (Array.isArray(data)) {
        setEvents(data);
      } else if (Array.isArray(data.results)) {
        setEvents(data.results);
      } else {
        setEvents([]);
      }
    } catch (error) {
      console.log('Calendar error:', error);
      setMessage(error.message || 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // ADD EVENT
  const addEvent = async () => {
    if (!title.trim() || !date.trim()) {
      setMessage('Please enter an event title and date.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const response = await apiRequest(API, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          event_date: date.trim(),
          event_time: time.trim() || null,
          location: location.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setMessage(JSON.stringify(errorData));
        return;
      }

      setTitle('');
      setDescription('');
      setTime('');
      setLocation('');
      setDate(new Date().toISOString().slice(0, 10));

      setMessage('Event added successfully!');

      await loadEvents();
    } catch (error) {
      console.log('Add event error:', error);
      setMessage(error.message || 'Could not add event.');
    } finally {
      setSaving(false);
    }
  };

  // DELETE EVENT
  const deleteEvent = async (id) => {
    setDeletingId(id);
    setMessage('');

    try {
      const response = await apiRequest(`${API}${id}/`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        setMessage('Could not delete event.');
        return;
      }

      setEvents((previousEvents) =>
        previousEvents.filter((event) => event.id !== id)
      );

      setMessage('Event deleted successfully.');
    } catch (error) {
      console.log('Delete event error:', error);
      setMessage(error.message || 'Could not delete event.');
    } finally {
      setDeletingId(null);
    }
  };

  // SORT EVENTS
  const sortedEvents = [...events].sort((a, b) => {
    const first = `${a.event_date || ''} ${a.event_time || ''}`;
    const second = `${b.event_date || ''} ${b.event_time || ''}`;

    return first.localeCompare(second);
  });

  // FORMAT DATE
  const formatDate = (value) => {
    if (!value) return 'Date not available';

    const parsed = new Date(`${value}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
      return value;
    }

    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>My Calendar</Text>

      <Text style={styles.subtitle}>
        Organise your important dates and upcoming events.
      </Text>

      {/* ADD EVENT FORM */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>＋ Schedule an Event</Text>

        <Text style={styles.label}>Event title *</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter event title"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Event date *</Text>

        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.muted}
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.label}>Event time</Text>

        <TextInput
          style={styles.input}
          placeholder="HH:MM (e.g. 14:30)"
          placeholderTextColor={colors.muted}
          value={time}
          onChangeText={setTime}
        />

        <Text style={styles.label}>Location</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter location"
          placeholderTextColor={colors.muted}
          value={location}
          onChangeText={setLocation}
        />

        <Text style={styles.label}>Description</Text>

        <TextInput
          style={[styles.input, styles.descriptionInput]}
          placeholder="Add event details..."
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[
            styles.addButton,
            saving && styles.disabledButton,
          ]}
          onPress={addEvent}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.addButtonText}>
              ＋ Add Event
            </Text>
          )}
        </TouchableOpacity>

        {!!message && (
          <Text
            style={[
              styles.message,
              message.toLowerCase().includes('successfully')
                ? styles.successMessage
                : styles.errorMessage,
            ]}
          >
            {message}
          </Text>
        )}
      </View>

      {/* EVENTS LIST */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Upcoming Events</Text>
          <Text style={styles.sectionSubtitle}>
            Your scheduled activities
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{events.length}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading your events...</Text>
        </View>
      ) : sortedEvents.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📅</Text>
          <Text style={styles.emptyTitle}>No events yet</Text>
          <Text style={styles.emptyText}>
            Your scheduled events will appear here.
            Add your first event above!
          </Text>
        </View>
      ) : (
        sortedEvents.map((event) => (
          <View key={event.id} style={styles.eventCard}>
            <View style={styles.eventTop}>
              <View style={styles.eventIconBox}>
                <Text style={styles.eventIcon}>📅</Text>
              </View>

              <View style={styles.eventMain}>
                <Text style={styles.eventTitle}>
                  {event.title}
                </Text>

                <Text style={styles.eventDate}>
                  {formatDate(event.event_date)}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteEvent(event.id)}
                disabled={deletingId === event.id}
              >
                {deletingId === event.id ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.danger}
                  />
                ) : (
                  <Text style={styles.deleteText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>

            {!!event.event_time && (
              <View style={styles.detailRow}>
                <Text style={styles.detailIcon}>🕒</Text>
                <Text style={styles.detailText}>
                  {event.event_time}
                </Text>
              </View>
            )}

            {!!event.location && (
              <View style={styles.detailRow}>
                <Text style={styles.detailIcon}>📍</Text>
                <Text style={styles.detailText}>
                  {event.location}
                </Text>
              </View>
            )}

            {!!event.description && (
              <Text style={styles.eventDescription}>
                {event.description}
              </Text>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

// STYLES
const createStyles = (colors) =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 22,
      paddingBottom: 50,
      maxWidth: 1100,
      width: '100%',
      alignSelf: 'center',
    },

    backButton: {
      alignSelf: 'flex-start',
      marginBottom: 22,
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: colors.soft,
      borderRadius: 10,
    },

    back: {
      color: colors.accent,
      fontSize: 14,
      fontWeight: '700',
    },

    heading: {
      color: colors.text,
      fontSize: 30,
      fontWeight: '800',
      marginBottom: 7,
    },

    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginBottom: 25,
      lineHeight: 21,
    },

    card: {
      backgroundColor: colors.card,
      padding: 22,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 30,
    },

    cardTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: '800',
      marginBottom: 20,
    },

    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 8,
      marginTop: 13,
    },

    input: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 11,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: 14,
      color: colors.text,
      outlineStyle: 'none',
    },

    descriptionInput: {
      minHeight: 95,
      textAlignVertical: 'top',
    },

    addButton: {
      backgroundColor: colors.accent,
      paddingVertical: 15,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 22,
    },

    disabledButton: {
      opacity: 0.6,
    },

    addButtonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },

    message: {
      fontSize: 13,
      marginTop: 15,
      lineHeight: 20,
    },

    successMessage: {
      color: colors.success,
    },

    errorMessage: {
      color: colors.danger,
    },

    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 17,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 21,
      fontWeight: '800',
    },

    sectionSubtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 5,
    },

    countBadge: {
      backgroundColor: colors.soft,
      minWidth: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 10,
    },

    countText: {
      color: colors.accent,
      fontSize: 15,
      fontWeight: '800',
    },

    loadingContainer: {
      alignItems: 'center',
      padding: 35,
    },

    loadingText: {
      color: colors.muted,
      marginTop: 12,
      fontSize: 13,
    },

    emptyCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 35,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },

    emptyIcon: {
      fontSize: 38,
      marginBottom: 13,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '800',
      marginBottom: 8,
    },

    emptyText: {
      color: colors.muted,
      textAlign: 'center',
      fontSize: 13,
      lineHeight: 20,
    },

    eventCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },

    eventTop: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },

    eventIconBox: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: colors.soft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },

    eventIcon: {
      fontSize: 21,
    },

    eventMain: {
      flex: 1,
    },

    eventTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
      marginBottom: 5,
    },

    eventDate: {
      color: colors.accent,
      fontSize: 12,
      fontWeight: '700',
    },

    deleteButton: {
      backgroundColor: colors.dangerBg,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 9,
    },

    deleteText: {
      color: colors.danger,
      fontSize: 12,
      fontWeight: '700',
    },

    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
    },

    detailIcon: {
      fontSize: 14,
      marginRight: 9,
    },

    detailText: {
      color: colors.muted,
      fontSize: 13,
      flex: 1,
    },

    eventDescription: {
      color: colors.muted,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  });