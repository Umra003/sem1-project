
import React, { useState, useEffect, useCallback } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import Svg, {
  Path,
  Circle,
  Text as SvgText,
} from 'react-native-svg';

const API_URL = 'http://127.0.0.1:8000/api/users/intelligence/';

const CHART_COLORS = [
  '#A88AF5',
  '#6BD5A8',
  '#F0B477',
  '#86B2FA',
  '#E99BC0',
  '#56C8C8',
  '#E5D16B',
  '#F18E85',
];

const polarPoint = (cx, cy, radius, angle) => {
  const radians = (angle * Math.PI) / 180;

  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
};

// DONUT CHART

function DonutChart({ data, colors, totalLabel, totalValue, textColor }) {
  const size = 210;
  const center = size / 2;
  const outerRadius = 88;
  const innerRadius = 57;

  const total = data.reduce(
    (sum, item) => sum + Math.max(0, Number(item.value) || 0),
    0
  );

  if (!total) {
    return (
      <View style={chartStyles.emptyChart}>
        <Text style={{ color: textColor, fontSize: 12 }}>
          No expense data yet
        </Text>
      </View>
    );
  }

  let currentAngle = -90;

  const slices = data.map((item, index) => {
    const value = Math.max(0, Number(item.value) || 0);
    const percentage = (value / total) * 100;
    const sweep = (value / total) * 360;

    const start = polarPoint(
      center,
      center,
      outerRadius,
      currentAngle
    );

    const end = polarPoint(
      center,
      center,
      outerRadius,
      currentAngle + sweep
    );

    const innerEnd = polarPoint(
      center,
      center,
      innerRadius,
      currentAngle + sweep
    );

    const innerStart = polarPoint(
      center,
      center,
      innerRadius,
      currentAngle
    );

    let path;

    if (percentage >= 99.99) {
      path = null;
    } else {
      const largeArc = sweep > 180 ? 1 : 0;

      path = [
        `M ${start.x} ${start.y}`,
        `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${end.x} ${end.y}`,
        `L ${innerEnd.x} ${innerEnd.y}`,
        `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
        'Z',
      ].join(' ');
    }

    currentAngle += sweep;

    return {
      path,
      color: colors[index % colors.length],
      value,
      percentage,
      category: item.category,
      fullCircle: percentage >= 99.99,
    };
  });

  return (
    <View style={chartStyles.chartContainer}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {slices.map((slice, index) =>
          slice.fullCircle ? (
            <Circle
              key={index}
              cx={center}
              cy={center}
              r={(outerRadius + innerRadius) / 2}
              fill="none"
              stroke={slice.color}
              strokeWidth={outerRadius - innerRadius}
            />
          ) : (
            <Path
              key={index}
              d={slice.path}
              fill={slice.color}
              stroke="none"
            />
          )
        )}

        <SvgText
          x={center}
          y={center - 5}
          textAnchor="middle"
          fontSize="19"
          fontWeight="bold"
          fill={textColor}
        >
          {totalValue}
        </SvgText>

        <SvgText
          x={center}
          y={center + 15}
          textAnchor="middle"
          fontSize="10"
          fill={textColor}
        >
          {totalLabel}
        </SvgText>
      </Svg>
    </View>
  );
}

const chartStyles = {
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChart: {
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
};

export default function IntelligencePanel({
  accessToken,
  darkMode = true,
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
        background: '#F5F3FA',
        card: '#FFFFFF',
        inner: '#F5F2FB',
        border: '#E8E3F0',
        text: '#29243B',
        muted: '#777387',
        purple: '#8060C5',
        purpleSoft: '#EEE7FC',
        green: '#27966B',
        greenSoft: '#E6F6EF',
        orange: '#C77B32',
        orangeSoft: '#FBF0E5',
        blue: '#477BCB',
        blueSoft: '#EAF0FC',
        pink: '#C45D8C',
        pinkSoft: '#F9EAF1',
      };

  const styles = createStyles(C);

  // FETCH REPORT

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

  const heading = (eyebrow, title, subtitle) => (
    <View style={styles.sectionHeading}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!subtitle && (
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      )}
    </View>
  );

  const empty = (message) => (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>✧</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );

  // SUMMARY CARDS

  const summaryCards = [
    {
      title: 'Tasks',
      value: summary.total_tasks ?? 0,
      detail: `${summary.completed_tasks ?? 0} completed`,
      icon: '✓',
      color: C.purple,
      soft: C.purpleSoft,
    },
    {
      title: 'Study time',
      value: studyTime(
        summary.weekly_study_minutes ??
        summary.current_week_study_minutes
      ),
      detail: `${summary.study_days_last_7_days ?? 0} study days`,
      icon: '◷',
      color: C.blue,
      soft: C.blueSoft,
    },
    {
      title: 'Active goals',
      value: summary.active_goals ?? 0,
      detail: `${summary.average_goal_progress ?? 0}% average progress`,
      icon: '◎',
      color: C.green,
      soft: C.greenSoft,
    },
    {
      title: 'Monthly spending',
      value: money(summary.current_month_expenses),
      detail: 'Expenses recorded',
      icon: '₹',
      color: C.orange,
      soft: C.orangeSoft,
    },
  ];

  // LISTS

  const renderList = (items, type) => {
    if (!Array.isArray(items) || items.length === 0) {
      return empty(
        type === 'alert'
          ? 'Nothing needs your attention right now.'
          : type === 'recommendation'
            ? 'Your next suggestions will appear as you record activity.'
            : 'More activity will help LifeSync identify useful patterns.'
      );
    }

    const config = {
      alert: { icon: '!', color: C.orange, soft: C.orangeSoft },
      insight: { icon: '✦', color: C.blue, soft: C.blueSoft },
      recommendation: { icon: '→', color: C.green, soft: C.greenSoft },
    }[type];

    return items.map((item, index) => {
      const title = item?.title || `${type} ${index + 1}`;
      const message =
        typeof item === 'string'
          ? item
          : item?.message || item?.description || item?.text || '';

      const high = type === 'alert' && item?.severity === 'high';

      return (
        <View key={`${type}-${index}`} style={styles.listItem}>
          <View
            style={[
              styles.listIcon,
              { backgroundColor: high ? C.pinkSoft : config.soft },
            ]}
          >
            <Text
              style={[
                styles.listIconText,
                { color: high ? C.pink : config.color },
              ]}
            >
              {config.icon}
            </Text>
          </View>

          <View style={styles.listContent}>
            <View style={styles.listTitleRow}>
              <Text style={styles.listTitle}>{title}</Text>
              {type === 'alert' && item?.severity && (
                <Text
                  style={[
                    styles.severity,
                    {
                      color: high ? C.pink : C.orange,
                      backgroundColor: high ? C.pinkSoft : C.orangeSoft,
                    },
                  ]}
                >
                  {item.severity.toUpperCase()}
                </Text>
              )}
            </View>
            <Text style={styles.listDescription}>{message}</Text>
          </View>
        </View>
      );
    });
  };

  // VERTICAL STUDY CHART

  const renderStudyChart = () => {
    const subjects = report?.study_subjects || [];

    if (!subjects.length) {
      return empty('Record study sessions to see your subject chart.');
    }

    const maxMinutes = Math.max(
      ...subjects.map((item) => Number(item.minutes) || 0),
      1
    );

    return (
      <View style={styles.verticalChart}>
        {subjects.map((item, index) => {
          const minutes = Number(item.minutes) || 0;
          const height = Math.max((minutes / maxMinutes) * 125, 5);

          return (
            <View
              key={`${item.subject}-${index}`}
              style={styles.verticalBarColumn}
            >
              <Text style={styles.verticalBarValue}>
                {studyTime(minutes)}
              </Text>

              <View style={styles.verticalBarArea}>
                <View
                  style={[
                    styles.verticalBar,
                    {
                      height,
                      backgroundColor:
                        CHART_COLORS[index % CHART_COLORS.length],
                    },
                  ]}
                />
              </View>

              <Text style={styles.verticalBarLabel} numberOfLines={2}>
                {item.subject || 'Other'}
              </Text>

              <Text style={styles.verticalBarSessions}>
                {item.sessions ?? 0} sessions
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  // DONUT EXPENSE CHART

  const expenseCategories = (report?.expense_categories || [])
    .filter((item) => Number(item.amount) > 0)
    .sort((a, b) => Number(b.amount) - Number(a.amount));

  const expenseTotal = expenseCategories.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  // PRIORITY TASKS

  const renderPriorityTasks = () => {
    const tasks = report?.priority_tasks || [];

    if (!tasks.length) {
      return empty('No pending tasks to prioritise.');
    }

    return tasks.map((task, index) => {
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
        <View key={task.id ?? index} style={styles.priorityItem}>
          <View style={styles.priorityNumber}>
            <Text style={styles.priorityNumberText}>{index + 1}</Text>
          </View>

          <View style={styles.priorityContent}>
            <Text style={styles.priorityTitle}>
              {task.title || 'Untitled task'}
            </Text>
            <Text style={styles.priorityDate}>
              {task.due_date ? `Due: ${task.due_date}` : 'No deadline set'}
            </Text>
          </View>

          <Text
            style={[
              styles.priorityBadge,
              { color: priorityColor, backgroundColor: prioritySoft },
            ]}
          >
            {priority.toUpperCase()}
          </Text>
        </View>
      );
    });
  };

  // LOADING

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingCard}>
          <Text style={styles.loadingSparkle}>✦</Text>
          <ActivityIndicator size="small" color={C.purple} />
          <Text style={styles.loadingTitle}>
            Analysing your personal activity...
          </Text>
          <Text style={styles.loadingDescription}>
            LifeSync is preparing your latest report.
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
          <Text style={styles.errorTitle}>Intelligence unavailable</Text>
          <Text style={styles.errorDescription}>{error}</Text>

          <TouchableOpacity style={styles.retryButton} onPress={retry}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!report) return null;

  const studyMinutes = Number(
    summary.weekly_study_minutes ??
    summary.current_week_study_minutes ??
    0
  );

  const studyTarget = 600;
  const studyProgress = Math.min((studyMinutes / studyTarget) * 100, 100);

  return (
    <View style={styles.container}>

      {/* HEADER */}

      <View style={styles.mainHeading}>
        <View style={styles.headingIcon}>
          <Text style={styles.headingSparkle}>✦</Text>
        </View>

        <View style={styles.headingTextContainer}>
          <Text style={styles.eyebrow}>YOUR PERSONAL LIFE ASSISTANT</Text>
          <Text style={styles.mainTitle}>LifeSync Intelligence</Text>
          <Text style={styles.mainDescription}>
            Understand your habits. Discover patterns. Make better decisions.
          </Text>
        </View>

        <TouchableOpacity style={styles.refreshButton} onPress={retry}>
          <Text style={styles.refreshText}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* DAILY BRIEFING */}

      <View style={styles.briefingCard}>
        <Text style={styles.briefingLabel}>✦  YOUR DAILY BRIEFING</Text>
        <Text style={styles.briefingTitle}>Your life, at a glance.</Text>
        <Text style={styles.briefingText}>
          {report.daily_briefing ||
            'Record your activities to build your personal briefing.'}
        </Text>
        <Text style={styles.briefingFooter}>
          Generated from your recorded LifeSync activity
        </Text>
      </View>

      {/* SUMMARY */}

      {heading(
        'THE BIG PICTURE',
        'Your progress dashboard',
        'A snapshot of your personal activity.'
      )}

      <View style={styles.summaryGrid}>
        {summaryCards.map((item, index) => (
          <View key={index} style={styles.summaryCard}>
            <View
              style={[styles.summaryIcon, { backgroundColor: item.soft }]}
            >
              <Text style={[styles.summaryIconText, { color: item.color }]}>
                {item.icon}
              </Text>
            </View>

            <Text
              style={styles.summaryValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </Text>
            <Text style={styles.summaryLabel}>{item.title}</Text>
            <Text style={styles.summarySubLabel}>{item.detail}</Text>
          </View>
        ))}
      </View>

      {/* STUDY ANALYSIS */}

      <View style={styles.section}>
        {heading(
          'LEARNING ANALYSIS',
          'Your study activity',
          'A visual breakdown of your recorded study sessions.'
        )}

        <View style={styles.contentCard}>
          <View style={styles.studyTop}>
            <View>
              <Text style={styles.smallLabel}>STUDY TIME · LAST 7 DAYS</Text>
              <Text style={styles.bigMetric}>{studyTime(studyMinutes)}</Text>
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
              : `${studyTime(studyTarget - studyMinutes)} to reach the 10-hour reference target.`}
          </Text>

          <View style={styles.metricDivider} />

          <View style={styles.threeMetrics}>
            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>
                {summary.study_sessions_last_7_days ?? 0}
              </Text>
              <Text style={styles.metricLabel}>Sessions</Text>
            </View>

            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>
                {summary.average_study_session_minutes ?? 0}m
              </Text>
              <Text style={styles.metricLabel}>Average session</Text>
            </View>

            <View style={styles.metricBlock}>
              <Text style={styles.metricValue}>
                {summary.study_change_percent == null
                  ? '—'
                  : `${summary.study_change_percent > 0 ? '+' : ''}${summary.study_change_percent}%`}
              </Text>
              <Text style={styles.metricLabel}>Weekly change</Text>
            </View>
          </View>
        </View>
      </View>

      {/* SUBJECT CHART */}

      <View style={styles.section}>
        {heading(
          'SUBJECT ANALYSIS',
          'Where you spend your study time',
          'Each column represents a subject. Taller columns mean more study time.'
        )}

        <View style={styles.contentCard}>
          {renderStudyChart()}
        </View>
      </View>

      {/* FINANCIAL ANALYSIS */}

      <View style={styles.section}>
        {heading(
          'MONEY MANAGEMENT',
          'Your spending breakdown',
          'A category-wise view of your monthly expenses.'
        )}

        <View style={styles.contentCard}>
          <View style={styles.financeSummary}>
            <View style={styles.financeMetric}>
              <Text style={styles.smallLabel}>INCOME</Text>
              <Text style={[styles.financeValue, { color: C.green }]}>
                {money(summary.current_month_income)}
              </Text>
            </View>

            <View style={styles.financeMetric}>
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
              ? 'Add expenses from another month to compare spending trends.'
              : `Spending ${summary.expense_change_percent > 0 ? 'increased' : summary.expense_change_percent < 0 ? 'decreased' : 'stayed the same'} by ${Math.abs(summary.expense_change_percent)}% against the equivalent period last month.`}
          </Text>

          <View style={styles.metricDivider} />

          <Text style={styles.subsectionTitle}>Expense distribution</Text>

          {expenseTotal > 0 ? (
            <>
              <DonutChart
                data={expenseCategories.map((item) => ({
                  category: item.category,
                  value: item.amount,
                }))}
                colors={CHART_COLORS}
                totalLabel="TOTAL SPENT"
                totalValue={money(expenseTotal)}
                textColor={C.text}
              />

              <View style={styles.legend}>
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
              </View>
            </>
          ) : (
            empty('Record expenses to see your spending distribution.')
          )}
        </View>
      </View>

      {/* PRIORITY TASKS */}

      <View style={styles.section}>
        {heading(
          'SMART PRIORITISATION',
          'Tasks to focus on',
          'Pending tasks ordered by deadline and priority.'
        )}

        <View style={styles.contentCard}>
          {renderPriorityTasks()}
        </View>
      </View>

      {/* ALERTS */}

      <View style={styles.section}>
        {heading(
          'STAY AWARE',
          'What needs your attention?',
          'Important things identified from your records.'
        )}

        <View style={styles.contentCard}>
          {renderList(report.alerts, 'alert')}
        </View>
      </View>

      {/* INSIGHTS */}

      <View style={styles.section}>
        {heading(
          'PATTERNS & OBSERVATIONS',
          'What your activity tells us',
          'Patterns identified from your recorded information.'
        )}

        <View style={styles.contentCard}>
          {renderList(report.insights, 'insight')}
        </View>
      </View>

      {/* RECOMMENDATIONS */}

      <View style={styles.section}>
        {heading(
          'YOUR NEXT MOVE',
          'Recommended next steps',
          'Suggestions based on your current activity.'
        )}

        <View style={styles.recommendationCard}>
          {renderList(report.recommendations, 'recommendation')}
        </View>
      </View>

      {/* FOOTER */}

      <View style={styles.footer}>
        <Text style={styles.footerSparkle}>✦</Text>
        <Text style={styles.footerText}>
          Your space. Your pace. Your progress.
        </Text>
        <Text style={styles.footerBrand}>LIFESYNC INTELLIGENCE</Text>
      </View>
    </View>
  );
}

const createStyles = (C) =>
  StyleSheet.create({
    container: {
      marginBottom: 30,
    },

    mainHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 20,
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
      fontSize: 28,
    },

    headingTextContainer: {
      flex: 1,
    },

    eyebrow: {
      color: C.purple,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.3,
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
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: C.purpleSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    refreshText: {
      color: C.purple,
      fontSize: 23,
      fontWeight: '800',
    },

    briefingCard: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.purple,
      borderRadius: 20,
      padding: 21,
      marginBottom: 28,
    },

    briefingLabel: {
      color: C.purple,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.1,
      marginBottom: 19,
    },

    briefingTitle: {
      color: C.text,
      fontSize: 21,
      fontWeight: '800',
      marginBottom: 10,
    },

    briefingText: {
      color: C.muted,
      fontSize: 12,
      lineHeight: 21,
    },

    briefingFooter: {
      color: C.muted,
      fontSize: 9,
      marginTop: 17,
      borderTopWidth: 1,
      borderTopColor: C.border,
      paddingTop: 12,
    },

    sectionHeading: {
      marginBottom: 14,
    },

    sectionTitle: {
      color: C.text,
      fontSize: 17,
      fontWeight: '800',
      marginTop: 5,
    },

    sectionSubtitle: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 5,
    },

    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 11,
      marginBottom: 27,
    },

    summaryCard: {
      width: '47%',
      flexGrow: 1,
      minWidth: 145,
      minHeight: 140,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 16,
      padding: 14,
    },

    summaryIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },

    summaryIconText: {
      fontSize: 18,
      fontWeight: '800',
    },

    summaryValue: {
      color: C.text,
      fontSize: 21,
      fontWeight: '800',
      marginBottom: 5,
    },

    summaryLabel: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
    },

    summarySubLabel: {
      color: C.muted,
      fontSize: 9,
      marginTop: 5,
    },

    section: {
      marginBottom: 27,
    },

    contentCard: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 17,
      padding: 16,
    },

    studyTop: {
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

    bigMetric: {
      color: C.text,
      fontSize: 27,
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
      fontSize: 8,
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

    metricDivider: {
      height: 1,
      backgroundColor: C.border,
      marginVertical: 15,
    },

    threeMetrics: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },

    metricBlock: {
      flex: 1,
      alignItems: 'center',
    },

    metricValue: {
      color: C.text,
      fontSize: 16,
      fontWeight: '800',
    },

    metricLabel: {
      color: C.muted,
      fontSize: 9,
      marginTop: 5,
      textAlign: 'center',
    },

    verticalChart: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'flex-end',
      minHeight: 205,
      paddingTop: 15,
      gap: 8,
    },

    verticalBarColumn: {
      flex: 1,
      alignItems: 'center',
      minWidth: 0,
    },

    verticalBarValue: {
      color: C.text,
      fontSize: 9,
      fontWeight: '800',
      marginBottom: 8,
    },

    verticalBarArea: {
      height: 130,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'flex-end',
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },

    verticalBar: {
      width: '55%',
      maxWidth: 55,
      minWidth: 12,
      borderTopLeftRadius: 8,
      borderTopRightRadius: 8,
    },

    verticalBarLabel: {
      color: C.text,
      fontSize: 9,
      fontWeight: '800',
      textAlign: 'center',
      marginTop: 9,
      minHeight: 25,
    },

    verticalBarSessions: {
      color: C.muted,
      fontSize: 8,
      textAlign: 'center',
      marginTop: 4,
    },

    financeSummary: {
      flexDirection: 'row',
      gap: 10,
    },

    financeMetric: {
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
      marginTop: 16,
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

    subsectionTitle: {
      color: C.text,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 5,
    },

    legend: {
      marginTop: 8,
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
      width: 10,
      height: 10,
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

    listItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 13,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      gap: 11,
    },

    listIcon: {
      width: 32,
      height: 32,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },

    listIconText: {
      fontSize: 16,
      fontWeight: '800',
    },

    listContent: {
      flex: 1,
    },

    listTitleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
      marginBottom: 5,
    },

    listTitle: {
      color: C.text,
      fontSize: 11,
      fontWeight: '800',
      flexShrink: 1,
    },

    severity: {
      fontSize: 7,
      fontWeight: '800',
      paddingHorizontal: 7,
      paddingVertical: 4,
      borderRadius: 6,
      overflow: 'hidden',
    },

    listDescription: {
      color: C.muted,
      fontSize: 10,
      lineHeight: 17,
    },

    recommendationCard: {
      backgroundColor: C.greenSoft,
      borderWidth: 1,
      borderColor: C.green,
      borderRadius: 16,
      paddingHorizontal: 14,
      paddingVertical: 5,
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
