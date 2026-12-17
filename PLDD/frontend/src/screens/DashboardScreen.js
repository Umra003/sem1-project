import React, { useState, useEffect, useCallback } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API_URL = 'http://127.0.0.1:8000/api/users/';

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
};

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const DashboardScreen = ({
  userName,
  onLogout,
  onNavigate,
  accessToken,
}) => {
  const displayName =
    userName && userName.trim() ? userName.trim() : 'there';

  const initials =
    displayName === 'there'
      ? 'U'
      : displayName
          .split(' ')
          .map((part) => part[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();

  const [dashboardData, setDashboardData] = useState({
    tasks: [],
    goals: [],
    expenses: [],
    studySessions: [],
    notes: [],
    events: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchDashboardData = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(false);

    const endpoints = [
      { key: 'tasks', url: 'tasks/' },
      { key: 'goals', url: 'goals/' },
      { key: 'expenses', url: 'expenses/' },
      { key: 'studySessions', url: 'study-sessions/' },
      { key: 'notes', url: 'notes/' },
      { key: 'events', url: 'events/' },
    ];

    try {
      const results = await Promise.all(
        endpoints.map(async (endpoint) => {
          const response = await fetch(
            `${API_URL}${endpoint.url}`,
            {
              method: 'GET',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
            }
          );

          if (!response.ok) {
            throw new Error(
              `${endpoint.key} request failed: ${response.status}`
            );
          }

          const data = await response.json();

          return {
            key: endpoint.key,
            items: getItems(data),
          };
        })
      );

      const updatedData = {
        tasks: [],
        goals: [],
        expenses: [],
        studySessions: [],
        notes: [],
        events: [],
      };

      results.forEach((result) => {
        updatedData[result.key] = result.items;
      });

      setDashboardData(updatedData);
    } catch (error) {
      console.log('Dashboard loading error:', error);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, refreshKey]);

  const refreshDashboard = () => {
    setRefreshing(true);
    setRefreshKey((previous) => previous + 1);
  };

  // TASK STATISTICS
  const totalTasks = dashboardData.tasks.length;

  const completedTasks = dashboardData.tasks.filter(
    (task) =>
      task.is_completed === true ||
      task.is_completed === 1
  ).length;

  const pendingTasks = totalTasks - completedTasks;

  // STUDY STATISTICS
  const totalStudyMinutes = dashboardData.studySessions.reduce(
    (total, session) =>
      total + Number(session.duration_minutes || 0),
    0
  );

  const studyHours = Math.floor(totalStudyMinutes / 60);
  const remainingStudyMinutes = totalStudyMinutes % 60;

  const formattedStudyTime =
    totalStudyMinutes === 0
      ? '0 h'
      : remainingStudyMinutes > 0
        ? `${studyHours}h ${remainingStudyMinutes}m`
        : `${studyHours} h`;

  // EXPENSE STATISTICS
  const expensesOnly = dashboardData.expenses.filter(
    (expense) => expense.transaction_type === 'Expense'
  );

  const incomeOnly = dashboardData.expenses.filter(
    (expense) => expense.transaction_type === 'Income'
  );

  const totalExpenses = expensesOnly.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0
  );

  const totalIncome = incomeOnly.reduce(
    (total, income) => total + Number(income.amount || 0),
    0
  );

  const formatCurrency = (amount) => {
    return `₹${Number(amount).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;
  };

  // GOAL STATISTICS
  const activeGoals = dashboardData.goals.filter(
    (goal) =>
      goal.is_completed !== true &&
      goal.is_completed !== 1
  ).length;

  const completedGoals = dashboardData.goals.length - activeGoals;

  // NOTES STATISTICS
  const totalNotes = dashboardData.notes.length;

  // UPCOMING EVENTS
  const todayKey = formatDateKey(new Date());

  const upcomingEvents = dashboardData.events.filter(
    (event) => event.event_date >= todayKey
  );

  // WEEKLY STUDY STATISTICS
  const weeklyData = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const dateKey = formatDateKey(date);

    const studyMinutes = dashboardData.studySessions
      .filter((session) => session.study_date === dateKey)
      .reduce(
        (total, session) =>
          total + Number(session.duration_minutes || 0),
        0
      );

    const completedOnDay = dashboardData.tasks.filter(
      (task) =>
        task.is_completed &&
        task.updated_at &&
        task.updated_at.slice(0, 10) === dateKey
    ).length;

    weeklyData.push({
      label: date.toLocaleDateString('en-IN', {
        weekday: 'short',
      }),
      minutes: studyMinutes,
      completed: completedOnDay,
    });
  }

  const maxStudyMinutes = Math.max(
    ...weeklyData.map((day) => day.minutes),
    60
  );

  // EXPENSE CATEGORY BREAKDOWN
  const categoryTotals = {};

  expensesOnly.forEach((expense) => {
    const category = expense.category || 'Other';

    categoryTotals[category] =
      (categoryTotals[category] || 0) +
      Number(expense.amount || 0);
  });

  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const menuItems = [
    ['▦', 'Dashboard'],
    ['☑', 'Tasks'],
    ['♧', 'Study Tracker'],
    ['▣', 'Expenses'],
    ['▤', 'Notes'],
    ['◎', 'Goals'],
    ['▦', 'Calendar'],
    ['♧', 'Reminders'],
    ['⚙', 'Settings'],
  ];

  const summaryCards = [
    {
      icon: '☑',
      title: 'Total Tasks',
      value: loading ? '...' : String(totalTasks),
      description: loading
        ? 'Loading tasks...'
        : `${pendingTasks} pending tasks`,
      color: '#F0E8FC',
      iconColor: '#7046B5',
    },
    {
      icon: '✓',
      title: 'Completed Tasks',
      value: loading ? '...' : String(completedTasks),
      description: loading
        ? 'Loading...'
        : `${completedTasks} tasks completed`,
      color: '#E1F5ED',
      iconColor: '#21845F',
    },
    {
      icon: '◷',
      title: 'Study Hours',
      value: loading ? '...' : formattedStudyTime,
      description: loading
        ? 'Loading sessions...'
        : `${dashboardData.studySessions.length} study sessions`,
      color: '#E6F0FD',
      iconColor: '#3976B8',
    },
    {
      icon: '▣',
      title: 'Total Expenses',
      value: loading ? '...' : formatCurrency(totalExpenses),
      description: loading
        ? 'Loading expenses...'
        : `${expensesOnly.length} transactions recorded`,
      color: '#FBE8F0',
      iconColor: '#AE426F',
    },
    {
      icon: '◎',
      title: 'Active Goals',
      value: loading ? '...' : String(activeGoals),
      description: loading
        ? 'Loading goals...'
        : `${completedGoals} goals completed`,
      color: '#FFF1D9',
      iconColor: '#B47A26',
    },
    {
      icon: '▤',
      title: 'My Notes',
      value: loading ? '...' : String(totalNotes),
      description: loading
        ? 'Loading notes...'
        : 'Saved personal notes',
      color: '#EDEBFF',
      iconColor: '#6654B8',
    },
    {
      icon: '▦',
      title: 'Upcoming Events',
      value: loading ? '...' : String(upcomingEvents.length),
      description: loading
        ? 'Loading events...'
        : 'Upcoming calendar events',
      color: '#E1F4F4',
      iconColor: '#268585',
    },
  ];

  return (
    <View style={styles.appContainer}>

      {/* SIDEBAR */}
      <View style={styles.sidebar}>
        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Text style={styles.brandIconText}>✦</Text>
          </View>
          <Text style={styles.brandName}>LifeSync</Text>
        </View>

        <Text style={styles.menuHeading}>WORKSPACE</Text>

        <ScrollView showsVerticalScrollIndicator={false}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={item[1]}
              style={[
                styles.menuItem,
                index === 0 && styles.activeMenuItem,
              ]}
              activeOpacity={0.7}
              onPress={() => {
                const screenMap = {
                  Dashboard: 'dashboard',
                  Tasks: 'tasks',
                  'Study Tracker': 'study',
                  Expenses: 'expenses',
                  Notes: 'notes',
                  Goals: 'goals',
                  Calendar: 'calendar',
                  Reminders: 'reminders',
                };

                const destination = screenMap[item[1]];

                if (destination && onNavigate) {
                  onNavigate(destination);
                }
              }}
            >
              <Text
                style={[
                  styles.menuIcon,
                  index === 0 && styles.activeMenuText,
                ]}
              >
                {item[0]}
              </Text>

              <Text
                style={[
                  styles.menuText,
                  index === 0 && styles.activeMenuText,
                ]}
              >
                {item[1]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity
          style={styles.profile}
          onPress={onLogout}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <View style={styles.profileDetails}>
            <Text style={styles.profileName}>
              {userName || 'My Account'}
            </Text>
            <Text style={styles.profileSub}>
              Personal workspace
            </Text>
            <Text style={styles.logoutText}>Log out</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* MAIN CONTENT */}
      <ScrollView
        style={styles.main}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >

        {/* HEADER */}
        <View style={styles.topHeader}>
          <Text style={styles.breadcrumb}>
            Workspace /{' '}
            <Text style={{ fontWeight: 'bold' }}>
              Dashboard
            </Text>
          </Text>

          <View style={styles.topRight}>
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={refreshDashboard}
              disabled={refreshing}
            >
              <Text style={styles.refreshText}>
                {refreshing ? 'Refreshing...' : '↻ Refresh'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.dateText}>
              ▦ {new Date().toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>

            <View style={styles.smallAvatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
        </View>

        {/* WELCOME BANNER */}
        <View style={styles.banner}>
          <Text style={styles.bannerEyebrow}>
            ✦ YOUR PERSONAL WORKSPACE
          </Text>

          <Text style={styles.bannerTitle}>
            Hello, {displayName}! 👋
          </Text>

          <Text style={styles.bannerDescription}>
            Here's your personal progress at a glance.
            Keep learning, planning, and making progress
            with LifeSync.
          </Text>

          <Text style={styles.bannerDecoration}>✦</Text>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.quickActions}>
          <Text style={styles.quickTitle}>Quick actions</Text>

          <TouchableOpacity
            style={styles.primaryAction}
            onPress={() => onNavigate && onNavigate('tasks')}
          >
            <Text style={styles.primaryActionText}>
              ＋ Add Task
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryAction}
            onPress={() => onNavigate && onNavigate('notes')}
          >
            <Text style={styles.secondaryActionText}>
              ▤ Add Note
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryAction}
            onPress={() => onNavigate && onNavigate('expenses')}
          >
            <Text style={styles.secondaryActionText}>
              ▣ Add Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryAction}
            onPress={() => onNavigate && onNavigate('study')}
          >
            <Text style={styles.secondaryActionText}>
              ◷ Track Study
            </Text>
          </TouchableOpacity>
        </View>

        {/* ERROR MESSAGE */}
        {loadError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              Some dashboard data could not be loaded.
              Check that your backend is running, then press Refresh.
            </Text>
          </View>
        )}

        {/* SUMMARY CARDS */}
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>
            Your Overview
          </Text>
          <Text style={styles.sectionSubtitle}>
            Live information from your LifeSync account
          </Text>
        </View>

        <View style={styles.cardsContainer}>
          {summaryCards.map((card) => (
            <View style={styles.summaryCard} key={card.title}>
              <View
                style={[
                  styles.cardIcon,
                  { backgroundColor: card.color },
                ]}
              >
                <Text
                  style={[
                    styles.cardIconText,
                    { color: card.iconColor },
                  ]}
                >
                  {card.icon}
                </Text>
              </View>

              <Text style={styles.cardTitle}>
                {card.title}
              </Text>

              <Text style={styles.cardValue}>
                {card.value}
              </Text>

              <Text style={styles.cardDescription}>
                {card.description}
              </Text>
            </View>
          ))}
        </View>

        {/* WEEKLY PRODUCTIVITY */}
        <View style={styles.analyticsContainer}>
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>
              Weekly Productivity
            </Text>

            <Text style={styles.chartDescription}>
              Your recorded study time over the last 7 days.
            </Text>

            {loading ? (
              <ActivityIndicator
                size="large"
                color="#7046B5"
                style={{ marginTop: 40 }}
              />
            ) : (
              <>
                <View style={styles.barChart}>
                  {weeklyData.map((day, index) => (
                    <View style={styles.barColumn} key={index}>
                      <Text style={styles.barValue}>
                        {day.minutes > 0
                          ? `${(day.minutes / 60).toFixed(1)}h`
                          : ''}
                      </Text>

                      <View style={styles.barArea}>
                        <View
                          style={[
                            styles.bar,
                            {
                              height: Math.max(
                                5,
                                (day.minutes / maxStudyMinutes) * 125
                              ),
                            },
                          ]}
                        />
                      </View>

                      <Text style={styles.barLabel}>
                        {day.label}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={styles.productivityFooter}>
                  <Text style={styles.productivityText}>
                    Total study time: {formattedStudyTime}
                  </Text>
                  <Text style={styles.productivityText}>
                    Tasks completed: {completedTasks}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* EXPENSE OVERVIEW */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>
              Expense Overview
            </Text>

            <Text style={styles.chartDescription}>
              Your recorded expenses by category.
            </Text>

            {loading ? (
              <ActivityIndicator
                size="large"
                color="#7046B5"
                style={{ marginTop: 40 }}
              />
            ) : (
              <View style={styles.expenseContent}>
                <Text style={styles.expenseLabel}>
                  Total expenses
                </Text>

                <Text style={styles.expenseTotal}>
                  {formatCurrency(totalExpenses)}
                </Text>

                <View style={styles.incomeRow}>
                  <Text style={styles.incomeLabel}>
                    Total income
                  </Text>
                  <Text style={styles.incomeValue}>
                    {formatCurrency(totalIncome)}
                  </Text>
                </View>

                <View style={styles.categoryDivider} />

                <Text style={styles.categoryHeading}>
                  Spending categories
                </Text>

                {topCategories.length > 0 ? (
                  topCategories.map(([category, amount]) => (
                    <View
                      style={styles.categoryRow}
                      key={category}
                    >
                      <Text style={styles.categoryName}>
                        {category}
                      </Text>

                      <Text style={styles.categoryAmount}>
                        {formatCurrency(amount)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noDataText}>
                    No expense transactions recorded yet.
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* RECENT ACTIVITY */}
        <View style={styles.activityCard}>
          <Text style={styles.chartTitle}>
            Your LifeSync Activity
          </Text>

          <Text style={styles.chartDescription}>
            A quick look at the information you've added.
          </Text>

          <View style={styles.activityRow}>
            <Text style={styles.activityIcon}>☑</Text>
            <Text style={styles.activityLabel}>
              Tasks created
            </Text>
            <Text style={styles.activityValue}>
              {loading ? '...' : totalTasks}
            </Text>
          </View>

          <View style={styles.activityRow}>
            <Text style={styles.activityIcon}>◎</Text>
            <Text style={styles.activityLabel}>
              Goals created
            </Text>
            <Text style={styles.activityValue}>
              {loading ? '...' : dashboardData.goals.length}
            </Text>
          </View>

          <View style={styles.activityRow}>
            <Text style={styles.activityIcon}>▤</Text>
            <Text style={styles.activityLabel}>
              Notes saved
            </Text>
            <Text style={styles.activityValue}>
              {loading ? '...' : totalNotes}
            </Text>
          </View>

          <View style={styles.activityRow}>
            <Text style={styles.activityIcon}>♧</Text>
            <Text style={styles.activityLabel}>
              Study sessions recorded
            </Text>
            <Text style={styles.activityValue}>
              {loading ? '...' : dashboardData.studySessions.length}
            </Text>
          </View>

          <View style={styles.activityRow}>
            <Text style={styles.activityIcon}>▦</Text>
            <Text style={styles.activityLabel}>
              Calendar events
            </Text>
            <Text style={styles.activityValue}>
              {loading ? '...' : dashboardData.events.length}
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          LifeSync • Your Personal Digital Life Dashboard
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8F7FC',
  },

  sidebar: {
    width: 220,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 24,
    borderRightWidth: 1,
    borderRightColor: '#EEEEF3',
  },

  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 38,
  },

  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#7046B5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandIconText: {
    color: '#FFFFFF',
    fontSize: 25,
  },

  brandName: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#211B35',
    marginLeft: 10,
  },

  menuHeading: {
    color: '#777087',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 15,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 5,
  },

  activeMenuItem: {
    backgroundColor: '#EEE7FA',
  },

  menuIcon: {
    fontSize: 19,
    color: '#716B7F',
    width: 30,
  },

  menuText: {
    fontSize: 14,
    color: '#5D576A',
    fontWeight: '500',
  },

  activeMenuText: {
    color: '#7046B5',
    fontWeight: 'bold',
  },

  profile: {
    borderTopWidth: 1,
    borderTopColor: '#EEEEF3',
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  profileDetails: {
    flex: 1,
  },

  avatar: {
    backgroundColor: '#EEE7FA',
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#7046B5',
    fontWeight: 'bold',
  },

  profileName: {
    fontWeight: 'bold',
    color: '#29233A',
  },

  profileSub: {
    color: '#817A8D',
    fontSize: 11,
    marginTop: 3,
  },

  logoutText: {
    color: '#7046B5',
    fontSize: 12,
    marginTop: 5,
  },

  main: {
    flex: 1,
  },

  mainContent: {
    paddingHorizontal: 30,
    paddingBottom: 35,
  },

  topHeader: {
    minHeight: 76,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },

  breadcrumb: {
    color: '#817A8D',
    fontSize: 14,
  },

  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    flexWrap: 'wrap',
  },

  refreshButton: {
    backgroundColor: '#EEE7FA',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 9,
  },

  refreshText: {
    color: '#7046B5',
    fontWeight: 'bold',
    fontSize: 13,
  },

  dateText: {
    color: '#625B70',
    fontSize: 13,
  },

  smallAvatar: {
    backgroundColor: '#EEE7FA',
    height: 38,
    width: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  banner: {
    backgroundColor: '#5C35AD',
    padding: 32,
    borderRadius: 18,
    marginBottom: 22,
    overflow: 'hidden',
  },

  bannerEyebrow: {
    color: '#E7D9FF',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 15,
  },

  bannerDescription: {
    color: '#F0E9FF',
    fontSize: 15,
    marginTop: 10,
    maxWidth: 650,
    lineHeight: 23,
  },

  bannerDecoration: {
    position: 'absolute',
    right: 45,
    top: 35,
    fontSize: 65,
    color: '#C9AFFF',
  },

  quickActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },

  quickTitle: {
    fontWeight: 'bold',
    color: '#29233A',
    fontSize: 15,
    marginRight: 5,
  },

  primaryAction: {
    backgroundColor: '#7046C5',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  secondaryAction: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5EF',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  secondaryActionText: {
    color: '#39334A',
    fontWeight: '600',
  },

  sectionHeading: {
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#29233A',
  },

  sectionSubtitle: {
    color: '#817A8D',
    fontSize: 13,
    marginTop: 5,
  },

  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 22,
  },

  summaryCard: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 145,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EEEAF3',
  },

  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  cardIconText: {
    fontSize: 21,
    fontWeight: 'bold',
  },

  cardTitle: {
    fontSize: 13,
    color: '#706A7E',
  },

  cardValue: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#211B35',
    marginTop: 5,
  },

  cardDescription: {
    fontSize: 12,
    color: '#817A8D',
    marginTop: 8,
  },

  analyticsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },

  chartCard: {
    flexGrow: 1,
    flexBasis: 300,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EEEAF3',
    minHeight: 290,
  },

  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#29233A',
  },

  chartDescription: {
    color: '#817A8D',
    fontSize: 13,
    marginTop: 7,
  },

  barChart: {
    height: 175,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    marginTop: 20,
  },

  barColumn: {
    alignItems: 'center',
    flex: 1,
  },

  barArea: {
    height: 130,
    justifyContent: 'flex-end',
  },

  bar: {
    width: 18,
    backgroundColor: '#8057D5',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  barValue: {
    fontSize: 10,
    color: '#817A8D',
    height: 17,
  },

  barLabel: {
    fontSize: 11,
    color: '#817A8D',
    marginTop: 8,
  },

  productivityFooter: {
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEEAF3',
    paddingTop: 12,
    gap: 6,
  },

  productivityText: {
    color: '#625B70',
    fontSize: 12,
  },

  expenseContent: {
    marginTop: 22,
  },

  expenseLabel: {
    color: '#817A8D',
    fontSize: 13,
  },

  expenseTotal: {
    fontSize: 29,
    fontWeight: 'bold',
    color: '#29233A',
    marginTop: 5,
  },

  incomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  incomeLabel: {
    color: '#817A8D',
    fontSize: 13,
  },

  incomeValue: {
    color: '#21845F',
    fontSize: 13,
    fontWeight: 'bold',
  },

  categoryDivider: {
    height: 1,
    backgroundColor: '#EEEAF3',
    marginVertical: 16,
  },

  categoryHeading: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#39334A',
    marginBottom: 10,
  },

  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },

  categoryName: {
    color: '#716B7F',
    fontSize: 13,
  },

  categoryAmount: {
    color: '#39334A',
    fontSize: 13,
    fontWeight: '600',
  },

  noDataText: {
    color: '#817A8D',
    fontSize: 13,
    marginTop: 5,
  },

  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 22,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#EEEAF3',
  },

  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1EFF5',
  },

  activityIcon: {
    width: 35,
    fontSize: 18,
    color: '#7046B5',
  },

  activityLabel: {
    flex: 1,
    color: '#625B70',
    fontSize: 14,
  },

  activityValue: {
    color: '#29233A',
    fontWeight: 'bold',
    fontSize: 15,
  },

  errorBox: {
    backgroundColor: '#FCEBEC',
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
  },

  errorText: {
    color: '#A8323E',
    fontSize: 13,
    lineHeight: 20,
  },

  footer: {
    textAlign: 'center',
    color: '#9991A5',
    fontSize: 12,
    marginTop: 30,
  },
});

export default DashboardScreen;