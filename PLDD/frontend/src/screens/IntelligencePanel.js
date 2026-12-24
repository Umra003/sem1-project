
import React, { useState, useEffect, useCallback } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API_URL = 'http://127.0.0.1:8000/api/users/intelligence/';

const CHART_COLORS = [
  '#8060C5',
  '#27966B',
  '#C77B32',
  '#477BCB',
  '#C45D8C',
  '#269A9A',
  '#B49A35',
  '#D16D62',
];

export default function IntelligencePanel({
  accessToken,
  darkMode = false,
  refreshKey: refreshKeyFromDashboard = 0,
}) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const C = darkMode
    ? {
        background: '#171827',
        card: '#1F2031',
        inner: '#28293D',
        border: '#35364B',
        text: '#F5F2FC',
        muted: '#AAA6BC',
        purple: '#A88AF5',
        purpleSoft: '#35294E',
        green: '#6BD5A8',
        greenSoft: '#203F38',
        orange: '#F0B477',
        orangeSoft: '#493727',
        blue: '#86B2FA',
        blueSoft: '#283A56',
        pink: '#E99BC0',
        pinkSoft: '#492D40',
      }
    : {
        background: '#F8F7FC',
        card: '#FFFFFF',
        inner: '#F5F2FB',
        border: '#EAE6F1',
        text: '#29233A',
        muted: '#817A8D',
        purple: '#7046A5',
        purpleSoft: '#F0EAF8',
        green: '#27966B',
        greenSoft: '#E8F5EE',
        orange: '#C77B32',
        orangeSoft: '#FBF0E5',
        blue: '#477BCB',
        blueSoft: '#EAF0FC',
        pink: '#C45D8C',
        pinkSoft: '#F9EAF1',
      };

  const styles = createStyles(C);

  // LOAD PERSONAL INTELLIGENCE REPORT

  const loadReport = useCallback(async (signal) => {
    if (!accessToken) {
      setReport(null);
      setError('Please log in to view your personal insights.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(API_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        signal,
      });

      if (response.status === 401) {
        throw new Error('Your session has expired. Please log in again.');
      }

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();

      if (!signal?.aborted) {
        setReport(data);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Intelligence Panel Error:', err);
        setError(err.message || 'Unable to load your report.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [accessToken]);

  useEffect(() => {
    const controller = new AbortController();

    loadReport(controller.signal);

    return () => controller.abort();
  }, [loadReport, refreshKeyFromDashboard, retryKey]);

  const retry = () => setRetryKey((value) => value + 1);

  const summary = report?.summary || {};

  const money = (value) =>
    `₹${Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;

  const studyTime = (value) => {
    const minutes = Math.max(0, Number(value) || 0);
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    if (hours && remaining) return `${hours}h ${remaining}m`;
    if (hours) return `${hours}h`;
    return `${remaining}m`;
  };

  const SectionHeading = ({ eyebrow, title, subtitle }) => (
    <View style={styles.sectionHeading}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!subtitle && (
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      )}
    </View>
  );

  const EmptyState = ({ message }) => (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>✧</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );

  const MetricCard = ({ icon, label, value, detail, color, soft }) => (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: soft }]}>
        <Text style={[styles.metricIconText, { color }]}>{icon}</Text>
      </View>

      <Text
        style={styles.metricValue}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricDetail}>{detail}</Text>
    </View>
  );

  // DAILY BRIEFING

  const renderBriefing = () => (
    <View style={styles.briefingCard}>
      <View style={styles.briefingTop}>
        <View style={styles.briefingIcon}>
          <Text style={styles.briefingSparkle}>✦</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.briefingEyebrow}>YOUR DAILY BRIEFING</Text>
          <Text style={styles.briefingHeading}>Your life, at a glance.</Text>
        </View>

        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>PERSONAL</Text>
        </View>
      </View>

      <Text style={styles.briefingMessage}>
        {report?.daily_briefing ||
          'Your personal briefing will become more meaningful as you record tasks, study sessions, goals and expenses.'}
      </Text>

      <View style={styles.briefingFooter}>
        <Text style={styles.briefingFooterText}>
          ✦ Based on your recorded LifeSync activity
        </Text>
      </View>
    </View>
  );

  // PROGRESS STORY

  const renderProgressStory = () => {
    const studyMinutes = Number(
      summary.weekly_study_minutes ??
      summary.current_week_study_minutes ??
      0
    );

    const studyTarget = 600;
    const studyProgress = Math.min(
      (studyMinutes / studyTarget) * 100,
      100
    );

    const subjects = report?.study_subjects || [];

    const expenseCategories = (report?.expense_categories || [])
      .filter((item) => Number(item.amount) > 0)
      .sort((a, b) => Number(b.amount) - Number(a.amount));

    const expenseTotal = expenseCategories.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    const metrics = [
      {
        icon: '✓',
        label: 'Tasks completed',
        value: summary.completed_tasks ?? 0,
        detail: `${summary.total_tasks ?? 0} total tasks`,
        color: C.purple,
        soft: C.purpleSoft,
      },
      {
        icon: '◷',
        label: 'Study this week',
        value: studyTime(studyMinutes),
        detail: `${summary.study_days_last_7_days ?? 0} study days`,
        color: C.blue,
        soft: C.blueSoft,
      },
      {
        icon: '◎',
        label: 'Active goals',
        value: summary.active_goals ?? 0,
        detail: `${summary.average_goal_progress ?? 0}% average progress`,
        color: C.green,
        soft: C.greenSoft,
      },
      {
        icon: '₹',
        label: 'Monthly spending',
        value: money(summary.current_month_expenses),
        detail: 'Recorded expenses',
        color: C.orange,
        soft: C.orangeSoft,
      },
    ];

    return (
      <>
        <View style={styles.metricsGrid}>
          {metrics.map((item, index) => (
            <MetricCard key={index} {...item} />
          ))}
        </View>

        {/* STUDY PROGRESS */}

        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={styles.panelEyebrow}>LEARNING</Text>
              <Text style={styles.panelTitle}>Your study rhythm</Text>
            </View>

            <View style={styles.panelHeaderIcon}>
              <Text style={{ color: C.blue, fontSize: 19 }}>◷</Text>
            </View>
          </View>

          <View style={styles.studyHighlight}>
            <View>
              <Text style={styles.smallLabel}>LAST 7 DAYS</Text>
              <Text style={styles.studyBigValue}>
                {studyTime(studyMinutes)}
              </Text>
            </View>

            <View style={styles.studyDaysBadge}>
              <Text style={styles.studyDaysValue}>
                {summary.study_days_last_7_days ?? 0}/7
              </Text>
              <Text style={styles.studyDaysLabel}>STUDY DAYS</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${studyProgress}%`,
                  backgroundColor: C.blue,
                },
              ]}
            />
          </View>

          <Text style={styles.progressCaption}>
            {studyMinutes >= studyTarget
              ? 'You reached the 10-hour reference target.'
              : `${studyTime(studyTarget - studyMinutes)} remaining to reach the 10-hour reference target.`}
          </Text>

          <View style={styles.threeMetrics}>
            <View style={styles.miniMetric}>
              <Text style={styles.miniMetricValue}>
                {summary.study_sessions_last_7_days ?? 0}
              </Text>
              <Text style={styles.miniMetricLabel}>Sessions</Text>
            </View>

            <View style={styles.miniMetric}>
              <Text style={styles.miniMetricValue}>
                {summary.average_study_session_minutes ?? 0}m
              </Text>
              <Text style={styles.miniMetricLabel}>Average session</Text>
            </View>

            <View style={styles.miniMetric}>
              <Text style={styles.miniMetricValue}>
                {summary.study_change_percent == null
                  ? '—'
                  : `${summary.study_change_percent > 0 ? '+' : ''}${summary.study_change_percent}%`}
              </Text>
              <Text style={styles.miniMetricLabel}>Weekly change</Text>
            </View>
          </View>
        </View>

        {/* SUBJECT BREAKDOWN */}

        <View style={styles.panelCard}>
          <Text style={styles.panelEyebrow}>SUBJECT ANALYSIS</Text>
          <Text style={styles.panelTitle}>Where you spend your time</Text>
          <Text style={styles.panelDescription}>
            Your recorded study time by subject.
          </Text>

          {subjects.length > 0 ? (
            <View style={styles.subjectList}>
              {subjects.map((item, index) => {
                const minutes = Number(item.minutes) || 0;
                const maxMinutes = Math.max(
                  ...subjects.map((subject) =>
                    Number(subject.minutes) || 0
                  ),
                  1
                );

                const percentage = (minutes / maxMinutes) * 100;

                return (
                  <View
                    key={`${item.subject}-${index}`}
                    style={styles.subjectItem}
                  >
                    <View style={styles.subjectTop}>
                      <Text style={styles.subjectName}>
                        {item.subject || 'Other'}
                      </Text>

                      <Text style={styles.subjectTime}>
                        {studyTime(minutes)}
                      </Text>
                    </View>

                    <View style={styles.subjectTrack}>
                      <View
                        style={[
                          styles.subjectFill,
                          {
                            width: `${percentage}%`,
                            backgroundColor:
                              CHART_COLORS[index % CHART_COLORS.length],
                          },
                        ]}
                      />
                    </View>

                    <Text style={styles.subjectSessions}>
                      {item.sessions ?? 0} sessions
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <EmptyState message="Record study sessions to discover which subjects receive most of your time." />
          )}
        </View>

        {/* FINANCIAL STORY */}

        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={styles.panelEyebrow}>MONEY MANAGEMENT</Text>
              <Text style={styles.panelTitle}>Your money snapshot</Text>
            </View>

            <View style={styles.panelHeaderIcon}>
              <Text style={{ color: C.orange, fontSize: 19 }}>₹</Text>
            </View>
          </View>

          <View style={styles.financeRow}>
            <View style={styles.financeBox}>
              <Text style={styles.smallLabel}>INCOME</Text>
              <Text style={[styles.financeValue, { color: C.green }]}>
                {money(summary.current_month_income)}
              </Text>
            </View>

            <View style={styles.financeBox}>
              <Text style={styles.smallLabel}>EXPENSES</Text>
              <Text style={[styles.financeValue, { color: C.orange }]}>
                {money(summary.current_month_expenses)}
              </Text>
            </View>
          </View>

          <View style={styles.balanceRow}>
            <Text style={styles.balanceLabel}>MONTHLY BALANCE</Text>
            <Text style={styles.balanceValue}>
              {money(summary.monthly_balance)}
            </Text>
          </View>

          <Text style={styles.progressCaption}>
            {summary.expense_change_percent == null
              ? 'Record expenses across months to compare spending trends.'
              : `Spending ${summary.expense_change_percent > 0 ? 'increased' : summary.expense_change_percent < 0 ? 'decreased' : 'stayed the same'} by ${Math.abs(summary.expense_change_percent)}% compared with the equivalent period last month.`}
          </Text>

          <View style={styles.innerDivider} />

          <Text style={styles.subsectionTitle}>Expense distribution</Text>

          {expenseTotal > 0 ? (
            <>
              <View style={styles.distributionBar}>
                {expenseCategories.map((item, index) => {
                  const percentage =
                    (Number(item.amount) / expenseTotal) * 100;

                  return (
                    <View
                      key={`${item.category}-${index}`}
                      style={{
                        width: `${percentage}%`,
                        height: 12,
                        backgroundColor:
                          CHART_COLORS[index % CHART_COLORS.length],
                      }}
                    />
                  );
                })}
              </View>

              {expenseCategories.map((item, index) => {
                const amount = Number(item.amount) || 0;
                const percentage = (amount / expenseTotal) * 100;

                return (
                  <View
                    key={`${item.category}-${index}`}
                    style={styles.legendItem}
                  >
                    <View style={styles.legendLeft}>
                      <View
                        style={[
                          styles.legendDot,
                          {
                            backgroundColor:
                              CHART_COLORS[index % CHART_COLORS.length],
                          },
                        ]}
                      />
                      <Text style={styles.legendName}>
                        {item.category || 'Uncategorised'}
                      </Text>
                    </View>

                    <View style={styles.legendRight}>
                      <Text style={styles.legendAmount}>
                        {money(amount)}
                      </Text>
                      <Text style={styles.legendPercent}>
                        {percentage.toFixed(1)}%
                      </Text>
                    </View>
                  </View>
                );
              })}
            </>
          ) : (
            <EmptyState message="Your expense distribution will appear here after you record expenses." />
          )}
        </View>
      </>
    );
  };

  // ATTENTION NEEDED

  const renderAttention = () => {
    const alerts = report?.alerts || [];
    const tasks = report?.priority_tasks || [];

    return (
      <>
        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={styles.panelEyebrow}>IMPORTANT NOTIFICATIONS</Text>
              <Text style={styles.panelTitle}>Things to look at</Text>
            </View>

            <View style={[styles.panelHeaderIcon, { backgroundColor: C.orangeSoft }]}>
              <Text style={{ color: C.orange, fontSize: 18 }}>!</Text>
            </View>
          </View>

          {alerts.length > 0 ? (
            alerts.map((item, index) => {
              const high = item?.severity === 'high';

              return (
                <View key={`alert-${index}`} style={styles.alertItem}>
                  <View
                    style={[
                      styles.alertIcon,
                      {
                        backgroundColor: high ? C.pinkSoft : C.orangeSoft,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: high ? C.pink : C.orange,
                        fontWeight: '800',
                      }}
                    >
                      !
                    </Text>
                  </View>

                  <View style={styles.alertContent}>
                    <View style={styles.alertTitleRow}>
                      <Text style={styles.alertTitle}>
                        {item?.title || 'Important reminder'}
                      </Text>

                      {!!item?.severity && (
                        <Text
                          style={[
                            styles.severityBadge,
                            {
                              color: high ? C.pink : C.orange,
                              backgroundColor: high
                                ? C.pinkSoft
                                : C.orangeSoft,
                            },
                          ]}
                        >
                          {item.severity.toUpperCase()}
                        </Text>
                      )}
                    </View>

                    <Text style={styles.alertMessage}>
                      {typeof item === 'string'
                        ? item
                        : item?.message ||
                          item?.description ||
                          item?.text ||
                          ''}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <EmptyState message="Nothing needs your attention right now. Keep going!" />
          )}
        </View>

        <View style={styles.panelCard}>
          <Text style={styles.panelEyebrow}>SMART PRIORITISATION</Text>
          <Text style={styles.panelTitle}>Tasks to focus on</Text>
          <Text style={styles.panelDescription}>
            Pending tasks ordered by your existing priority information.
          </Text>

          {tasks.length > 0 ? (
            tasks.map((task, index) => {
              const priority = String(task.priority || 'Low');
              const high = priority.toLowerCase() === 'high';
              const medium = priority.toLowerCase() === 'medium';

              const priorityColor = high
                ? C.pink
                : medium
                  ? C.orange
                  : C.green;

              const prioritySoft = high
                ? C.pinkSoft
                : medium
                  ? C.orangeSoft
                  : C.greenSoft;

              return (
                <View
                  key={task.id ?? index}
                  style={styles.priorityItem}
                >
                  <View style={styles.priorityNumber}>
                    <Text style={styles.priorityNumberText}>
                      {index + 1}
                    </Text>
                  </View>

                  <View style={styles.priorityContent}>
                    <Text style={styles.priorityTitle}>
                      {task.title || 'Untitled task'}
                    </Text>

                    <Text style={styles.priorityDate}>
                      {task.due_date
                        ? `Due: ${task.due_date}`
                        : 'No deadline set'}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.priorityBadge,
                      {
                        color: priorityColor,
                        backgroundColor: prioritySoft,
                      },
                    ]}
                  >
                    {priority.toUpperCase()}
                  </Text>
                </View>
              );
            })
          ) : (
            <EmptyState message="No pending tasks need prioritisation." />
          )}
        </View>
      </>
    );
  };

  // NEXT BEST MOVES

  const renderNextMoves = () => {
    const recommendations = report?.recommendations || [];
    const insights = report?.insights || [];

    return (
      <>
        <View style={styles.recommendationCard}>
          <View style={styles.recommendationHeader}>
            <View style={styles.recommendationIcon}>
              <Text style={styles.recommendationIconText}>✦</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.recommendationEyebrow}>
                YOUR NEXT MOVE
              </Text>
              <Text style={styles.recommendationTitle}>
                Small steps. Better progress.
              </Text>
            </View>
          </View>

          {recommendations.length > 0 ? (
            recommendations.map((item, index) => {
              const title =
                typeof item === 'string'
                  ? item
                  : item?.title || `Suggestion ${index + 1}`;

              const message =
                typeof item === 'string'
                  ? ''
                  : item?.message ||
                    item?.description ||
                    item?.text ||
                    '';

              return (
                <View
                  key={`recommendation-${index}`}
                  style={styles.moveItem}
                >
                  <View style={styles.moveNumber}>
                    <Text style={styles.moveNumberText}>
                      {index + 1}
                    </Text>
                  </View>

                  <View style={styles.moveContent}>
                    <Text style={styles.moveTitle}>{title}</Text>
                    {!!message && (
                      <Text style={styles.moveDescription}>
                        {message}
                      </Text>
                    )}
                  </View>

                  <Text style={styles.moveArrow}>→</Text>
                </View>
              );
            })
          ) : (
            <EmptyState message="Your next suggestions will appear as LifeSync learns from your recorded activity." />
          )}
        </View>

        <View style={styles.panelCard}>
          <Text style={styles.panelEyebrow}>PATTERNS & OBSERVATIONS</Text>
          <Text style={styles.panelTitle}>What your activity tells us</Text>
          <Text style={styles.panelDescription}>
            Observations generated from your recorded information.
          </Text>

          {insights.length > 0 ? (
            insights.map((item, index) => {
              const title =
                typeof item === 'string'
                  ? item
                  : item?.title || `Observation ${index + 1}`;

              const message =
                typeof item === 'string'
                  ? ''
                  : item?.message ||
                    item?.description ||
                    item?.text ||
                    '';

              return (
                <View
                  key={`insight-${index}`}
                  style={styles.insightItem}
                >
                  <View style={styles.insightIcon}>
                    <Text style={styles.insightIconText}>✦</Text>
                  </View>

                  <View style={styles.insightContent}>
                    <Text style={styles.insightTitle}>{title}</Text>
                    {!!message && (
                      <Text style={styles.insightDescription}>
                        {message}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <EmptyState message="More recorded activity will help LifeSync identify useful patterns." />
          )}
        </View>
      </>
    );
  };

  // LOADING

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingCard}>
          <Text style={styles.loadingSparkle}>✦</Text>
          <ActivityIndicator size="small" color={C.purple} />
          <Text style={styles.loadingTitle}>
            Preparing your personal insights...
          </Text>
          <Text style={styles.loadingDescription}>
            LifeSync is analysing your recorded activity.
          </Text>
        </View>
      </View>
    );
  }

  // ERROR

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorCard}>
          <Text style={styles.errorIcon}>!</Text>
          <Text style={styles.errorTitle}>
            Intelligence unavailable
          </Text>
          <Text style={styles.errorDescription}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={retry}
          >
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!report) return null;

  // MAIN SCREEN

  return (
    <View style={styles.container}>

      {/* HEADER */}

      <View style={styles.mainHeading}>
        <View style={styles.headingIcon}>
          <Text style={styles.headingSparkle}>✦</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.mainEyebrow}>
            YOUR PERSONAL LIFE ASSISTANT
          </Text>
          <Text style={styles.mainTitle}>
            LifeSync Intelligence
          </Text>
          <Text style={styles.mainDescription}>
            Understand your habits. Discover patterns. Make better decisions.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={retry}
        >
          <Text style={styles.refreshText}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* 1. DAILY BRIEFING */}

      <View style={styles.section}>
        {renderBriefing()}
      </View>

      {/* 2. PROGRESS STORY */}

      <View style={styles.section}>
        <SectionHeading
          eyebrow="01 · YOUR JOURNEY"
          title="Your progress story"
          subtitle="A closer look at how your personal goals and daily activities are developing."
        />

        {renderProgressStory()}
      </View>

      {/* 3. ATTENTION NEEDED */}

      <View style={styles.section}>
        <SectionHeading
          eyebrow="02 · STAY ON TRACK"
          title="Attention needed"
          subtitle="Important alerts and tasks that deserve your attention."
        />

        {renderAttention()}
      </View>

      {/* 4. NEXT BEST MOVES */}

      <View style={styles.section}>
        <SectionHeading
          eyebrow="03 · LOOKING AHEAD"
          title="Your next best moves"
          subtitle="Ideas and observations based on the activity you've recorded."
        />

        {renderNextMoves()}
      </View>

      {/* FOOTER */}

      <View style={styles.footer}>
        <Text style={styles.footerSparkle}>✦</Text>
        <Text style={styles.footerText}>
          Your space. Your pace. Your progress.
        </Text>
        <Text style={styles.footerBrand}>
          LIFESYNC INTELLIGENCE
        </Text>
      </View>
    </View>
  );
}

// STYLES

const createStyles = (C) =>
  StyleSheet.create({
    container: {
      marginBottom: 30,
    },

    mainHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 22,
    },

    headingIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: C.purpleSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headingSparkle: {
      color: C.purple,
      fontSize: 27,
    },

    mainEyebrow: {
      color: C.purple,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.2,
      marginBottom: 5,
    },

    mainTitle: {
      color: C.text,
      fontSize: 22,
      fontWeight: '800',
    },

    mainDescription: {
      color: C.muted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 5,
    },

    refreshButton: {
      width: 37,
      height: 37,
      borderRadius: 12,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      alignItems: 'center',
      justifyContent: 'center',
    },

    refreshText: {
      color: C.purple,
      fontSize: 23,
      fontWeight: '800',
    },

    section: {
      marginBottom: 27,
    },

    sectionHeading: {
      marginBottom: 15,
    },

    eyebrow: {
      color: C.purple,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.2,
    },

    sectionTitle: {
      color: C.text,
      fontSize: 19,
      fontWeight: '800',
      marginTop: 6,
    },

    sectionSubtitle: {
      color: C.muted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 6,
    },

    briefingCard: {
      backgroundColor: C.purpleSoft,
      borderRadius: 19,
      padding: 20,
      borderWidth: 1,
      borderColor: C.border,
    },

    briefingTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      marginBottom: 17,
    },

    briefingIcon: {
      width: 39,
      height: 39,
      borderRadius: 13,
      backgroundColor: C.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    briefingSparkle: {
      color: C.purple,
      fontSize: 22,
    },

    briefingEyebrow: {
      color: C.purple,
      fontSize: 8,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 4,
    },

    briefingHeading: {
      color: C.text,
      fontSize: 17,
      fontWeight: '800',
    },

    liveBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: C.card,
      borderRadius: 20,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },

    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: C.green,
    },

    liveText: {
      color: C.muted,
      fontSize: 7,
      fontWeight: '800',
    },

    briefingMessage: {
      color: C.text,
      fontSize: 12,
      lineHeight: 21,
    },

    briefingFooter: {
      borderTopWidth: 1,
      borderTopColor: C.border,
      marginTop: 17,
      paddingTop: 12,
    },

    briefingFooterText: {
      color: C.muted,
      fontSize: 9,
    },

    metricsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 11,
      marginBottom: 15,
    },

    metricCard: {
      width: '47%',
      flexGrow: 1,
      minWidth: 135,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 16,
      padding: 14,
      minHeight: 135,
    },

    metricIcon: {
      width: 33,
      height: 33,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },

    metricIconText: {
      fontSize: 17,
      fontWeight: '800',
    },

    metricValue: {
      color: C.text,
      fontSize: 21,
      fontWeight: '800',
      marginBottom: 5,
    },

    metricLabel: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
    },

    metricDetail: {
      color: C.muted,
      fontSize: 9,
      marginTop: 5,
    },

    panelCard: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 17,
      padding: 17,
      marginBottom: 13,
    },

    panelHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 18,
    },

    panelHeaderIcon: {
      width: 37,
      height: 37,
      borderRadius: 12,
      backgroundColor: C.blueSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    panelEyebrow: {
      color: C.purple,
      fontSize: 8,
      fontWeight: '800',
      letterSpacing: 1.1,
      marginBottom: 6,
    },

    panelTitle: {
      color: C.text,
      fontSize: 16,
      fontWeight: '800',
    },

    panelDescription: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 6,
      marginBottom: 13,
    },

    studyHighlight: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 17,
    },

    smallLabel: {
      color: C.muted,
      fontSize: 8,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 7,
    },

    studyBigValue: {
      color: C.text,
      fontSize: 28,
      fontWeight: '800',
    },

    studyDaysBadge: {
      backgroundColor: C.blueSoft,
      borderRadius: 12,
      padding: 11,
      alignItems: 'center',
      minWidth: 75,
    },

    studyDaysValue: {
      color: C.blue,
      fontSize: 19,
      fontWeight: '800',
    },

    studyDaysLabel: {
      color: C.blue,
      fontSize: 7,
      fontWeight: '800',
      marginTop: 3,
    },

    progressTrack: {
      height: 9,
      borderRadius: 20,
      backgroundColor: C.inner,
      overflow: 'hidden',
    },

    progressFill: {
      height: '100%',
      borderRadius: 20,
    },

    progressCaption: {
      color: C.muted,
      fontSize: 9,
      lineHeight: 15,
      marginTop: 9,
    },

    threeMetrics: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 17,
    },

    miniMetric: {
      flex: 1,
      alignItems: 'center',
    },

    miniMetricValue: {
      color: C.text,
      fontSize: 16,
      fontWeight: '800',
    },

    miniMetricLabel: {
      color: C.muted,
      fontSize: 9,
      marginTop: 5,
      textAlign: 'center',
    },

    subjectList: {
      marginTop: 7,
    },

    subjectItem: {
      marginBottom: 16,
    },

    subjectTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },

    subjectName: {
      color: C.text,
      fontSize: 11,
      fontWeight: '700',
    },

    subjectTime: {
      color: C.text,
      fontSize: 10,
      fontWeight: '800',
    },

    subjectTrack: {
      height: 8,
      borderRadius: 20,
      backgroundColor: C.inner,
      overflow: 'hidden',
    },

    subjectFill: {
      height: '100%',
      borderRadius: 20,
    },

    subjectSessions: {
      color: C.muted,
      fontSize: 8,
      marginTop: 5,
    },

    financeRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 15,
    },

    financeBox: {
      flex: 1,
      backgroundColor: C.inner,
      borderRadius: 12,
      padding: 12,
    },

    financeValue: {
      fontSize: 17,
      fontWeight: '800',
    },

    balanceRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 17,
    },

    balanceLabel: {
      color: C.muted,
      fontSize: 9,
      fontWeight: '800',
    },

    balanceValue: {
      color: C.text,
      fontSize: 16,
      fontWeight: '800',
    },

    innerDivider: {
      height: 1,
      backgroundColor: C.border,
      marginVertical: 17,
    },

    subsectionTitle: {
      color: C.text,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 13,
    },

    distributionBar: {
      flexDirection: 'row',
      width: '100%',
      height: 12,
      borderRadius: 10,
      overflow: 'hidden',
      marginBottom: 9,
    },

    legendItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      gap: 8,
    },

    legendLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 9,
    },

    legendDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
    },

    legendName: {
      color: C.text,
      fontSize: 10,
      fontWeight: '700',
      flexShrink: 1,
    },

    legendRight: {
      alignItems: 'flex-end',
    },

    legendAmount: {
      color: C.text,
      fontSize: 10,
      fontWeight: '800',
    },

    legendPercent: {
      color: C.muted,
      fontSize: 8,
      marginTop: 3,
    },

    alertItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 11,
      paddingVertical: 13,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },

    alertIcon: {
      width: 32,
      height: 32,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },

    alertContent: {
      flex: 1,
    },

    alertTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 5,
    },

    alertTitle: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
      flexShrink: 1,
    },

    alertMessage: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 17,
    },

    severityBadge: {
      fontSize: 7,
      fontWeight: '800',
      paddingHorizontal: 7,
      paddingVertical: 4,
      borderRadius: 6,
      overflow: 'hidden',
    },

    priorityItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },

    priorityNumber: {
      width: 29,
      height: 29,
      borderRadius: 9,
      backgroundColor: C.purpleSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    priorityNumberText: {
      color: C.purple,
      fontSize: 11,
      fontWeight: '800',
    },

    priorityContent: {
      flex: 1,
    },

    priorityTitle: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
    },

    priorityDate: {
      color: C.muted,
      fontSize: 9,
      marginTop: 4,
    },

    priorityBadge: {
      fontSize: 8,
      fontWeight: '800',
      overflow: 'hidden',
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 8,
    },

    recommendationCard: {
      backgroundColor: C.greenSoft,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 17,
      padding: 17,
      marginBottom: 13,
    },

    recommendationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      marginBottom: 14,
    },

    recommendationIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: C.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    recommendationIconText: {
      color: C.green,
      fontSize: 21,
    },

    recommendationEyebrow: {
      color: C.green,
      fontSize: 8,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 4,
    },

    recommendationTitle: {
      color: C.text,
      fontSize: 15,
      fontWeight: '800',
    },

    moveItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      paddingVertical: 13,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },

    moveNumber: {
      width: 25,
      height: 25,
      borderRadius: 8,
      backgroundColor: C.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    moveNumberText: {
      color: C.green,
      fontSize: 10,
      fontWeight: '800',
    },

    moveContent: {
      flex: 1,
    },

    moveTitle: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
    },

    moveDescription: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 17,
      marginTop: 5,
    },

    moveArrow: {
      color: C.green,
      fontSize: 18,
      fontWeight: '800',
    },

    insightItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 11,
      paddingVertical: 13,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },

    insightIcon: {
      width: 31,
      height: 31,
      borderRadius: 10,
      backgroundColor: C.blueSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    insightIconText: {
      color: C.blue,
      fontSize: 15,
    },

    insightContent: {
      flex: 1,
    },

    insightTitle: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
    },

    insightDescription: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 17,
      marginTop: 5,
    },

    emptyBox: {
      alignItems: 'center',
      paddingVertical: 22,
      paddingHorizontal: 12,
    },

    emptyIcon: {
      color: C.purple,
      fontSize: 25,
      marginBottom: 8,
    },

    emptyText: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 17,
      textAlign: 'center',
    },

    loadingCard: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 17,
      padding: 25,
      alignItems: 'center',
      gap: 12,
    },

    loadingSparkle: {
      color: C.purple,
      fontSize: 30,
    },

    loadingTitle: {
      color: C.text,
      fontSize: 13,
      fontWeight: '800',
    },

    loadingDescription: {
      color: C.muted,
      fontSize: 10,
      textAlign: 'center',
    },

    errorCard: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.pink,
      borderRadius: 16,
      padding: 20,
      alignItems: 'center',
    },

    errorIcon: {
      color: C.pink,
      fontSize: 28,
      fontWeight: '800',
      marginBottom: 8,
    },

    errorTitle: {
      color: C.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 7,
    },

    errorDescription: {
      color: C.muted,
      fontSize: 11,
      textAlign: 'center',
      lineHeight: 18,
    },

    retryButton: {
      marginTop: 13,
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 10,
      backgroundColor: C.purpleSoft,
    },

    retryText: {
      color: C.purple,
      fontSize: 11,
      fontWeight: '800',
    },

    footer: {
      alignItems: 'center',
      paddingTop: 18,
      borderTopWidth: 1,
      borderTopColor: C.border,
      marginTop: 5,
    },

    footerSparkle: {
      color: C.purple,
      fontSize: 19,
      marginBottom: 7,
    },

    footerText: {
      color: C.text,
      fontSize: 11,
      fontWeight: '700',
    },

    footerBrand: {
      color: C.muted,
      fontSize: 8,
      letterSpacing: 1.5,
      marginTop: 7,
    },
  });
