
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

import AsyncStorage from '@react-native-async-storage/async-storage';

const API = 'http://127.0.0.1:8000/api/users/events/';
const REFRESH_API = 'http://127.0.0.1:8000/api/token/refresh/';

const ACCESS_KEY = 'lifesync_access';
const REFRESH_KEY = 'lifesync_refresh';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  if (!value) return '—';

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);

  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function CalendarScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [events, setEvents] = useState([]);

  const [monthDate, setMonthDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getLocalDate());
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');

  const [search, setSearch] = useState('');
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
        todayBg: '#302747',
        eventBg: '#302747',
        eventText: '#C9B8FF',
        danger: '#FF7185',
        dangerBg: '#39232D',
        success: '#66D9A5',
        headerBg: '#211D31',
      }
    : {
        background: '#F8F7FC',
        card: '#FFFFFF',
        input: '#FCFAFD',
        text: '#29233A',
        muted: '#817A8D',
        border: '#E9E3F0',
        accent: '#7046A5',
        soft: '#EEE7F7',
        todayBg: '#F7F1FC',
        eventBg: '#EEE7F7',
        eventText: '#7046A5',
        danger: '#DF6475',
        dangerBg: '#FDECEF',
        success: '#249B70',
        headerBg: '#F5F1FA',
      };

  const styles = createStyles(colors);

  const today = getLocalDate();

  // AUTHENTICATION

  const getToken = async () => {
    const storedToken = await AsyncStorage.getItem(ACCESS_KEY);
    const token = storedToken || accessToken;

    if (!token) {
      throw new Error('Please log in again.');
    }

    return token;
  };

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

    try {
      const response = await apiRequest(API);

      if (!response.ok) {
        throw new Error(`Unable to load events. Status: ${response.status}`);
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

  // MONTH NAVIGATION

  const changeMonth = (amount) => {
    setMonthDate((previous) =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + amount,
        1
      )
    );
  };

  const monthLabel = monthDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  // BUILD CALENDAR DAYS

  const calendarDays = useMemo(() => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = getLocalDate(new Date(year, month, day));
      cells.push({
        day,
        date: cellDate,
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    return cells;
  }, [monthDate]);

  const getEventsForDate = (dateValue) => {
    return events.filter(
      (event) => event.event_date === dateValue
    );
  };

  // UPCOMING EVENTS

  const upcomingEvents = useMemo(() => {
    return [...events]
      .filter((event) => event.event_date >= today)
      .filter((event) => {
        const searchText = [
          event.title,
          event.description,
          event.location,
        ]
          .join(' ')
          .toLowerCase();

        return searchText.includes(search.toLowerCase());
      })
      .sort((a, b) => {
        const first = `${a.event_date || ''} ${a.event_time || ''}`;
        const second = `${b.event_date || ''} ${b.event_time || ''}`;

        return first.localeCompare(second);
      });
  }, [events, search, today]);

  // ADD EVENT

  const addEvent = async () => {
    if (!title.trim() || !date.trim()) {
      setMessage('Please enter an event title and date.');
      return;
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ||
      Number.isNaN(new Date(`${date.trim()}T00:00:00`).getTime())
    ) {
      setMessage('Please enter a valid date in YYYY-MM-DD format.');
      return;
    }

    if (
      time.trim() &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())
    ) {
      setMessage('Please enter time in HH:MM format.');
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

      const savedDate = date.trim();

      setTitle('');
      setDescription('');
      setTime('');
      setLocation('');
      setDate(today);
      setSelectedDate(savedDate);
      setShowForm(false);

      const [year, month] = savedDate.split('-').map(Number);
      setMonthDate(new Date(year, month - 1, 1));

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

      setEvents((previous) =>
        previous.filter((event) => event.id !== id)
      );

      setMessage('Event deleted successfully.');
    } catch (error) {
      console.log('Delete event error:', error);
      setMessage(error.message || 'Could not delete event.');
    } finally {
      setDeletingId(null);
    }
  };

  // SELECT CALENDAR DATE

  const selectCalendarDate = (dayDate) => {
    setSelectedDate(dayDate);
    setDate(dayDate);
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* TOP NAVIGATION */}

      <View style={styles.topNavigation}>
        <View style={styles.breadcrumb}>
          <TouchableOpacity onPress={onBack}>
            <Text style={styles.breadcrumbMuted}>Workspace</Text>
          </TouchableOpacity>

          <Text style={styles.breadcrumbSlash}>/</Text>
          <Text style={styles.breadcrumbActive}>Calendar</Text>
        </View>

        <View style={styles.topRight}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search calendar..."
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>
      </View>

      {/* PAGE HEADER */}

      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.heading}>Calendar</Text>
          <Text style={styles.subtitle}>
            Plan your days and keep upcoming events in view.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            setShowForm(!showForm);
            setMessage('');
          }}
        >
          <Text style={styles.addButtonText}>
            {showForm ? '✕ Close' : '＋ Add Event'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ADD EVENT FORM */}

      {showForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Create a new event</Text>
          <Text style={styles.formSubtitle}>
            Enter the details of your scheduled activity.
          </Text>

          <Text style={styles.label}>Event title *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter event title"
            placeholderTextColor={colors.muted}
            value={title}
            onChangeText={setTitle}
          />

          <View style={styles.formRow}>
            <View style={styles.formColumn}>
              <Text style={styles.label}>Date *</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                value={date}
                onChangeText={setDate}
              />
            </View>

            <View style={styles.formColumn}>
              <Text style={styles.label}>Time</Text>
              <TextInput
                style={styles.input}
                placeholder="HH:MM"
                placeholderTextColor={colors.muted}
                value={time}
                onChangeText={setTime}
              />
            </View>
          </View>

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
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={addEvent}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Event</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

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

      {/* MONTHLY CALENDAR */}

      <View style={styles.calendarCard}>
        <View style={styles.calendarHeader}>
          <Text style={styles.monthTitle}>{monthLabel}</Text>

          <View style={styles.monthControls}>
            <TouchableOpacity
              style={styles.monthButton}
              onPress={() => changeMonth(-1)}
            >
              <Text style={styles.monthArrow}>‹</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.monthButton}
              onPress={() => changeMonth(1)}
            >
              <Text style={styles.monthArrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* WEEKDAY HEADINGS */}

        <View style={styles.weekHeader}>
          {WEEKDAYS.map((weekday) => (
            <View key={weekday} style={styles.weekdayCell}>
              <Text style={styles.weekdayText}>{weekday}</Text>
            </View>
          ))}
        </View>

        {/* CALENDAR GRID */}

        <View style={styles.calendarGrid}>
          {calendarDays.map((cell, index) => {
            if (!cell) {
              return (
                <View
                  key={`empty-${index}`}
                  style={styles.emptyDayCell}
                />
              );
            }

            const dayEvents = getEventsForDate(cell.date);
            const isToday = cell.date === today;
            const isSelected = cell.date === selectedDate;

            return (
              <TouchableOpacity
                key={cell.date}
                style={[
                  styles.dayCell,
                  isToday && styles.todayCell,
                  isSelected && styles.selectedCell,
                ]}
                onPress={() => selectCalendarDate(cell.date)}
                activeOpacity={0.75}
              >
                <View style={styles.dayNumberRow}>
                  <Text
                    style={[
                      styles.dayNumber,
                      isToday && styles.todayNumber,
                      isSelected && styles.selectedNumber,
                    ]}
                  >
                    {cell.day}
                  </Text>

                  {dayEvents.length > 0 && (
                    <View style={styles.eventDot} />
                  )}
                </View>

                <View style={styles.dayEvents}>
                  {dayEvents.slice(0, 2).map((event) => (
                    <View
                      key={event.id}
                      style={styles.eventChip}
                    >
                      <Text
                        style={styles.eventChipText}
                        numberOfLines={1}
                      >
                        {event.title}
                      </Text>
                    </View>
                  ))}

                  {dayEvents.length > 2 && (
                    <Text style={styles.moreEvents}>
                      +{dayEvents.length - 2} more
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.calendarFooter}>
          <TouchableOpacity
            onPress={() => {
              const now = new Date();
              setMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(today);
              setDate(today);
            }}
          >
            <Text style={styles.todayLink}>Go to today</Text>
          </TouchableOpacity>

          <Text style={styles.calendarHint}>
            Select a date to view its events.
          </Text>
        </View>
      </View>

      {/* SELECTED DATE EVENTS */}

      <View style={styles.selectedSection}>
        <View>
          <Text style={styles.sectionTitle}>Selected Date</Text>
          <Text style={styles.sectionSubtitle}>
            {formatDate(selectedDate)}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.smallAddButton}
          onPress={() => {
            setDate(selectedDate);
            setShowForm(true);
          }}
        >
          <Text style={styles.smallAddText}>＋ Add here</Text>
        </TouchableOpacity>
      </View>

      {getEventsForDate(selectedDate).length === 0 ? (
        <View style={styles.noSelectedEvents}>
          <Text style={styles.noSelectedText}>
            No events scheduled for this date.
          </Text>
        </View>
      ) : (
        getEventsForDate(selectedDate).map((event) => (
          <View key={event.id} style={styles.selectedEventCard}>
            <View style={styles.selectedEventMain}>
              <Text style={styles.selectedEventTitle}>{event.title}</Text>

              {!!event.event_time && (
                <Text style={styles.selectedEventDetail}>
                  ◷ {event.event_time}
                </Text>
              )}

              {!!event.location && (
                <Text style={styles.selectedEventDetail}>
                  ⌖ {event.location}
                </Text>
              )}

              {!!event.description && (
                <Text style={styles.selectedEventDescription}>
                  {event.description}
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => deleteEvent(event.id)}
              disabled={deletingId === event.id}
            >
              {deletingId === event.id ? (
                <ActivityIndicator size="small" color={colors.danger} />
              ) : (
                <Text style={styles.deleteText}>Delete</Text>
              )}
            </TouchableOpacity>
          </View>
        ))
      )}

      {/* UPCOMING EVENTS TABLE */}

      <View style={styles.upcomingCard}>
        <View style={styles.upcomingHeader}>
          <View>
            <Text style={styles.sectionTitle}>Upcoming Events</Text>
            <Text style={styles.sectionSubtitle}>
              Your next scheduled activities
            </Text>
          </View>

          <View style={styles.upcomingCount}>
            <Text style={styles.upcomingCountText}>
              {upcomingEvents.length}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.loadingText}>Loading events...</Text>
          </View>
        ) : upcomingEvents.length === 0 ? (
          <View style={styles.emptyUpcoming}>
            <Text style={styles.emptyUpcomingIcon}>📅</Text>
            <Text style={styles.emptyUpcomingTitle}>
              No upcoming events
            </Text>
            <Text style={styles.emptyUpcomingText}>
              Add an event to see it listed here.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.table}>
              {/* TABLE HEADER */}

              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeading, styles.eventColumn]}>
                  Event
                </Text>
                <Text style={[styles.tableHeading, styles.dateColumn]}>
                  Date
                </Text>
                <Text style={[styles.tableHeading, styles.timeColumn]}>
                  Start
                </Text>
                <Text style={[styles.tableHeading, styles.locationColumn]}>
                  Location
                </Text>
                <Text style={[styles.tableHeading, styles.actionColumn]}>
                  Actions
                </Text>
              </View>

              {/* TABLE ROWS */}

              {upcomingEvents.map((event) => (
                <View key={event.id} style={styles.tableRow}>
                  <View style={styles.eventColumn}>
                    <Text style={styles.tableEventTitle} numberOfLines={1}>
                      {event.title}
                    </Text>
                  </View>

                  <View style={styles.dateColumn}>
                    <Text style={styles.tableText}>
                      {formatDate(event.event_date)}
                    </Text>
                  </View>

                  <View style={styles.timeColumn}>
                    <Text style={styles.tableText}>
                      {event.event_time || '—'}
                    </Text>
                  </View>

                  <View style={styles.locationColumn}>
                    <Text style={styles.tableText} numberOfLines={1}>
                      {event.location || '—'}
                    </Text>
                  </View>

                  <View style={[styles.actionColumn, styles.actionButtons]}>
                    <TouchableOpacity
                      onPress={() => {
                        selectCalendarDate(event.event_date);
                        const [year, month] = event.event_date.split('-').map(Number);
                        setMonthDate(new Date(year, month - 1, 1));
                      }}
                      style={styles.viewAction}
                    >
                      <Text style={styles.viewActionText}>View</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => deleteEvent(event.id)}
                      disabled={deletingId === event.id}
                      style={styles.tableDelete}
                    >
                      {deletingId === event.id ? (
                        <ActivityIndicator size="small" color={colors.danger} />
                      ) : (
                        <Text style={styles.tableDeleteText}>Delete</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </View>

      <Text style={styles.footerText}>
        LifeSync  ·  Personal Digital Life Dashboard
      </Text>
    </ScrollView>
  );
}

const createStyles = (c) =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: c.background,
    },

    content: {
      paddingHorizontal: 24,
      paddingTop: 18,
      paddingBottom: 45,
      width: '100%',
      maxWidth: 1200,
      alignSelf: 'center',
    },

    topNavigation: {
      minHeight: 43,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 18,
      gap: 15,
    },

    breadcrumb: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },

    breadcrumbMuted: {
      color: c.muted,
      fontSize: 12,
    },

    breadcrumbSlash: {
      color: c.muted,
      fontSize: 13,
    },

    breadcrumbActive: {
      color: c.text,
      fontSize: 12,
      fontWeight: '700',
    },

    topRight: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    searchBox: {
      width: 210,
      height: 38,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 9,
      paddingHorizontal: 10,
      flexDirection: 'row',
      alignItems: 'center',
    },

    searchIcon: {
      fontSize: 20,
      color: c.muted,
      marginRight: 7,
    },

    searchInput: {
      flex: 1,
      color: c.text,
      fontSize: 11,
      outlineStyle: 'none',
    },

    pageHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 22,
      gap: 12,
    },

    heading: {
      color: c.text,
      fontSize: 29,
      fontWeight: '800',
    },

    subtitle: {
      color: c.muted,
      fontSize: 12,
      marginTop: 5,
    },

    addButton: {
      backgroundColor: c.accent,
      paddingHorizontal: 17,
      paddingVertical: 12,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },

    addButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },

    formCard: {
      backgroundColor: c.card,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: c.border,
      padding: 21,
      marginBottom: 22,
    },

    formTitle: {
      color: c.text,
      fontSize: 17,
      fontWeight: '800',
    },

    formSubtitle: {
      color: c.muted,
      fontSize: 12,
      marginTop: 5,
      marginBottom: 8,
    },

    label: {
      color: c.text,
      fontSize: 12,
      fontWeight: '700',
      marginTop: 13,
      marginBottom: 7,
    },

    input: {
      backgroundColor: c.input,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 11,
      color: c.text,
      fontSize: 12,
      outlineStyle: 'none',
    },

    formRow: {
      flexDirection: 'row',
      gap: 13,
    },

    formColumn: {
      flex: 1,
      minWidth: 0,
    },

    descriptionInput: {
      minHeight: 75,
      textAlignVertical: 'top',
    },

    saveButton: {
      backgroundColor: c.accent,
      paddingVertical: 13,
      borderRadius: 9,
      alignItems: 'center',
      marginTop: 19,
    },

    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    disabledButton: {
      opacity: 0.6,
    },

    message: {
      fontSize: 12,
      marginBottom: 15,
    },

    successMessage: {
      color: c.success,
    },

    errorMessage: {
      color: c.danger,
    },

    calendarCard: {
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      padding: 13,
      marginBottom: 22,
    },

    calendarHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 3,
      paddingVertical: 4,
      marginBottom: 14,
    },

    monthTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
    },

    monthControls: {
      flexDirection: 'row',
      gap: 7,
    },

    monthButton: {
      width: 32,
      height: 32,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
    },

    monthArrow: {
      color: c.text,
      fontSize: 23,
      lineHeight: 26,
    },

    weekHeader: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      paddingBottom: 9,
    },

    weekdayCell: {
      width: '14.2857%',
      alignItems: 'center',
      justifyContent: 'center',
    },

    weekdayText: {
      color: c.text,
      fontSize: 11,
      fontWeight: '800',
    },

    calendarGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },

    dayCell: {
      width: '14.2857%',
      minHeight: 83,
      borderWidth: 0.6,
      borderColor: c.border,
      padding: 5,
      backgroundColor: c.card,
    },

    emptyDayCell: {
      width: '14.2857%',
      minHeight: 83,
      borderWidth: 0.6,
      borderColor: c.border,
      backgroundColor: c.card,
    },

    todayCell: {
      backgroundColor: c.todayBg,
      borderColor: c.accent,
      borderWidth: 1.2,
    },

    selectedCell: {
      borderColor: c.accent,
      borderWidth: 1.5,
    },

    dayNumberRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 5,
    },

    dayNumber: {
      color: c.text,
      fontSize: 11,
    },

    todayNumber: {
      color: c.accent,
      fontWeight: '900',
    },

    selectedNumber: {
      color: c.accent,
      fontWeight: '900',
    },

    eventDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: c.accent,
    },

    dayEvents: {
      gap: 3,
    },

    eventChip: {
      backgroundColor: c.eventBg,
      borderRadius: 4,
      paddingHorizontal: 4,
      paddingVertical: 4,
    },

    eventChipText: {
      color: c.eventText,
      fontSize: 9,
      fontWeight: '600',
    },

    moreEvents: {
      color: c.muted,
      fontSize: 9,
      marginTop: 2,
    },

    calendarFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: 12,
      paddingHorizontal: 3,
    },

    todayLink: {
      color: c.accent,
      fontSize: 11,
      fontWeight: '800',
    },

    calendarHint: {
      color: c.muted,
      fontSize: 10,
    },

    selectedSection: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },

    sectionTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
    },

    sectionSubtitle: {
      color: c.muted,
      fontSize: 11,
      marginTop: 4,
    },

    smallAddButton: {
      backgroundColor: c.soft,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },

    smallAddText: {
      color: c.accent,
      fontSize: 11,
      fontWeight: '800',
    },

    noSelectedEvents: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 10,
      padding: 17,
      marginBottom: 22,
    },

    noSelectedText: {
      color: c.muted,
      fontSize: 12,
    },

    selectedEventCard: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 11,
      padding: 15,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },

    selectedEventMain: {
      flex: 1,
    },

    selectedEventTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 7,
    },

    selectedEventDetail: {
      color: c.muted,
      fontSize: 11,
      marginTop: 4,
    },

    selectedEventDescription: {
      color: c.muted,
      fontSize: 11,
      lineHeight: 18,
      marginTop: 8,
    },

    deleteButton: {
      backgroundColor: c.dangerBg,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 7,
    },

    deleteText: {
      color: c.danger,
      fontSize: 10,
      fontWeight: '800',
    },

    upcomingCard: {
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      padding: 13,
      marginTop: 5,
    },

    upcomingHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 15,
    },

    upcomingCount: {
      backgroundColor: c.soft,
      minWidth: 30,
      height: 30,
      borderRadius: 8,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 8,
    },

    upcomingCountText: {
      color: c.accent,
      fontSize: 12,
      fontWeight: '800',
    },

    table: {
      minWidth: 780,
      width: '100%',
    },

    tableHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.headerBg,
      minHeight: 37,
      borderRadius: 5,
      paddingHorizontal: 8,
    },

    tableHeading: {
      color: c.muted,
      fontSize: 10,
      fontWeight: '800',
    },

    eventColumn: {
      width: 190,
      paddingRight: 8,
    },

    dateColumn: {
      width: 135,
      paddingRight: 8,
    },

    timeColumn: {
      width: 95,
      paddingRight: 8,
    },

    locationColumn: {
      width: 155,
      paddingRight: 8,
    },

    actionColumn: {
      width: 150,
    },

    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      paddingHorizontal: 8,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },

    tableEventTitle: {
      color: c.text,
      fontSize: 11,
      fontWeight: '600',
    },

    tableText: {
      color: c.muted,
      fontSize: 10,
    },

    actionButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    viewAction: {
      backgroundColor: c.soft,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 6,
    },

    viewActionText: {
      color: c.accent,
      fontSize: 10,
      fontWeight: '800',
    },

    tableDelete: {
      backgroundColor: c.dangerBg,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 6,
    },

    tableDeleteText: {
      color: c.danger,
      fontSize: 10,
      fontWeight: '800',
    },

    loadingContainer: {
      padding: 35,
      alignItems: 'center',
    },

    loadingText: {
      color: c.muted,
      fontSize: 11,
      marginTop: 10,
    },

    emptyUpcoming: {
      alignItems: 'center',
      padding: 28,
    },

    emptyUpcomingIcon: {
      fontSize: 29,
      marginBottom: 9,
    },

    emptyUpcomingTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '800',
    },

    emptyUpcomingText: {
      color: c.muted,
      fontSize: 11,
      marginTop: 6,
    },

    footerText: {
      textAlign: 'center',
      color: c.muted,
      fontSize: 10,
      marginTop: 24,
    },
  });
