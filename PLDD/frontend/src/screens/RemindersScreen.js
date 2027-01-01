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

const getLocalDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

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
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderDate, setReminderDate] = useState(getLocalDate());
  const [reminderTime, setReminderTime] = useState('09:00');
  const [priority, setPriority] = useState('Medium');
  const [message, setMessage] = useState('');

  const [notificationEnabled, setNotificationEnabled] = useState(
    Platform.OS === 'web' &&
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  );

  const notifiedIds = useRef(new Set());

  const colors = darkMode
    ? {
        background: '#111B27',
        card: '#1C2A38',
        input: '#162331',
        text: '#F1F5F9',
        muted: '#A8B7C7',
        border: '#344456',
        primary: '#2DD4BF',
        primaryLight: '#173E43',
        accent: '#2DD4BF',
        accentLight: '#173E43',
        green: '#65D6A4',
        greenLight: '#1D4038',
        red: '#F19AB0',
        redLight: '#452C38',
        orange: '#F2B66D',
        orangeLight: '#453725',
        blue: '#8DB8F0',
        blueLight: '#263C55',
        shadow: '#000000',
        buttonText: '#102A35',
      }
    : {
        background: '#F4F7FA',
        card: '#FFFFFF',
        input: '#F8FAFC',
        text: '#172B3A',
        muted: '#64748B',
        border: '#E2E8F0',
        primary: '#123B50',
        primaryLight: '#E5EEF2',
        accent: '#0D9488',
        accentLight: '#DDF4F0',
        green: '#16845D',
        greenLight: '#E2F3EA',
        red: '#C45B78',
        redLight: '#F9E9EE',
        orange: '#C27A32',
        orangeLight: '#FBF0E2',
        blue: '#4779B8',
        blueLight: '#E8F0FA',
        shadow: '#123B50',
        buttonText: '#FFFFFF',
      };

  const styles = createStyles(colors, darkMode);

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const fetchReminders = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(API_URL, {
        headers,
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

  const isOverdue = (reminder) => {
    if (reminder.is_completed) return false;

    const dateTime = `${reminder.reminder_date}T${reminder.reminder_time}`;

    return new Date(dateTime) < new Date();
  };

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

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setReminderDate(getLocalDate());
    setReminderTime('09:00');
    setPriority('Medium');
    setEditingId(null);
    setShowForm(false);
  };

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

  const toggleComplete = async (reminder) => {
    try {
      const response = await fetch(`${API_URL}${reminder.id}/`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          is_completed: !reminder.is_completed,
        }),
      });

      if (!response.ok) {
        throw new Error('Could not update reminder.');
      }

      if (!reminder.is_completed) {
        notifiedIds.current.add(String(reminder.id));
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

  const deleteReminder = (reminder) => {
    const confirmDelete = async () => {
      try {
        const response = await fetch(`${API_URL}${reminder.id}/`, {
          method: 'DELETE',
          headers,
        });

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
      if (window.confirm('Are you sure you want to delete this reminder?')) {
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

  const completedCount = reminders.filter(
    (item) => item.is_completed
  ).length;

  const overdueCount = reminders.filter(
    (item) => isOverdue(item)
  ).length;

  const upcomingCount = reminders.filter(
    (item) => !item.is_completed && !isOverdue(item)
  ).length;

  const filteredReminders = reminders
    .filter((reminder) => {
      if (filter === 'Completed') return reminder.is_completed;
      if (filter === 'Upcoming') {
        return !reminder.is_completed && !isOverdue(reminder);
      }
      if (filter === 'Overdue') return isOverdue(reminder);
      return true;
    })
    .filter((reminder) => {
      const query = search.trim().toLowerCase();

      if (!query) return true;

      return (
        (reminder.title || '').toLowerCase().includes(query) ||
        (reminder.description || '').toLowerCase().includes(query)
      );
    })
    .slice()
    .sort((a, b) => {
      const dateA = `${a.reminder_date}T${a.reminder_time}`;
      const dateB = `${b.reminder_date}T${b.reminder_time}`;
      return dateA.localeCompare(dateB);
    });

  const priorityColor = (value) => {
    if (value === 'High') return colors.red;
    if (value === 'Low') return colors.green;
    return colors.orange;
  };

  const formatDate = (value) => {
    if (!value) return '';

    const parts = value.split('-');

    if (parts.length !== 3) return value;

    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  };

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

          <View style={styles.reminderMain}>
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
              backgroundColor:
                reminder.priority === 'High'
                  ? colors.redLight
                  : reminder.priority === 'Low'
                    ? colors.greenLight
                    : colors.orangeLight,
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

      {!!reminder.description && (
        <Text style={styles.description}>
          {reminder.description}
        </Text>
      )}

      <View style={styles.reminderBottom}>
        <View style={styles.statusContainer}>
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.breadcrumb}>
        {onBack && (
          <TouchableOpacity onPress={onBack}>
            <Text style={styles.backText}>Workspace</Text>
          </TouchableOpacity>
        )}
        {onBack && <Text style={styles.breadcrumbDivider}>/</Text>}
        <Text style={styles.breadcrumbCurrent}>Reminders</Text>
      </View>

      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.heading}>Reminders</Text>
          <Text style={styles.subtitle}>
            Plan ahead and never miss what matters.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.headerAddButton}
          onPress={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setTitle('');
              setDescription('');
              setReminderDate(getLocalDate());
              setReminderTime('09:00');
              setPriority('Medium');
              setShowForm(true);
            }
          }}
        >
          <Text style={styles.headerAddText}>
            {showForm ? 'Cancel' : '+ Add Reminder'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.notificationCard}>
        <View style={styles.notificationIconBox}>
          <Text style={styles.notificationIcon}>🔔</Text>
        </View>

        <View style={styles.notificationContent}>
          <Text style={styles.notificationTitle}>
            Stay on track with notifications
          </Text>
          <Text style={styles.notificationSubtitle}>
            Get browser alerts when your reminders become due.
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.notificationButton,
            notificationEnabled && styles.notificationEnabled,
          ]}
          onPress={enableNotifications}
        >
          <Text
            style={[
              styles.notificationButtonText,
              notificationEnabled && styles.notificationEnabledText,
            ]}
          >
            {notificationEnabled ? 'Enabled ✓' : 'Enable'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statIconRow}>
            <View style={styles.statIconBox}>
              <Text style={styles.statIcon}>▤</Text>
            </View>
            <Text style={styles.statNumber}>{reminders.length}</Text>
          </View>
          <Text style={styles.statLabel}>Total reminders</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIconBox, styles.greenIconBox]}>
            <Text style={[styles.statIcon, { color: colors.green }]}>◷</Text>
          </View>
          <Text style={[styles.statNumber, { color: colors.green }]}>
            {upcomingCount}
          </Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIconBox, styles.redIconBox]}>
            <Text style={[styles.statIcon, { color: colors.red }]}>!</Text>
          </View>
          <Text style={[styles.statNumber, { color: colors.red }]}>
            {overdueCount}
          </Text>
          <Text style={styles.statLabel}>Overdue</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIconBox, styles.completedIconBox]}>
            <Text style={[styles.statIcon, { color: colors.accent }]}>✓</Text>
          </View>
          <Text style={[styles.statNumber, { color: colors.accent }]}>
            {completedCount}
          </Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {!!message && (
        <TouchableOpacity
          style={styles.messageBox}
          onPress={() => setMessage('')}
        >
          <Text style={styles.messageText}>{message}</Text>
          <Text style={styles.messageClose}>×</Text>
        </TouchableOpacity>
      )}

      {showForm && (
        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <View>
              <Text style={styles.formTitle}>
                {editingId ? 'Edit Reminder' : 'Create a Reminder'}
              </Text>
              <Text style={styles.formSubtitle}>
                Fill in the details below.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.formClose}
              onPress={resetForm}
            >
              <Text style={styles.formCloseText}>×</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>Reminder title *</Text>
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
            textAlignVertical="top"
          />

          <View style={styles.formTwoColumns}>
            <View style={styles.formColumn}>
              <Text style={styles.inputLabel}>Date *</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.muted}
                value={reminderDate}
                onChangeText={setReminderDate}
              />
            </View>

            <View style={styles.formColumn}>
              <Text style={styles.inputLabel}>Time *</Text>
              <TextInput
                style={styles.input}
                placeholder="09:30"
                placeholderTextColor={colors.muted}
                value={reminderTime}
                onChangeText={setReminderTime}
              />
            </View>
          </View>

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
              <ActivityIndicator color={colors.buttonText} />
            ) : (
              <Text style={styles.saveButtonText}>
                {editingId ? 'Update Reminder' : 'Save Reminder'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Your Reminders</Text>
          <Text style={styles.sectionSubtitle}>
            Keep all your important tasks in one place.
          </Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search reminders..."
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearSearch}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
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

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading reminders...</Text>
        </View>
      ) : filteredReminders.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconBox}>
            <Text style={styles.emptyIcon}>🔔</Text>
          </View>

          <Text style={styles.emptyTitle}>
            {search ? 'No matching reminders' : 'Nothing here yet!'}
          </Text>

          <Text style={styles.emptySubtitle}>
            {search
              ? 'Try another search term.'
              : filter === 'All'
                ? 'Create your first reminder to get started.'
                : `You have no ${filter.toLowerCase()} reminders.`}
          </Text>

          {!search && filter === 'All' && (
            <TouchableOpacity
              style={styles.emptyAddButton}
              onPress={() => setShowForm(true)}
            >
              <Text style={styles.emptyAddText}>+ Create Reminder</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        filteredReminders.map(renderReminder)
      )}

      <View style={{ height: 45 }} />
    </ScrollView>
  );
}

const createStyles = (colors, darkMode) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 26,
      paddingBottom: 50,
      maxWidth: 1200,
      width: '100%',
      alignSelf: 'center',
    },

    breadcrumb: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 18,
      gap: 9,
    },

    backText: {
      color: colors.muted,
      fontSize: 13,
      fontWeight: '600',
    },

    breadcrumbDivider: {
      color: colors.muted,
      fontSize: 13,
    },

    breadcrumbCurrent: {
      color: colors.accent,
      fontSize: 13,
      fontWeight: '700',
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 15,
      marginBottom: 25,
    },

    headerText: {
      flex: 1,
    },

    heading: {
      fontSize: 30,
      fontWeight: '800',
      color: colors.text,
      letterSpacing: -0.7,
    },

    subtitle: {
      fontSize: 14,
      color: colors.muted,
      marginTop: 6,
    },

    headerAddButton: {
      backgroundColor: colors.accent,
      paddingHorizontal: 19,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: 'center',
    },

    headerAddText: {
      color: colors.buttonText,
      fontSize: 13,
      fontWeight: '800',
    },

    notificationCard: {
      backgroundColor: colors.primaryLight,
      borderRadius: 19,
      padding: 19,
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 23,
      gap: 14,
      borderWidth: 1,
      borderColor: colors.border,
      flexWrap: 'wrap',
    },

    notificationIconBox: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    notificationIcon: {
      fontSize: 21,
    },

    notificationContent: {
      flex: 1,
      minWidth: 150,
    },

    notificationTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },

    notificationSubtitle: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 5,
      lineHeight: 18,
    },

    notificationButton: {
      backgroundColor: colors.accent,
      paddingHorizontal: 17,
      paddingVertical: 11,
      borderRadius: 11,
    },

    notificationButtonText: {
      color: colors.buttonText,
      fontWeight: '800',
      fontSize: 12,
    },

    notificationEnabled: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },

    notificationEnabledText: {
      color: colors.green,
    },

    statsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
      marginBottom: 30,
    },

    statCard: {
      flex: 1,
      minWidth: 145,
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: darkMode ? 0 : 0.045,
      shadowRadius: 10,
      elevation: darkMode ? 0 : 2,
    },

    statIconRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    statIconBox: {
      width: 37,
      height: 37,
      borderRadius: 12,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },

    greenIconBox: {
      backgroundColor: colors.greenLight,
    },

    redIconBox: {
      backgroundColor: colors.redLight,
    },

    completedIconBox: {
      backgroundColor: colors.accentLight,
    },

    statIcon: {
      fontSize: 17,
      color: colors.accent,
      fontWeight: '800',
    },

    statNumber: {
      fontSize: 27,
      fontWeight: '800',
      color: colors.text,
      marginTop: 12,
    },

    statLabel: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 9,
      fontWeight: '600',
    },

    messageBox: {
      backgroundColor: colors.primaryLight,
      borderRadius: 13,
      padding: 14,
      marginBottom: 22,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    messageText: {
      color: colors.accent,
      fontWeight: '600',
      flex: 1,
      fontSize: 13,
    },

    messageClose: {
      fontSize: 23,
      color: colors.accent,
      marginLeft: 10,
    },

    sectionHeader: {
      marginBottom: 16,
    },

    sectionTitle: {
      fontSize: 21,
      fontWeight: '800',
      color: colors.text,
    },

    sectionSubtitle: {
      fontSize: 13,
      color: colors.muted,
      marginTop: 5,
    },

    formCard: {
      backgroundColor: colors.card,
      padding: 23,
      borderRadius: 19,
      marginBottom: 27,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: darkMode ? 0 : 0.045,
      shadowRadius: 10,
      elevation: darkMode ? 0 : 2,
    },

    formHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15,
    },

    formTitle: {
      fontSize: 19,
      fontWeight: '800',
      color: colors.text,
    },

    formSubtitle: {
      fontSize: 12,
      color: colors.muted,
      marginTop: 5,
    },

    formClose: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },

    formCloseText: {
      color: colors.accent,
      fontSize: 23,
      lineHeight: 26,
    },

    inputLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 8,
      marginTop: 13,
    },

    input: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: 14,
      color: colors.text,
      outlineStyle: 'none',
    },

    descriptionInput: {
      minHeight: 85,
      textAlignVertical: 'top',
    },

    formTwoColumns: {
      flexDirection: 'row',
      gap: 13,
      flexWrap: 'wrap',
    },

    formColumn: {
      flex: 1,
      minWidth: 180,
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
      paddingHorizontal: 23,
      paddingVertical: 10,
      borderRadius: 11,
      backgroundColor: colors.input,
    },

    priorityOptionText: {
      color: colors.muted,
      fontWeight: '700',
      fontSize: 13,
    },

    saveButton: {
      backgroundColor: colors.accent,
      padding: 15,
      borderRadius: 12,
      alignItems: 'center',
      marginTop: 24,
    },

    disabledButton: {
      opacity: 0.6,
    },

    saveButtonText: {
      color: colors.buttonText,
      fontWeight: '800',
      fontSize: 14,
    },

    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 13,
      paddingHorizontal: 14,
      marginBottom: 16,
      height: 48,
    },

    searchIcon: {
      color: colors.muted,
      fontSize: 24,
      marginRight: 10,
    },

    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
      outlineStyle: 'none',
    },

    clearSearch: {
      fontSize: 22,
      color: colors.muted,
      paddingHorizontal: 5,
    },

    filterScroll: {
      marginBottom: 19,
      flexGrow: 0,
    },

    filterContent: {
      gap: 9,
    },

    filterButton: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 19,
      paddingVertical: 10,
      borderRadius: 11,
    },

    activeFilter: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },

    filterText: {
      color: colors.muted,
      fontWeight: '700',
      fontSize: 12,
    },

    activeFilterText: {
      color: colors.buttonText,
    },

    reminderCard: {
      backgroundColor: colors.card,
      padding: 20,
      borderRadius: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: darkMode ? 0 : 0.04,
      shadowRadius: 9,
      elevation: darkMode ? 0 : 2,
    },

    reminderTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },

    reminderTitleArea: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 12,
    },

    reminderMain: {
      flex: 1,
    },

    checkCircle: {
      width: 24,
      height: 24,
      borderWidth: 2,
      borderColor: colors.muted,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },

    checkedCircle: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },

    checkText: {
      color: colors.buttonText,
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
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 9,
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
      marginLeft: 36,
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

    statusContainer: {
      minWidth: 90,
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
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: 9,
    },

    editButtonText: {
      color: colors.accent,
      fontWeight: '700',
      fontSize: 12,
    },

    deleteButton: {
      backgroundColor: colors.redLight,
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: 9,
    },

    deleteButtonText: {
      color: colors.red,
      fontWeight: '700',
      fontSize: 12,
    },

    loadingContainer: {
      alignItems: 'center',
      padding: 40,
    },

    loadingText: {
      color: colors.muted,
      marginTop: 12,
      fontSize: 13,
    },

    emptyCard: {
      backgroundColor: colors.card,
      padding: 38,
      borderRadius: 19,
      alignItems: 'center',
      marginTop: 5,
      borderWidth: 1,
      borderColor: colors.border,
    },

    emptyIconBox: {
      width: 65,
      height: 65,
      borderRadius: 20,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 15,
    },

    emptyIcon: {
      fontSize: 29,
    },

    emptyTitle: {
      fontSize: 18,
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

    emptyAddButton: {
      backgroundColor: colors.accent,
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 11,
      marginTop: 18,
    },

    emptyAddText: {
      color: colors.buttonText,
      fontWeight: '700',
      fontSize: 12,
    },
  });