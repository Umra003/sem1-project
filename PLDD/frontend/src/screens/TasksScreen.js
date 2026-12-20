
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

export default function TasksScreen({ accessToken, onBack, darkMode = false }) {
  const scrollRef = useRef(null);

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const colors = darkMode
    ? {
        background: '#151321',
        card: '#211E30',
        input: '#302A40',
        border: '#39334B',
        text: '#F5F0FC',
        secondary: '#B9AEC9',
        muted: '#9187A3',
        filter: '#302A40',
        selected: '#7654C8',
        buttonSoft: '#302A40',
        empty: '#211E30',
        confirm: '#39252F',
        confirmBorder: '#633744',
        confirmText: '#FFB6C1',
        cancel: '#39334B',
        cancelText: '#D8CDE8',
        actionBorder: '#39334B',
      }
    : {
        background: '#F7F5FC',
        card: '#FFFFFF',
        input: '#F7F5FC',
        border: '#EEEAF5',
        text: '#302944',
        secondary: '#898397',
        muted: '#A49EAF',
        filter: '#FFFFFF',
        selected: '#7654C8',
        buttonSoft: '#F0EDF7',
        empty: '#FFFFFF',
        confirm: '#FFF5F5',
        confirmBorder: '#F5D5D9',
        confirmText: '#9F3546',
        cancel: '#FFFFFF',
        cancelText: '#625A70',
        actionBorder: '#F0EDF7',
      };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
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
        headers,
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
        setMessage(getErrorMessage(data));
      }
    } catch {
      setMessage('Cannot connect to the server. Please check your connection.');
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
    setPriority('Medium');
    setEditingId(null);
  };

  const isValidDate = (date) => {
    if (!date) return true;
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
      setMessage('Please enter a task title.');
      return;
    }

    if (title.trim().length > 200) {
      setMessage('Task title cannot exceed 200 characters.');
      return;
    }

    if (!isValidDate(dueDate.trim())) {
      setMessage('Please enter a valid date in YYYY-MM-DD format.');
      return;
    }

    setSaving(true);
    setMessage('');

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate.trim() || null,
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
        setMessage(
          editingId
            ? 'Task updated successfully!'
            : 'Task added successfully!'
        );

        resetForm();
        await loadTasks();
      } else {
        setMessage(getErrorMessage(data));
      }
    } catch {
      setMessage('Could not connect to the server.');
    } finally {
      setSaving(false);
    }
  };

  const editTask = (task) => {
    setEditingId(task.id);
    setTitle(task.title || '');
    setDescription(task.description || '');
    setDueDate(task.due_date || '');
    setPriority(task.priority || 'Medium');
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
        setMessage(
          task.is_completed
            ? 'Task marked as pending.'
            : 'Task completed!'
        );

        await loadTasks();
      } else {
        setMessage(getErrorMessage(data));
      }
    } catch {
      setMessage('Connection error. Could not update task.');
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
        setMessage('Task deleted successfully.');

        await loadTasks();
      } else {
        const data = await getResponseData(response);
        setMessage(getErrorMessage(data));
      }
    } catch {
      setMessage('Connection error. Could not delete task.');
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
    if (value === 'High') return '#D95365';
    if (value === 'Medium') return '#D99032';
    return '#399B78';
  };

  const formatDate = (date) => {
    if (!date) return 'No due date';

    const parts = date.split('-');
    if (parts.length !== 3) return date;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>My Tasks</Text>
      <Text style={styles.subtitle}>
        Plan your day, one task at a time.
      </Text>

      <View style={styles.statsContainer}>
        {[
          { label: 'Total Tasks', value: totalTasks, color: '#9B7BE5' },
          { label: 'Pending', value: pendingTasks, color: '#D99032' },
          { label: 'Completed', value: completedTasks, color: '#399B78' },
          { label: 'Overdue', value: overdueTasks, color: '#D95365' },
        ].map(item => (
          <View key={item.label} style={styles.statCard}>
            <Text style={[styles.statNumber, { color: item.color }]}>
              {item.value}
            </Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId !== null ? 'Edit Task' : 'Create a New Task'}
        </Text>

        <Text style={styles.label}>Task Title</Text>

        <TextInput
          style={styles.input}
          placeholder="What do you need to do?"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
          maxLength={200}
        />

        <Text style={styles.characterCount}>
          {title.length}/200 characters
        </Text>

        <Text style={styles.label}>Description</Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Add some details (optional)"
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text style={styles.label}>Due Date</Text>

        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD (optional)"
          placeholderTextColor={colors.muted}
          value={dueDate}
          onChangeText={setDueDate}
        />

        <Text style={styles.hint}>
          Leave empty if this task has no deadline.
        </Text>

        <Text style={styles.label}>Priority</Text>

        <View style={styles.priorityRow}>
          {['Low', 'Medium', 'High'].map(item => (
            <TouchableOpacity
              key={item}
              style={[
                styles.priorityButton,
                priority === item && {
                  backgroundColor: getPriorityColor(item),
                  borderColor: getPriorityColor(item),
                },
              ]}
              onPress={() => setPriority(item)}
              disabled={saving}
            >
              <Text
                style={[
                  styles.priorityText,
                  priority === item && styles.selectedPriorityText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, saving && styles.disabledButton]}
          onPress={saveTask}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              {editingId !== null ? 'Save Changes' : '+ Add Task'}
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
          <Text style={styles.message}>{message}</Text>
        )}
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Your Tasks</Text>

        <TouchableOpacity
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
        placeholder="Search tasks by title..."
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
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#9B7BE5" />
          <Text style={styles.loadingText}>Loading your tasks...</Text>
        </View>
      ) : filteredTasks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>✓</Text>

          <Text style={styles.emptyTitle}>
            {search || filter !== 'All' ? 'No matching tasks' : 'No tasks yet'}
          </Text>

          <Text style={styles.emptySubtitle}>
            {search || filter !== 'All'
              ? 'Try changing your search or filter.'
              : 'Add your first task to get started.'}
          </Text>
        </View>
      ) : (
        filteredTasks.map(task => (
          <View key={task.id} style={styles.taskCard}>
            <View style={styles.taskTop}>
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
                    backgroundColor: `${getPriorityColor(task.priority)}22`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.priorityBadgeText,
                    { color: getPriorityColor(task.priority) },
                  ]}
                >
                  {task.priority}
                </Text>
              </View>
            </View>

            <View style={styles.taskMeta}>
              <Text style={styles.metaText}>
                Due: {formatDate(task.due_date)}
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
                style={[
                  styles.completeButton,
                  actionLoadingId === task.id && styles.disabledButton,
                ]}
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
      padding: 22,
      paddingBottom: 50,
      maxWidth: 1000,
      width: '100%',
      alignSelf: 'center',
    },
    back: {
      color: '#9B7BE5',
      fontWeight: '700',
      marginBottom: 22,
      fontSize: 14,
    },
    heading: {
      fontSize: 30,
      fontWeight: '800',
      color: c.text,
    },
    subtitle: {
      color: c.secondary,
      marginTop: 6,
      marginBottom: 22,
    },
    statsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 25,
    },
    statCard: {
      backgroundColor: c.card,
      padding: 16,
      borderRadius: 15,
      flexGrow: 1,
      flexBasis: 130,
      minWidth: 120,
      borderWidth: 1,
      borderColor: c.border,
    },
    statNumber: {
      fontSize: 25,
      fontWeight: '800',
    },
    statLabel: {
      color: c.secondary,
      marginTop: 5,
      fontSize: 12,
      fontWeight: '600',
    },
    card: {
      backgroundColor: c.card,
      padding: 20,
      borderRadius: 18,
      marginBottom: 28,
      borderWidth: 1,
      borderColor: c.border,
    },
    cardTitle: {
      fontSize: 19,
      fontWeight: '800',
      color: c.text,
      marginBottom: 18,
    },
    label: {
      color: c.text,
      fontWeight: '700',
      marginBottom: 8,
      fontSize: 13,
    },
    input: {
      backgroundColor: c.input,
      padding: 14,
      borderRadius: 11,
      marginBottom: 16,
      color: c.text,
      borderWidth: 1,
      borderColor: c.border,
      outlineStyle: 'none',
    },
    characterCount: {
      color: c.muted,
      fontSize: 11,
      textAlign: 'right',
      marginTop: -11,
      marginBottom: 16,
    },
    hint: {
      color: c.muted,
      fontSize: 11,
      marginTop: -10,
      marginBottom: 17,
    },
    multiline: {
      minHeight: 85,
      textAlignVertical: 'top',
    },
    priorityRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 20,
      flexWrap: 'wrap',
    },
    priorityButton: {
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 22,
      backgroundColor: c.buttonSoft,
      borderWidth: 1,
      borderColor: c.border,
    },
    priorityText: {
      color: c.secondary,
      fontWeight: '700',
    },
    selectedPriorityText: {
      color: '#FFFFFF',
    },
    button: {
      backgroundColor: '#7654C8',
      padding: 15,
      borderRadius: 11,
      alignItems: 'center',
      minHeight: 49,
      justifyContent: 'center',
    },
    disabledButton: {
      opacity: 0.6,
    },
    buttonText: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 14,
    },
    cancelButton: {
      padding: 12,
      alignItems: 'center',
    },
    cancelText: {
      color: '#9B7BE5',
      fontWeight: '700',
    },
    message: {
      color: '#9B7BE5',
      marginTop: 13,
      fontWeight: '600',
    },
    listHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 13,
    },
    sectionTitle: {
      fontSize: 21,
      fontWeight: '800',
      color: c.text,
    },
    refreshText: {
      color: '#9B7BE5',
      fontWeight: '700',
    },
    searchInput: {
      backgroundColor: c.card,
      padding: 14,
      borderRadius: 12,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: c.border,
      color: c.text,
      outlineStyle: 'none',
    },
    filterScroll: {
      marginBottom: 17,
      flexGrow: 0,
    },
    filterButton: {
      backgroundColor: c.filter,
      paddingVertical: 10,
      paddingHorizontal: 18,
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
    },
    activeFilterText: {
      color: '#FFFFFF',
    },
    loadingContainer: {
      padding: 35,
      alignItems: 'center',
    },
    loadingText: {
      marginTop: 12,
      color: c.secondary,
    },
    empty: {
      backgroundColor: c.empty,
      padding: 30,
      borderRadius: 16,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.border,
    },
    emptyIcon: {
      fontSize: 35,
      color: '#9B7BE5',
      marginBottom: 10,
    },
    emptyTitle: {
      fontWeight: '800',
      color: c.text,
      fontSize: 18,
    },
    emptySubtitle: {
      color: c.secondary,
      marginTop: 7,
      textAlign: 'center',
    },
    taskCard: {
      backgroundColor: c.card,
      padding: 18,
      borderRadius: 15,
      marginBottom: 13,
      borderWidth: 1,
      borderColor: c.border,
    },
    taskTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
    },
    taskInfo: {
      flex: 1,
    },
    taskTitle: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
    },
    completed: {
      textDecorationLine: 'line-through',
      color: c.muted,
    },
    taskDescription: {
      color: c.secondary,
      marginTop: 7,
      lineHeight: 20,
    },
    priorityBadge: {
      paddingVertical: 6,
      paddingHorizontal: 11,
      borderRadius: 20,
    },
    priorityBadgeText: {
      fontSize: 11,
      fontWeight: '800',
    },
    taskMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
      marginTop: 15,
      marginBottom: 16,
    },
    metaText: {
      color: c.secondary,
      fontSize: 12,
    },
    overdueBadge: {
      color: '#D95365',
      backgroundColor: '#FCE9EC',
      paddingVertical: 5,
      paddingHorizontal: 9,
      borderRadius: 12,
      fontSize: 10,
      fontWeight: '800',
    },
    completedBadge: {
      color: '#399B78',
      backgroundColor: '#E5F5EE',
      paddingVertical: 5,
      paddingHorizontal: 9,
      borderRadius: 12,
      fontSize: 10,
      fontWeight: '800',
    },
    confirmBox: {
      backgroundColor: c.confirm,
      borderWidth: 1,
      borderColor: c.confirmBorder,
      padding: 13,
      borderRadius: 11,
      marginTop: 14,
    },
    confirmText: {
      color: c.confirmText,
      fontWeight: '700',
      marginBottom: 12,
      fontSize: 13,
    },
    confirmActions: {
      flexDirection: 'row',
      gap: 10,
      flexWrap: 'wrap',
    },
    confirmDeleteButton: {
      backgroundColor: '#D95365',
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 8,
    },
    confirmDeleteText: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 12,
    },
    confirmCancelButton: {
      backgroundColor: c.cancel,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: c.border,
    },
    confirmCancelText: {
      color: c.cancelText,
      fontWeight: '700',
      fontSize: 12,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      borderTopWidth: 1,
      borderTopColor: c.actionBorder,
      paddingTop: 14,
    },
    completeButton: {
      backgroundColor: c.buttonSoft,
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 9,
    },
    completeButtonText: {
      color: '#9B7BE5',
      fontWeight: '700',
      fontSize: 12,
    },
    editButton: {
      backgroundColor: '#FFF3DF',
      paddingVertical: 9,
      paddingHorizontal: 15,
      borderRadius: 9,
    },
    editButtonText: {
      color: '#B7791F',
      fontWeight: '700',
      fontSize: 12,
    },
    deleteButton: {
      backgroundColor: '#FCE9EC',
      paddingVertical: 9,
      paddingHorizontal: 15,
      borderRadius: 9,
    },
    deleteButtonText: {
      color: '#D95365',
      fontWeight: '700',
      fontSize: 12,
    },
    bottomSpace: {
      height: 30,
    },
  });
}
