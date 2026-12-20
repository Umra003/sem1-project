
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API_URL = 'http://127.0.0.1:8000/api/users/intelligence/';

const IntelligencePanel = ({
  accessToken,
  darkMode = true,
  refreshKey = 0,
}) => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const colors = darkMode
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

  const styles = createStyles(colors);

  useEffect(() => {
    let active = true;

    const loadReport = async () => {
      if (!accessToken) {
        setLoading(false);
        setError('Please log in to view your personal insights.');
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
        });

        if (response.status === 401) {
          throw new Error('Your session has expired. Please log in again.');
        }

        if (!response.ok) {
          throw new Error('Unable to generate your intelligence report.');
        }

        const data = await response.json();

        if (active) {
          setReport(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Something went wrong.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadReport();

    return () => {
      active = false;
    };
  }, [accessToken, refreshKey]);

  const getText = (item) => {
    if (typeof item === 'string') return item;
    if (typeof item === 'number') return String(item);

    if (!item || typeof item !== 'object') return '';

    return (
      item.message ||
      item.description ||
      item.text ||
      item.title ||
      item.recommendation ||
      item.insight ||
      ''
    );
  };

  const getTitle = (item, index, fallback) => {
    if (typeof item === 'string') return `${fallback} ${index + 1}`;

    return (
      item?.title ||
      item?.name ||
      item?.heading ||
      `${fallback} ${index + 1}`
    );
  };

  const formatLabel = (key) => {
    const labels = {
      total_tasks: 'Total tasks',
      completed_tasks: 'Completed tasks',
      pending_tasks: 'Pending tasks',
      overdue_tasks: 'Overdue tasks',
      completion_rate: 'Task completion',
      total_goals: 'Total goals',
      active_goals: 'Active goals',
      completed_goals: 'Completed goals',
      average_goal_progress: 'Average goal progress',
      current_month_expenses: 'Monthly expenses',
      monthly_expenses: 'Monthly expenses',
      current_month_income: 'Monthly income',
      total_income: 'Total income',
      weekly_study_minutes: 'Weekly study minutes',
      study_minutes_last_7_days: 'Study minutes this week',
    };

    return labels[key] ||
      key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const formatValue = (key, value) => {
    if (value === null || value === undefined) return '—';

    if (
      key.toLowerCase().includes('expense') ||
      key.toLowerCase().includes('income') ||
      key.toLowerCase().includes('spending')
    ) {
      if (typeof value === 'number') {
        return `₹${value.toLocaleString('en-IN', {
          maximumFractionDigits: 0,
        })}`;
      }
    }

    if (
      key.toLowerCase().includes('rate') ||
      key.toLowerCase().includes('progress')
    ) {
      return `${value}%`;
    }

    return String(value);
  };

  const getSummaryCards = () => {
    if (!report?.summary) return [];

    const summary = report.summary;

    const preferred = [
      {
        keys: ['total_tasks'],
        title: 'Your tasks',
        icon: '✓',
        color: colors.purple,
        soft: colors.purpleSoft,
      },
      {
        keys: ['weekly_study_minutes', 'study_minutes_last_7_days'],
        title: 'Study time this week',
        icon: '◷',
        color: colors.blue,
        soft: colors.blueSoft,
        minutes: true,
      },
      {
        keys: ['active_goals'],
        title: 'Active goals',
        icon: '◎',
        color: colors.green,
        soft: colors.greenSoft,
      },
      {
        keys: ['current_month_expenses', 'monthly_expenses'],
        title: 'Monthly spending',
        icon: '₹',
        color: colors.orange,
        soft: colors.orangeSoft,
      },
    ];

    return preferred
      .map((card) => {
        const key = card.keys.find(
          (candidate) =>
            summary[candidate] !== undefined &&
            summary[candidate] !== null
        );

        if (!key) return null;

        let value = summary[key];

        if (card.minutes) {
          const hours = Math.floor(Number(value) / 60);
          const minutes = Number(value) % 60;
          value = `${hours}h ${minutes}m`;
        } else {
          value = formatValue(key, value);
        }

        return { ...card, value };
      })
      .filter(Boolean);
  };

  const summaryCards = getSummaryCards();

  const renderSectionHeading = (eyebrow, title, subtitle) => (
    <View style={styles.sectionHeading}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? (
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );

  const renderEmpty = (message) => (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>✧</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );

  const renderActivityCards = () => (
    <View style={styles.summaryGrid}>
      {summaryCards.length > 0
        ? summaryCards.map((item) => (
            <View style={styles.summaryCard} key={item.title}>
              <View style={styles.summaryTop}>
                <View
                  style={[
                    styles.summaryIcon,
                    { backgroundColor: item.soft },
                  ]}
                >
                  <Text
                    style={[
                      styles.summaryIconText,
                      { color: item.color },
                    ]}
                  >
                    {item.icon}
                  </Text>
                </View>
                <Text style={styles.summaryArrow}>↗</Text>
              </View>

              <Text style={styles.summaryValue}>{item.value}</Text>
              <Text style={styles.summaryLabel}>{item.title}</Text>
            </View>
          ))
        : renderEmpty(
            'Your activity summary will appear here as you add records.'
          )}
    </View>
  );

  const renderItems = (items, type) => {
    if (!Array.isArray(items) || items.length === 0) {
      return renderEmpty(
        type === 'alert'
          ? 'Nothing needs your attention right now.'
          : type === 'recommendation'
            ? 'Keep using LifeSync. Your next suggestions will appear here.'
            : 'More activity will help LifeSync identify useful patterns.'
      );
    }

    const config = {
      alert: {
        icon: '!',
        color: colors.orange,
        soft: colors.orangeSoft,
      },
      insight: {
        icon: '✦',
        color: colors.blue,
        soft: colors.blueSoft,
      },
      recommendation: {
        icon: '→',
        color: colors.green,
        soft: colors.greenSoft,
      },
    }[type];

    return items.map((item, index) => (
      <View
        key={`${type}-${index}`}
        style={styles.listItem}
      >
        <View
          style={[
            styles.listIcon,
            { backgroundColor: config.soft },
          ]}
        >
          <Text
            style={[
              styles.listIconText,
              { color: config.color },
            ]}
          >
            {config.icon}
          </Text>
        </View>

        <View style={styles.listContent}>
          <Text style={styles.listTitle}>
            {getTitle(item, index, type)}
          </Text>

          <Text style={styles.listDescription}>
            {getText(item) || 'No additional details available.'}
          </Text>
        </View>
      </View>
    ));
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingCard}>
          <View style={styles.loadingIcon}>
            <Text style={styles.loadingSparkle}>✦</Text>
          </View>

          <ActivityIndicator
            size="small"
            color={colors.purple}
          />

          <Text style={styles.loadingTitle}>
            Understanding your activity...
          </Text>

          <Text style={styles.loadingDescription}>
            LifeSync is analysing your personal records.
          </Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorCard}>
          <Text style={styles.errorIcon}>!</Text>
          <Text style={styles.errorTitle}>
            Intelligence is unavailable
          </Text>
          <Text style={styles.errorDescription}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setRefreshKeyForRetry();
            }}
          >
            <Text style={styles.retryText}>Please refresh the dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!report) return null;

  const briefing =
    getText(report.daily_briefing) ||
    'Your personal briefing will appear here as LifeSync learns from your activity.';

  return (
    <View style={styles.container}>
      {/* MAIN INTRODUCTION */}
      <View style={styles.mainHeading}>
        <View style={styles.headingIcon}>
          <Text style={styles.headingSparkle}>✦</Text>
        </View>

        <View style={styles.headingTextContainer}>
          <Text style={styles.eyebrow}>
            YOUR PERSONAL LIFE ASSISTANT
          </Text>
          <Text style={styles.mainTitle}>
            LifeSync Intelligence
          </Text>
          <Text style={styles.mainDescription}>
            Your activity, understood. Your next steps, made clearer.
          </Text>
        </View>
      </View>

      {/* DAILY BRIEFING */}
      <View style={styles.briefingCard}>
        <View style={styles.briefingTop}>
          <View style={styles.briefingLabelRow}>
            <Text style={styles.briefingSparkle}>✦</Text>
            <Text style={styles.briefingLabel}>
              YOUR DAY, DECODED
            </Text>
          </View>

          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>PERSONAL REPORT</Text>
          </View>
        </View>

        <Text style={styles.briefingTitle}>
          A clearer picture of your day.
        </Text>

        <Text style={styles.briefingText}>
          {briefing}
        </Text>

        <View style={styles.briefingFooter}>
          <Text style={styles.briefingFooterText}>
            Generated from your LifeSync records
          </Text>
          <Text style={styles.briefingFooterIcon}>✧</Text>
        </View>
      </View>

      {/* ACTIVITY SUMMARY */}
      {renderSectionHeading(
        'THE BIG PICTURE',
        'Your progress story',
        'A snapshot of what is happening in your life.'
      )}

      {renderActivityCards()}

      {/* ALERTS */}
      <View style={styles.section}>
        {renderSectionHeading(
          'STAY AWARE',
          'What needs your attention?',
          'Important things identified from your records.'
        )}

        <View style={styles.contentCard}>
          {renderItems(report.alerts, 'alert')}
        </View>
      </View>

      {/* INSIGHTS */}
      <View style={styles.section}>
        {renderSectionHeading(
          'PATTERNS & OBSERVATIONS',
          'What your activity tells us',
          'Patterns identified from the information you have recorded.'
        )}

        <View style={styles.contentCard}>
          {renderItems(report.insights, 'insight')}
        </View>
      </View>

      {/* RECOMMENDATIONS */}
      <View style={styles.section}>
        {renderSectionHeading(
          'YOUR NEXT MOVE',
          'A little direction goes a long way.',
          'Suggestions based on your current activity.'
        )}

        <View style={styles.recommendationCard}>
          <View style={styles.recommendationHeader}>
            <View style={styles.recommendationIcon}>
              <Text style={styles.recommendationIconText}>✦</Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.recommendationHeading}>
                Your suggested next steps
              </Text>
              <Text style={styles.recommendationSubheading}>
                Small actions. Meaningful progress.
              </Text>
            </View>
          </View>

          {renderItems(
            report.recommendations,
            'recommendation'
          )}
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
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      marginBottom: 30,
    },

    mainHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 20,
      gap: 13,
    },

    headingIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: colors.purpleSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headingSparkle: {
      fontSize: 28,
      color: colors.purple,
    },

    headingTextContainer: {
      flex: 1,
    },

    eyebrow: {
      fontSize: 9,
      color: colors.purple,
      fontWeight: '800',
      letterSpacing: 1.5,
      marginBottom: 5,
    },

    mainTitle: {
      fontSize: 22,
      color: colors.text,
      fontWeight: '800',
    },

    mainDescription: {
      fontSize: 11,
      color: colors.muted,
      marginTop: 5,
      lineHeight: 17,
    },

    briefingCard: {
      backgroundColor: '#29213D',
      borderWidth: 1,
      borderColor: '#57416F',
      borderRadius: 20,
      padding: 22,
      marginBottom: 29,
    },

    briefingTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 21,
    },

    briefingLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    briefingSparkle: {
      color: '#C9B4FA',
      fontSize: 16,
      marginRight: 8,
    },

    briefingLabel: {
      color: '#D0BDF6',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.3,
    },

    livePill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#403151',
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 20,
    },

    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 6,
      backgroundColor: '#75D7A8',
      marginRight: 7,
    },

    liveText: {
      color: '#D4C5EB',
      fontSize: 8,
      fontWeight: '700',
      letterSpacing: 0.6,
    },

    briefingTitle: {
      color: '#FFFFFF',
      fontSize: 22,
      fontWeight: '800',
      lineHeight: 30,
      marginBottom: 10,
    },

    briefingText: {
      color: '#DED4EA',
      fontSize: 12,
      lineHeight: 21,
    },

    briefingFooter: {
      borderTopWidth: 1,
      borderTopColor: '#57416F',
      marginTop: 21,
      paddingTop: 13,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    briefingFooterText: {
      color: '#BFAFD4',
      fontSize: 9,
    },

    briefingFooterIcon: {
      color: '#D2BDF9',
      fontSize: 19,
    },

    sectionHeading: {
      marginBottom: 14,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: '800',
      marginTop: 5,
    },

    sectionSubtitle: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 5,
      lineHeight: 16,
    },

    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 28,
    },

    summaryCard: {
      flex: 1,
      flexBasis: '40%',
      minWidth: 145,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 15,
    },

    summaryTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },

    summaryIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },

    summaryIconText: {
      fontSize: 18,
      fontWeight: '800',
    },

    summaryArrow: {
      color: colors.muted,
      fontSize: 14,
    },

    summaryValue: {
      color: colors.text,
      fontSize: 22,
      fontWeight: '800',
      marginBottom: 5,
    },

    summaryLabel: {
      color: colors.muted,
      fontSize: 10,
      lineHeight: 15,
    },

    section: {
      marginBottom: 27,
    },

    contentCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 15,
      paddingVertical: 5,
    },

    listItem: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 12,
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

    listTitle: {
      color: colors.text,
      fontSize: 11,
      fontWeight: '800',
      marginBottom: 5,
    },

    listDescription: {
      color: colors.muted,
      fontSize: 10,
      lineHeight: 17,
    },

    recommendationCard: {
      backgroundColor: colors.greenSoft,
      borderWidth: 1,
      borderColor: colors.green,
      borderRadius: 17,
      padding: 16,
    },

    recommendationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      marginBottom: 8,
    },

    recommendationIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
    },

    recommendationIconText: {
      color: colors.green,
      fontSize: 20,
    },

    recommendationHeading: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '800',
    },

    recommendationSubheading: {
      color: colors.muted,
      fontSize: 9,
      marginTop: 4,
    },

    emptyBox: {
      alignItems: 'center',
      paddingVertical: 23,
      paddingHorizontal: 12,
    },

    emptyIcon: {
      color: colors.purple,
      fontSize: 26,
      marginBottom: 8,
    },

    emptyText: {
      color: colors.muted,
      fontSize: 10,
      lineHeight: 17,
      textAlign: 'center',
    },

    loadingCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      padding: 25,
      alignItems: 'center',
      gap: 12,
    },

    loadingIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: colors.purpleSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    loadingSparkle: {
      color: colors.purple,
      fontSize: 27,
    },

    loadingTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '800',
    },

    loadingDescription: {
      color: colors.muted,
      fontSize: 10,
      textAlign: 'center',
    },

    errorCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.pink,
      borderRadius: 16,
      padding: 20,
      alignItems: 'center',
    },

    errorIcon: {
      color: colors.pink,
      fontSize: 28,
      fontWeight: '800',
      marginBottom: 8,
    },

    errorTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 7,
    },

    errorDescription: {
      color: colors.muted,
      fontSize: 11,
      textAlign: 'center',
      lineHeight: 18,
    },

    retryButton: {
      marginTop: 13,
      padding: 10,
    },

    retryText: {
      color: colors.purple,
      fontSize: 11,
      fontWeight: '800',
    },

    footer: {
      alignItems: 'center',
      paddingTop: 18,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 5,
    },

    footerSparkle: {
      color: colors.purple,
      fontSize: 19,
      marginBottom: 7,
    },

    footerText: {
      color: colors.text,
      fontSize: 11,
      fontWeight: '700',
    },

    footerBrand: {
      color: colors.muted,
      fontSize: 8,
      letterSpacing: 1.5,
      marginTop: 7,
    },
  });

export default IntelligencePanel;
