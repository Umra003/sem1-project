
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  ScrollView, StyleSheet
} from 'react-native';

const API = 'http://127.0.0.1:8000/api/users/expenses/';

export default function ExpensesScreen({ accessToken, onBack }) {
  const [expenses, setExpenses] = useState([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [type, setType] = useState('Expense');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  const loadExpenses = async () => {
    try {
      const response = await fetch(API, { headers });
      const data = await response.json();

      if (response.ok) {
        setExpenses(Array.isArray(data) ? data : data.results || []);
      } else {
        setMessage('Unable to load transactions.');
      }
    } catch {
      setMessage('Cannot connect to the server.');
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const addExpense = async () => {
    if (!title.trim() || !amount || !category.trim()) {
      setMessage('Please fill in title, amount and category.');
      return;
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setMessage('Enter a valid amount greater than zero.');
      return;
    }

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          amount: Number(amount),
          transaction_type: type,
          category: category.trim(),
          date,
          description,
        }),
      });

      if (response.ok) {
        setTitle('');
        setAmount('');
        setCategory('');
        setDescription('');
        setMessage('Transaction saved successfully!');
        loadExpenses();
      } else {
        const error = await response.json();
        setMessage(JSON.stringify(error));
      }
    } catch {
      setMessage('Could not save transaction.');
    }
  };

  const deleteExpense = async id => {
    try {
      const response = await fetch(`${API}${id}/`, {
        method: 'DELETE',
        headers,
      });

      if (response.ok) {
        setMessage('Transaction deleted.');
        loadExpenses();
      } else {
        setMessage('Could not delete transaction.');
      }
    } catch {
      setMessage('Connection error.');
    }
  };

  const income = expenses
    .filter(item => item.transaction_type === 'Income')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const spent = expenses
    .filter(item => item.transaction_type === 'Expense')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const balance = income - spent;

  const money = value =>
    `₹${Number(value).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack}>
        <Text style={styles.back}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>Expenses & Income</Text>
      <Text style={styles.subtitle}>
        Keep track of where your money goes.
      </Text>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Income</Text>
          <Text style={styles.income}>{money(income)}</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Expenses</Text>
          <Text style={styles.expense}>{money(spent)}</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Balance</Text>
          <Text style={styles.balance}>{money(balance)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add transaction</Text>

        <View style={styles.row}>
          {['Expense', 'Income'].map(item => (
            <TouchableOpacity
              key={item}
              style={[
                styles.typeButton,
                type === item && styles.selectedType,
              ]}
              onPress={() => setType(item)}
            >
              <Text style={[
                styles.typeText,
                type === item && styles.selectedTypeText,
              ]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={styles.input}
          placeholder="Transaction title"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={styles.input}
          placeholder="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
        />

        <TextInput
          style={styles.input}
          placeholder="Category (e.g. Food, Travel, Salary)"
          value={category}
          onChangeText={setCategory}
        />

        <TextInput
          style={styles.input}
          placeholder="Date (YYYY-MM-DD)"
          value={date}
          onChangeText={setDate}
        />

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Description (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TouchableOpacity style={styles.button} onPress={addExpense}>
          <Text style={styles.buttonText}>+ Save Transaction</Text>
        </TouchableOpacity>

        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>

      <Text style={styles.sectionTitle}>
        Transaction History ({expenses.length})
      </Text>

      {expenses.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No transactions yet</Text>
          <Text style={styles.subtitle}>
            Your saved income and expenses will appear here.
          </Text>
        </View>
      ) : (
        expenses.map(item => (
          <View key={item.id} style={styles.transaction}>
            <View style={styles.transactionInfo}>
              <Text style={styles.transactionTitle}>{item.title}</Text>
              <Text style={styles.meta}>
                {item.category} • {item.date}
              </Text>
            </View>

            <View style={styles.transactionRight}>
              <Text style={
                item.transaction_type === 'Income'
                  ? styles.income
                  : styles.expense
              }>
                {item.transaction_type === 'Income' ? '+' : '-'}
                {money(item.amount)}
              </Text>

              <TouchableOpacity onPress={() => deleteExpense(item.id)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F5FC' },
  content: { padding: 22, paddingBottom: 50, maxWidth: 900, width: '100%', alignSelf: 'center' },
  back: { color: '#7654C8', fontWeight: '700', marginBottom: 22 },
  heading: { fontSize: 30, fontWeight: '800', color: '#29233B' },
  subtitle: { color: '#898397', marginTop: 6, marginBottom: 20 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 22 },
  summaryCard: { flex: 1, minWidth: 130, backgroundColor: '#FFFFFF', padding: 15, borderRadius: 14 },
  summaryLabel: { color: '#898397', fontSize: 12, marginBottom: 8 },
  income: { color: '#239B70', fontWeight: '800' },
  expense: { color: '#D95365', fontWeight: '800' },
  balance: { color: '#7654C8', fontWeight: '800' },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 18, marginBottom: 25 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#302944', marginBottom: 15 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  typeButton: { padding: 11, borderRadius: 10, backgroundColor: '#F0EDF7', flex: 1, alignItems: 'center' },
  selectedType: { backgroundColor: '#7654C8' },
  typeText: { color: '#625A70', fontWeight: '700' },
  selectedTypeText: { color: '#FFFFFF' },
  input: { backgroundColor: '#F7F5FC', padding: 13, borderRadius: 10, marginBottom: 12, color: '#302944' },
  multiline: { minHeight: 70, textAlignVertical: 'top' },
  button: { backgroundColor: '#7654C8', padding: 14, borderRadius: 11, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
  message: { color: '#7654C8', marginTop: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#302944', marginBottom: 13 },
  empty: { backgroundColor: '#FFFFFF', padding: 25, borderRadius: 15, alignItems: 'center' },
  emptyTitle: { fontWeight: '700', color: '#302944', fontSize: 17 },
  transaction: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 14, marginBottom: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  transactionInfo: { flex: 1 },
  transactionTitle: { color: '#302944', fontWeight: '700', fontSize: 15 },
  meta: { color: '#938BA0', marginTop: 6, fontSize: 12 },
  transactionRight: { alignItems: 'flex-end', gap: 8 },
  deleteText: { color: '#D95365', fontWeight: '700', fontSize: 12 },
});
