
import React, { useEffect, useState, useCallback, useRef } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/tasks/';

const LIGHT = {
  background: '#F4F7FA',
  card: '#FFFFFF',
  input: '#F8FAFC',
  border: '#E2E8F0',
  text: '#172B3A',
  secondary: '#64748B',
  muted: '#94A3B8',
  soft: '#E5EEF2',
  selected: '#123B50',
  accent: '#0D9488',
  accentLight: '#DDF4F0',
  onAccent: '#FFFFFF',
  success: '#16845D',
  successBg: '#E2F3EA',
  danger: '#C95360',
  dangerBg: '#F9E9EC',
  warning: '#C27A32',
  warningBg: '#FBF0E2',
  blue: '#4779B8',
  blueBg: '#E8F0FA',
};

const DARK = {
  ...LIGHT,
  background: '#111B27',
  card: '#1C2A38',
  input: '#162331',
  border: '#344456',
  text: '#F1F5F9',
  secondary: '#A8B7C7',
  muted: '#8293A5',
  soft: '#263847',
  selected: '#2DD4BF',
  accent: '#2DD4BF',
  accentLight: '#173E43',
  onAccent: '#102D35',
  success: '#65D6A4',
  successBg: '#1D4038',
  danger: '#F19AA0',
  dangerBg: '#452C35',
  warning: '#F2B66D',
  warningBg: '#453725',
  blue: '#8DB8F0',
  blueBg: '#263C55',
};

export default function TasksScreen({ accessToken, onBack, darkMode = false }) {
  const scrollRef = useRef(null);

  const colors = darkMode ? DARK : LIGHT;
  const styles = createStyles(colors);

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  const getResponseData = async (response) => {
    try {
      return await response.json();
    } catch {
      return {};
    }
  };

  const getErrorMessage = (error) => {
    if (!error || typeof error !== 'object') {
      return 'Something went wrong. Please try again.';
    }

    if (typeof error.detail === 'string') return error.detail;

    if (typeof error.non_field_errors?.[0] === 'string') {
      return error.non_field_errors[0];
    }

    const messages = [];

    Object.values(error).forEach(value => {
      if (Array.isArray(value)) {
        value.forEach(item => {
          if (typeof item === 'string') messages.push(item);
        });
      } else if (typeof value === 'string') {
        messages.push(value);
      }
    });

    return messages.length
      ? messages.join(' ')
      : 'Something went wrong. Please try again.';
  };

  const loadTasks = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);

    try {
      const response = await fetch(API, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await getResponseData(response);

      if (response.ok) {
        const items = Array.isArray(data)
          ? data
          : Array.isArray(data.results)
            ? data.results
            : [];

        setTasks(items);
        setMessage('');
      } else {
        showMessage(getErrorMessage(data), 'error');
      }
    } catch {
      showMessage(
        'Cannot connect to the server. Please check your connection.',
        'error'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate('');
    setPriority('');
    setEditingId(null);
  };

  const isValidDate = (date) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

    const [year, month, day] = date.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  };

  const saveTask = async () => {
    if (saving) return;

    if (!title.trim()) {
      showMessage('Task title is required.', 'error');
      return;
    }

    if (!description.trim()) {
      showMessage('Task description is required.', 'error');
      return;
    }

    if (!dueDate.trim()) {
      showMessage('Please select or enter a due date.', 'error');
      return;
    }

    if (!isValidDate(dueDate.trim())) {
      showMessage('Enter a valid date in YYYY-MM-DD format.', 'error');
      return;
    }

    if (!priority) {
      showMessage('Please select a priority.', 'error');
      return;
    }

    if (title.trim().length > 200) {
      showMessage('Task title cannot exceed 200 characters.', 'error');
      return;
    }

    setSaving(true);
    setMessage('');

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate.trim(),
      priority,
    };

    try {
      const url = editingId ? `${API}${editingId}/` : API;

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify(taskData),
      });

      const data = await getResponseData(response);

      if (response.ok) {
        const wasEditing = editingId !== null;

        resetForm();

        showMessage(
          wasEditing
            ? 'Task updated successfully!'
            : 'Task added successfully!',
          'success'
        );

        await loadTasks();
      } else {
        showMessage(getErrorMessage(data), 'error');
      }
    } catch {
      showMessage('Could not connect to the server.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const editTask = (task) => {
    setEditingId(task.id);
    setTitle(task.title || '');
    setDescription(task.description || '');
    setDueDate(task.due_date || '');
    setPriority(task.priority || '');
    setMessage('');
    setConfirmingDeleteId(null);

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const toggleTask = async (task) => {
    if (actionLoadingId !== null) return;

    setActionLoadingId(task.id);
    setMessage('');

    try {
      const response = await fetch(`${API}${task.id}/`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          is_completed: !task.is_completed,
        }),
      });

      const data = await getResponseData(response);

      if (response.ok) {
        showMessage(
          task.is_completed
            ? 'Task marked as pending.'
            : 'Task completed!',
          'success'
        );

        await loadTasks();
      } else {
        showMessage(getErrorMessage(data), 'error');
      }
    } catch {
      showMessage('Connection error. Could not update task.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const deleteTask = async (id) => {
    if (actionLoadingId !== null) return;

    setActionLoadingId(id);
    setMessage('');

    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok || response.status === 204) {
        if (editingId === id) resetForm();

        setConfirmingDeleteId(null);
        showMessage('Task deleted successfully!', 'success');

        await loadTasks();
      } else {
        const data = await getResponseData(response);
        showMessage(getErrorMessage(data), 'error');
      }
    } catch {
      showMessage('Connection error. Could not delete task.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  const isOverdue = (task) => (
    !task.is_completed &&
    !!task.due_date &&
    task.due_date < todayString
  );

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(task => task.is_completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter(task => isOverdue(task)).length;

  const completionRate = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = (task.title || '')
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesFilter =
      filter === 'All' ||
      (filter === 'Pending' && !task.is_completed) ||
      (filter === 'Completed' && task.is_completed) ||
      (filter === 'Overdue' && isOverdue(task));

    return matchesSearch && matchesFilter;
  });

  const getPriorityColor = (value) => {
    if (value === 'High') return colors.danger;
    if (value === 'Medium') return colors.warning;
    return colors.success;
  };

  const formatDate = (date) => {
    if (!date) return 'No due date';

    const parts = date.split('-');
    if (parts.length !== 3) return date;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const FieldLabel = ({ children }) => (
    <Text style={styles.label}>
      {children} <Text style={styles.required}>*</Text>
    </Text>
  );

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity onPress={onBack} style={styles.backButton}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>YOUR WORKSPACE</Text>
          <Text style={styles.heading}>My Tasks</Text>
          <Text style={styles.subtitle}>
            Organise your priorities and make progress every day.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>✓</Text>
        </View>
      </View>

      {/* Summary */}
      <View style={styles.statsContainer}>
        {[
          { label: 'Total Tasks', value: totalTasks, color: colors.blue, icon: '▤' },
          { label: 'Pending', value: pendingTasks, color: colors.warning, icon: '◷' },
          { label: 'Completed', value: completedTasks, color: colors.success, icon: '✓' },
          { label: 'Overdue', value: overdueTasks, color: colors.danger, icon: '!' },
        ].map(item => (
          <View key={item.label} style={styles.statCard}>
            <View style={styles.statTop}>
              <View style={[styles.statIcon, { backgroundColor: `${item.color}20` }]}>
                <Text style={[styles.statIconText, { color: item.color }]}>
                  {item.icon}
                </Text>
              </View>
              <Text style={[styles.statNumber, { color: item.color }]}>
                {item.value}
              </Text>
            </View>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      {/* Completion progress */}
      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <View>
            <Text style={styles.progressTitle}>Your progress</Text>
            <Text style={styles.progressSubtitle}>
              {completedTasks} of {totalTasks} tasks completed
            </Text>
          </View>
          <Text style={styles.progressPercentage}>{completionRate}%</Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${completionRate}%` },
            ]}
          />
        </View>
      </View>

      {/* Create / edit task */}
      <View style={styles.formCard}>
        <View style={styles.formHeadingRow}>
          <View>
            <Text style={styles.eyebrow}>
              {editingId !== null ? 'UPDATE YOUR WORK' : 'PLAN SOMETHING NEW'}
            </Text>
            <Text style={styles.cardTitle}>
              {editingId !== null ? 'Edit Task' : 'Create a New Task'}
            </Text>
          </View>

          <View style={styles.formIcon}>
            <Text style={styles.formIconText}>＋</Text>
          </View>
        </View>

        <FieldLabel>Task Title</FieldLabel>
        <TextInput
          style={styles.input}
          placeholder="What do you need to accomplish?"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
          maxLength={200}
        />
        <Text style={styles.characterCount}>
          {title.length}/200 characters
        </Text>

        <FieldLabel>Description</FieldLabel>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Describe what needs to be done..."
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <FieldLabel>Due Date</FieldLabel>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.muted}
          value={dueDate}
          onChangeText={setDueDate}
        />
        <Text style={styles.hint}>
          Enter the deadline in year-month-day format.
        </Text>

        <FieldLabel>Priority</FieldLabel>
        <View style={styles.priorityRow}>
          {['Low', 'Medium', 'High'].map(item => {
            const active = priority === item;
            const color = getPriorityColor(item);

            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.priorityButton,
                  active && {
                    backgroundColor: `${color}20`,
                    borderColor: color,
                  },
                ]}
                onPress={() => setPriority(item)}
                disabled={saving}
              >
                <View
                  style={[
                    styles.priorityDot,
                    { backgroundColor: color },
                  ]}
                />
                <Text
                  style={[
                    styles.priorityText,
                    active && { color },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.button, saving && styles.disabledButton]}
          onPress={saveTask}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <Text style={styles.buttonText}>
              {editingId !== null ? 'Save Changes  →' : '+  Create Task'}
            </Text>
          )}
        </TouchableOpacity>

        {editingId !== null && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={resetForm}
            disabled={saving}
          >
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </TouchableOpacity>
        )}

        {!!message && (
          <View
            style={[
              styles.messageBox,
              messageType === 'error'
                ? styles.errorMessageBox
                : styles.successMessageBox,
            ]}
          >
            <Text
              style={[
                styles.message,
                messageType === 'error'
                  ? styles.errorMessage
                  : styles.successMessage,
              ]}
            >
              {message}
            </Text>
          </View>
        )}

        <Text style={styles.requiredNote}>
          * All fields are mandatory.
        </Text>
      </View>

      {/* Task list */}
      <View style={styles.listHeader}>
        <View>
          <Text style={styles.eyebrow}>STAY ON TRACK</Text>
          <Text style={styles.sectionTitle}>Your Tasks</Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => loadTasks(true)}
          disabled={refreshing}
        >
          <Text style={styles.refreshText}>
            {refreshing ? 'Refreshing...' : '↻ Refresh'}
          </Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="⌕  Search tasks by title..."
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
      >
        {['All', 'Pending', 'Completed', 'Overdue'].map(item => (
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
              {item === 'All' ? ` (${totalTasks})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading your tasks...</Text>
        </View>
      ) : filteredTasks.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIconCircle}>
            <Text style={styles.emptyIcon}>✓</Text>
          </View>

          <Text style={styles.emptyTitle}>
            {search || filter !== 'All'
              ? 'No matching tasks'
              : 'Nothing on your list yet'}
          </Text>

          <Text style={styles.emptySubtitle}>
            {search || filter !== 'All'
              ? 'Try changing your search or selected filter.'
              : 'Create your first task above and start organising your day.'}
          </Text>
        </View>
      ) : (
        filteredTasks.map(task => (
          <View key={task.id} style={styles.taskCard}>
            <View style={styles.taskTop}>
              <TouchableOpacity
                style={[
                  styles.taskCheckbox,
                  task.is_completed && styles.checkedCheckbox,
                ]}
                onPress={() => toggleTask(task)}
                disabled={actionLoadingId !== null}
              >
                <Text style={styles.checkboxText}>
                  {task.is_completed ? '✓' : ''}
                </Text>
              </TouchableOpacity>

              <View style={styles.taskInfo}>
                <Text
                  style={[
                    styles.taskTitle,
                    task.is_completed && styles.completed,
                  ]}
                >
                  {task.title}
                </Text>

                {!!task.description && (
                  <Text style={styles.taskDescription}>
                    {task.description}
                  </Text>
                )}
              </View>

              <View
                style={[
                  styles.priorityBadge,
                  {
                    backgroundColor: `${getPriorityColor(task.priority)}20`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.priorityBadgeText,
                    { color: getPriorityColor(task.priority) },
                  ]}
                >
                  {task.priority || 'Medium'}
                </Text>
              </View>
            </View>

            <View style={styles.taskMeta}>
              <Text style={styles.metaText}>
                ◷  Due: {formatDate(task.due_date)}
              </Text>

              {isOverdue(task) && (
                <Text style={styles.overdueBadge}>OVERDUE</Text>
              )}

              {task.is_completed && (
                <Text style={styles.completedBadge}>COMPLETED</Text>
              )}
            </View>

            {confirmingDeleteId === task.id && (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>
                  Are you sure you want to delete this task?
                </Text>

                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    style={styles.confirmDeleteButton}
                    onPress={() => deleteTask(task.id)}
                    disabled={actionLoadingId !== null}
                  >
                    <Text style={styles.confirmDeleteText}>
                      {actionLoadingId === task.id ? 'Deleting...' : 'Yes, Delete'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.confirmCancelButton}
                    onPress={() => setConfirmingDeleteId(null)}
                    disabled={actionLoadingId !== null}
                  >
                    <Text style={styles.confirmCancelText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.completeButton}
                onPress={() => toggleTask(task)}
                disabled={actionLoadingId !== null}
              >
                <Text style={styles.completeButtonText}>
                  {actionLoadingId === task.id
                    ? 'Please wait...'
                    : task.is_completed
                      ? 'Undo'
                      : '✓ Complete'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.editButton}
                onPress={() => editTask(task)}
                disabled={actionLoadingId !== null}
              >
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => setConfirmingDeleteId(task.id)}
                disabled={actionLoadingId !== null}
              >
                <Text style={styles.deleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <View style={styles.bottomSpace} />
    </ScrollView>
  );
}

function createStyles(c) {
  return StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: c.background,
    },
    content: {
      padding: 25,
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
      fontWeight: '700',
      fontSize: 13,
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
    eyebrow: {
      color: c.accent,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.5,
      marginBottom: 7,
    },
    heading: {
      fontSize: 32,
      fontWeight: '800',
      color: c.text,
    },
    subtitle: {
      color: c.secondary,
      marginTop: 7,
      fontSize: 13,
      lineHeight: 20,
    },
    headerIcon: {
      width: 58,
      height: 58,
      borderRadius: 19,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 12,
    },
    headerIconText: {
      color: c.accent,
      fontSize: 30,
      fontWeight: '700',
    },
    statsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 13,
      marginBottom: 17,
    },
    statCard: {
      backgroundColor: c.card,
      padding: 17,
      borderRadius: 16,
      flexGrow: 1,
      flexBasis: 145,
      minWidth: 125,
      borderWidth: 1,
      borderColor: c.border,
    },
    statTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    statIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statIconText: {
      fontSize: 18,
      fontWeight: '800',
    },
    statNumber: {
      fontSize: 27,
      fontWeight: '800',
    },
    statLabel: {
      color: c.secondary,
      marginTop: 13,
      fontSize: 12,
      fontWeight: '600',
    },
    progressCard: {
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 19,
      marginBottom: 25,
      borderWidth: 1,
      borderColor: c.border,
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    progressTitle: {
      color: c.text,
      fontSize: 15,
      fontWeight: '800',
    },
    progressSubtitle: {
      color: c.secondary,
      fontSize: 12,
      marginTop: 5,
    },
    progressPercentage: {
      color: c.accent,
      fontSize: 22,
      fontWeight: '800',
    },
    progressTrack: {
      height: 8,
      backgroundColor: c.soft,
      borderRadius: 10,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: c.accent,
      borderRadius: 10,
    },
    formCard: {
      backgroundColor: c.card,
      padding: 23,
      borderRadius: 19,
      marginBottom: 30,
      borderWidth: 1,
      borderColor: c.border,
    },
    formHeadingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 24,
    },
    cardTitle: {
      fontSize: 21,
      fontWeight: '800',
      color: c.text,
    },
    formIcon: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    formIconText: {
      color: c.accent,
      fontSize: 26,
    },
    label: {
      color: c.text,
      fontWeight: '700',
      marginBottom: 9,
      fontSize: 13,
    },
    required: {
      color: c.danger,
      fontWeight: '800',
    },
    input: {
      backgroundColor: c.input,
      padding: 14,
      borderRadius: 11,
      marginBottom: 17,
      color: c.text,
      borderWidth: 1,
      borderColor: c.border,
      fontSize: 13,
      outlineStyle: 'none',
    },
    characterCount: {
      color: c.muted,
      fontSize: 10,
      textAlign: 'right',
      marginTop: -11,
      marginBottom: 17,
    },
    hint: {
      color: c.muted,
      fontSize: 11,
      marginTop: -10,
      marginBottom: 18,
    },
    multiline: {
      minHeight: 95,
      textAlignVertical: 'top',
    },
    priorityRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 23,
      flexWrap: 'wrap',
    },
    priorityButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 11,
      paddingHorizontal: 17,
      borderRadius: 11,
      backgroundColor: c.input,
      borderWidth: 1,
      borderColor: c.border,
    },
    priorityDot: {
      width: 8,
      height: 8,
      borderRadius: 5,
    },
    priorityText: {
      color: c.secondary,
      fontWeight: '700',
      fontSize: 12,
    },
    button: {
      backgroundColor: c.selected,
      padding: 16,
      borderRadius: 11,
      alignItems: 'center',
      minHeight: 50,
      justifyContent: 'center',
    },
    disabledButton: {
      opacity: 0.6,
    },
    buttonText: {
      color: c.onAccent,
      fontWeight: '800',
      fontSize: 14,
    },
    cancelButton: {
      padding: 13,
      alignItems: 'center',
    },
    cancelText: {
      color: c.accent,
      fontWeight: '700',
    },
    messageBox: {
      padding: 12,
      borderRadius: 10,
      marginTop: 13,
    },
    successMessageBox: {
      backgroundColor: c.successBg,
    },
    errorMessageBox: {
      backgroundColor: c.dangerBg,
    },
    message: {
      fontWeight: '600',
      fontSize: 12,
    },
    successMessage: {
      color: c.success,
    },
    errorMessage: {
      color: c.danger,
    },
    requiredNote: {
      color: c.muted,
      fontSize: 11,
      marginTop: 15,
    },
    listHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15,
    },
    sectionTitle: {
      fontSize: 23,
      fontWeight: '800',
      color: c.text,
    },
    refreshButton: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 10,
    },
    refreshText: {
      color: c.accent,
      fontWeight: '700',
      fontSize: 12,
    },
    searchInput: {
      backgroundColor: c.card,
      padding: 15,
      borderRadius: 12,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: c.border,
      color: c.text,
      outlineStyle: 'none',
      fontSize: 13,
    },
    filterScroll: {
      marginBottom: 19,
      flexGrow: 0,
    },
    filterButton: {
      backgroundColor: c.card,
      paddingVertical: 10,
      paddingHorizontal: 17,
      borderRadius: 22,
      marginRight: 9,
      borderWidth: 1,
      borderColor: c.border,
    },
    activeFilter: {
      backgroundColor: c.selected,
      borderColor: c.selected,
    },
    filterText: {
      color: c.secondary,
      fontWeight: '700',
      fontSize: 12,
    },
    activeFilterText: {
      color: c.onAccent,
    },
    loadingContainer: {
      padding: 40,
      alignItems: 'center',
    },
    loadingText: {
      marginTop: 12,
      color: c.secondary,
      fontSize: 13,
    },
    empty: {
      backgroundColor: c.card,
      padding: 35,
      borderRadius: 17,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.border,
    },
    emptyIconCircle: {
      width: 55,
      height: 55,
      borderRadius: 18,
      backgroundColor: c.accentLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 15,
    },
    emptyIcon: {
      fontSize: 25,
      color: c.accent,
      fontWeight: '800',
    },
    emptyTitle: {
      fontWeight: '800',
      color: c.text,
      fontSize: 17,
    },
    emptySubtitle: {
      color: c.secondary,
      marginTop: 8,
      textAlign: 'center',
      fontSize: 12,
      lineHeight: 19,
    },
    taskCard: {
      backgroundColor: c.card,
      padding: 18,
      borderRadius: 16,
      marginBottom: 13,
      borderWidth: 1,
      borderColor: c.border,
    },
    taskTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 11,
    },
    taskCheckbox: {
      width: 22,
      height: 22,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: c.muted,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 2,
    },
    checkedCheckbox: {
      backgroundColor: c.accent,
      borderColor: c.accent,
    },
    checkboxText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
    taskInfo: {
      flex: 1,
    },
    taskTitle: {
      color: c.text,
      fontSize: 15,
      fontWeight: '800',
    },
    completed: {
      textDecorationLine: 'line-through',
      color: c.muted,
    },
    taskDescription: {
      color: c.secondary,
      marginTop: 7,
      lineHeight: 19,
      fontSize: 12,
    },
    priorityBadge: {
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 20,
    },
    priorityBadgeText: {
      fontSize: 10,
      fontWeight: '800',
    },
    taskMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 9,
      marginTop: 16,
      marginBottom: 15,
    },
    metaText: {
      color: c.secondary,
      fontSize: 11,
    },
    overdueBadge: {
      color: c.danger,
      backgroundColor: c.dangerBg,
      paddingVertical: 5,
      paddingHorizontal: 9,
      borderRadius: 12,
      fontSize: 9,
      fontWeight: '800',
    },
    completedBadge: {
      color: c.success,
      backgroundColor: c.successBg,
      paddingVertical: 5,
      paddingHorizontal: 9,
      borderRadius: 12,
      fontSize: 9,
      fontWeight: '800',
    },
    confirmBox: {
      backgroundColor: c.dangerBg,
      borderWidth: 1,
      borderColor: c.danger,
      padding: 13,
      borderRadius: 11,
      marginBottom: 13,
    },
    confirmText: {
      color: c.danger,
      fontWeight: '700',
      marginBottom: 12,
      fontSize: 12,
    },
    confirmActions: {
      flexDirection: 'row',
      gap: 10,
      flexWrap: 'wrap',
    },
    confirmDeleteButton: {
      backgroundColor: c.danger,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 8,
    },
    confirmDeleteText: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 11,
    },
    confirmCancelButton: {
      backgroundColor: c.card,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
    },
    confirmCancelText: {
      color: c.secondary,
      fontWeight: '700',
      fontSize: 11,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 9,
      borderTopWidth: 1,
      borderTopColor: c.border,
      paddingTop: 13,
    },
    completeButton: {
      backgroundColor: c.accentLight,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 9,
    },
    completeButtonText: {
      color: c.accent,
      fontWeight: '700',
      fontSize: 11,
    },
    editButton: {
      backgroundColor: c.warningBg,
      paddingVertical: 9,
      paddingHorizontal: 15,
      borderRadius: 9,
    },
    editButtonText: {
      color: c.warning,
      fontWeight: '700',
      fontSize: 11,
    },
    deleteButton: {
      backgroundColor: c.dangerBg,
      paddingVertical: 9,
      paddingHorizontal: 15,
      borderRadius: 9,
    },
    deleteButtonText: {
      color: c.danger,
      fontWeight: '700',
      fontSize: 11,
    },
    bottomSpace: {
      height: 30,
    },
  });
}
