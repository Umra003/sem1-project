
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

const API = 'http://127.0.0.1:8000/api/users/tasks/';

export default function TasksScreen({ accessToken, onBack }) {
  const [tasks, setTasks] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  // Load tasks from Django
  const loadTasks = useCallback(async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setTasks(
          Array.isArray(data)
            ? data
            : Array.isArray(data.results)
              ? data.results
              : []
        );
      } else {
        setMessage('Unable to load tasks.');
      }
    } catch {
      setMessage('Cannot connect to the server.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Reset the task form
  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate('');
    setPriority('Medium');
    setEditingId(null);
  };

  // Validate date
  const isValidDate = (date) => {
    if (!date) return true;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return false;
    }

    const parsed = new Date(`${date}T00:00:00`);

    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === date
    );
  };

  // Add or update a task
  const saveTask = async () => {
    if (!title.trim()) {
      setMessage('Please enter a task title.');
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
      const url = editingId
        ? `${API}${editingId}/`
        : API;

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify(taskData),
      });

      if (response.ok) {
        setMessage(
          editingId
            ? 'Task updated successfully!'
            : 'Task added successfully!'
        );

        resetForm();
        await loadTasks();
      } else {
        const error = await response.json();
        setMessage(
          Object.values(error).flat().join(' ') ||
          'Unable to save task.'
        );
      }
    } catch {
      setMessage('Could not connect to the server.');
    } finally {
      setSaving(false);
    }
  };

  // Start editing a task
  const editTask = (task) => {
    setEditingId(task.id);
    setTitle(task.title || '');
    setDescription(task.description || '');
    setDueDate(task.due_date || '');
    setPriority(task.priority || 'Medium');
    setMessage('');

    // Scroll to the form is handled by the user
    // when using the edit button.
  };

  // Mark task complete or pending
  const toggleTask = async (task) => {
    try {
      const response = await fetch(`${API}${task.id}/`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          is_completed: !task.is_completed,
        }),
      });

      if (response.ok) {
        setMessage(
          task.is_completed
            ? 'Task marked as pending.'
            : 'Task completed!'
        );
        await loadTasks();
      } else {
        setMessage('Could not update task.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  // Delete task
  const deleteTask = async (id) => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        if (editingId === id) {
          resetForm();
        }

        setMessage('Task deleted successfully.');
        await loadTasks();
      } else {
        setMessage('Could not delete task.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  // Date comparison
  const today = new Date();
  const todayString =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const isOverdue = (task) => {
    return (
      !task.is_completed &&
      task.due_date &&
      task.due_date < todayString
    );
  };

  // Statistics
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    task => task.is_completed
  ).length;

  const pendingTasks = totalTasks - completedTasks;

  const overdueTasks = tasks.filter(
    task => isOverdue(task)
  ).length;

  // Search and filters
  const filteredTasks = tasks.filter(task => {
    const matchesSearch =
      (task.title || '')
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === 'All' ||
      (filter === 'Pending' && !task.is_completed) ||
      (filter === 'Completed' && task.is_completed) ||
      (filter === 'Overdue' && isOverdue(task));

    return matchesSearch && matchesFilter;
  });

  // Priority color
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
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Back button */}
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      {/* Header */}
      <Text style={styles.heading}>My Tasks</Text>

      <Text style={styles.subtitle}>
        Plan your day, one task at a time.
      </Text>

      {/* Statistics */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{totalTasks}</Text>
          <Text style={styles.statLabel}>Total Tasks</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#D99032' }]}>
            {pendingTasks}
          </Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#399B78' }]}>
            {completedTasks}
          </Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={[styles.statNumber, { color: '#D95365' }]}>
            {overdueTasks}
          </Text>
          <Text style={styles.statLabel}>Overdue</Text>
        </View>
      </View>

      {/* Create / Edit Form */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Task' : 'Create a New Task'}
        </Text>

        <Text style={styles.label}>Task Title</Text>

        <TextInput
          style={styles.input}
          placeholder="What do you need to do?"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Description</Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Add some details (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text style={styles.label}>Due Date</Text>

        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD (optional)"
          value={dueDate}
          onChangeText={setDueDate}
        />

        <Text style={styles.label}>Priority</Text>

        <View style={styles.priorityRow}>
          {['Low', 'Medium', 'High'].map(item => (
            <TouchableOpacity
              key={item}
              style={[
                styles.priorityButton,
                priority === item && styles.selectedPriority,
                priority === item && {
                  backgroundColor: getPriorityColor(item),
                },
              ]}
              onPress={() => setPriority(item)}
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
          style={[
            styles.button,
            saving && styles.disabledButton,
          ]}
          onPress={saveTask}
          disabled={saving}
        >
          <Text style={styles.buttonText}>
            {saving
              ? 'Saving...'
              : editingId
                ? 'Save Changes'
                : '+ Add Task'}
          </Text>
        </TouchableOpacity>

        {editingId !== null && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={resetForm}
          >
            <Text style={styles.cancelText}>Cancel Editing</Text>
          </TouchableOpacity>
        )}

        {!!message && (
          <Text style={styles.message}>{message}</Text>
        )}
      </View>

      {/* Task List */}
      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Your Tasks</Text>

        <TouchableOpacity onPress={loadTasks}>
          <Text style={styles.refreshText}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <TextInput
        style={styles.searchInput}
        placeholder="Search tasks by title..."
        value={search}
        onChangeText={setSearch}
      />

      {/* Filters */}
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

      {/* Loading */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7654C8" />
          <Text style={styles.loadingText}>Loading your tasks...</Text>
        </View>
      ) : filteredTasks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>✓</Text>

          <Text style={styles.emptyTitle}>
            {search || filter !== 'All'
              ? 'No matching tasks'
              : 'No tasks yet'}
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
            {/* Task title and status */}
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
                    backgroundColor:
                      `${getPriorityColor(task.priority)}18`,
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

            {/* Due date */}
            <View style={styles.taskMeta}>
              <Text style={styles.metaText}>
                Due: {formatDate(task.due_date)}
              </Text>

              {isOverdue(task) && (
                <Text style={styles.overdueBadge}>
                  OVERDUE
                </Text>
              )}

              {task.is_completed && (
                <Text style={styles.completedBadge}>
                  COMPLETED
                </Text>
              )}
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.completeButton}
                onPress={() => toggleTask(task)}
              >
                <Text style={styles.completeButtonText}>
                  {task.is_completed ? 'Undo' : '✓ Complete'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.editButton}
                onPress={() => editTask(task)}
              >
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteTask(task.id)}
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

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F7F5FC',
  },

  content: {
    padding: 22,
    paddingBottom: 50,
    maxWidth: 1000,
    width: '100%',
    alignSelf: 'center',
  },

  back: {
    color: '#7654C8',
    fontWeight: '700',
    marginBottom: 22,
    fontSize: 14,
  },

  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: '#29233B',
  },

  subtitle: {
    color: '#898397',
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
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 15,
    flexGrow: 1,
    flexBasis: 130,
    minWidth: 120,
  },

  statNumber: {
    fontSize: 25,
    fontWeight: '800',
    color: '#7654C8',
  },

  statLabel: {
    color: '#898397',
    marginTop: 5,
    fontSize: 12,
    fontWeight: '600',
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 18,
    marginBottom: 28,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#302944',
    marginBottom: 18,
  },

  label: {
    color: '#514A60',
    fontWeight: '700',
    marginBottom: 8,
    fontSize: 13,
  },

  input: {
    backgroundColor: '#F7F5FC',
    padding: 14,
    borderRadius: 11,
    marginBottom: 16,
    color: '#302944',
    borderWidth: 1,
    borderColor: '#EEEAF5',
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
    backgroundColor: '#F0EDF7',
  },

  selectedPriority: {
    backgroundColor: '#7654C8',
  },

  priorityText: {
    color: '#625A70',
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
    color: '#7654C8',
    fontWeight: '700',
  },

  message: {
    color: '#7654C8',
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
    color: '#302944',
  },

  refreshText: {
    color: '#7654C8',
    fontWeight: '700',
  },

  searchInput: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#EEEAF5',
    color: '#302944',
  },

  filterScroll: {
    marginBottom: 17,
    flexGrow: 0,
  },

  filterButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 22,
    marginRight: 9,
    borderWidth: 1,
    borderColor: '#EEEAF5',
  },

  activeFilter: {
    backgroundColor: '#7654C8',
    borderColor: '#7654C8',
  },

  filterText: {
    color: '#625A70',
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
    color: '#898397',
  },

  empty: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
  },

  emptyIcon: {
    fontSize: 35,
    color: '#7654C8',
    marginBottom: 10,
  },

  emptyTitle: {
    fontWeight: '800',
    color: '#302944',
    fontSize: 18,
  },

  emptySubtitle: {
    color: '#898397',
    marginTop: 7,
    textAlign: 'center',
  },

  taskCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#F0EDF7',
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
    color: '#302944',
    fontSize: 16,
    fontWeight: '800',
  },

  completed: {
    textDecorationLine: 'line-through',
    color: '#999999',
  },

  taskDescription: {
    color: '#777184',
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
    color: '#898397',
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

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0EDF7',
    paddingTop: 14,
  },

  completeButton: {
    backgroundColor: '#F0EDF7',
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 9,
  },

  completeButtonText: {
    color: '#7654C8',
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
