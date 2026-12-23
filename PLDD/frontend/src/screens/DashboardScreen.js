
import React, { useState, useEffect, useCallback, useMemo } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import IntelligencePanel from './IntelligencePanel';

const API_URL = 'http://127.0.0.1:8000/api/users/';

const COLORS = {
  background: '#10111B',
  sidebar: '#151622',
  card: '#1C1D2B',
  cardLight: '#25263A',
  border: '#303044',
  primary: '#A78BFA',
  primarySoft: '#33284D',
  text: '#F4F1FA',
  muted: '#A5A1B5',
  green: '#65CDA2',
  greenSoft: '#203D37',
  orange: '#E9AD70',
  orangeSoft: '#423326',
  pink: '#E58DB5',
  pinkSoft: '#412A3A',
  blue: '#80A9F5',
  blueSoft: '#273650',
  cyan: '#65C9D8',
};

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

const pad = (value) => String(value).padStart(2, '0');

const dateKey = (date) => {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const parseDate = (value) => {
  if (!value) return null;

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getItemDate = (item) => {
  return (
    item.due_date ||
    item.event_date ||
    item.reminder_date ||
    item.target_date ||
    item.study_date ||
    item.date ||
    item.created_at ||
    item.start_time ||
    item.created ||
    null
  );
};

const isCompleted = (item) => {
  return (
    item.completed === true ||
    item.is_completed === true ||
    item.status === 'completed' ||
    item.status === 'Completed'
  );
};

const formatCurrency = (amount) => {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
};

const formatDuration = (minutes) => {
  const total = Math.max(0, Math.round(Number(minutes || 0)));
  const hours = Math.floor(total / 60);
  const remaining = total % 60;

  if (hours === 0) return `${remaining}m`;
  if (remaining === 0) return `${hours}h`;

  return `${hours}h ${remaining}m`;
};

const getStudyMinutes = (session) => {
  if (session.duration_minutes !== undefined) {
    return Number(session.duration_minutes || 0);
  }

  if (session.duration_hours !== undefined) {
    return Number(session.duration_hours || 0) * 60;
  }

  return Number(session.duration || 0);
};

const getPriorityColor = (priority, theme) => {
  const value = String(priority || '').toLowerCase();

  if (value === 'high') return theme.pink;
  if (value === 'medium') return theme.orange;

  return theme.green;
};

const DashboardScreen = ({
  userName,
  onLogout,
  onNavigate,
  accessToken,
  darkMode = true,
  showFirstTimeWelcome = false,
  onFinishWelcome,
  welcomeSaving = false,
  welcomeError = '',
}) => {
  const [dashboardData, setDashboardData] = useState({
    tasks: [],
    goals: [],
    expenses: [],
    studySessions: [],
    notes: [],
    events: [],
    reminders: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const displayName = userName || 'there';
  const firstName = displayName.split(' ')[0];

  const theme = useMemo(() => {
    if (darkMode) return COLORS;

    return {
      ...COLORS,
      background: '#F5F3FA',
      sidebar: '#FFFFFF',
      card: '#FFFFFF',
      cardLight: '#F0EDF7',
      border: '#E5E0ED',
      text: '#252137',
      muted: '#777387',
      primarySoft: '#EEE7FC',
      greenSoft: '#E6F6EF',
      orangeSoft: '#FBF0E5',
      pinkSoft: '#F9EAF1',
      blueSoft: '#EAF0FC',
    };
  }, [darkMode]);

  const styles = useMemo(() => createStyles(theme), [theme]);

  const today = new Date();
  const todayKey = dateKey(today);

  const fetchDashboardData = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      };

      const endpoints = [
        'tasks/',
        'goals/',
        'expenses/',
        'study-sessions/',
        'notes/',
        'events/',
        'reminders/',
      ];

      const responses = await Promise.all(
        endpoints.map((endpoint) =>
          fetch(`${API_URL}${endpoint}`, { headers })
        )
      );

      if (responses.some((response) => response.status === 401)) {
        throw new Error(
          'Your session may have expired. Please log in again.'
        );
      }

      if (responses.some((response) => !response.ok)) {
        throw new Error(
          'Unable to load some dashboard information. Please try again.'
        );
      }

      const results = await Promise.all(
        responses.map((response) => response.json())
      );

      setDashboardData({
        tasks: getItems(results[0]),
        goals: getItems(results[1]),
        expenses: getItems(results[2]),
        studySessions: getItems(results[3]),
        notes: getItems(results[4]),
        events: getItems(results[5]),
        reminders: getItems(results[6]),
      });
    } catch (err) {
      setError(
        err.message || 'Something went wrong while loading your dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, refreshKey]);

  const refreshDashboard = () => {
    setRefreshKey((previous) => previous + 1);
  };

  const {
    tasks,
    goals,
    expenses,
    studySessions,
    notes,
    events,
    reminders,
  } = dashboardData;

  // DATE RANGES

  const startOfToday = new Date(today);
  startOfToday.setHours(0, 0, 0, 0);

  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);

  const nextSevenDays = new Date(startOfToday);
  nextSevenDays.setDate(nextSevenDays.getDate() + 7);

  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - 6);

  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  // TASK ANALYSIS

  const completedTasks = tasks.filter(isCompleted);
  const pendingTasks = tasks.filter((task) => !isCompleted(task));

  const overdueTasks = pendingTasks.filter((task) => {
    const dueDate = parseDate(task.due_date);
    return dueDate && dueDate < startOfToday;
  });

  const dueTodayTasks = pendingTasks.filter((task) => {
    const dueDate = parseDate(task.due_date);
    return dueDate && dateKey(dueDate) === todayKey;
  });

  const taskCompletion = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;

  // GOAL ANALYSIS

  const activeGoals = goals.filter((goal) => !isCompleted(goal));
  const completedGoals = goals.filter(isCompleted);

  const averageGoalProgress = activeGoals.length
    ? Math.round(
        activeGoals.reduce(
          (sum, goal) => sum + Number(goal.progress || 0),
          0
        ) / activeGoals.length
      )
    : 0;

  const goalsNeedingAttention = activeGoals.filter((goal) => {
    const target = parseDate(goal.target_date);
    return target && target < startOfToday;
  });

  // FINANCE ANALYSIS

  const monthlyTransactions = expenses.filter((item) => {
    const transactionDate = parseDate(item.date || item.created_at);
    return transactionDate && transactionDate >= startOfMonth;
  });

  const monthlyIncome = monthlyTransactions.reduce((sum, item) => {
    const type = String(
      item.transaction_type || item.type || ''
    ).toLowerCase();

    return type === 'income'
      ? sum + Number(item.amount || 0)
      : sum;
  }, 0);

  const monthlySpending = monthlyTransactions.reduce((sum, item) => {
    const type = String(
      item.transaction_type || item.type || 'expense'
    ).toLowerCase();

    return type === 'income'
      ? sum
      : sum + Number(item.amount || 0);
  }, 0);

  const monthlyBalance = monthlyIncome - monthlySpending;

  // STUDY ANALYSIS

  const weeklyStudySessions = studySessions.filter((session) => {
    const sessionDate = parseDate(
      session.study_date || session.date || session.created_at
    );

    return (
      sessionDate &&
      sessionDate >= startOfWeek &&
      sessionDate <= endOfToday
    );
  });

  const weeklyStudyMinutes = weeklyStudySessions.reduce(
    (sum, session) => sum + getStudyMinutes(session),
    0
  );

  const studyDays = new Set(
    weeklyStudySessions
      .map((session) =>
        dateKey(
          parseDate(
            session.study_date || session.date || session.created_at
          )
        )
      )
      .filter(Boolean)
  ).size;

  // TODAY'S ITEMS

  const todayStudySessions = studySessions.filter((session) => {
    const sessionDate = parseDate(
      session.study_date || session.date || session.created_at
    );

    return sessionDate && dateKey(sessionDate) === todayKey;
  });

  const todayStudyMinutes = todayStudySessions.reduce(
    (sum, session) => sum + getStudyMinutes(session),
    0
  );

  const todayEvents = events.filter((event) => {
    const eventDate = parseDate(event.event_date || event.date);
    return eventDate && dateKey(eventDate) === todayKey;
  });

  const pendingReminders = reminders.filter(
    (reminder) => !isCompleted(reminder)
  );

  const todayReminders = pendingReminders.filter((reminder) => {
    const reminderDate = parseDate(
      reminder.reminder_date || reminder.date
    );

    return reminderDate && dateKey(reminderDate) === todayKey;
  });

  const overdueReminders = pendingReminders.filter((reminder) => {
    const reminderDate = parseDate(
      reminder.reminder_date || reminder.date
    );

    return reminderDate && reminderDate < startOfToday;
  });

  // UPCOMING TIMELINE

  const timelineItems = [
    ...pendingTasks.map((task) => ({
      id: `task-${task.id}`,
      title: task.title || 'Untitled task',
      subtitle: `Task · ${task.priority || 'Normal'} priority`,
      date: parseDate(task.due_date),
      type: 'task',
      color: getPriorityColor(task.priority, theme),
      screen: 'tasks',
    })),

    ...events.map((event) => ({
      id: `event-${event.id}`,
      title: event.title || 'Untitled event',
      subtitle: event.location
        ? `Event · ${event.location}`
        : 'Calendar event',
      date: parseDate(event.event_date || event.date),
      type: 'event',
      color: theme.blue,
      screen: 'calendar',
    })),

    ...pendingReminders.map((reminder) => ({
      id: `reminder-${reminder.id}`,
      title: reminder.title || 'Untitled reminder',
      subtitle: `Reminder · ${reminder.priority || 'Normal'} priority`,
      date: parseDate(
        reminder.reminder_date || reminder.date
      ),
      type: 'reminder',
      color: theme.orange,
      screen: 'reminders',
    })),
  ]
    .filter((item) => {
      return (
        item.date &&
        item.date >= startOfToday &&
        item.date < nextSevenDays
      );
    })
    .sort((a, b) => a.date - b.date)
    .slice(0, 6);

  // WEEKLY ACTIVITY

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(startOfWeek);
    day.setDate(startOfWeek.getDate() + index);

    const key = dateKey(day);

    const studyCount = studySessions.filter((session) => {
      const sessionDate = parseDate(
        session.study_date || session.date || session.created_at
      );

      return sessionDate && dateKey(sessionDate) === key;
    }).length;

    const completedCount = completedTasks.filter((task) => {
      const taskDate = parseDate(task.updated_at || task.created_at);
      return taskDate && dateKey(taskDate) === key;
    }).length;

    const expenseCount = expenses.filter((item) => {
      const expenseDate = parseDate(item.date || item.created_at);
      return expenseDate && dateKey(expenseDate) === key;
    }).length;

    const activityCount = studyCount + completedCount + expenseCount;

    return {
      date: day,
      label: day.toLocaleDateString('en-US', { weekday: 'short' }),
      count: activityCount,
      isToday: key === todayKey,
    };
  });

  const maximumActivity = Math.max(
    ...weeklyActivity.map((day) => day.count),
    1
  );

  // RECENT ACTIVITY

  const recentActivity = [
    ...tasks.map((item) => ({
      id: `task-${item.id}`,
      title: item.title || 'Task',
      subtitle: isCompleted(item) ? 'Task completed' : 'Task added',
      date: parseDate(item.updated_at || item.created_at),
      icon: '✓',
      color: theme.green,
      screen: 'tasks',
    })),

    ...notes.map((item) => ({
      id: `note-${item.id}`,
      title: item.title || 'Untitled note',
      subtitle: 'Note',
      date: parseDate(item.updated_at || item.created_at),
      icon: '✎',
      color: theme.pink,
      screen: 'notes',
    })),

    ...expenses.map((item) => ({
      id: `expense-${item.id}`,
      title: item.title || item.category || 'Transaction',
      subtitle: `${String(
        item.transaction_type || item.type || 'Expense'
      )} · ${formatCurrency(item.amount)}`,
      date: parseDate(item.date || item.created_at),
      icon: '₹',
      color: theme.orange,
      screen: 'expenses',
    })),

    ...studySessions.map((item) => ({
      id: `study-${item.id}`,
      title: item.subject || 'Study session',
      subtitle: `Study · ${formatDuration(getStudyMinutes(item))}`,
      date: parseDate(
        item.study_date || item.created_at || item.date
      ),
      icon: '◷',
      color: theme.blue,
      screen: 'study',
    })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => b.date - a.date)
    .slice(0, 4);

  // DAILY PULSE

  const attentionCount =
    overdueTasks.length +
    overdueReminders.length +
    goalsNeedingAttention.length;

  const dailyPulseItems = [
    {
      label: 'Tasks due today',
      value: dueTodayTasks.length,
      icon: '✓',
      color: theme.primary,
      screen: 'tasks',
    },
    {
      label: 'Events today',
      value: todayEvents.length,
      icon: '▦',
      color: theme.blue,
      screen: 'calendar',
    },
    {
      label: 'Reminders today',
      value: todayReminders.length,
      icon: '◷',
      color: theme.orange,
      screen: 'reminders',
    },
    {
      label: 'Study today',
      value: formatDuration(todayStudyMinutes),
      icon: '✦',
      color: theme.green,
      screen: 'study',
    },
  ];

  const menuItems = [
    { label: 'Dashboard', icon: '◫', screen: 'dashboard' },
    { label: 'Tasks', icon: '✓', screen: 'tasks' },
    { label: 'Study Tracker', icon: '◷', screen: 'study' },
    { label: 'Expenses', icon: '₹', screen: 'expenses' },
    { label: 'Notes', icon: '▤', screen: 'notes' },
    { label: 'Goals', icon: '◎', screen: 'goals' },
    { label: 'Calendar', icon: '▦', screen: 'calendar' },
    { label: 'Reminders', icon: '♧', screen: 'reminders' },
    { label: 'Settings', icon: '⚙', screen: 'settings' },
  ];

  const quickActions = [
    { label: 'New task', icon: '+', screen: 'tasks', color: theme.primary },
    { label: 'Study session', icon: '◷', screen: 'study', color: theme.blue },
    { label: 'Record expense', icon: '₹', screen: 'expenses', color: theme.orange },
    { label: 'Write note', icon: '✎', screen: 'notes', color: theme.pink },
  ];

  const handleNavigate = (screen) => {
    if (onNavigate) onNavigate(screen);
  };

  // SMALL REUSABLE DISPLAY COMPONENTS

  const SectionHeading = ({ title, subtitle, action, onAction }) => (
    <View style={styles.sectionHeading}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        ) : null}
      </View>

      {action ? (
        <TouchableOpacity onPress={onAction}>
          <Text style={styles.sectionAction}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const DomainCard = ({
    title,
    subtitle,
    value,
    detail,
    icon,
    color,
    progress,
    screen,
  }) => (
    <TouchableOpacity
      style={styles.domainCard}
      activeOpacity={0.8}
      onPress={() => handleNavigate(screen)}
    >
      <View style={styles.domainTop}>
        <View
          style={[
            styles.domainIcon,
            { backgroundColor: `${color}20` },
          ]}
        >
          <Text style={[styles.domainIconText, { color }]}>{icon}</Text>
        </View>

        <Text style={styles.domainArrow}>↗</Text>
      </View>

      <Text style={styles.domainTitle}>{title}</Text>
      <Text style={styles.domainValue}>{value}</Text>
      <Text style={styles.domainDetail}>{detail}</Text>

      <View style={styles.domainTrack}>
        <View
          style={[
            styles.domainFill,
            {
              width: `${Math.max(0, Math.min(progress || 0, 100))}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>

      <Text style={styles.domainSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );

  // FIRST-TIME WELCOME SCREEN

  if (showFirstTimeWelcome) {
    return (
      <View style={styles.firstWelcomeContainer}>
        <View style={styles.firstWelcomeCard}>
          <View style={styles.firstWelcomeIconBox}>
            <Text style={styles.firstWelcomeSparkle}>✦</Text>
          </View>

          <Text style={styles.firstWelcomeEyebrow}>
            YOUR JOURNEY STARTS HERE
          </Text>

          <Text style={styles.firstWelcomeTitle}>
            Welcome to LifeSync, {firstName}!
          </Text>

          <Text style={styles.firstWelcomeDescription}>
            Your personal space to organise everyday life. Bring your
            tasks, studies, finances, goals, notes and events together.
          </Text>

          <View style={styles.firstWelcomeFeatures}>
            {[
              'Plan your everyday tasks',
              'Track your learning progress',
              'Manage your expenses',
              'Build goals and healthy habits',
              'Keep notes, events and reminders organised',
            ].map((feature) => (
              <View style={styles.firstWelcomeFeatureRow} key={feature}>
                <Text style={styles.firstWelcomeFeatureIcon}>✓</Text>
                <Text style={styles.firstWelcomeFeature}>{feature}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.firstWelcomeQuote}>
            "You don't have to do everything today. Just take the first step."
          </Text>

          {welcomeError ? (
            <Text style={styles.firstWelcomeError}>{welcomeError}</Text>
          ) : null}

          <TouchableOpacity
            style={[
              styles.firstWelcomeButton,
              welcomeSaving && { opacity: 0.6 },
            ]}
            onPress={onFinishWelcome}
            disabled={welcomeSaving}
            activeOpacity={0.8}
          >
            {welcomeSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.firstWelcomeButtonText}>
                  Let's get started
                </Text>
                <Text style={styles.firstWelcomeButtonArrow}>→</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.firstWelcomeFooter}>
            YOUR SPACE. YOUR PACE. YOUR PROGRESS.
          </Text>
        </View>
      </View>
    );
  }

  // MAIN DASHBOARD

  return (
    <View style={styles.appContainer}>
      {/* SIDEBAR */}

      <View style={styles.sidebar}>
        <View style={styles.brandContainer}>
          <View style={styles.brandIcon}>
            <Text style={styles.brandIconText}>L</Text>
          </View>

          <View>
            <Text style={styles.brandName}>LifeSync</Text>
            <Text style={styles.brandCaption}>PERSONAL LIFE DASHBOARD</Text>
          </View>
        </View>

        <Text style={styles.menuHeading}>WORKSPACE</Text>

        <ScrollView
          style={styles.menuScroll}
          contentContainerStyle={styles.menuScrollContent}
          showsVerticalScrollIndicator
          nestedScrollEnabled
        >
          {menuItems.map((item) => {
            const active = item.screen === 'dashboard';

            return (
              <TouchableOpacity
                key={item.screen}
                style={[
                  styles.menuItem,
                  active && styles.activeMenuItem,
                ]}
                onPress={() => handleNavigate(item.screen)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.menuIcon,
                    active && styles.activeMenuText,
                  ]}
                >
                  {item.icon}
                </Text>

                <Text
                  style={[
                    styles.menuLabel,
                    active && styles.activeMenuText,
                  ]}
                >
                  {item.label}
                </Text>

                {active ? <View style={styles.activeIndicator} /> : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sidebarBottom}>
          <View style={styles.sidebarProfile}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitial}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.profileRole}>Personal workspace</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={onLogout}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutIcon}>↪</Text>
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN CONTENT */}

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <View>
            <Text style={styles.breadcrumb}>LIFESYNC / YOUR LIFE MAP</Text>
            <Text style={styles.pageTitle}>Your life at a glance</Text>
            <Text style={styles.headerSubtitle}>
              One space. Everything that matters.
            </Text>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={refreshDashboard}
              activeOpacity={0.75}
            >
              <Text style={styles.refreshIcon}>↻</Text>
              <Text style={styles.refreshText}>Refresh</Text>
            </TouchableOpacity>

            <View style={styles.datePill}>
              <Text style={styles.dateIcon}>▦</Text>
              <Text style={styles.dateText}>
                {today.toLocaleDateString('en-US', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </Text>
            </View>

            <View style={styles.headerAvatar}>
              <Text style={styles.headerAvatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* DAILY PULSE HERO */}

        <View style={styles.hero}>
          <View style={styles.heroMain}>
            <View style={styles.heroEyebrowRow}>
              <View style={styles.heroLiveDot} />
              <Text style={styles.heroEyebrow}>YOUR DAILY PULSE</Text>
            </View>

            <Text style={styles.heroTitle}>
              Hello, {firstName}.
            </Text>

            <Text style={styles.heroDescription}>
              {attentionCount > 0
                ? `You have ${attentionCount} item${attentionCount === 1 ? '' : 's'} that may need your attention. Let's make today count.`
                : 'Take a look at your day, see how far you have come, and choose what matters next.'}
            </Text>

            <TouchableOpacity
              style={styles.heroButton}
              onPress={() => handleNavigate('tasks')}
              activeOpacity={0.8}
            >
              <Text style={styles.heroButtonText}>View my priorities</Text>
              <Text style={styles.heroButtonArrow}>→</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroSide}>
            <View style={styles.heroOrbit}>
              <View style={styles.heroOrbitInner}>
                <Text style={styles.heroSparkle}>✦</Text>
              </View>
            </View>
            <Text style={styles.heroSideCaption}>YOUR SPACE</Text>
            <Text style={styles.heroSideTitle}>Your pace.</Text>
          </View>
        </View>

        {/* LOADING AND ERROR */}

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={theme.primary} size="small" />
            <Text style={styles.loadingText}>Updating your life map...</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={refreshDashboard}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* TODAY'S PULSE */}

        <SectionHeading
          title="Today's pulse"
          subtitle="The things happening in your day"
        />

        <View style={styles.pulseGrid}>
          {dailyPulseItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.pulseItem}
              onPress={() => handleNavigate(item.screen)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.pulseIcon,
                  { backgroundColor: `${item.color}20` },
                ]}
              >
                <Text style={[styles.pulseIconText, { color: item.color }]}>
                  {item.icon}
                </Text>
              </View>

              <View style={styles.pulseTextBlock}>
                <Text style={styles.pulseValue}>{item.value}</Text>
                <Text style={styles.pulseLabel}>{item.label}</Text>
              </View>

              <Text style={styles.pulseArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ATTENTION STRIP */}

        {attentionCount > 0 ? (
          <TouchableOpacity
            style={styles.attentionBanner}
            onPress={() =>
              handleNavigate(
                overdueTasks.length > 0
                  ? 'tasks'
                  : overdueReminders.length > 0
                  ? 'reminders'
                  : 'goals'
              )
            }
            activeOpacity={0.8}
          >
            <View style={styles.attentionIcon}>
              <Text style={styles.attentionIconText}>!</Text>
            </View>

            <View style={styles.attentionContent}>
              <Text style={styles.attentionTitle}>
                A few things need your attention
              </Text>
              <Text style={styles.attentionDescription}>
                {[
                  overdueTasks.length
                    ? `${overdueTasks.length} overdue task${overdueTasks.length === 1 ? '' : 's'}`
                    : null,
                  overdueReminders.length
                    ? `${overdueReminders.length} missed reminder${overdueReminders.length === 1 ? '' : 's'}`
                    : null,
                  goalsNeedingAttention.length
                    ? `${goalsNeedingAttention.length} goal deadline${goalsNeedingAttention.length === 1 ? '' : 's'} passed`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>

            <Text style={styles.attentionArrow}>→</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.clearBanner}>
            <Text style={styles.clearBannerIcon}>✦</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.clearBannerTitle}>You're all caught up</Text>
              <Text style={styles.clearBannerText}>
                No overdue tasks, reminders or goal deadlines detected.
              </Text>
            </View>
          </View>
        )}

        {/* LIFE DOMAINS */}

        <SectionHeading
          title="Your life map"
          subtitle="Four important areas, one connected view"
        />

        <View style={styles.domainsGrid}>
          <DomainCard
            title="Productivity"
            value={`${completedTasks.length}/${tasks.length}`}
            detail={`${pendingTasks.length} tasks remaining`}
            subtitle="Tasks and deadlines"
            icon="✓"
            color={theme.primary}
            progress={taskCompletion}
            screen="tasks"
          />

          <DomainCard
            title="Learning"
            value={formatDuration(weeklyStudyMinutes)}
            detail={`${studyDays} active study days`}
            subtitle="Your last 7 days"
            icon="◷"
            color={theme.blue}
            progress={Math.min((weeklyStudyMinutes / 600) * 100, 100)}
            screen="study"
          />

          <DomainCard
            title="Personal growth"
            value={`${averageGoalProgress}%`}
            detail={`${activeGoals.length} active goals`}
            subtitle="Average active goal progress"
            icon="◎"
            color={theme.green}
            progress={averageGoalProgress}
            screen="goals"
          />

          <DomainCard
            title="Finance"
            value={formatCurrency(monthlySpending)}
            detail={`${formatCurrency(monthlyBalance)} net balance`}
            subtitle="This month's spending"
            icon="₹"
            color={theme.orange}
            progress={
              monthlyIncome > 0
                ? Math.max(
                    0,
                    Math.min((monthlySpending / monthlyIncome) * 100, 100)
                  )
                : 0
            }
            screen="expenses"
          />
        </View>

        {/* WEEKLY ACTIVITY */}

        <View style={styles.twoColumnSection}>
          <View style={styles.panel}>
            <View style={styles.panelHeading}>
              <View>
                <Text style={styles.panelTitle}>Your activity rhythm</Text>
                <Text style={styles.panelSubtitle}>
                  Activity recorded over the last 7 days
                </Text>
              </View>

              <View style={styles.activityLegend}>
                <View style={styles.legendSquare} />
                <Text style={styles.legendText}>Activity</Text>
              </View>
            </View>

            <View style={styles.activityChart}>
              {weeklyActivity.map((day, index) => {
                const intensity = day.count / maximumActivity;

                return (
                  <View key={`${day.label}-${index}`} style={styles.activityDay}>
                    <View
                      style={[
                        styles.activityHeatCell,
                        {
                          backgroundColor:
                            day.count === 0
                              ? theme.cardLight
                              : `${theme.primary}`,
                          opacity:
                            day.count === 0
                              ? 1
                              : 0.25 + intensity * 0.75,
                        },
                        day.isToday && styles.todayHeatCell,
                      ]}
                    >
                      <Text
                        style={[
                          styles.heatCellValue,
                          day.count > 0 && { color: '#FFFFFF' },
                        ]}
                      >
                        {day.count || '·'}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.activityDayLabel,
                        day.isToday && { color: theme.primary },
                      ]}
                    >
                      {day.label}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.activityChartFooter}>
              <Text style={styles.activityFooterText}>
                Study sessions, completed tasks and expenses recorded.
              </Text>
            </View>
          </View>

          {/* FINANCIAL SNAPSHOT */}

          <View style={styles.panel}>
            <View style={styles.panelHeading}>
              <View>
                <Text style={styles.panelTitle}>Money snapshot</Text>
                <Text style={styles.panelSubtitle}>This month so far</Text>
              </View>

              <TouchableOpacity onPress={() => handleNavigate('expenses')}>
                <Text style={styles.sectionAction}>Details →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.moneyMain}>
              <Text style={styles.moneyMainLabel}>TOTAL SPENDING</Text>
              <Text style={styles.moneyMainValue}>
                {formatCurrency(monthlySpending)}
              </Text>
            </View>

            <View style={styles.moneyRows}>
              <View style={styles.moneyRow}>
                <View style={[styles.moneyDot, { backgroundColor: theme.green }]} />
                <Text style={styles.moneyRowLabel}>Income</Text>
                <Text style={[styles.moneyRowValue, { color: theme.green }]}>
                  {formatCurrency(monthlyIncome)}
                </Text>
              </View>

              <View style={styles.moneyRow}>
                <View style={[styles.moneyDot, { backgroundColor: theme.orange }]} />
                <Text style={styles.moneyRowLabel}>Spending</Text>
                <Text style={styles.moneyRowValue}>
                  {formatCurrency(monthlySpending)}
                </Text>
              </View>

              <View style={styles.moneyRow}>
                <View style={[styles.moneyDot, { backgroundColor: theme.blue }]} />
                <Text style={styles.moneyRowLabel}>Net balance</Text>
                <Text
                  style={[
                    styles.moneyRowValue,
                    {
                      color: monthlyBalance >= 0 ? theme.green : theme.pink,
                    },
                  ]}
                >
                  {formatCurrency(monthlyBalance)}
                </Text>
              </View>
            </View>

            {monthlyTransactions.length === 0 ? (
              <Text style={styles.moneyEmpty}>
                No transactions recorded this month.
              </Text>
            ) : (
              <Text style={styles.moneyFootnote}>
                {monthlyTransactions.length} transaction
                {monthlyTransactions.length === 1 ? '' : 's'} this month
              </Text>
            )}
          </View>
        </View>

        {/* TIMELINE */}

        <SectionHeading
          title="Coming up"
          subtitle="Your tasks, events and reminders in one timeline"
          action="Open calendar →"
          onAction={() => handleNavigate('calendar')}
        />

        <View style={styles.timelinePanel}>
          {timelineItems.length > 0 ? (
            timelineItems.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={styles.timelineItem}
                onPress={() => handleNavigate(item.screen)}
                activeOpacity={0.75}
              >
                <View style={styles.timelineTime}>
                  <Text style={styles.timelineDay}>
                    {item.date.toLocaleDateString('en-US', {
                      day: '2-digit',
                    })}
                  </Text>
                  <Text style={styles.timelineMonth}>
                    {item.date.toLocaleDateString('en-US', {
                      month: 'short',
                    })}
                  </Text>
                </View>

                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: item.color },
                    ]}
                  />
                  {index !== timelineItems.length - 1 ? (
                    <View style={styles.timelineLine} />
                  ) : null}
                </View>

                <View style={styles.timelineInfo}>
                  <Text style={styles.timelineTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.timelineSubtitle}>
                    {item.subtitle}
                  </Text>
                </View>

                <Text style={styles.timelineArrow}>›</Text>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.timelineEmpty}>
              <Text style={styles.timelineEmptyIcon}>✧</Text>
              <Text style={styles.timelineEmptyTitle}>
                Your schedule is clear
              </Text>
              <Text style={styles.timelineEmptyText}>
                Tasks with deadlines, events and reminders for the next
                seven days will appear here.
              </Text>
            </View>
          )}
        </View>

        {/* INTELLIGENCE */}

        <SectionHeading
          title="LifeSync Intelligence"
          subtitle="Insights and recommendations based on your activity"
        />

        <IntelligencePanel
          accessToken={accessToken}
          darkMode={darkMode}
          refreshKey={refreshKey}
        />

        {/* RECENT ACTIVITY */}

        <SectionHeading
          title="Recently in your life"
          subtitle="A quick look at your latest updates"
          action="View tasks →"
          onAction={() => handleNavigate('tasks')}
        />

        <View style={styles.recentPanel}>
          {recentActivity.length > 0 ? (
            recentActivity.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.recentItem,
                  index === recentActivity.length - 1 && {
                    borderBottomWidth: 0,
                  },
                ]}
                onPress={() => handleNavigate(item.screen)}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.recentIcon,
                    { backgroundColor: `${item.color}20` },
                  ]}
                >
                  <Text style={[styles.recentIconText, { color: item.color }]}>
                    {item.icon}
                  </Text>
                </View>

                <View style={styles.recentInfo}>
                  <Text style={styles.recentTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.recentSubtitle}>{item.subtitle}</Text>
                </View>

                <Text style={styles.recentDate}>
                  {item.date.toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.recentEmpty}>
              <Text style={styles.recentEmptyIcon}>✦</Text>
              <Text style={styles.recentEmptyTitle}>
                Your story starts here
              </Text>
              <Text style={styles.recentEmptyText}>
                Add a task, record a study session or write a note.
                Your activity will appear here.
              </Text>
            </View>
          )}
        </View>

        {/* QUICK ACTIONS */}

        <SectionHeading
          title="Make something happen"
          subtitle="Shortcuts to your everyday tools"
        />

        <View style={styles.quickActions}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.quickAction}
              onPress={() => handleNavigate(action.screen)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.quickActionIcon,
                  { backgroundColor: `${action.color}20` },
                ]}
              >
                <Text
                  style={[
                    styles.quickActionIconText,
                    { color: action.color },
                  ]}
                >
                  {action.icon}
                </Text>
              </View>

              <Text style={styles.quickActionLabel}>{action.label}</Text>
              <Text style={styles.quickActionArrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* FOOTER */}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Your life, organised in one place.
          </Text>
          <Text style={styles.footerBrand}>LifeSync ✦</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const createStyles = (theme) =>
  StyleSheet.create({
    // FIRST-TIME WELCOME

    firstWelcomeContainer: {
      flex: 1,
      minHeight: '100%',
      backgroundColor: theme.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 25,
    },

    firstWelcomeCard: {
      width: '100%',
      maxWidth: 650,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 25,
      padding: 35,
      alignItems: 'center',
    },

    firstWelcomeIconBox: {
      width: 85,
      height: 85,
      borderRadius: 27,
      backgroundColor: theme.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 23,
    },

    firstWelcomeSparkle: {
      color: theme.primary,
      fontSize: 52,
    },

    firstWelcomeEyebrow: {
      color: theme.primary,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 2,
      marginBottom: 15,
      textAlign: 'center',
    },

    firstWelcomeTitle: {
      color: theme.text,
      fontSize: 29,
      fontWeight: '800',
      textAlign: 'center',
      marginBottom: 15,
    },

    firstWelcomeDescription: {
      color: theme.muted,
      fontSize: 13,
      lineHeight: 23,
      textAlign: 'center',
      maxWidth: 500,
    },

    firstWelcomeFeatures: {
      width: '100%',
      backgroundColor: theme.cardLight,
      borderRadius: 15,
      padding: 20,
      marginTop: 25,
      gap: 15,
    },

    firstWelcomeFeatureRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    firstWelcomeFeatureIcon: {
      color: theme.green,
      fontSize: 15,
      fontWeight: '800',
      marginRight: 12,
    },

    firstWelcomeFeature: {
      color: theme.text,
      fontSize: 12,
      flex: 1,
    },

    firstWelcomeQuote: {
      color: theme.muted,
      fontSize: 12,
      fontStyle: 'italic',
      textAlign: 'center',
      marginTop: 25,
      lineHeight: 20,
    },

    firstWelcomeError: {
      color: theme.pink,
      fontSize: 12,
      marginTop: 15,
      textAlign: 'center',
    },

    firstWelcomeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
      paddingHorizontal: 27,
      paddingVertical: 15,
      borderRadius: 12,
      marginTop: 25,
      minWidth: 190,
      minHeight: 48,
    },

    firstWelcomeButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },

    firstWelcomeButtonArrow: {
      color: '#FFFFFF',
      fontSize: 18,
      marginLeft: 12,
    },

    firstWelcomeFooter: {
      color: theme.muted,
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 1.5,
      marginTop: 25,
      textAlign: 'center',
    },

    // APP SHELL

    appContainer: {
      flex: 1,
      height: '100vh',
      minHeight: 0,
      flexDirection: 'row',
      backgroundColor: theme.background,
      overflow: 'hidden',
    },

    sidebar: {
      width: 238,
      height: '100vh',
      flexShrink: 0,
      flexDirection: 'column',
      backgroundColor: theme.sidebar,
      borderRightWidth: 1,
      borderRightColor: theme.border,
      paddingHorizontal: 19,
      paddingTop: 27,
      paddingBottom: 18,
      overflow: 'hidden',
    },

    brandContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 38,
      paddingHorizontal: 4,
      flexShrink: 0,
    },

    brandIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 11,
      shadowColor: theme.primary,
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 6,
    },

    brandIconText: {
      color: '#FFFFFF',
      fontSize: 23,
      fontWeight: '800',
    },

    brandName: {
      color: theme.text,
      fontSize: 20,
      fontWeight: '800',
    },

    brandCaption: {
      color: theme.muted,
      fontSize: 7,
      letterSpacing: 1,
      marginTop: 3,
    },

    menuHeading: {
      color: theme.muted,
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 1.5,
      marginBottom: 15,
      marginLeft: 10,
      flexShrink: 0,
    },

    menuScroll: {
      flex: 1,
      minHeight: 0,
      flexShrink: 1,
    },

    menuScrollContent: {
      flexGrow: 1,
      paddingBottom: 10,
    },

    menuItem: {
      height: 46,
      flexShrink: 0,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      marginBottom: 5,
    },

    activeMenuItem: {
      backgroundColor: theme.primarySoft,
    },

    menuIcon: {
      width: 27,
      color: theme.muted,
      fontSize: 18,
      fontWeight: '600',
    },

    menuLabel: {
      color: theme.muted,
      fontSize: 13,
      fontWeight: '500',
      flex: 1,
    },

    activeMenuText: {
      color: theme.primary,
      fontWeight: '700',
    },

    activeIndicator: {
      width: 5,
      height: 5,
      borderRadius: 5,
      backgroundColor: theme.primary,
    },

    sidebarBottom: {
      flexShrink: 0,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingTop: 17,
      backgroundColor: theme.sidebar,
    },

    sidebarProfile: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 17,
      flexShrink: 0,
    },

    profileAvatar: {
      width: 37,
      height: 37,
      borderRadius: 13,
      backgroundColor: theme.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },

    profileInitial: {
      color: theme.primary,
      fontSize: 15,
      fontWeight: '800',
    },

    profileInfo: {
      flex: 1,
      minWidth: 0,
    },

    profileName: {
      color: theme.text,
      fontSize: 12,
      fontWeight: '700',
    },

    profileRole: {
      color: theme.muted,
      fontSize: 10,
      marginTop: 3,
    },

    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 9,
      paddingVertical: 9,
      minHeight: 40,
    },

    logoutIcon: {
      color: theme.muted,
      fontSize: 18,
      marginRight: 10,
    },

    logoutText: {
      color: theme.muted,
      fontSize: 12,
      fontWeight: '600',
    },

    // MAIN CONTENT

    mainScroll: {
      flex: 1,
      minWidth: 0,
      backgroundColor: theme.background,
    },

    mainContent: {
      paddingHorizontal: 34,
      paddingTop: 28,
      paddingBottom: 40,
      width: '100%',
      maxWidth: 1600,
      alignSelf: 'center',
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 25,
      flexWrap: 'wrap',
      gap: 15,
    },

    breadcrumb: {
      color: theme.primary,
      fontSize: 9,
      letterSpacing: 1.5,
      fontWeight: '800',
      marginBottom: 7,
    },

    pageTitle: {
      color: theme.text,
      fontSize: 27,
      fontWeight: '800',
      letterSpacing: -0.7,
    },

    headerSubtitle: {
      color: theme.muted,
      fontSize: 11,
      marginTop: 5,
    },

    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flexWrap: 'wrap',
    },

    refreshButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      backgroundColor: theme.card,
    },

    refreshIcon: {
      color: theme.primary,
      fontSize: 17,
      marginRight: 7,
    },

    refreshText: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '600',
    },

    datePill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 11,
      backgroundColor: theme.card,
    },

    dateIcon: {
      color: theme.primary,
      marginRight: 8,
    },

    dateText: {
      color: theme.muted,
      fontSize: 11,
    },

    headerAvatar: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: theme.primarySoft,
      borderWidth: 1,
      borderColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headerAvatarText: {
      color: theme.primary,
      fontSize: 15,
      fontWeight: '800',
    },

    // HERO

    hero: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#29213D',
      borderRadius: 23,
      borderWidth: 1,
      borderColor: '#49365F',
      paddingHorizontal: 30,
      paddingVertical: 27,
      minHeight: 215,
      marginBottom: 29,
      overflow: 'hidden',
    },

    heroMain: {
      flex: 1,
      maxWidth: 650,
      zIndex: 2,
    },

    heroEyebrowRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 13,
    },

    heroLiveDot: {
      width: 7,
      height: 7,
      borderRadius: 7,
      backgroundColor: '#70D8B1',
      marginRight: 8,
    },

    heroEyebrow: {
      color: '#C9B6F1',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.7,
    },

    heroTitle: {
      color: '#FFFFFF',
      fontSize: 34,
      fontWeight: '800',
      letterSpacing: -1,
      marginBottom: 9,
    },

    heroDescription: {
      color: '#C5BBD5',
      fontSize: 12,
      lineHeight: 20,
      maxWidth: 480,
    },

    heroButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      backgroundColor: '#A184E8',
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 11,
      marginTop: 19,
    },

    heroButtonText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },

    heroButtonArrow: {
      color: '#FFFFFF',
      fontSize: 16,
      marginLeft: 12,
    },

    heroSide: {
      width: 180,
      alignItems: 'center',
      justifyContent: 'center',
    },

    heroOrbit: {
      width: 125,
      height: 125,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: '#8165AA',
      alignItems: 'center',
      justifyContent: 'center',
    },

    heroOrbitInner: {
      width: 79,
      height: 79,
      borderRadius: 25,
      backgroundColor: '#9471D5',
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-9deg' }],
      shadowColor: '#A184E8',
      shadowOpacity: 0.5,
      shadowRadius: 20,
      elevation: 8,
    },

    heroSparkle: {
      color: '#FFFFFF',
      fontSize: 40,
    },

    heroSideCaption: {
      color: '#C9B6F1',
      fontSize: 8,
      letterSpacing: 2,
      fontWeight: '700',
      marginTop: 10,
    },

    heroSideTitle: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
      marginTop: 3,
    },

    // SECTION HEADINGS

    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 8,
      marginBottom: 14,
      gap: 10,
    },

    sectionTitle: {
      color: theme.text,
      fontSize: 17,
      fontWeight: '800',
      letterSpacing: -0.3,
    },

    sectionSubtitle: {
      color: theme.muted,
      fontSize: 10,
      marginTop: 5,
    },

    sectionAction: {
      color: theme.primary,
      fontSize: 10,
      fontWeight: '800',
    },

    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      marginBottom: 17,
    },

    loadingText: {
      color: theme.muted,
      fontSize: 11,
    },

    errorBox: {
      backgroundColor: theme.pinkSoft,
      borderColor: theme.pink,
      borderWidth: 1,
      padding: 14,
      borderRadius: 12,
      marginBottom: 20,
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 10,
    },

    errorText: {
      color: theme.text,
      fontSize: 12,
      flex: 1,
    },

    retryText: {
      color: theme.primary,
      fontWeight: '700',
      fontSize: 12,
    },

    // DAILY PULSE

    pulseGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 11,
      marginBottom: 17,
    },

    pulseItem: {
      flex: 1,
      minWidth: 175,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 15,
      paddingHorizontal: 13,
      paddingVertical: 14,
    },

    pulseIcon: {
      width: 37,
      height: 37,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 11,
    },

    pulseIconText: {
      fontSize: 18,
      fontWeight: '800',
    },

    pulseTextBlock: {
      flex: 1,
    },

    pulseValue: {
      color: theme.text,
      fontSize: 17,
      fontWeight: '800',
    },

    pulseLabel: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 3,
    },

    pulseArrow: {
      color: theme.muted,
      fontSize: 21,
      marginLeft: 5,
    },

    // ATTENTION

    attentionBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.orangeSoft,
      borderWidth: 1,
      borderColor: theme.orange,
      borderRadius: 14,
      padding: 14,
      marginBottom: 27,
    },

    attentionIcon: {
      width: 32,
      height: 32,
      borderRadius: 11,
      backgroundColor: `${theme.orange}25`,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 11,
    },

    attentionIconText: {
      color: theme.orange,
      fontSize: 18,
      fontWeight: '900',
    },

    attentionContent: {
      flex: 1,
    },

    attentionTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '800',
    },

    attentionDescription: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 4,
    },

    attentionArrow: {
      color: theme.orange,
      fontSize: 18,
      marginLeft: 8,
    },

    clearBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.greenSoft,
      borderWidth: 1,
      borderColor: `${theme.green}55`,
      borderRadius: 14,
      padding: 14,
      marginBottom: 27,
    },

    clearBannerIcon: {
      color: theme.green,
      fontSize: 22,
      marginRight: 12,
    },

    clearBannerTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '800',
    },

    clearBannerText: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 4,
    },

    // LIFE DOMAINS

    domainsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 13,
      marginBottom: 28,
    },

    domainCard: {
      flex: 1,
      minWidth: 190,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      padding: 16,
    },

    domainTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },

    domainIcon: {
      width: 37,
      height: 37,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },

    domainIconText: {
      fontSize: 19,
      fontWeight: '800',
    },

    domainArrow: {
      color: theme.muted,
      fontSize: 16,
    },

    domainTitle: {
      color: theme.muted,
      fontSize: 10,
      fontWeight: '700',
    },

    domainValue: {
      color: theme.text,
      fontSize: 23,
      fontWeight: '800',
      marginTop: 6,
    },

    domainDetail: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 4,
      marginBottom: 13,
    },

    domainTrack: {
      height: 5,
      backgroundColor: theme.cardLight,
      borderRadius: 8,
      overflow: 'hidden',
    },

    domainFill: {
      height: '100%',
      borderRadius: 8,
    },

    domainSubtitle: {
      color: theme.muted,
      fontSize: 8,
      marginTop: 8,
    },

    // TWO-COLUMN PANELS

    twoColumnSection: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 15,
      marginBottom: 28,
    },

    panel: {
      flex: 1,
      minWidth: 270,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      padding: 19,
    },

    panelHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 20,
    },

    panelTitle: {
      color: theme.text,
      fontSize: 13,
      fontWeight: '800',
    },

    panelSubtitle: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 5,
    },

    // ACTIVITY CHART

    activityLegend: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },

    legendSquare: {
      width: 8,
      height: 8,
      borderRadius: 3,
      backgroundColor: theme.primary,
    },

    legendText: {
      color: theme.muted,
      fontSize: 9,
    },

    activityChart: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 7,
    },

    activityDay: {
      flex: 1,
      alignItems: 'center',
    },

    activityHeatCell: {
      width: '100%',
      maxWidth: 47,
      height: 65,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },

    todayHeatCell: {
      borderWidth: 1,
      borderColor: theme.primary,
    },

    heatCellValue: {
      color: theme.muted,
      fontSize: 14,
      fontWeight: '800',
    },

    activityDayLabel: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 9,
    },

    activityChartFooter: {
      borderTopWidth: 1,
      borderTopColor: theme.border,
      marginTop: 16,
      paddingTop: 12,
    },

    activityFooterText: {
      color: theme.muted,
      fontSize: 9,
      lineHeight: 15,
    },

    // FINANCE

    moneyMain: {
      backgroundColor: theme.cardLight,
      borderRadius: 12,
      padding: 14,
      marginBottom: 13,
    },

    moneyMainLabel: {
      color: theme.muted,
      fontSize: 8,
      fontWeight: '800',
      letterSpacing: 1.2,
    },

    moneyMainValue: {
      color: theme.text,
      fontSize: 25,
      fontWeight: '800',
      marginTop: 7,
    },

    moneyRows: {
      gap: 13,
    },

    moneyRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    moneyDot: {
      width: 8,
      height: 8,
      borderRadius: 8,
      marginRight: 9,
    },

    moneyRowLabel: {
      color: theme.muted,
      fontSize: 10,
      flex: 1,
    },

    moneyRowValue: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '800',
    },

    moneyEmpty: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 15,
      lineHeight: 15,
    },

    moneyFootnote: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 15,
    },

    // TIMELINE

    timelinePanel: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      paddingHorizontal: 18,
      paddingVertical: 7,
      marginBottom: 28,
    },

    timelineItem: {
      minHeight: 69,
      flexDirection: 'row',
      alignItems: 'center',
    },

    timelineTime: {
      width: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },

    timelineDay: {
      color: theme.text,
      fontSize: 18,
      fontWeight: '800',
    },

    timelineMonth: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 2,
    },

    timelineRail: {
      width: 22,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: 10,
    },

    timelineDot: {
      width: 10,
      height: 10,
      borderRadius: 10,
      zIndex: 2,
    },

    timelineLine: {
      position: 'absolute',
      top: '50%',
      bottom: -18,
      width: 1,
      backgroundColor: theme.border,
    },

    timelineInfo: {
      flex: 1,
      paddingVertical: 13,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },

    timelineTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '700',
    },

    timelineSubtitle: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 5,
    },

    timelineArrow: {
      color: theme.muted,
      fontSize: 20,
      paddingLeft: 10,
    },

    timelineEmpty: {
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 29,
    },

    timelineEmptyIcon: {
      color: theme.primary,
      fontSize: 30,
      marginBottom: 8,
    },

    timelineEmptyTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: '800',
    },

    timelineEmptyText: {
      color: theme.muted,
      fontSize: 9,
      lineHeight: 16,
      textAlign: 'center',
      maxWidth: 350,
      marginTop: 6,
    },

    // RECENT ACTIVITY

    recentPanel: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      paddingHorizontal: 17,
      paddingVertical: 5,
      marginBottom: 28,
    },

    recentItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },

    recentIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 11,
    },

    recentIconText: {
      fontSize: 16,
      fontWeight: '800',
    },

    recentInfo: {
      flex: 1,
    },

    recentTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '700',
    },

    recentSubtitle: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 4,
    },

    recentDate: {
      color: theme.muted,
      fontSize: 9,
      marginLeft: 8,
    },

    recentEmpty: {
      alignItems: 'center',
      paddingVertical: 25,
    },

    recentEmptyIcon: {
      color: theme.primary,
      fontSize: 30,
      marginBottom: 8,
    },

    recentEmptyTitle: {
      color: theme.text,
      fontSize: 12,
      fontWeight: '800',
    },

    recentEmptyText: {
      color: theme.muted,
      fontSize: 9,
      textAlign: 'center',
      lineHeight: 16,
      maxWidth: 350,
      marginTop: 6,
    },

    // QUICK ACTIONS

    quickActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 11,
      marginBottom: 28,
    },

    quickAction: {
      flex: 1,
      minWidth: 165,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      paddingHorizontal: 13,
      paddingVertical: 13,
      flexDirection: 'row',
      alignItems: 'center',
    },

    quickActionIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },

    quickActionIconText: {
      fontSize: 18,
      fontWeight: '800',
    },

    quickActionLabel: {
      color: theme.text,
      fontSize: 10,
      fontWeight: '700',
      flex: 1,
    },

    quickActionArrow: {
      color: theme.muted,
      fontSize: 15,
    },

    // FOOTER

    footer: {
      marginTop: 3,
      paddingTop: 17,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 8,
    },

    footerText: {
      color: theme.muted,
      fontSize: 10,
    },

    footerBrand: {
      color: theme.primary,
      fontSize: 10,
      fontWeight: '800',
    },
  });

export default DashboardScreen;
