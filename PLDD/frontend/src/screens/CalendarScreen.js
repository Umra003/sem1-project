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
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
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
        soft: '#29263B',
        danger: '#FF7185',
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
      };

  const styles = createStyles(colors);

  const getValidAccessToken = async () => {
    let currentToken = await AsyncStorage.getItem(ACCESS_KEY);

    if (!currentToken) {
      currentToken = accessToken;
    }

    if (!currentToken) {
      throw new Error('Please log in again.');
    }

    return currentToken;
  };

  const refreshAccessToken = async () => {
    const refreshToken = await AsyncStorage.getItem(REFRESH_KEY);

    if (!refreshToken) {
      throw new Error('Session expired. Please log in again.');
    }

    const response = await fetch(REFRESH_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        refresh: refreshToken,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.access) {
      await AsyncStorage.multiRemove([
        ACCESS_KEY,
        REFRESH_KEY,
      ]);

      throw new Error(
        'Your session has expired. Please log in again.'
      );
    }

    await AsyncStorage.setItem(ACCESS_KEY, data.access);

    if (data.refresh) {
      await AsyncStorage.setItem(REFRESH_KEY, data.refresh);
    }

    return data.access;
  };

  const authenticatedRequest = async (url, options = {}) => {
    let token = await getValidAccessToken();

    const makeRequest = (access) =>
      fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          'Content-Type': 'application/json',
          Authorization: `Bearer ${access}`,
        },
      });

    let response = await makeRequest(token);

    if (response.status === 401) {
      token = await refreshAccessToken();
      response = await makeRequest(token);
    }

    return response;
  };

  const loadEvents = useCallback(async () => {
    setLoading(true);

    try {
      const response = await authenticatedRequest(API);

      if (!response.ok) {
        throw new Error(`Unable to load events (${response.status}).`);
      }

      const data = await response.json();

      setEvents(
        Array.isArray(data)
          ? data
          : Array.isArray(data.results)
            ? data.results
            : []
      );
    } catch (error) {
      console.log('Calendar loading error:', error);
      setMessage(error.message || 'Unable to load events.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const addEvent = async () => {
    if (!title.trim() || !date.trim()) {
      setMessage('Please enter an event title and date.');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const response = await authenticatedRequest(API, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description,
          event_date: date,
          event_time: time.trim() || null,
          location,
        }),
      });

      if (response.ok) {
        setTitle('');
        setDescription('');
        setTime('');
        setLocation('');
        setMessage('Event added successfully!');
        await loadEvents();
      } else {
        const error = await response.json();
        setMessage(
          typeof error === 'object'
            ? JSON.stringify(error)
            : 'Could not add event.'
        );
      }
    } catch (error) {
      setMessage(error.message || 'Could not add event.');
    } finally {
      setSaving(false);
    }
  };

  const deleteEvent = async (id) => {
    try {
      const response = await authenticatedRequest(
        `${API}${id}/`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        setMessage('Event deleted successfully.');
        await loadEvents();
      } else {
        setMessage('Could not delete event.');
      }
    } catch (error) {
      setMessage(error.message || 'Connection error.');
    }
  };

  const sortedEvents = [...events].sort((a, b) => {
    const first = `${a.event_date} ${a.event_time || ''}`;
    const second = `${b.event_date} ${b.event_time || ''}`;

    return first.localeCompare(second);
  });

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>My Calendar</Text>

      <Text style={styles.subtitle}>
        Organise your important dates and upcoming events.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Schedule an event
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Event title"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.input}
          placeholder="Event date (YYYY-MM-DD)"
          placeholderTextColor={colors.muted}
          value={date}
          onChangeText={setDate}
        />

        <TextInput
          style={styles.input}
          placeholder="Time (HH:MM, 24-hour format)"
          placeholderTextColor={colors.muted}
          value={time}
          onChangeText={setTime}
        />

        <TextInput
          style={styles.input}
          placeholder="Location (optional)"
          placeholderTextColor={colors.muted}
          value={location}
          onChangeText={setLocation}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Event description"
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TouchableOpacity
          style={[
            styles.button,
            saving && styles.disabledButton,
          ]}
          onPress={addEvent}
          disabled={saving}
        >
          <Text style={styles.buttonText}>
            {saving ? 'Adding Event...' : '+ Add Event'}
          </Text>
        </TouchableOpacity>

        {!!message && (
          <Text style={styles.message}>{message}</Text>
        )}
      </View>

      <Text style={styles.sectionTitle}>
        Your Events ({events.length})
      </Text>

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={styles.subtitle}>
            Loading your events...
          </Text>
        </View>
      ) : sortedEvents.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.cardTitle}>
            No events scheduled
          </Text>
          <Text style={styles.subtitle}>
            Add an event to start organising your calendar.
          </Text>
        </View>
      ) : (
        sortedEvents.map((event) => (
          <View key={event.id} style={styles.eventCard}>
            <View style={styles.eventDate}>
              <Text style={styles.dateText}>
                {event.event_date}
              </Text>

              {!!event.event_time && (
                <Text style={styles.timeText}>
                  {event.event_time}
                </Text>
              )}
            </View>

            <View style={styles.eventInfo}>
              <Text style={styles.eventTitle}>
                {event.title}
              </Text>

              {!!event.location && (
                <Text style={styles.meta}>
                  Location: {event.location}
                </Text>
              )}

              {!!event.description && (
                <Text style={styles.description}>
                  {event.description}
                </Text>
              )}

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteEvent(event.id)}
              >
                <Text style={styles.deleteText}>
                  Delete Event
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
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
      minHeight: 85,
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

    message: {
      color: colors.accent,
      marginTop: 12,
      lineHeight: 20,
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

    eventCard: {
      backgroundColor: colors.card,
      padding: 17,
      borderRadius: 15,
      marginBottom: 13,
      flexDirection: 'row',
      gap: 15,
      borderWidth: 1,
      borderColor: colors.border,
    },

    eventDate: {
      backgroundColor: colors.soft,
      borderRadius: 11,
      padding: 12,
      alignSelf: 'flex-start',
      minWidth: 90,
      alignItems: 'center',
    },

    dateText: {
      color: colors.accent,
      fontWeight: '800',
      fontSize: 12,
    },

    timeText: {
      color: colors.accent,
      marginTop: 6,
      fontSize: 12,
    },

    eventInfo: {
      flex: 1,
    },

    eventTitle: {
      color: colors.text,
      fontWeight: '800',
      fontSize: 16,
    },

    meta: {
      color: colors.muted,
      marginTop: 7,
      fontSize: 12,
    },

    description: {
      color: colors.muted,
      marginTop: 8,
    },

    deleteButton: {
      marginTop: 13,
      alignSelf: 'flex-start',
    },

    deleteText: {
      color: colors.danger,
      fontWeight: '700',
    },
  });