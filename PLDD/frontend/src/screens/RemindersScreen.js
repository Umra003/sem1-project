
import React, { useState, useEffect, useRef, useCallback } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';

const API_URL = 'http://127.0.0.1:8000/api/users/reminders/';

export default function RemindersScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderDate, setReminderDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [reminderTime, setReminderTime] = useState('09:00');
  const [priority, setPriority] = useState('Medium');

  const [message, setMessage] = useState('');

  const [notificationEnabled, setNotificationEnabled] = useState(
    Platform.OS === 'web' &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  );

  const notifiedIds = useRef(new Set());

  // THEME COLORS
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
        softText: '#C5B5FF',
        green: '#45C99A',
        red: '#FF7185',
        orange: '#F0B65E',
        dangerBg: '#39232D',
      }
    : {
        background: '#F7F6FC',
        card: '#FFFFFF',
        input: '#F8F7FC',
        text: '#29243D',
        muted: '#88849B',
        border: '#E9E6F2',
        accent: '#7864D8',
        soft: '#EEEAFE',
        softText: '#5141A0',
        green: '#2EAD83',
        red: '#E85D75',
        orange: '#E6A23C',
        dangerBg: '#FDECEF',
      };

  const styles = createStyles(colors);

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // LOAD REMINDERS
  const fetchReminders = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Could not load reminders.');
      }

      const data = await response.json();

      setReminders(
        Array.isArray(data)
          ? data
          : Array.isArray(data.results)
            ? data.results
            : []
      );
    } catch (error) {
      setMessage('Unable to load reminders. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  // CHECK OVERDUE REMINDERS
  const isOverdue = (reminder) => {
    if (reminder.is_completed) return false;

    const dateTime = `${reminder.reminder_date}T${reminder.reminder_time}`;

    return new Date(dateTime) < new Date();
  };

  // CHECK DUE NOTIFICATIONS
  const checkDueReminders = useCallback(() => {
    const now = new Date();

    reminders.forEach((reminder) => {
      if (reminder.is_completed) return;

      const reminderDateTime = new Date(
        `${reminder.reminder_date}T${reminder.reminder_time}`
      );

      const id = String(reminder.id);

      if (
        reminderDateTime <= now &&
        !notifiedIds.current.has(id)
      ) {
        notifiedIds.current.add(id);

        setMessage(`Reminder: ${reminder.title}`);

        if (
          Platform.OS === 'web' &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          new Notification('LifeSync Reminder', {
            body: reminder.title,
          });
        }
      }
    });
  }, [reminders]);

  useEffect(() => {
    checkDueReminders();

    const interval = setInterval(checkDueReminders, 30000);

    return () => clearInterval(interval);
  }, [checkDueReminders]);

  // ENABLE NOTIFICATIONS
  const enableNotifications = async () => {
    if (
      Platform.OS !== 'web' ||
      typeof Notification === 'undefined'
    ) {
      Alert.alert(
        'Not supported',
        'Browser notifications are not available in this environment.'
      );
      return;
    }

    try {
      const permission = await Notification.requestPermission();

      if (permission === 'granted') {
        setNotificationEnabled(true);
        setMessage('Browser notifications enabled!');
      } else {
        setMessage('Notification permission was not granted.');
      }
    } catch (error) {
      setMessage('Could not enable browser notifications.');
    }
  };

  // RESET FORM
  const resetForm = () => {
    setTitle('');
    setDescription('');
    setReminderDate(new Date().toISOString().split('T')[0]);
    setReminderTime('09:00');
    setPriority('Medium');
    setEditingId(null);
    setShowForm(false);
  };

  // SAVE OR UPDATE REMINDER
  const saveReminder = async () => {
    if (!title.trim()) {
      setMessage('Please enter a reminder title.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(reminderDate)) {
      setMessage('Enter the date in YYYY-MM-DD format.');
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(reminderTime)) {
      setMessage('Enter the time in HH:MM format.');
      return;
    }

    const dateParts = reminderDate.split('-').map(Number);
    const timeParts = reminderTime.split(':').map(Number);

    const validDate =
      dateParts[0] > 0 &&
      dateParts[1] >= 1 &&
      dateParts[1] <= 12 &&
      dateParts[2] >= 1 &&
      dateParts[2] <= 31 &&
      new Date(
        dateParts[0],
        dateParts[1] - 1,
        dateParts[2]
      ).getDate() === dateParts[2];

    const validTime =
      timeParts[0] >= 0 &&
      timeParts[0] <= 23 &&
      timeParts[1] >= 0 &&
      timeParts[1] <= 59;

    if (!validDate || !validTime) {
      setMessage('Please enter a valid date and time.');
      return;
    }

    setSaving(true);
    setMessage('');

    const payload = {
      title: title.trim(),
      description: description.trim(),
      reminder_date: reminderDate,
      reminder_time: reminderTime,
      priority,
    };

    try {
      const url = editingId
        ? `${API_URL}${editingId}/`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.log('Reminder error:', errorData);
        throw new Error('Could not save reminder.');
      }

      setMessage(
        editingId
          ? 'Reminder updated successfully!'
          : 'Reminder created successfully!'
      );

      resetForm();
      await fetchReminders();
    } catch (error) {
      setMessage(error.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  // EDIT REMINDER
  const editReminder = (reminder) => {
    setTitle(reminder.title || '');
    setDescription(reminder.description || '');
    setReminderDate(reminder.reminder_date);
    setReminderTime(
      (reminder.reminder_time || '09:00').slice(0, 5)
    );
    setPriority(reminder.priority || 'Medium');
    setEditingId(reminder.id);
    setShowForm(true);
    setMessage('');
  };

  // COMPLETE / UNCOMPLETE REMINDER
  const toggleComplete = async (reminder) => {
    try {
      const response = await fetch(
        `${API_URL}${reminder.id}/`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            is_completed: !reminder.is_completed,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Could not update reminder.');
      }

      setMessage(
        reminder.is_completed
          ? 'Reminder marked as pending.'
          : 'Reminder completed!'
      );

      await fetchReminders();
    } catch (error) {
      setMessage('Unable to update reminder.');
    }
  };

  // DELETE REMINDER
  const deleteReminder = (reminder) => {
    const confirmDelete = async () => {
      try {
        const response = await fetch(
          `${API_URL}${reminder.id}/`,
          {
            method: 'DELETE',
            headers,
          }
        );

        if (!response.ok) {
          throw new Error('Could not delete reminder.');
        }

        notifiedIds.current.delete(String(reminder.id));

        setMessage('Reminder deleted successfully!');
        await fetchReminders();
      } catch (error) {
        setMessage('Unable to delete reminder.');
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (
        window.confirm('Are you sure you want to delete this reminder?')
      ) {
        confirmDelete();
      }
    } else {
      Alert.alert(
        'Delete Reminder',
        'Are you sure you want to delete this reminder?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: confirmDelete,
          },
        ]
      );
    }
  };

  // FILTERS AND COUNTS
  const filteredReminders = reminders.filter((reminder) => {
    if (filter === 'Completed') return reminder.is_completed;

    if (filter === 'Upcoming') {
      return !reminder.is_completed && !isOverdue(reminder);
    }

    if (filter === 'Overdue') return isOverdue(reminder);

    return true;
  });

  const completedCount = reminders.filter(
    (item) => item.is_completed
  ).length;

  const overdueCount = reminders.filter(
    (item) => isOverdue(item)
  ).length;

  const upcomingCount = reminders.filter(
    (item) => !item.is_completed && !isOverdue(item)
  ).length;

  const priorityColor = (value) => {
    if (value === 'High') return colors.red;
    if (value === 'Low') return colors.green;
    return colors.orange;
  };

  const formatDate = (date) => {
    if (!date) return '';

    const parts = date.split('-');

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

  // REMINDER CARD
  const renderReminder = (reminder) => (
    <View style={styles.reminderCard} key={reminder.id}>
      <View style={styles.reminderTop}>
        <View style={styles.reminderTitleArea}>
          <TouchableOpacity
            style={[
              styles.checkCircle,
              reminder.is_completed && styles.checkedCircle,
            ]}
            onPress={() => toggleComplete(reminder)}
          >
            <Text style={styles.checkText}>
              {reminder.is_completed ? '✓' : ''}
            </Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.reminderTitle,
                reminder.is_completed && styles.completedTitle,
              ]}
            >
              {reminder.title}
            </Text>

            <Text style={styles.reminderDate}>
              {formatDate(reminder.reminder_date)} at{' '}
              {(reminder.reminder_time || '').slice(0, 5)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.priorityBadge,
            {
              backgroundColor: `${priorityColor(reminder.priority)}20`,
            },
          ]}
        >
          <Text
            style={[
              styles.priorityText,
              { color: priorityColor(reminder.priority) },
            ]}
          >
            {reminder.priority || 'Medium'}
          </Text>
        </View>
      </View>

      {reminder.description ? (
        <Text style={styles.description}>
          {reminder.description}
        </Text>
      ) : null}

      <View style={styles.reminderBottom}>
        <View>
          {reminder.is_completed ? (
            <Text style={styles.completedLabel}>✓ Completed</Text>
          ) : isOverdue(reminder) ? (
            <Text style={styles.overdueLabel}>● Overdue</Text>
          ) : (
            <Text style={styles.upcomingLabel}>● Upcoming</Text>
          )}
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => editReminder(reminder)}
          >
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteReminder(reminder)}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // MAIN SCREEN
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Reminders</Text>
          <Text style={styles.subtitle}>
            Stay on top of everything that matters.
          </Text>
        </View>

        {onBack && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={onBack}
          >
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.notificationCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.notificationTitle}>
            Stay notified 🔔
          </Text>

          <Text style={styles.notificationSubtitle}>
            Get browser alerts when your reminders become due.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.notificationButton}
          onPress={enableNotifications}
        >
          <Text style={styles.notificationButtonText}>
            {notificationEnabled ? 'Enabled ✓' : 'Enable'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* STATISTICS */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{reminders.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: colors.green }]}>
            {upcomingCount}
          </Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: colors.red }]}>
            {overdueCount}
          </Text>
          <Text style={styles.statLabel}>Overdue</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: colors.accent }]}>
            {completedCount}
          </Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* MESSAGE */}
      {message ? (
        <TouchableOpacity
          style={styles.messageBox}
          onPress={() => setMessage('')}
        >
          <Text style={styles.messageText}>{message}</Text>
          <Text style={styles.messageClose}>×</Text>
        </TouchableOpacity>
      ) : null}

      {/* SECTION HEADER */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Your Reminders</Text>
          <Text style={styles.sectionSubtitle}>
            Organise your day, one reminder at a time.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            if (showForm) {
              resetForm();
            } else {
              setShowForm(true);
              setEditingId(null);
            }
          }}
        >
          <Text style={styles.addButtonText}>
            {showForm ? 'Cancel' : '+ Add New'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {editingId ? 'Edit Reminder' : 'Create New Reminder'}
          </Text>

          <Text style={styles.inputLabel}>Reminder Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Complete assignment"
            placeholderTextColor={colors.muted}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Add some details..."
            placeholderTextColor={colors.muted}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={styles.inputLabel}>Date (YYYY-MM-DD) *</Text>
          <TextInput
            style={styles.input}
            placeholder="2026-12-20"
            placeholderTextColor={colors.muted}
            value={reminderDate}
            onChangeText={setReminderDate}
          />

          <Text style={styles.inputLabel}>Time (24-hour format) *</Text>
          <TextInput
            style={styles.input}
            placeholder="09:30"
            placeholderTextColor={colors.muted}
            value={reminderTime}
            onChangeText={setReminderTime}
          />

          <Text style={styles.inputLabel}>Priority</Text>

          <View style={styles.priorityOptions}>
            {['Low', 'Medium', 'High'].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.priorityOption,
                  priority === item && {
                    backgroundColor: priorityColor(item),
                    borderColor: priorityColor(item),
                  },
                ]}
                onPress={() => setPriority(item)}
              >
                <Text
                  style={[
                    styles.priorityOptionText,
                    priority === item && { color: '#FFFFFF' },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[
              styles.saveButton,
              saving && styles.disabledButton,
            ]}
            onPress={saveReminder}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                {editingId ? 'Update Reminder' : 'Save Reminder'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* FILTER BUTTONS */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
      >
        {['All', 'Upcoming', 'Overdue', 'Completed'].map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.filterButton,
              filter === item && styles.activeFilter,
            ]}
            onPress={() => setFilter(item)}
          >
            <Text
              style={[
                styles.filterText,
                filter === item && styles.activeFilterText,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* REMINDER LIST */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={colors.accent}
          style={{ marginTop: 40 }}
        />
      ) : filteredReminders.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>🔔</Text>

          <Text style={styles.emptyTitle}>Nothing here yet!</Text>

          <Text style={styles.emptySubtitle}>
            {filter === 'All'
              ? 'Create your first reminder to get started.'
              : `You have no ${filter.toLowerCase()} reminders.`}
          </Text>
        </View>
      ) : (
        filteredReminders
          .slice()
          .sort((a, b) => {
            const dateA = `${a.reminder_date}T${a.reminder_time}`;
            const dateB = `${b.reminder_date}T${b.reminder_time}`;
            return dateA.localeCompare(dateB);
          })
          .map(renderReminder)
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ALL STYLES
// Notice: createStyles receives colors only.
// It does NOT use darkMode directly.

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 28,
      paddingBottom: 50,
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 25,
      flexWrap: 'wrap',
      gap: 12,
    },

    heading: {
      fontSize: 30,
      fontWeight: '800',
      color: colors.text,
    },

    subtitle: {
      fontSize: 14,
      color: colors.muted,
      marginTop: 6,
    },

    backButton: {
      backgroundColor: colors.card,
      paddingHorizontal: 17,
      paddingVertical: 11,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },

    backText: {
      color: colors.accent,
      fontWeight: '700',
    },

    notificationCard: {
      backgroundColor: colors.soft,
      borderRadius: 16,
      padding: 20,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 22,
      gap: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },

    notificationTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.softText,
    },

    notificationSubtitle: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 5,
      lineHeight: 18,
    },

    notificationButton: {
      backgroundColor: colors.accent,
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 10,
    },

    notificationButtonText: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 12,
    },

    statsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 30,
    },

    statCard: {
      flex: 1,
      minWidth: 110,
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 17,
      borderWidth: 1,
      borderColor: colors.border,
    },

    statNumber: {
      fontSize: 27,
      fontWeight: '800',
      color: colors.text,
    },

    statLabel: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 5,
    },

    messageBox: {
      backgroundColor: colors.soft,
      borderRadius: 10,
      padding: 14,
      marginBottom: 20,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    messageText: {
      color: colors.softText,
      fontWeight: '600',
      flex: 1,
    },

    messageClose: {
      fontSize: 22,
      color: colors.accent,
      marginLeft: 10,
    },

    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
      gap: 10,
      flexWrap: 'wrap',
    },

    sectionTitle: {
      fontSize: 21,
      fontWeight: '800',
      color: colors.text,
    },

    sectionSubtitle: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 5,
    },

    addButton: {
      backgroundColor: colors.accent,
      paddingHorizontal: 17,
      paddingVertical: 12,
      borderRadius: 10,
    },

    addButtonText: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 13,
    },

    formCard: {
      backgroundColor: colors.card,
      padding: 22,
      borderRadius: 16,
      marginBottom: 25,
      borderWidth: 1,
      borderColor: colors.border,
    },

    formTitle: {
      fontSize: 19,
      fontWeight: '800',
      color: colors.text,
      marginBottom: 20,
    },

    inputLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 8,
      marginTop: 12,
    },

    input: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 13,
      fontSize: 14,
      color: colors.text,
    },

    descriptionInput: {
      minHeight: 85,
      textAlignVertical: 'top',
    },

    priorityOptions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 5,
      flexWrap: 'wrap',
    },

    priorityOption: {
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 22,
      paddingVertical: 10,
      borderRadius: 9,
    },

    priorityOptionText: {
      color: colors.muted,
      fontWeight: '700',
      fontSize: 13,
    },

    saveButton: {
      backgroundColor: colors.accent,
      padding: 15,
      borderRadius: 10,
      alignItems: 'center',
      marginTop: 24,
    },

    disabledButton: {
      opacity: 0.6,
    },

    saveButtonText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 14,
    },

    filterScroll: {
      marginBottom: 20,
      flexGrow: 0,
    },

    filterButton: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 19,
      paddingVertical: 10,
      borderRadius: 10,
      marginRight: 9,
    },

    activeFilter: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },

    filterText: {
      color: colors.muted,
      fontWeight: '600',
      fontSize: 13,
    },

    activeFilterText: {
      color: '#FFFFFF',
    },

    reminderCard: {
      backgroundColor: colors.card,
      padding: 20,
      borderRadius: 15,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },

    reminderTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
    },

    reminderTitleArea: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 12,
    },

    checkCircle: {
      width: 23,
      height: 23,
      borderWidth: 2,
      borderColor: colors.muted,
      borderRadius: 50,
      alignItems: 'center',
      justifyContent: 'center',
    },

    checkedCircle: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },

    checkText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 13,
    },

    reminderTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },

    completedTitle: {
      textDecorationLine: 'line-through',
      color: colors.muted,
    },

    reminderDate: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 5,
    },

    priorityBadge: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 20,
    },

    priorityText: {
      fontSize: 11,
      fontWeight: '800',
    },

    description: {
      color: colors.muted,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 15,
      marginLeft: 35,
    },

    reminderBottom: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 17,
      paddingTop: 13,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },

    completedLabel: {
      color: colors.accent,
      fontWeight: '700',
      fontSize: 12,
    },

    overdueLabel: {
      color: colors.red,
      fontWeight: '700',
      fontSize: 12,
    },

    upcomingLabel: {
      color: colors.green,
      fontWeight: '700',
      fontSize: 12,
    },

    actionButtons: {
      flexDirection: 'row',
      gap: 9,
    },

    editButton: {
      backgroundColor: colors.soft,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
    },

    editButtonText: {
      color: colors.accent,
      fontWeight: '700',
      fontSize: 12,
    },

    deleteButton: {
      backgroundColor: colors.dangerBg,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
    },

    deleteButtonText: {
      color: colors.red,
      fontWeight: '700',
      fontSize: 12,
    },

    emptyCard: {
      backgroundColor: colors.card,
      padding: 40,
      borderRadius: 16,
      alignItems: 'center',
      marginTop: 5,
      borderWidth: 1,
      borderColor: colors.border,
    },

    emptyIcon: {
      fontSize: 38,
      marginBottom: 13,
    },

    emptyTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.text,
    },

    emptySubtitle: {
      fontSize: 13,
      color: colors.muted,
      marginTop: 8,
      textAlign: 'center',
      lineHeight: 20,
    },
  });
