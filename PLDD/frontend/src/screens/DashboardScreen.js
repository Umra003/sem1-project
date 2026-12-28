import React, { useState, useEffect, useCallback, useMemo } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';

const API_URL = 'http://127.0.0.1:8000/api/users/';

const LIGHT = {
  background: '#F4F7FA',
  sidebar: '#FFFFFF',
  card: '#FFFFFF',
  border: '#E2E8F0',
  primary: '#123B50',
  primaryLight: '#E5EEF2',
  accent: '#0D9488',
  accentLight: '#DDF4F0',
  text: '#172B3A',
  muted: '#64748B',
  green: '#16845D',
  greenLight: '#E2F3EA',
  orange: '#C27A32',
  orangeLight: '#FBF0E2',
  pink: '#C45B78',
  pinkLight: '#F9E9EE',
  blue: '#4779B8',
  blueLight: '#E8F0FA',
  welcomeLogoText: '#FFFFFF',
};

const DARK = {
  ...LIGHT,
  background: '#111B27',
  sidebar: '#162331',
  card: '#1C2A38',
  border: '#344456',
  primary: '#2DD4BF',
  primaryLight: '#173E43',
  accent: '#2DD4BF',
  accentLight: '#173E43',
  text: '#F1F5F9',
  muted: '#A8B7C7',
  green: '#65D6A4',
  greenLight: '#1D4038',
  orange: '#F2B66D',
  orangeLight: '#453725',
  pink: '#F19AB0',
  pinkLight: '#452C38',
  blue: '#8DB8F0',
  blueLight: '#263C55',
  welcomeLogoText: '#102D35',
};

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const pad = (value) => String(value).padStart(2, '0');

const dateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const isCompleted = (item) =>
  item.completed === true ||
  item.is_completed === true ||
  item.status === 'completed' ||
  item.status === 'Completed';

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;

const formatDuration = (minutes) => {
  const total = Math.max(0, Math.round(Number(minutes || 0)));
  const hours = Math.floor(total / 60);
  const remaining = total % 60;

  if (!hours) return `${remaining}m`;
  if (!remaining) return `${hours}h`;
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

const getDateLabel = (value) => {
  const date = parseDate(value);
  if (!date) return 'No date';

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

const getPriorityColor = (priority, theme) => {
  const value = String(priority || '').toLowerCase();

  if (value === 'high') return theme.pink;
  if (value === 'medium') return theme.orange;

  return theme.green;
};

export default function DashboardScreen({
  userName,
  onLogout,
  onNavigate,
  accessToken,
  darkMode = false,
  showFirstTimeWelcome = false,
  onFinishWelcome,
  welcomeSaving = false,
  welcomeError = '',
}) {
  const { width } = useWindowDimensions();

  const theme = darkMode ? DARK : LIGHT;
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [data, setData] = useState({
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
  const firstName = displayName.trim().split(' ')[0];

  const today = new Date();
  const todayKey = dateKey(today);

  const startToday = new Date(today);
  startToday.setHours(0, 0, 0, 0);

  const endToday = new Date(today);
  endToday.setHours(23, 59, 59, 999);

  const startWeek = new Date(startToday);
  startWeek.setDate(startWeek.getDate() - 6);

  const startMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  const navigate = (screen) => {
    if (onNavigate) onNavigate(screen);
  };

  const loadDashboard = useCallback(async () => {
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
        throw new Error('Your session has expired. Please log in again.');
      }

      if (responses.some((response) => !response.ok)) {
        throw new Error('Unable to load dashboard data. Please try again.');
      }

      const results = await Promise.all(
        responses.map((response) => response.json())
      );

      setData({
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
    loadDashboard();
  }, [loadDashboard, refreshKey]);

  const refreshDashboard = () => {
    setRefreshKey((value) => value + 1);
  };

  const {
    tasks,
    goals,
    expenses,
    studySessions,
    events,
    reminders,
  } = data;

  // TASK ANALYSIS

  const completedTasks = tasks.filter(isCompleted);
  const pendingTasks = tasks.filter((task) => !isCompleted(task));

  const overdueTasks = pendingTasks.filter((task) => {
    const date = parseDate(task.due_date);
    return date && date < startToday;
  });

  const dueTodayTasks = pendingTasks.filter((task) => {
    const date = parseDate(task.due_date);
    return date && dateKey(date) === todayKey;
  });

  const completionRate = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;

  // STUDY ANALYSIS

  const weeklySessions = studySessions.filter((session) => {
    const date = parseDate(
      session.study_date || session.date || session.created_at
    );

    return date && date >= startWeek && date <= endToday;
  });

  const weeklyStudyMinutes = weeklySessions.reduce(
    (sum, session) => sum + getStudyMinutes(session),
    0
  );

  const todaySessions = studySessions.filter((session) => {
    const date = parseDate(
      session.study_date || session.date || session.created_at
    );

    return date && dateKey(date) === todayKey;
  });

  const todayStudyMinutes = todaySessions.reduce(
    (sum, session) => sum + getStudyMinutes(session),
    0
  );

  // EXPENSE ANALYSIS

  const monthlyExpenses = expenses.filter((item) => {
    const date = parseDate(item.date || item.created_at);
    return date && date >= startMonth;
  });

  const monthlyIncome = monthlyExpenses.reduce((sum, item) => {
    const type = String(
      item.transaction_type || item.type || ''
    ).toLowerCase();

    return type === 'income' ? sum + Number(item.amount || 0) : sum;
  }, 0);

  const monthlySpending = monthlyExpenses.reduce((sum, item) => {
    const type = String(
      item.transaction_type || item.type || 'expense'
    ).toLowerCase();

    return type === 'income' ? sum : sum + Number(item.amount || 0);
  }, 0);

  const monthlyBalance = monthlyIncome - monthlySpending;

  const categoryTotals = {};

  monthlyExpenses.forEach((item) => {
    const type = String(
      item.transaction_type || item.type || 'expense'
    ).toLowerCase();

    if (type === 'income') return;

    const category = item.category || 'Other';
    categoryTotals[category] =
      (categoryTotals[category] || 0) + Number(item.amount || 0);
  });

  const categoryColors = [
    theme.primary,
    theme.blue,
    theme.green,
    theme.orange,
    theme.pink,
  ];

  const expenseCategories = Object.entries(categoryTotals)
    .map(([name, amount], index) => ({
      name,
      amount,
      color: categoryColors[index % categoryColors.length],
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  // GOAL ANALYSIS

  const activeGoals = goals.filter((goal) => !isCompleted(goal));

  // EVENTS AND REMINDERS

  const todayEvents = events.filter((event) => {
    const date = parseDate(event.event_date || event.date);
    return date && dateKey(date) === todayKey;
  });

  const pendingReminders = reminders.filter(
    (reminder) => !isCompleted(reminder)
  );

  const todayReminders = pendingReminders.filter((reminder) => {
    const date = parseDate(
      reminder.reminder_date || reminder.date
    );

    return date && dateKey(date) === todayKey;
  });

  const overdueReminders = pendingReminders.filter((reminder) => {
    const date = parseDate(
      reminder.reminder_date || reminder.date
    );

    return date && date < startToday;
  });

  const overdueGoals = activeGoals.filter((goal) => {
    const date = parseDate(goal.target_date);
    return date && date < startToday;
  });

  const attentionCount =
    overdueTasks.length + overdueReminders.length + overdueGoals.length;

  // WEEKLY PRODUCTIVITY

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startWeek);
    date.setDate(date.getDate() + index);

    const key = dateKey(date);

    const studyMinutes = studySessions
      .filter((session) => {
        const sessionDate = parseDate(
          session.study_date || session.date || session.created_at
        );

        return sessionDate && dateKey(sessionDate) === key;
      })
      .reduce((sum, session) => sum + getStudyMinutes(session), 0);

    const completedCount = completedTasks.filter((task) => {
      const taskDate = parseDate(task.updated_at || task.created_at);
      return taskDate && dateKey(taskDate) === key;
    }).length;

    return {
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      study: studyMinutes,
      tasks: completedCount,
      isToday: key === todayKey,
    };
  });

  const maxStudy = Math.max(
    ...weeklyActivity.map((day) => day.study),
    60
  );

  const maxTasks = Math.max(
    ...weeklyActivity.map((day) => day.tasks),
    1
  );

  // DASHBOARD LISTS

  const upcomingTasks = pendingTasks
    .filter((task) => {
      const date = parseDate(task.due_date);
      return date && date >= startToday;
    })
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
    .slice(0, 3);

  const recentSessions = [...studySessions]
    .sort((a, b) => {
      const dateA = parseDate(
        a.study_date || a.created_at || a.date
      ) || new Date(0);

      const dateB = parseDate(
        b.study_date || b.created_at || b.date
      ) || new Date(0);

      return dateB - dateA;
    })
    .slice(0, 3);

  const upcomingEvents = events
    .filter((event) => {
      const date = parseDate(event.event_date || event.date);
      return date && date >= startToday;
    })
    .sort((a, b) =>
      new Date(a.event_date || a.date) -
      new Date(b.event_date || b.date)
    )
    .slice(0, 3);

  const visibleReminders = pendingReminders
    .filter((reminder) => {
      const date = parseDate(
        reminder.reminder_date || reminder.date
      );

      return date && date >= startToday;
    })
    .sort((a, b) =>
      new Date(a.reminder_date || a.date) -
      new Date(b.reminder_date || b.date)
    )
    .slice(0, 3);

  const menuItems = [
    { label: 'Dashboard', icon: '▦', screen: 'dashboard' },
    { label: 'Tasks', icon: '✓', screen: 'tasks' },
    { label: 'Study Tracker', icon: '◷', screen: 'study' },
    { label: 'Expenses', icon: '₹', screen: 'expenses' },
    { label: 'Notes', icon: '▤', screen: 'notes' },
    { label: 'Goals', icon: '◎', screen: 'goals' },
    { label: 'Calendar', icon: '▦', screen: 'calendar' },
    { label: 'Reminders', icon: '♧', screen: 'reminders' },
    { label: 'Settings', icon: '⚙', screen: 'settings' },
  ];

  const isCompact = width < 900;
  const isMobile = width < 650;

  // FIRST-TIME WELCOME

  if (showFirstTimeWelcome) {
    return (
      <View style={styles.welcomeScreen}>
        <View style={styles.welcomeCard}>
          <View style={styles.welcomeLogo}>
            <Text style={styles.welcomeLogoText}>✦</Text>
          </View>

          <Text style={styles.welcomeEyebrow}>
            YOUR JOURNEY STARTS HERE
          </Text>

          <Text style={styles.welcomeTitle}>
            Welcome to LifeSync, {firstName}!
          </Text>

          <Text style={styles.welcomeDescription}>
            Your personal space to organise everyday life. Bring your
            tasks, studies, finances, goals, notes and events together.
          </Text>

          {[
            'Plan your everyday tasks',
            'Track your learning progress',
            'Manage your expenses',
            'Build goals and healthy habits',
            'Keep notes, events and reminders organised',
          ].map((feature) => (
            <View key={feature} style={styles.welcomeFeature}>
              <Text style={styles.welcomeCheck}>✓</Text>
              <Text style={styles.welcomeFeatureText}>{feature}</Text>
            </View>
          ))}

          {welcomeError ? (
            <Text style={styles.errorText}>{welcomeError}</Text>
          ) : null}

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onFinishWelcome}
            disabled={welcomeSaving}
          >
            {welcomeSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Let's get started →
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // REUSABLE COMPONENTS

  const SectionHeading = ({ title, subtitle }) => (
    <View style={styles.sectionHeading}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );

  const SummaryCard = ({
    title,
    value,
    detail,
    icon,
    color,
    lightColor,
  }) => (
    <View style={styles.summaryCard}>
      <View style={[styles.summaryIcon, { backgroundColor: lightColor }]}>
        <Text style={[styles.summaryIconText, { color }]}>{icon}</Text>
      </View>

      <Text style={styles.summaryLabel}>{title}</Text>

      <Text style={styles.summaryValue} numberOfLines={1}>
        {value}
      </Text>

      <Text style={styles.summaryDetail}>{detail}</Text>
    </View>
  );

  const DataRow = ({
    icon,
    title,
    subtitle,
    right,
    color,
    onPress,
  }) => (
    <TouchableOpacity
      style={styles.dataRow}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <View style={[styles.rowIcon, { backgroundColor: `${color}20` }]}>
        <Text style={[styles.rowIconText, { color }]}>{icon}</Text>
      </View>

      <View style={styles.rowContent}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.rowSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>

      {right ? <Text style={styles.rowRight}>{right}</Text> : null}
    </TouchableOpacity>
  );

  const EmptyMessage = ({ message }) => (
    <View style={styles.emptyMessage}>
      <Text style={styles.emptyMessageText}>{message}</Text>
    </View>
  );

  const Panel = ({
    title,
    subtitle,
    action,
    onAction,
    children,
  }) => (
    <View style={styles.panel}>
      <View style={styles.panelHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.panelTitle}>{title}</Text>
          {subtitle ? (
            <Text style={styles.panelSubtitle}>{subtitle}</Text>
          ) : null}
        </View>

        {action ? (
          <TouchableOpacity onPress={onAction}>
            <Text style={styles.sectionAction}>{action}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {children}
    </View>
  );

  // MAIN DASHBOARD

  return (
    <View style={styles.app}>
      {/* SIDEBAR */}

      <View style={[styles.sidebar, isMobile && styles.mobileSidebar]}>
        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Text style={styles.brandIconText}>✦</Text>
          </View>

          {!isMobile ? (
            <View>
              <Text style={styles.brandName}>LifeSync</Text>
              <Text style={styles.brandCaption}>YOUR PERSONAL SPACE</Text>
            </View>
          ) : null}
        </View>

        {!isMobile ? (
          <Text style={styles.menuHeading}>WORKSPACE</Text>
        ) : null}

        <ScrollView
          style={styles.menuScroll}
          contentContainerStyle={styles.menuContent}
          showsVerticalScrollIndicator={false}
        >
          {menuItems.map((item) => {
            const active = item.screen === 'dashboard';

            return (
              <TouchableOpacity
                key={item.screen}
                style={[
                  styles.menuItem,
                  active && styles.activeMenuItem,
                  isMobile && styles.mobileMenuItem,
                ]}
                onPress={() => navigate(item.screen)}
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

                {!isMobile ? (
                  <Text
                    style={[
                      styles.menuLabel,
                      active && styles.activeMenuText,
                    ]}
                  >
                    {item.label}
                  </Text>
                ) : null}

                {active && !isMobile ? (
                  <View style={styles.activeDot} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sidebarBottom}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>

            {!isMobile ? (
              <View style={{ flex: 1 }}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={styles.profileCaption}>
                  Personal workspace
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={onLogout}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutIcon}>↪</Text>
            {!isMobile ? (
              <Text style={styles.logoutText}>Log out</Text>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN CONTENT */}

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {/* TOP BAR */}

        <View style={styles.topBar}>
          <View>
            <Text style={styles.breadcrumb}>
              WORKSPACE　/　DASHBOARD
            </Text>
            <Text style={styles.pageTitle}>Your life at a glance</Text>
            <Text style={styles.pageSubtitle}>
              One space. Everything that matters.
            </Text>
          </View>

          <View style={styles.topActions}>
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={refreshDashboard}
            >
              <Text style={styles.refreshIcon}>↻</Text>
              {!isCompact ? (
                <Text style={styles.refreshText}>Refresh</Text>
              ) : null}
            </TouchableOpacity>

            <View style={styles.datePill}>
              <Text style={styles.dateIcon}>▦</Text>
              {!isCompact ? (
                <Text style={styles.dateText}>
                  {today.toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </Text>
              ) : null}
            </View>

            <View style={styles.topAvatar}>
              <Text style={styles.topAvatarText}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* WELCOME BANNER */}

        <View style={styles.hero}>
          <View style={styles.heroContent}>
            <Text style={styles.heroEyebrow}>
              ✦　YOUR PERSONAL WORKSPACE
            </Text>
            <Text style={styles.heroTitle}>Good day, {firstName}!</Text>
            <Text style={styles.heroDescription}>
              Here's what's happening in your digital life today.
            </Text>
          </View>

          <View style={styles.heroDecoration}>
            <Text style={styles.heroDecorationIcon}>▦</Text>
            <Text style={styles.heroSparkle}>✦</Text>
          </View>
        </View>

        {/* QUICK ACTIONS */}

        <View style={styles.quickActionBar}>
          <Text style={styles.quickActionHeading}>Quick actions</Text>

          {[
            { label: 'Add Task', icon: '+', screen: 'tasks' },
            { label: 'Study', icon: '◷', screen: 'study' },
            { label: 'Add Note', icon: '▤', screen: 'notes' },
            { label: 'Add Expense', icon: '₹', screen: 'expenses' },
          ].map((item, index) => (
            <TouchableOpacity
              key={item.screen}
              style={[
                styles.quickActionButton,
                index === 0 && styles.quickActionPrimary,
              ]}
              onPress={() => navigate(item.screen)}
            >
              <Text
                style={[
                  styles.quickActionButtonIcon,
                  index === 0 && styles.quickActionPrimaryText,
                ]}
              >
                {item.icon}
              </Text>

              <Text
                style={[
                  styles.quickActionButtonText,
                  index === 0 && styles.quickActionPrimaryText,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* LOADING / ERROR */}

        {loading ? (
          <View style={styles.statusBox}>
            <ActivityIndicator color={theme.accent} />
            <Text style={styles.statusText}>
              Loading your dashboard...
            </Text>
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

        {/* SUMMARY CARDS */}

        <View style={styles.summaryGrid}>
          <SummaryCard
            title="Total Tasks"
            value={tasks.length}
            detail="Across all priorities"
            icon="▤"
            color={theme.primary}
            lightColor={theme.primaryLight}
          />

          <SummaryCard
            title="Completed Tasks"
            value={completedTasks.length}
            detail={`${completionRate}% completion rate`}
            icon="✓"
            color={theme.green}
            lightColor={theme.greenLight}
          />

          <SummaryCard
            title="Study Hours"
            value={`${(weeklyStudyMinutes / 60).toFixed(1)} h`}
            detail="Total focused time this week"
            icon="◷"
            color={theme.blue}
            lightColor={theme.blueLight}
          />

          <SummaryCard
            title="Total Expenses"
            value={formatCurrency(monthlySpending)}
            detail="This month's spending"
            icon="₹"
            color={theme.pink}
            lightColor={theme.pinkLight}
          />

          <SummaryCard
            title="Active Goals"
            value={activeGoals.length}
            detail="Working toward targets"
            icon="◎"
            color={theme.orange}
            lightColor={theme.orangeLight}
          />
        </View>

        {/* ATTENTION NOTICE */}

        {attentionCount > 0 ? (
          <TouchableOpacity
            style={styles.attentionBanner}
            onPress={() =>
              navigate(
                overdueTasks.length
                  ? 'tasks'
                  : overdueReminders.length
                  ? 'reminders'
                  : 'goals'
              )
            }
          >
            <View style={styles.attentionIcon}>
              <Text style={styles.attentionIconText}>!</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.attentionTitle}>
                A few things need your attention
              </Text>
              <Text style={styles.attentionSubtitle}>
                {[
                  overdueTasks.length
                    ? `${overdueTasks.length} overdue task(s)`
                    : null,
                  overdueReminders.length
                    ? `${overdueReminders.length} overdue reminder(s)`
                    : null,
                  overdueGoals.length
                    ? `${overdueGoals.length} goal deadline(s) passed`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>

            <Text style={styles.attentionArrow}>→</Text>
          </TouchableOpacity>
        ) : null}

        {/* CHARTS ROW */}

        <View
          style={[
            styles.chartGrid,
            isCompact && styles.stackedGrid,
          ]}
        >
          <Panel
            title="Weekly Productivity"
            subtitle="A look at your study time and completed tasks."
          >
            <View style={styles.chartLegend}>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: theme.primary },
                  ]}
                />
                <Text style={styles.legendText}>Study hours</Text>
              </View>

              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: theme.blue },
                  ]}
                />
                <Text style={styles.legendText}>Completed tasks</Text>
              </View>
            </View>

            <View style={styles.barChart}>
              {weeklyActivity.map((day, index) => {
                const studyHeight = Math.max(
                  3,
                  (day.study / maxStudy) * 105
                );

                const taskHeight = Math.max(
                  3,
                  (day.tasks / maxTasks) * 105
                );

                return (
                  <View
                    key={`${day.label}-${index}`}
                    style={styles.barDay}
                  >
                    <View style={styles.barPair}>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.bar,
                            {
                              height: day.study ? studyHeight : 3,
                              backgroundColor: theme.primary,
                              opacity: day.study ? 1 : 0.15,
                            },
                          ]}
                        />
                      </View>

                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.bar,
                            {
                              height: day.tasks ? taskHeight : 3,
                              backgroundColor: theme.blue,
                              opacity: day.tasks ? 1 : 0.15,
                            },
                          ]}
                        />
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.barDayLabel,
                        day.isToday && {
                          color: theme.accent,
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {day.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Panel>

          <Panel
            title="Expense Overview"
            subtitle="Spending by category"
            action="Details →"
            onAction={() => navigate('expenses')}
          >
            <View style={styles.expenseOverview}>
              <View style={styles.expenseRing}>
                <View style={styles.expenseRingInner}>
                  <Text style={styles.expenseRingLabel}>
                    Total expenses
                  </Text>
                  <Text style={styles.expenseRingValue}>
                    {formatCurrency(monthlySpending)}
                  </Text>
                </View>
              </View>

              <View style={styles.categoryList}>
                {expenseCategories.length ? (
                  expenseCategories.map((item) => (
                    <View
                      key={item.name}
                      style={styles.categoryRow}
                    >
                      <View
                        style={[
                          styles.categoryDot,
                          { backgroundColor: item.color },
                        ]}
                      />

                      <Text
                        style={styles.categoryName}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>

                      <Text style={styles.categoryAmount}>
                        {formatCurrency(item.amount)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <EmptyMessage message="No expense categories recorded this month." />
                )}
              </View>
            </View>
          </Panel>
        </View>

        {/* UPCOMING TASKS AND STUDY SESSIONS */}

        <View
          style={[
            styles.panelGrid,
            isCompact && styles.stackedGrid,
          ]}
        >
          <Panel
            title="Upcoming Tasks"
            subtitle="Your next deadlines"
            action="View all →"
            onAction={() => navigate('tasks')}
          >
            {upcomingTasks.length ? (
              upcomingTasks.map((task) => (
                <DataRow
                  key={task.id}
                  icon="▤"
                  title={task.title || 'Untitled task'}
                  subtitle={`${getDateLabel(task.due_date)} · ${task.priority || 'Normal'} priority`}
                  right={task.priority || 'Normal'}
                  color={getPriorityColor(task.priority, theme)}
                  onPress={() => navigate('tasks')}
                />
              ))
            ) : (
              <EmptyMessage message="No upcoming tasks. Add a task to see it here." />
            )}
          </Panel>

          <Panel
            title="Recent Study Sessions"
            subtitle="Your latest learning activity"
            action="View all →"
            onAction={() => navigate('study')}
          >
            {recentSessions.length ? (
              recentSessions.map((session) => (
                <DataRow
                  key={session.id}
                  icon="◷"
                  title={session.subject || 'Study session'}
                  subtitle={getDateLabel(
                    session.study_date ||
                    session.date ||
                    session.created_at
                  )}
                  right={formatDuration(getStudyMinutes(session))}
                  color={theme.blue}
                  onPress={() => navigate('study')}
                />
              ))
            ) : (
              <EmptyMessage message="Your study sessions will appear here." />
            )}
          </Panel>
        </View>

        {/* EVENTS AND REMINDERS */}

        <View
          style={[
            styles.panelGrid,
            isCompact && styles.stackedGrid,
          ]}
        >
          <Panel
            title="Upcoming Calendar Events"
            subtitle="What's coming up"
            action="View all →"
            onAction={() => navigate('calendar')}
          >
            {upcomingEvents.length ? (
              upcomingEvents.map((event) => (
                <DataRow
                  key={event.id}
                  icon="▦"
                  title={event.title || 'Untitled event'}
                  subtitle={getDateLabel(
                    event.event_date || event.date
                  )}
                  color={theme.blue}
                  onPress={() => navigate('calendar')}
                />
              ))
            ) : (
              <EmptyMessage message="No upcoming events in your calendar." />
            )}
          </Panel>

          <Panel
            title="Pending Reminders"
            subtitle="Things to remember"
            action="View all →"
            onAction={() => navigate('reminders')}
          >
            {visibleReminders.length ? (
              visibleReminders.map((reminder) => (
                <DataRow
                  key={reminder.id}
                  icon="♧"
                  title={reminder.title || 'Untitled reminder'}
                  subtitle={getDateLabel(
                    reminder.reminder_date || reminder.date
                  )}
                  color={theme.orange}
                  onPress={() => navigate('reminders')}
                />
              ))
            ) : (
              <EmptyMessage message="You have no pending upcoming reminders." />
            )}
          </Panel>
        </View>

        {/* TODAY'S OVERVIEW */}

        <SectionHeading
          title="Today's Overview"
          subtitle="A quick snapshot of today's activity"
        />

        <View style={styles.pulseGrid}>
          {[
            {
              label: 'Tasks due today',
              value: dueTodayTasks.length,
              color: theme.primary,
              screen: 'tasks',
            },
            {
              label: 'Events today',
              value: todayEvents.length,
              color: theme.blue,
              screen: 'calendar',
            },
            {
              label: 'Reminders today',
              value: todayReminders.length,
              color: theme.orange,
              screen: 'reminders',
            },
            {
              label: 'Study today',
              value: formatDuration(todayStudyMinutes),
              color: theme.green,
              screen: 'study',
            },
          ].map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.pulseCard}
              onPress={() => navigate(item.screen)}
            >
              <View
                style={[
                  styles.pulseAccent,
                  { backgroundColor: item.color },
                ]}
              />
              <Text style={styles.pulseValue}>{item.value}</Text>
              <Text style={styles.pulseLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* GOAL PROGRESS AND MONTHLY FINANCE */}

        <View
          style={[
            styles.panelGrid,
            isCompact && styles.stackedGrid,
          ]}
        >
          <Panel
            title="Goal Progress"
            subtitle="Your active goals"
            action="View all →"
            onAction={() => navigate('goals')}
          >
            {activeGoals.length ? (
              activeGoals.slice(0, 4).map((goal) => {
                const progress = Math.max(
                  0,
                  Math.min(Number(goal.progress || 0), 100)
                );

                return (
                  <View key={goal.id} style={styles.goalRow}>
                    <View style={styles.goalRowTop}>
                      <Text
                        style={styles.goalName}
                        numberOfLines={1}
                      >
                        {goal.title || 'Untitled goal'}
                      </Text>
                      <Text style={styles.goalPercent}>
                        {progress}%
                      </Text>
                    </View>

                    <View style={styles.goalTrack}>
                      <View
                        style={[
                          styles.goalFill,
                          { width: `${progress}%` },
                        ]}
                      />
                    </View>
                  </View>
                );
              })
            ) : (
              <EmptyMessage message="Create a goal to start tracking your progress." />
            )}
          </Panel>

          <Panel
            title="Monthly Finance"
            subtitle="Your income and spending"
            action="Details →"
            onAction={() => navigate('expenses')}
          >
            <View style={styles.financeLine}>
              <Text style={styles.financeLabel}>Income</Text>
              <Text
                style={[
                  styles.financeValue,
                  { color: theme.green },
                ]}
              >
                {formatCurrency(monthlyIncome)}
              </Text>
            </View>

            <View style={styles.financeLine}>
              <Text style={styles.financeLabel}>Spending</Text>
              <Text style={styles.financeValue}>
                {formatCurrency(monthlySpending)}
              </Text>
            </View>

            <View style={styles.financeDivider} />

            <View style={styles.financeLine}>
              <Text style={styles.financeLabel}>Net balance</Text>
              <Text
                style={[
                  styles.financeValue,
                  {
                    color:
                      monthlyBalance >= 0
                        ? theme.green
                        : theme.pink,
                  },
                ]}
              >
                {formatCurrency(monthlyBalance)}
              </Text>
            </View>

            <Text style={styles.financeFootnote}>
              {monthlyExpenses.length} transaction(s) recorded this month
            </Text>
          </Panel>
        </View>

        {/* DASHBOARD ENDS HERE — NO REPEATED SECTIONS */}
      </ScrollView>
    </View>
  );
}

function createStyles(T) {
  return StyleSheet.create({
    app: {
      flex: 1,
      flexDirection: 'row',
      backgroundColor: T.background,
      minHeight: '100%',
    },

    sidebar: {
      width: 220,
      backgroundColor: T.sidebar,
      borderRightWidth: 1,
      borderRightColor: T.border,
      paddingHorizontal: 14,
      paddingTop: 20,
      paddingBottom: 12,
      minHeight: '100%',
    },

    mobileSidebar: {
      width: 66,
      paddingHorizontal: 8,
      alignItems: 'center',
    },

    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      marginBottom: 32,
      minHeight: 48,
    },

    brandIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: T.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },

    brandIconText: {
      color: '#FFFFFF',
      fontSize: 23,
      fontWeight: '800',
    },

    brandName: {
      color: T.text,
      fontSize: 19,
      fontWeight: '800',
    },

    brandCaption: {
      color: T.muted,
      fontSize: 8,
      letterSpacing: 1,
      marginTop: 2,
    },

    menuHeading: {
      color: T.muted,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.5,
      paddingHorizontal: 10,
      marginBottom: 10,
    },

    menuScroll: {
      flex: 1,
      minHeight: 100,
    },

    menuContent: {
      paddingBottom: 12,
    },

    menuItem: {
      height: 42,
      borderRadius: 9,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 11,
      marginBottom: 5,
    },

    mobileMenuItem: {
      width: 48,
      justifyContent: 'center',
      paddingHorizontal: 0,
    },

    activeMenuItem: {
      backgroundColor: T.primaryLight,
    },

    menuIcon: {
      color: T.muted,
      fontSize: 17,
      width: 27,
      textAlign: 'center',
    },

    menuLabel: {
      color: T.muted,
      fontSize: 12,
      fontWeight: '600',
      flex: 1,
      marginLeft: 4,
    },

    activeMenuText: {
      color: T.primary,
      fontWeight: '800',
    },

    activeDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: T.accent,
    },

    sidebarBottom: {
      borderTopWidth: 1,
      borderTopColor: T.border,
      paddingTop: 13,
      marginTop: 10,
    },

    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 5,
      marginBottom: 12,
    },

    avatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: T.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 9,
    },

    avatarText: {
      color: T.primary,
      fontSize: 13,
      fontWeight: '800',
    },

    profileName: {
      color: T.text,
      fontSize: 11,
      fontWeight: '700',
    },

    profileCaption: {
      color: T.muted,
      fontSize: 9,
      marginTop: 3,
    },

    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 9,
      paddingVertical: 9,
      borderRadius: 8,
    },

    logoutIcon: {
      color: T.muted,
      fontSize: 16,
      marginRight: 9,
    },

    logoutText: {
      color: T.muted,
      fontSize: 11,
      fontWeight: '600',
    },

    mainScroll: {
      flex: 1,
      minWidth: 0,
      backgroundColor: T.background,
    },

    mainContent: {
      paddingHorizontal: 30,
      paddingTop: 22,
      paddingBottom: 45,
      width: '100%',
      maxWidth: 1600,
      alignSelf: 'center',
    },

    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
      flexWrap: 'wrap',
      gap: 12,
    },

    breadcrumb: {
      color: T.muted,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.1,
      marginBottom: 7,
    },

    pageTitle: {
      color: T.text,
      fontSize: 23,
      fontWeight: '800',
    },

    pageSubtitle: {
      color: T.muted,
      fontSize: 11,
      marginTop: 4,
    },

    topActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },

    refreshButton: {
      height: 38,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: T.border,
      borderRadius: 9,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: T.card,
    },

    refreshIcon: {
      color: T.accent,
      fontSize: 17,
      marginRight: 5,
    },

    refreshText: {
      color: T.text,
      fontSize: 10,
      fontWeight: '700',
    },

    datePill: {
      height: 38,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: T.border,
      borderRadius: 9,
      backgroundColor: T.card,
      flexDirection: 'row',
      alignItems: 'center',
    },

    dateIcon: {
      color: T.muted,
      marginRight: 7,
      fontSize: 13,
    },

    dateText: {
      color: T.muted,
      fontSize: 10,
      fontWeight: '600',
    },

    topAvatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: T.primaryLight,
      borderWidth: 1,
      borderColor: T.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },

    topAvatarText: {
      color: T.primary,
      fontWeight: '800',
      fontSize: 12,
    },

    hero: {
      backgroundColor: T.primary,
      borderRadius: 13,
      minHeight: 108,
      paddingHorizontal: 20,
      paddingVertical: 17,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      overflow: 'hidden',
      marginBottom: 12,
    },

    heroContent: {
      flex: 1,
    },

    heroEyebrow: {
      color: '#CDEDE8',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 8,
    },

    heroTitle: {
      color: '#FFFFFF',
      fontSize: 21,
      fontWeight: '800',
    },

    heroDescription: {
      color: '#D8E9ED',
      fontSize: 10,
      marginTop: 5,
    },

    heroDecoration: {
      width: 125,
      height: 75,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },

    heroDecorationIcon: {
      color: '#A8E9DF',
      fontSize: 54,
      opacity: 0.9,
    },

    heroSparkle: {
      color: '#FFFFFF',
      fontSize: 20,
      position: 'absolute',
      right: 5,
      top: 5,
    },

    quickActionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 18,
    },

    quickActionHeading: {
      color: T.text,
      fontSize: 10,
      fontWeight: '800',
      marginRight: 4,
    },

    quickActionButton: {
      height: 32,
      paddingHorizontal: 11,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: T.border,
      backgroundColor: T.card,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },

    quickActionPrimary: {
      backgroundColor: T.accent,
      borderColor: T.accent,
    },

    quickActionButtonIcon: {
      color: T.accent,
      fontSize: 13,
      fontWeight: '800',
      marginRight: 6,
    },

    quickActionButtonText: {
      color: T.text,
      fontSize: 9,
      fontWeight: '700',
    },

    quickActionPrimaryText: {
      color: '#FFFFFF',
    },

    statusBox: {
      padding: 16,
      backgroundColor: T.card,
      borderRadius: 10,
      alignItems: 'center',
      flexDirection: 'row',
      gap: 10,
      marginBottom: 14,
    },

    statusText: {
      color: T.muted,
      fontSize: 11,
    },

    errorBox: {
      padding: 14,
      borderRadius: 9,
      backgroundColor: T.pinkLight,
      marginBottom: 14,
    },

    errorText: {
      color: T.pink,
      fontSize: 11,
    },

    retryText: {
      color: T.accent,
      fontWeight: '800',
      fontSize: 11,
      marginTop: 7,
    },

    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 18,
    },

    summaryCard: {
      flexGrow: 1,
      flexBasis: 145,
      minWidth: 125,
      backgroundColor: T.card,
      borderWidth: 1,
      borderColor: T.border,
      borderRadius: 11,
      padding: 13,
      minHeight: 112,
    },

    summaryIcon: {
      width: 25,
      height: 25,
      borderRadius: 7,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },

    summaryIconText: {
      fontSize: 13,
      fontWeight: '800',
    },

    summaryLabel: {
      color: T.muted,
      fontSize: 9,
      marginBottom: 4,
    },

    summaryValue: {
      color: T.text,
      fontSize: 18,
      fontWeight: '800',
    },

    summaryDetail: {
      color: T.muted,
      fontSize: 8,
      marginTop: 4,
    },

    attentionBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: T.orangeLight,
      borderWidth: 1,
      borderColor: T.orange,
      borderRadius: 10,
      padding: 12,
      marginBottom: 18,
      gap: 10,
    },

    attentionIcon: {
      width: 27,
      height: 27,
      borderRadius: 8,
      backgroundColor: `${T.orange}25`,
      alignItems: 'center',
      justifyContent: 'center',
    },

    attentionIconText: {
      color: T.orange,
      fontWeight: '900',
      fontSize: 15,
    },

    attentionTitle: {
      color: T.text,
      fontWeight: '800',
      fontSize: 10,
    },

    attentionSubtitle: {
      color: T.muted,
      fontSize: 9,
      marginTop: 3,
    },

    attentionArrow: {
      color: T.orange,
      fontSize: 17,
    },

    chartGrid: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 12,
      alignItems: 'stretch',
    },

    stackedGrid: {
      flexDirection: 'column',
    },

    panel: {
      flex: 1,
      minWidth: 0,
      backgroundColor: T.card,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: T.border,
      padding: 14,
      marginBottom: 12,
    },

    panelHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 13,
      gap: 8,
    },

    panelTitle: {
      color: T.text,
      fontSize: 12,
      fontWeight: '800',
    },

    panelSubtitle: {
      color: T.muted,
      fontSize: 9,
      marginTop: 4,
    },

    sectionAction: {
      color: T.accent,
      fontSize: 9,
      fontWeight: '800',
    },

    chartLegend: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 17,
      marginBottom: 9,
    },

    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },

    legendDot: {
      width: 7,
      height: 7,
      borderRadius: 2,
    },

    legendText: {
      color: T.muted,
      fontSize: 8,
    },

    barChart: {
      height: 142,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-around',
      borderBottomWidth: 1,
      borderBottomColor: T.border,
      paddingTop: 8,
      paddingHorizontal: 4,
    },

    barDay: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
      height: '100%',
    },

    barPair: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: 3,
      height: 112,
    },

    barTrack: {
      height: 112,
      justifyContent: 'flex-end',
      width: 9,
    },

    bar: {
      width: 9,
      borderTopLeftRadius: 3,
      borderTopRightRadius: 3,
    },

    barDayLabel: {
      color: T.muted,
      fontSize: 8,
      marginTop: 7,
      marginBottom: 7,
    },

    expenseOverview: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      gap: 15,
      minHeight: 145,
      flexWrap: 'wrap',
    },

    expenseRing: {
      width: 112,
      height: 112,
      borderRadius: 56,
      borderWidth: 13,
      borderColor: T.primary,
      borderTopColor: T.blue,
      borderRightColor: T.green,
      borderBottomColor: T.orange,
      alignItems: 'center',
      justifyContent: 'center',
    },

    expenseRingInner: {
      alignItems: 'center',
      justifyContent: 'center',
    },

    expenseRingLabel: {
      color: T.muted,
      fontSize: 8,
    },

    expenseRingValue: {
      color: T.text,
      fontSize: 12,
      fontWeight: '800',
      marginTop: 4,
    },

    categoryList: {
      flex: 1,
      minWidth: 125,
      gap: 10,
    },

    categoryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },

    categoryDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },

    categoryName: {
      flex: 1,
      color: T.muted,
      fontSize: 9,
    },

    categoryAmount: {
      color: T.text,
      fontSize: 9,
      fontWeight: '700',
    },

    panelGrid: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'stretch',
      marginBottom: 1,
    },

    dataRow: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: T.border,
      paddingVertical: 7,
      gap: 9,
    },

    rowIcon: {
      width: 25,
      height: 25,
      borderRadius: 7,
      alignItems: 'center',
      justifyContent: 'center',
    },

    rowIconText: {
      fontSize: 12,
      fontWeight: '800',
    },

    rowContent: {
      flex: 1,
      minWidth: 0,
    },

    rowTitle: {
      color: T.text,
      fontSize: 10,
      fontWeight: '700',
    },

    rowSubtitle: {
      color: T.muted,
      fontSize: 8,
      marginTop: 3,
    },

    rowRight: {
      color: T.accent,
      fontSize: 9,
      fontWeight: '700',
      marginLeft: 4,
    },

    emptyMessage: {
      paddingVertical: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },

    emptyMessageText: {
      color: T.muted,
      fontSize: 10,
      textAlign: 'center',
      lineHeight: 16,
    },

    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 13,
      marginBottom: 10,
      gap: 10,
    },

    sectionTitle: {
      color: T.text,
      fontSize: 14,
      fontWeight: '800',
    },

    sectionSubtitle: {
      color: T.muted,
      fontSize: 9,
      marginTop: 3,
    },

    pulseGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 13,
    },

    pulseCard: {
      flexGrow: 1,
      flexBasis: 135,
      minWidth: 110,
      backgroundColor: T.card,
      borderWidth: 1,
      borderColor: T.border,
      borderRadius: 10,
      padding: 13,
      overflow: 'hidden',
    },

    pulseAccent: {
      width: 22,
      height: 3,
      borderRadius: 2,
      marginBottom: 10,
    },

    pulseValue: {
      color: T.text,
      fontSize: 17,
      fontWeight: '800',
    },

    pulseLabel: {
      color: T.muted,
      fontSize: 9,
      marginTop: 4,
    },

    goalRow: {
      paddingVertical: 9,
      borderTopWidth: 1,
      borderTopColor: T.border,
    },

    goalRowTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 7,
    },

    goalName: {
      color: T.text,
      fontSize: 10,
      fontWeight: '700',
      flex: 1,
    },

    goalPercent: {
      color: T.accent,
      fontSize: 9,
      fontWeight: '800',
    },

    goalTrack: {
      height: 6,
      borderRadius: 5,
      backgroundColor: T.primaryLight,
      overflow: 'hidden',
    },

    goalFill: {
      height: 6,
      borderRadius: 5,
      backgroundColor: T.accent,
    },

    financeLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: T.border,
    },

    financeLabel: {
      color: T.muted,
      fontSize: 10,
    },

    financeValue: {
      color: T.text,
      fontSize: 12,
      fontWeight: '800',
    },

    financeDivider: {
      height: 1,
      backgroundColor: T.border,
    },

    financeFootnote: {
      color: T.muted,
      fontSize: 8,
      marginTop: 8,
    },

    welcomeScreen: {
      flex: 1,
      minHeight: '100%',
      backgroundColor: T.background,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },

    welcomeCard: {
      width: '100%',
      maxWidth: 520,
      backgroundColor: T.card,
      borderWidth: 1,
      borderColor: T.border,
      borderRadius: 20,
      padding: 30,
      alignItems: 'flex-start',
    },

    welcomeLogo: {
      width: 48,
      height: 48,
      borderRadius: 14,
      backgroundColor: T.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 22,
    },

    welcomeLogoText: {
      color: T.welcomeLogoText,
      fontSize: 27,
      fontWeight: '800',
    },

    welcomeEyebrow: {
      color: T.accent,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.3,
      marginBottom: 10,
    },

    welcomeTitle: {
      color: T.text,
      fontSize: 25,
      fontWeight: '800',
      marginBottom: 10,
    },

    welcomeDescription: {
      color: T.muted,
      fontSize: 12,
      lineHeight: 19,
      marginBottom: 20,
    },

    welcomeFeature: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },

    welcomeCheck: {
      color: T.green,
      fontWeight: '900',
      fontSize: 14,
      marginRight: 10,
    },

    welcomeFeatureText: {
      color: T.text,
      fontSize: 11,
    },

    primaryButton: {
      backgroundColor: T.accent,
      borderRadius: 10,
      paddingVertical: 13,
      paddingHorizontal: 20,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      marginTop: 18,
    },

    primaryButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },
  });
}