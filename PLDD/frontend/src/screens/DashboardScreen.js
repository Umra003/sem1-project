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
  cardLight: '#222336',
  border: '#303044',
  primary: '#9B7AEA',
  primarySoft: '#30264A',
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
};

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatCurrency = (amount) => {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
};

const getDate = (item) => {
  return (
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
      cardLight: '#F2EFF9',
      border: '#E8E3F0',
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
      ];

      const responses = await Promise.all(
        endpoints.map((endpoint) =>
          fetch(`${API_URL}${endpoint}`, { headers })
        )
      );

      if (responses.some((response) => response.status === 401)) {
        throw new Error('Your session may have expired. Please log in again.');
      }

      if (responses.some((response) => !response.ok)) {
        throw new Error('Unable to load some dashboard information.');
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
      });
    } catch (err) {
      setError(
        err.message ||
        'Something went wrong while loading your dashboard.'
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
  } = dashboardData;

  const completedTasks = tasks.filter(isCompleted).length;
  const pendingTasks = tasks.length - completedTasks;

  const completedGoals = goals.filter(isCompleted).length;
  const activeGoals = goals.length - completedGoals;

  const totalExpenses = expenses.reduce((sum, item) => {
    const type = String(
      item.type || item.transaction_type || 'expense'
    ).toLowerCase();

    if (type === 'income') return sum;

    return sum + Number(item.amount || 0);
  }, 0);

  const totalIncome = expenses.reduce((sum, item) => {
    const type = String(
      item.type || item.transaction_type || ''
    ).toLowerCase();

    if (type === 'income') {
      return sum + Number(item.amount || 0);
    }

    return sum;
  }, 0);

  const totalStudyMinutes = studySessions.reduce((sum, session) => {
    if (session.duration) return sum + Number(session.duration);

    if (session.duration_minutes) {
      return sum + Number(session.duration_minutes);
    }

    if (session.duration_hours) {
      return sum + Number(session.duration_hours) * 60;
    }

    return sum;
  }, 0);

  const studyHours = Math.floor(totalStudyMinutes / 60);
  const remainingMinutes = Math.round(totalStudyMinutes % 60);

  const today = new Date();
  const todayKey = formatDateKey(today);

  const upcomingEvents = events.filter((event) => {
    const date = getDate(event);
    return date && new Date(date) >= new Date(todayKey);
  });

  const weeklyStudy = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));

    const key = formatDateKey(date);

    const minutes = studySessions.reduce((sum, session) => {
      const sessionDate = getDate(session);

      if (sessionDate?.slice(0, 10) !== key) return sum;

      return sum + Number(
        session.duration ||
        session.duration_minutes ||
        0
      );
    }, 0);

    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes,
    };
  });

  const maxStudyMinutes = Math.max(
    ...weeklyStudy.map((day) => day.minutes),
    60
  );

  const expenseCategories = expenses.reduce((categories, item) => {
    const type = String(
      item.type || item.transaction_type || 'expense'
    ).toLowerCase();

    if (type === 'income') return categories;

    const category = item.category || 'Other';
    categories[category] =
      (categories[category] || 0) + Number(item.amount || 0);

    return categories;
  }, {});

  const categoryEntries = Object.entries(expenseCategories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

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
    { label: 'Add a task', icon: '+', screen: 'tasks', color: theme.primary },
    { label: 'Track study', icon: '◷', screen: 'study', color: theme.blue },
    { label: 'Add expense', icon: '₹', screen: 'expenses', color: theme.orange },
    { label: 'Write a note', icon: '✎', screen: 'notes', color: theme.pink },
  ];

  const handleNavigate = (screen) => {
    if (onNavigate) onNavigate(screen);
  };

  const getRecentActivity = () => {
    const allItems = [
      ...tasks.map((item) => ({
        title: item.title || item.name || 'Task',
        subtitle: isCompleted(item) ? 'Task completed' : 'Task added',
        date: getDate(item),
        icon: '✓',
        color: theme.green,
      })),
      ...notes.map((item) => ({
        title: item.title || 'Untitled note',
        subtitle: 'Note created',
        date: getDate(item),
        icon: '▤',
        color: theme.pink,
      })),
      ...expenses.map((item) => ({
        title: item.title || item.description || item.category || 'Expense',
        subtitle: `₹${Number(item.amount || 0).toLocaleString('en-IN')}`,
        date: getDate(item),
        icon: '₹',
        color: theme.orange,
      })),
    ];

    return allItems
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
      .slice(0, 5);
  };

  const recentActivity = getRecentActivity();

  const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    color,
    softColor,
    onPress,
  }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      style={styles.statCard}
      onPress={onPress}
    >
      <View style={styles.statTop}>
        <View style={[styles.statIcon, { backgroundColor: softColor }]}>
          <Text style={[styles.statIconText, { color }]}>{icon}</Text>
        </View>
        <Text style={styles.statMore}>↗</Text>
      </View>

      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statSubtitle}>{subtitle}</Text>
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
            This is your personal space to bring everything together.
            Organise your tasks, track your studies, manage your expenses,
            save your thoughts and work towards your goals.
          </Text>

          <View style={styles.firstWelcomeFeatures}>
            {[
              'Plan your everyday tasks',
              'Track your learning progress',
              'Manage your expenses',
              'Build goals and healthy habits',
              'Keep your notes and events organised',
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
            <Text style={styles.firstWelcomeError}>
              {welcomeError}
            </Text>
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

  // NORMAL DASHBOARD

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
            <Text style={styles.brandCaption}>YOUR PERSONAL SPACE</Text>
          </View>
        </View>

        <Text style={styles.menuHeading}>WORKSPACE</Text>

        <ScrollView
          style={styles.menuScroll}
          contentContainerStyle={styles.menuScrollContent}
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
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

                {active && <View style={styles.activeIndicator} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* THIS SECTION STAYS AT THE BOTTOM */}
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
            <Text style={styles.breadcrumb}>WORKSPACE / OVERVIEW</Text>
            <Text style={styles.pageTitle}>Dashboard</Text>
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
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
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

        {/* WELCOME BANNER */}
        <View style={styles.welcomeBanner}>
          <View style={styles.welcomeContent}>
            <View style={styles.welcomeTag}>
              <View style={styles.welcomeDot} />
              <Text style={styles.welcomeTagText}>
                PERSONAL LIFE DIGITAL DASHBOARD
              </Text>
            </View>

            <Text style={styles.welcomeTitle}>
              Hello, {firstName}!
            </Text>

            <Text style={styles.welcomeDescription}>
              Every little step counts. Take a moment to organise your day,
              focus on what matters, and make today meaningful.
            </Text>

            <TouchableOpacity
              style={styles.welcomeButton}
              onPress={() => handleNavigate('tasks')}
              activeOpacity={0.8}
            >
              <Text style={styles.welcomeButtonText}>Plan your day</Text>
              <Text style={styles.welcomeButtonArrow}>→</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.welcomeDecoration}>
            <View style={styles.orbitOuter} />
            <View style={styles.orbitInner} />
            <View style={styles.welcomeCircle}>
              <Text style={styles.welcomeSparkle}>✦</Text>
            </View>
            <Text style={styles.decorationStar}>✧</Text>
            <Text style={styles.decorationDot}>·</Text>
          </View>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Quick actions</Text>
            <Text style={styles.sectionSubtitle}>
              Jump straight into what you need
            </Text>
          </View>
        </View>

        <View style={styles.quickActions}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.quickAction}
              onPress={() => handleNavigate(action.screen)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.quickActionIcon,
                  { backgroundColor: `${action.color}22` },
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

              <Text style={styles.quickActionLabel}>
                {action.label}
              </Text>

              <Text style={styles.quickActionArrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* LIFESYNC INTELLIGENCE */}
        <IntelligencePanel
          accessToken={accessToken}
          darkMode={darkMode}
          refreshKey={refreshKey}
        />

        {/* ERROR */}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={refreshDashboard}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* OVERVIEW */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Your overview</Text>
            <Text style={styles.sectionSubtitle}>
              A little snapshot of your progress
            </Text>
          </View>

          {loading && (
            <ActivityIndicator color={theme.primary} size="small" />
          )}
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            title="Total tasks"
            value={tasks.length}
            subtitle={`${completedTasks} completed`}
            icon="✓"
            color={theme.primary}
            softColor={theme.primarySoft}
            onPress={() => handleNavigate('tasks')}
          />

          <StatCard
            title="Study time"
            value={`${studyHours}h ${remainingMinutes}m`}
            subtitle={`${studySessions.length} study sessions`}
            icon="◷"
            color={theme.blue}
            softColor={theme.blueSoft}
            onPress={() => handleNavigate('study')}
          />

          <StatCard
            title="Total expenses"
            value={formatCurrency(totalExpenses)}
            subtitle={`${expenses.length} transactions`}
            icon="₹"
            color={theme.orange}
            softColor={theme.orangeSoft}
            onPress={() => handleNavigate('expenses')}
          />

          <StatCard
            title="Active goals"
            value={activeGoals}
            subtitle={`${completedGoals} goals completed`}
            icon="◎"
            color={theme.green}
            softColor={theme.greenSoft}
            onPress={() => handleNavigate('goals')}
          />
        </View>

        {/* PRODUCTIVITY + EXPENSES */}
        <View style={styles.middleGrid}>
          <View style={styles.chartCard}>
            <View style={styles.cardHeading}>
              <View>
                <Text style={styles.cardTitle}>Study activity</Text>
                <Text style={styles.cardSubtitle}>Your last 7 days</Text>
              </View>

              <View style={styles.chartLegend}>
                <View style={styles.legendDot} />
                <Text style={styles.legendText}>Study time</Text>
              </View>
            </View>

            <View style={styles.chart}>
              {weeklyStudy.map((item, index) => {
                const barHeight = item.minutes
                  ? Math.max((item.minutes / maxStudyMinutes) * 115, 8)
                  : 5;

                return (
                  <View
                    style={styles.chartColumn}
                    key={`${item.day}-${index}`}
                  >
                    <Text style={styles.barValue}>
                      {item.minutes ? `${Math.round(item.minutes)}m` : ''}
                    </Text>

                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.bar,
                          { height: barHeight },
                          index === 6 && styles.todayBar,
                        ]}
                      />
                    </View>

                    <Text
                      style={[
                        styles.chartDay,
                        index === 6 && styles.chartToday,
                      ]}
                    >
                      {item.day}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.chartFooter}>
              <Text style={styles.chartFooterText}>Total study time</Text>
              <Text style={styles.chartFooterValue}>
                {studyHours}h {remainingMinutes}m
              </Text>
            </View>
          </View>

          <View style={styles.expenseCard}>
            <View style={styles.cardHeading}>
              <View>
                <Text style={styles.cardTitle}>Expense overview</Text>
                <Text style={styles.cardSubtitle}>Your spending summary</Text>
              </View>

              <TouchableOpacity
                onPress={() => handleNavigate('expenses')}
              >
                <Text style={styles.viewAll}>View all →</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.expenseLabel}>TOTAL SPENDING</Text>
            <Text style={styles.expenseAmount}>
              {formatCurrency(totalExpenses)}
            </Text>

            <View style={styles.incomeExpenseRow}>
              <View style={styles.incomeBlock}>
                <Text style={styles.incomeLabel}>Income</Text>
                <Text style={styles.incomeValue}>
                  {formatCurrency(totalIncome)}
                </Text>
              </View>

              <View style={styles.incomeBlock}>
                <Text style={styles.incomeLabel}>Transactions</Text>
                <Text style={styles.incomeValue}>
                  {expenses.length}
                </Text>
              </View>
            </View>

            <View style={styles.categoryList}>
              {categoryEntries.length > 0 ? (
                categoryEntries.map(([category, amount], index) => {
                  const percentage = totalExpenses
                    ? (amount / totalExpenses) * 100
                    : 0;

                  const categoryColors = [
                    theme.primary,
                    theme.blue,
                    theme.orange,
                    theme.pink,
                  ];

                  return (
                    <View key={category} style={styles.categoryItem}>
                      <View style={styles.categoryTop}>
                        <View style={styles.categoryNameRow}>
                          <View
                            style={[
                              styles.categoryDot,
                              { backgroundColor: categoryColors[index] },
                            ]}
                          />
                          <Text style={styles.categoryName}>
                            {category}
                          </Text>
                        </View>

                        <Text style={styles.categoryAmount}>
                          {formatCurrency(amount)}
                        </Text>
                      </View>

                      <View style={styles.categoryTrack}>
                        <View
                          style={[
                            styles.categoryFill,
                            {
                              width: `${Math.min(percentage, 100)}%`,
                              backgroundColor: categoryColors[index],
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })
              ) : (
                <Text style={styles.emptyText}>
                  No expense categories yet. Add a transaction to see your
                  spending breakdown.
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* BOTTOM GRID */}
        <View style={styles.bottomGrid}>
          <View style={styles.activityCard}>
            <View style={styles.cardHeading}>
              <View>
                <Text style={styles.cardTitle}>Recent activity</Text>
                <Text style={styles.cardSubtitle}>
                  Your latest updates
                </Text>
              </View>

              <Text style={styles.activityCount}>
                {recentActivity.length} items
              </Text>
            </View>

            {recentActivity.length > 0 ? (
              recentActivity.map((item, index) => (
                <View
                  style={styles.activityItem}
                  key={`${item.title}-${index}`}
                >
                  <View
                    style={[
                      styles.activityIcon,
                      { backgroundColor: `${item.color}20` },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activityIconText,
                        { color: item.color },
                      ]}
                    >
                      {item.icon}
                    </Text>
                  </View>

                  <View style={styles.activityInfo}>
                    <Text style={styles.activityTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.activitySubtitle}>
                      {item.subtitle}
                    </Text>
                  </View>

                  <Text style={styles.activityDate}>
                    {item.date
                      ? new Date(item.date).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : ''}
                  </Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyActivity}>
                <Text style={styles.emptyActivityIcon}>✧</Text>
                <Text style={styles.emptyActivityTitle}>
                  Your story starts here
                </Text>
                <Text style={styles.emptyText}>
                  Complete a task, write a note or track a study session.
                  Your recent activity will appear here.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.focusCard}>
            <Text style={styles.focusEyebrow}>YOUR PROGRESS</Text>
            <Text style={styles.focusTitle}>
              Keep your momentum going.
            </Text>

            <View style={styles.progressRow}>
              <View>
                <Text style={styles.progressNumber}>
                  {completedTasks}
                </Text>
                <Text style={styles.progressLabel}>
                  Tasks completed
                </Text>
              </View>

              <View>
                <Text style={styles.progressNumber}>
                  {pendingTasks}
                </Text>
                <Text style={styles.progressLabel}>
                  Tasks remaining
                </Text>
              </View>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      tasks.length
                        ? (completedTasks / tasks.length) * 100
                        : 0
                    }%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.progressHint}>
              {tasks.length
                ? `${Math.round(
                    (completedTasks / tasks.length) * 100
                  )}% of your tasks completed`
                : 'Add your first task and start making progress.'}
            </Text>

            <View style={styles.focusDivider} />

            <View style={styles.focusMiniRow}>
              <View>
                <Text style={styles.focusMiniValue}>
                  {goals.length}
                </Text>
                <Text style={styles.focusMiniLabel}>Goals</Text>
              </View>

              <View>
                <Text style={styles.focusMiniValue}>
                  {notes.length}
                </Text>
                <Text style={styles.focusMiniLabel}>Notes</Text>
              </View>

              <View>
                <Text style={styles.focusMiniValue}>
                  {upcomingEvents.length}
                </Text>
                <Text style={styles.focusMiniLabel}>
                  Upcoming events
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.focusButton}
              onPress={() => handleNavigate('goals')}
              activeOpacity={0.8}
            >
              <Text style={styles.focusButtonText}>
                Explore your goals
              </Text>
              <Text style={styles.focusButtonArrow}>→</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Made for your everyday progress.
          </Text>
          <Text style={styles.footerBrand}>LifeSync ✦</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const createStyles = (theme) =>
  StyleSheet.create({
    // FIRST-TIME WELCOME SCREEN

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
      color: '#E58DB5',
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

    // MAIN DASHBOARD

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
      marginBottom: 48,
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
      letterSpacing: 0.3,
    },

    brandCaption: {
      color: theme.muted,
      fontSize: 8,
      letterSpacing: 1.3,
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

    mainScroll: {
      flex: 1,
      minWidth: 0,
      backgroundColor: theme.background,
    },

    mainContent: {
      paddingHorizontal: 34,
      paddingTop: 28,
      paddingBottom: 35,
      width: '100%',
      maxWidth: 1600,
      alignSelf: 'center',
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 27,
      flexWrap: 'wrap',
      gap: 15,
    },

    breadcrumb: {
      color: theme.muted,
      fontSize: 9,
      letterSpacing: 1.6,
      fontWeight: '700',
      marginBottom: 7,
    },

    pageTitle: {
      color: theme.text,
      fontSize: 27,
      fontWeight: '800',
      letterSpacing: -0.7,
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

    welcomeBanner: {
      backgroundColor: '#29213D',
      borderRadius: 21,
      paddingHorizontal: 30,
      paddingVertical: 29,
      minHeight: 205,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: '#49365F',
      marginBottom: 30,
    },

    welcomeContent: {
      flex: 1,
      maxWidth: 650,
      zIndex: 2,
    },

    welcomeTag: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 13,
    },

    welcomeDot: {
      width: 7,
      height: 7,
      borderRadius: 7,
      backgroundColor: '#B99BFF',
      marginRight: 8,
    },

    welcomeTagText: {
      color: '#C9B6F1',
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 1.6,
    },

    welcomeTitle: {
      color: '#FFFFFF',
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: -1,
      marginBottom: 9,
    },

    welcomeDescription: {
      color: '#C5BBD5',
      fontSize: 12,
      lineHeight: 20,
      maxWidth: 480,
    },

    welcomeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      backgroundColor: '#A184E8',
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 11,
      marginTop: 20,
    },

    welcomeButtonText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
    },

    welcomeButtonArrow: {
      color: '#FFFFFF',
      fontSize: 16,
      marginLeft: 12,
    },

    welcomeDecoration: {
      width: 190,
      height: 155,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },

    orbitOuter: {
      position: 'absolute',
      width: 145,
      height: 145,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: '#70568F',
      opacity: 0.7,
    },

    orbitInner: {
      position: 'absolute',
      width: 110,
      height: 110,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: '#9B7AEA',
      opacity: 0.6,
    },

    welcomeCircle: {
      width: 75,
      height: 75,
      borderRadius: 26,
      backgroundColor: '#9471D5',
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-9deg' }],
      shadowColor: '#A184E8',
      shadowOpacity: 0.5,
      shadowRadius: 25,
      elevation: 8,
    },

    welcomeSparkle: {
      color: '#FFFFFF',
      fontSize: 38,
    },

    decorationStar: {
      color: '#D6C4FF',
      fontSize: 24,
      position: 'absolute',
      top: 4,
      right: 22,
    },

    decorationDot: {
      color: '#D6C4FF',
      fontSize: 35,
      position: 'absolute',
      bottom: 4,
      left: 17,
    },

    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15,
      marginTop: 2,
    },

    sectionTitle: {
      color: theme.text,
      fontSize: 17,
      fontWeight: '800',
      letterSpacing: -0.3,
    },

    sectionSubtitle: {
      color: theme.muted,
      fontSize: 11,
      marginTop: 4,
    },

    quickActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 30,
    },

    quickAction: {
      flex: 1,
      minWidth: 150,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 14,
      paddingHorizontal: 15,
      paddingVertical: 14,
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
      fontSize: 11,
      fontWeight: '600',
      flex: 1,
    },

    quickActionArrow: {
      color: theme.muted,
      fontSize: 15,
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

    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
      marginBottom: 30,
    },

    statCard: {
      flex: 1,
      minWidth: 170,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 16,
      padding: 17,
      minHeight: 148,
      shadowColor: '#000000',
      shadowOpacity: 0.12,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 5 },
      elevation: 2,
    },

    statTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },

    statIcon: {
      width: 35,
      height: 35,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },

    statIconText: {
      fontSize: 19,
      fontWeight: '800',
    },

    statMore: {
      color: theme.muted,
      fontSize: 16,
    },

    statValue: {
      color: theme.text,
      fontSize: 25,
      fontWeight: '800',
      letterSpacing: -0.6,
    },

    statTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '700',
      marginTop: 4,
    },

    statSubtitle: {
      color: theme.muted,
      fontSize: 10,
      marginTop: 5,
    },

    middleGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 16,
      marginBottom: 20,
    },

    chartCard: {
      flex: 1.35,
      minWidth: 280,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      padding: 20,
    },

    expenseCard: {
      flex: 1,
      minWidth: 260,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      padding: 20,
    },

    cardHeading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 19,
      flexWrap: 'wrap',
      gap: 10,
    },

    cardTitle: {
      color: theme.text,
      fontSize: 14,
      fontWeight: '800',
    },

    cardSubtitle: {
      color: theme.muted,
      fontSize: 10,
      marginTop: 5,
    },

    chartLegend: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    legendDot: {
      width: 7,
      height: 7,
      borderRadius: 7,
      backgroundColor: theme.primary,
      marginRight: 6,
    },

    legendText: {
      color: theme.muted,
      fontSize: 9,
    },

    chart: {
      height: 175,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-around',
      paddingTop: 10,
    },

    chartColumn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
      height: '100%',
    },

    barValue: {
      color: theme.muted,
      fontSize: 8,
      height: 17,
    },

    barTrack: {
      height: 120,
      width: 19,
      justifyContent: 'flex-end',
      backgroundColor: theme.cardLight,
      borderRadius: 7,
      overflow: 'hidden',
    },

    bar: {
      width: '100%',
      backgroundColor: '#7860B4',
      borderRadius: 7,
    },

    todayBar: {
      backgroundColor: theme.primary,
    },

    chartDay: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 9,
    },

    chartToday: {
      color: theme.primary,
      fontWeight: '800',
    },

    chartFooter: {
      borderTopWidth: 1,
      borderTopColor: theme.border,
      marginTop: 16,
      paddingTop: 13,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },

    chartFooterText: {
      color: theme.muted,
      fontSize: 10,
    },

    chartFooterValue: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '800',
    },

    viewAll: {
      color: theme.primary,
      fontSize: 10,
      fontWeight: '700',
    },

    expenseLabel: {
      color: theme.muted,
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 1.2,
    },

    expenseAmount: {
      color: theme.text,
      fontSize: 27,
      fontWeight: '800',
      marginTop: 5,
      marginBottom: 15,
    },

    incomeExpenseRow: {
      flexDirection: 'row',
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: theme.border,
      paddingVertical: 12,
      marginBottom: 16,
      gap: 25,
    },

    incomeBlock: {
      flex: 1,
    },

    incomeLabel: {
      color: theme.muted,
      fontSize: 9,
      marginBottom: 5,
    },

    incomeValue: {
      color: theme.green,
      fontSize: 13,
      fontWeight: '800',
    },

    categoryList: {
      gap: 13,
    },

    categoryItem: {
      gap: 7,
    },

    categoryTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    categoryNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    categoryDot: {
      width: 7,
      height: 7,
      borderRadius: 7,
      marginRight: 7,
    },

    categoryName: {
      color: theme.muted,
      fontSize: 10,
    },

    categoryAmount: {
      color: theme.text,
      fontSize: 10,
      fontWeight: '700',
    },

    categoryTrack: {
      height: 5,
      borderRadius: 5,
      backgroundColor: theme.cardLight,
      overflow: 'hidden',
    },

    categoryFill: {
      height: '100%',
      borderRadius: 5,
    },

    bottomGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 16,
    },

    activityCard: {
      flex: 1.3,
      minWidth: 280,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 17,
      padding: 20,
    },

    activityCount: {
      color: theme.muted,
      fontSize: 10,
    },

    activityItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },

    activityIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 11,
    },

    activityIconText: {
      fontSize: 16,
      fontWeight: '800',
    },

    activityInfo: {
      flex: 1,
    },

    activityTitle: {
      color: theme.text,
      fontSize: 11,
      fontWeight: '700',
    },

    activitySubtitle: {
      color: theme.muted,
      fontSize: 9,
      marginTop: 4,
    },

    activityDate: {
      color: theme.muted,
      fontSize: 9,
      marginLeft: 8,
    },

    emptyActivity: {
      alignItems: 'center',
      paddingVertical: 25,
    },

    emptyActivityIcon: {
      color: theme.primary,
      fontSize: 31,
      marginBottom: 9,
    },

    emptyActivityTitle: {
      color: theme.text,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 6,
    },

    emptyText: {
      color: theme.muted,
      fontSize: 10,
      lineHeight: 17,
      textAlign: 'center',
    },

    focusCard: {
      flex: 1,
      minWidth: 260,
      backgroundColor: '#29213D',
      borderWidth: 1,
      borderColor: '#49365F',
      borderRadius: 17,
      padding: 21,
    },

    focusEyebrow: {
      color: '#C4A9F6',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.4,
      marginBottom: 10,
    },

    focusTitle: {
      color: '#FFFFFF',
      fontSize: 20,
      fontWeight: '800',
      lineHeight: 27,
      maxWidth: 250,
      marginBottom: 21,
    },

    progressRow: {
      flexDirection: 'row',
      gap: 35,
      marginBottom: 13,
    },

    progressNumber: {
      color: '#FFFFFF',
      fontSize: 22,
      fontWeight: '800',
    },

    progressLabel: {
      color: '#C5BBD5',
      fontSize: 9,
      marginTop: 3,
    },

    progressTrack: {
      height: 7,
      borderRadius: 8,
      backgroundColor: '#493A5C',
      overflow: 'hidden',
    },

    progressFill: {
      height: '100%',
      borderRadius: 8,
      backgroundColor: '#B49AEF',
    },

    progressHint: {
      color: '#C5BBD5',
      fontSize: 9,
      marginTop: 9,
    },

    focusDivider: {
      height: 1,
      backgroundColor: '#493A5C',
      marginVertical: 17,
    },

    focusMiniRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 18,
    },

    focusMiniValue: {
      color: '#FFFFFF',
      fontSize: 17,
      fontWeight: '800',
    },

    focusMiniLabel: {
      color: '#C5BBD5',
      fontSize: 9,
      marginTop: 4,
    },

    focusButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#A184E8',
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 10,
    },

    focusButtonText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '800',
    },

    focusButtonArrow: {
      color: '#FFFFFF',
      fontSize: 17,
    },

    footer: {
      marginTop: 27,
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