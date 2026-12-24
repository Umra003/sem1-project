
import React, { useEffect, useState, useCallback, useMemo } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/expenses/';

export default function ExpensesScreen({
  accessToken,
  onBack,
  darkMode = false,
}) {
  const [expenses, setExpenses] = useState([]);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [type, setType] = useState('Expense');
  const [description, setDescription] = useState('');

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const colors = darkMode
    ? {
        background: '#10111B',
        card: '#191B29',
        input: '#242638',
        heading: '#F3F0FA',
        text: '#E9E5F2',
        muted: '#A5A1B5',
        border: '#303247',
        primary: '#A58BFA',
        primaryLight: '#302944',
        soft: '#242638',
        green: '#36B88A',
        red: '#E66B79',
        white: '#FFFFFF',
      }
    : {
        background: '#F8F7FC',
        card: '#FFFFFF',
        input: '#FCFAFD',
        heading: '#29233A',
        text: '#494258',
        muted: '#817A8D',
        border: '#E9E3F0',
        primary: '#7046A5',
        primaryLight: '#EEE7F7',
        soft: '#F5F1FA',
        green: '#239B76',
        red: '#DE6576',
        white: '#FFFFFF',
      };

  const styles = createStyles(colors);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadExpenses = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setExpenses(
          Array.isArray(data) ? data : data.results || []
        );
        setMessage('');
      } else {
        setMessage('Unable to load transactions.');
      }
    } catch (error) {
      setMessage('Cannot connect to the server.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const income = useMemo(
    () =>
      expenses
        .filter(item => item.transaction_type === 'Income')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [expenses]
  );

  const spent = useMemo(
    () =>
      expenses
        .filter(item => item.transaction_type === 'Expense')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [expenses]
  );

  const balance = income - spent;

  const money = value =>
    `₹${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const validateDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const parsed = new Date(`${value}T00:00:00`);

    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  };

  const addExpense = async () => {
    setMessage('');

    if (!title.trim() || !amount.trim() || !category.trim() || !date.trim()) {
      setMessage('Please fill in all required fields.');
      return;
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setMessage('Please enter a valid amount greater than zero.');
      return;
    }

    if (!validateDate(date)) {
      setMessage('Please enter a valid date in YYYY-MM-DD format.');
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          amount: Number(amount),
          transaction_type: type,
          category: category.trim(),
          date,
          description: description.trim(),
        }),
      });

      if (response.ok) {
        setTitle('');
        setAmount('');
        setCategory('');
        setDescription('');
        setDate(new Date().toISOString().slice(0, 10));

        setMessage('Transaction saved successfully!');

        await loadExpenses();
      } else {
        const error = await response.json();
        const errorText =
          typeof error === 'object'
            ? Object.values(error).flat().join(' ')
            : 'Could not save transaction.';

        setMessage(errorText || 'Could not save transaction.');
      }
    } catch (error) {
      setMessage('Could not save transaction. Check your connection.');
    } finally {
      setSaving(false);
    }
  };

  const deleteExpense = async id => {
    try {
      setDeletingId(id);

      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        setExpenses(previous =>
          previous.filter(item => item.id !== id)
        );
        setMessage('Transaction deleted successfully.');
      } else {
        setMessage('Could not delete transaction.');
      }
    } catch (error) {
      setMessage('Connection error while deleting transaction.');
    } finally {
      setDeletingId(null);
    }
  };

  const renderSummaryCard = (label, value, icon, color) => (
    <View style={styles.summaryCard}>
      <View style={styles.summaryTop}>
        <View style={styles.summaryIcon}>
          <Text style={[styles.summaryIconText, { color }]}>
            {icon}
          </Text>
        </View>
        <Text style={styles.summaryLabel}>{label}</Text>
      </View>

      <Text style={[styles.summaryAmount, { color }]}>
        {money(value)}
      </Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}

      <TouchableOpacity
        style={styles.backButton}
        onPress={onBack}
      >
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Expenses & Income</Text>
          <Text style={styles.subtitle}>
            Understand your money. Manage it better.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Text style={styles.headerIconText}>₹</Text>
        </View>
      </View>

      {/* Financial Summary */}

      <Text style={styles.sectionHeading}>Financial Overview</Text>

      <View style={styles.summaryRow}>
        {renderSummaryCard(
          'Total Income',
          income,
          '↗',
          colors.green
        )}

        {renderSummaryCard(
          'Total Expenses',
          spent,
          '↘',
          colors.red
        )}

        {renderSummaryCard(
          'Available Balance',
          balance,
          '₹',
          colors.primary
        )}
      </View>

      {/* Add Transaction */}

      <View style={styles.card}>
        <View style={styles.cardHeadingRow}>
          <View>
            <Text style={styles.cardTitle}>Add Transaction</Text>
            <Text style={styles.cardSubtitle}>
              Record your income or expenses.
            </Text>
          </View>

          <View style={styles.formIcon}>
            <Text style={styles.formIconText}>＋</Text>
          </View>
        </View>

        <Text style={styles.fieldLabel}>Transaction Type *</Text>

        <View style={styles.typeRow}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'Expense' && styles.expenseSelected,
            ]}
            onPress={() => setType('Expense')}
          >
            <Text
              style={[
                styles.typeButtonText,
                type === 'Expense' && styles.selectedTypeText,
              ]}
            >
              ↘  Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'Income' && styles.incomeSelected,
            ]}
            onPress={() => setType('Income')}
          >
            <Text
              style={[
                styles.typeButtonText,
                type === 'Income' && styles.selectedTypeText,
              ]}
            >
              ↗  Income
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.fieldLabel}>Transaction Title *</Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. Grocery shopping"
          placeholderTextColor={colors.muted}
          value={title}
          onChangeText={setTitle}
          maxLength={200}
        />

        <Text style={styles.fieldLabel}>Amount *</Text>

        <View style={styles.amountInputContainer}>
          <Text style={styles.currencySymbol}>₹</Text>

          <TextInput
            style={styles.amountInput}
            placeholder="Enter amount"
            placeholderTextColor={colors.muted}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
        </View>

        <Text style={styles.fieldLabel}>Category *</Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. Food, Travel, Shopping, Salary"
          placeholderTextColor={colors.muted}
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.fieldLabel}>Date *</Text>

        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.muted}
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.fieldLabel}>
          Description <Text style={styles.optionalText}>(Optional)</Text>
        </Text>

        <TextInput
          style={[styles.input, styles.descriptionInput]}
          placeholder="Add some details about this transaction..."
          placeholderTextColor={colors.muted}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={addExpense}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              +  Save Transaction
            </Text>
          )}
        </TouchableOpacity>

        {!!message && (
          <View style={styles.messageBox}>
            <Text style={styles.messageText}>{message}</Text>
          </View>
        )}
      </View>

      {/* Transaction History */}

      <View style={styles.historyHeader}>
        <View>
          <Text style={styles.sectionHeading}>
            Transaction History
          </Text>
          <Text style={styles.historySubtitle}>
            All your recorded transactions
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{expenses.length}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.emptySubtitle}>
            Loading transactions...
          </Text>
        </View>
      ) : expenses.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyIconText}>₹</Text>
          </View>

          <Text style={styles.emptyTitle}>No transactions yet</Text>

          <Text style={styles.emptySubtitle}>
            Your income and expenses will appear here once you add
            your first transaction.
          </Text>
        </View>
      ) : (
        expenses.map(item => (
          <View key={item.id} style={styles.transactionCard}>
            <View
              style={[
                styles.transactionIcon,
                item.transaction_type === 'Income'
                  ? styles.incomeIcon
                  : styles.expenseIcon,
              ]}
            >
              <Text
                style={[
                  styles.transactionIconText,
                  {
                    color:
                      item.transaction_type === 'Income'
                        ? colors.green
                        : colors.red,
                  },
                ]}
              >
                {item.transaction_type === 'Income' ? '↗' : '↘'}
              </Text>
            </View>

            <View style={styles.transactionInfo}>
              <Text style={styles.transactionTitle}>
                {item.title}
              </Text>

              <Text style={styles.transactionCategory}>
                {item.category || 'Uncategorized'}
              </Text>

              <Text style={styles.transactionDate}>
                {item.date}
              </Text>
            </View>

            <View style={styles.transactionRight}>
              <Text
                style={[
                  styles.transactionAmount,
                  {
                    color:
                      item.transaction_type === 'Income'
                        ? colors.green
                        : colors.red,
                  },
                ]}
              >
                {item.transaction_type === 'Income' ? '+' : '-'}
                {money(item.amount)}
              </Text>

              <TouchableOpacity
                onPress={() => deleteExpense(item.id)}
                disabled={deletingId === item.id}
                style={styles.deleteButton}
              >
                {deletingId === item.id ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.red}
                  />
                ) : (
                  <Text style={styles.deleteText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <View style={styles.bottomSpace} />
    </ScrollView>
  );
}

const createStyles = colors =>
  StyleSheet.create({
    page: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 24,
      paddingBottom: 50,
      maxWidth: 1000,
      width: '100%',
      alignSelf: 'center',
    },

    backButton: {
      alignSelf: 'flex-start',
      marginBottom: 25,
    },

    backText: {
      color: colors.primary,
      fontWeight: '700',
      fontSize: 14,
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 30,
    },

    heading: {
      fontSize: 29,
      fontWeight: '800',
      color: colors.heading,
    },

    subtitle: {
      fontSize: 14,
      color: colors.muted,
      marginTop: 7,
    },

    headerIcon: {
      width: 54,
      height: 54,
      borderRadius: 17,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },

    headerIconText: {
      color: colors.primary,
      fontSize: 27,
      fontWeight: '800',
    },

    sectionHeading: {
      color: colors.heading,
      fontSize: 19,
      fontWeight: '800',
      marginBottom: 14,
    },

    summaryRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 14,
      marginBottom: 30,
    },

    summaryCard: {
      flex: 1,
      minWidth: 190,
      backgroundColor: colors.card,
      borderRadius: 17,
      padding: 19,
      borderWidth: 1,
      borderColor: colors.border,
    },

    summaryTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginBottom: 17,
    },

    summaryIcon: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: colors.soft,
      alignItems: 'center',
      justifyContent: 'center',
    },

    summaryIconText: {
      fontSize: 20,
      fontWeight: '800',
    },

    summaryLabel: {
      color: colors.muted,
      fontSize: 13,
      fontWeight: '600',
    },

    summaryAmount: {
      fontSize: 21,
      fontWeight: '800',
    },

    card: {
      backgroundColor: colors.card,
      borderRadius: 19,
      padding: 22,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 30,
    },

    cardHeadingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 24,
    },

    cardTitle: {
      color: colors.heading,
      fontSize: 19,
      fontWeight: '800',
    },

    cardSubtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 5,
    },

    formIcon: {
      height: 40,
      width: 40,
      borderRadius: 13,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },

    formIconText: {
      color: colors.primary,
      fontSize: 25,
      fontWeight: '600',
    },

    fieldLabel: {
      color: colors.heading,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 9,
    },

    optionalText: {
      color: colors.muted,
      fontWeight: '400',
    },

    typeRow: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 21,
    },

    typeButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
      backgroundColor: colors.soft,
      borderWidth: 1,
      borderColor: colors.border,
    },

    expenseSelected: {
      backgroundColor: colors.red,
      borderColor: colors.red,
    },

    incomeSelected: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },

    typeButtonText: {
      color: colors.text,
      fontWeight: '700',
      fontSize: 14,
    },

    selectedTypeText: {
      color: '#FFFFFF',
    },

    input: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 11,
      paddingHorizontal: 14,
      paddingVertical: 13,
      color: colors.text,
      fontSize: 14,
      marginBottom: 19,
    },

    amountInputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 11,
      paddingHorizontal: 14,
      marginBottom: 19,
    },

    currencySymbol: {
      fontSize: 17,
      fontWeight: '800',
      color: colors.primary,
      marginRight: 10,
    },

    amountInput: {
      flex: 1,
      paddingVertical: 13,
      color: colors.text,
      fontSize: 14,
    },

    descriptionInput: {
      minHeight: 95,
      textAlignVertical: 'top',
    },

    saveButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      marginTop: 3,
    },

    disabledButton: {
      opacity: 0.7,
    },

    saveButtonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '800',
    },

    messageBox: {
      backgroundColor: colors.primaryLight,
      borderRadius: 10,
      padding: 12,
      marginTop: 15,
    },

    messageText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '600',
    },

    historyHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },

    historySubtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: -7,
    },

    countBadge: {
      backgroundColor: colors.primaryLight,
      borderRadius: 10,
      minWidth: 35,
      paddingHorizontal: 10,
      paddingVertical: 7,
      alignItems: 'center',
    },

    countText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: '800',
    },

    transactionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 15,
      padding: 16,
      marginBottom: 11,
      gap: 13,
    },

    transactionIcon: {
      height: 43,
      width: 43,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },

    incomeIcon: {
      backgroundColor: colors.primaryLight,
    },

    expenseIcon: {
      backgroundColor: colors.soft,
    },

    transactionIconText: {
      fontSize: 23,
      fontWeight: '800',
    },

    transactionInfo: {
      flex: 1,
    },

    transactionTitle: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: '800',
    },

    transactionCategory: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 5,
    },

    transactionDate: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },

    transactionRight: {
      alignItems: 'flex-end',
      gap: 9,
    },

    transactionAmount: {
      fontSize: 14,
      fontWeight: '800',
    },

    deleteButton: {
      paddingVertical: 3,
      paddingHorizontal: 5,
    },

    deleteText: {
      color: colors.red,
      fontSize: 12,
      fontWeight: '700',
    },

    emptyCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      padding: 30,
      alignItems: 'center',
    },

    emptyIcon: {
      width: 55,
      height: 55,
      borderRadius: 18,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },

    emptyIconText: {
      fontSize: 26,
      fontWeight: '800',
      color: colors.primary,
    },

    emptyTitle: {
      color: colors.heading,
      fontSize: 16,
      fontWeight: '800',
      marginBottom: 7,
    },

    emptySubtitle: {
      color: colors.muted,
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: 10,
      maxWidth: 350,
    },

    bottomSpace: {
      height: 25,
    },
  });
