import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

const STORAGE_KEY = '@expense_tracker_entries';
const categories = ['Food', 'Transpo', 'Bills'] as const;
const filters = ['All', ...categories] as const;

type Category = (typeof categories)[number];
type Filter = (typeof filters)[number];

type ExpenseEntry = {
  id: string;
  item: string;
  category: Category;
  amount: number;
};

const categoryIcons: Record<Category, string> = {
  Food: '🍔',
  Transpo: '🚗',
  Bills: '💡',
};

function formatCurrency(value: number) {
  return `₱${value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

export default function ExpenseTrackerScreen() {
  const [item, setItem] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<Category>('Food');
  const [filter, setFilter] = useState<Filter>('All');
  const [entries, setEntries] = useState<ExpenseEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadEntries() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ExpenseEntry[];
          setEntries(parsed);
        }
      } catch (error) {
        console.warn('Failed to load expenses', error);
      } finally {
        setLoaded(true);
      }
    }

    loadEntries();
  }, []);

  useEffect(() => {
    if (!loaded) {
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries)).catch((error) => {
      console.warn('Failed to save expenses', error);
    });
  }, [entries, loaded]);

  const totalAmount = useMemo(
    () => entries.reduce((sum, entry) => sum + entry.amount, 0),
    [entries]
  );

  const filteredEntries = useMemo(
    () =>
      filter === 'All'
        ? entries
        : entries.filter((entry) => entry.category === filter),
    [entries, filter]
  );

  const handleAddExpense = () => {
    const amount = Number(amountText.replace(/,/g, ''));

    if (!item.trim()) {
      Alert.alert('Missing item', 'Please enter an item name.');
      return;
    }

    if (Number.isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid amount', 'Enter a valid amount greater than 0.');
      return;
    }

    const newEntry: ExpenseEntry = {
      id: `${Date.now()}`,
      item: item.trim(),
      category,
      amount,
    };

    setEntries((current) => [newEntry, ...current]);
    setItem('');
    setAmountText('');
  };

  const handleDeleteExpense = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ThemedView style={styles.container}>
        <ThemedView style={styles.headerBar}>
          <ThemedText type="title" style={styles.headerTitle}>
            My Expense Tracker
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.totalCard}>
          <ThemedText type="subtitle" style={styles.totalLabel}>
            TOTAL (ALL)
          </ThemedText>
          <ThemedText type="title" style={styles.totalValue}>
            {formatCurrency(totalAmount)}
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.formCard}>
          <TextInput
            style={styles.input}
            placeholder="Item (Baon, Pamasahe)"
            placeholderTextColor="#9A9A9A"
            value={item}
            onChangeText={setItem}
            returnKeyType="done"
          />
          <TextInput
            style={styles.input}
            placeholder="Amount (₱)"
            placeholderTextColor="#9A9A9A"
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="numeric"
            returnKeyType="done"
          />
          <ThemedText type="defaultSemiBold" style={styles.categoryLabel}>
            SELECT CATEGORY:
          </ThemedText>
          <View style={styles.categoryRow}>
            {categories.map((option) => {
              const active = option === category;
              return (
                <Pressable
                  key={option}
                  style={[styles.categoryButton, active && styles.categoryButtonActive]}
                  onPress={() => setCategory(option)}
                >
                  <ThemedText
                    style={[styles.categoryButtonText, active && styles.categoryButtonTextActive]}
                  >
                    {option}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <Pressable style={styles.addButton} onPress={handleAddExpense}>
            <ThemedText type="defaultSemiBold" style={styles.addButtonText}>
              + Add Expense
            </ThemedText>
          </Pressable>
        </ThemedView>

        <View style={styles.filterBar}>
          {filters.map((option) => {
            const active = option === filter;
            return (
              <Pressable
                key={option}
                style={[styles.filterButton, active && styles.filterButtonActive]}
                onPress={() => setFilter(option)}
              >
                <ThemedText style={[styles.filterButtonText, active && styles.filterButtonTextActive]}>
                  {option}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={filteredEntries}
          keyExtractor={(entry) => entry.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <ThemedText style={styles.emptyText}>
              No expenses yet. Add one above to get started.
            </ThemedText>
          }
          renderItem={({ item: entry }) => (
            <ThemedView style={styles.expenseCard}>
              <View style={styles.expenseLeft}>
                <ThemedText style={styles.expenseIcon}>{categoryIcons[entry.category]}</ThemedText>
                <View style={styles.expenseText}>
                  <ThemedText type="defaultSemiBold">{entry.item}</ThemedText>
                  <ThemedText style={styles.expenseCategory}>{entry.category}</ThemedText>
                </View>
              </View>
              <View style={styles.expenseRight}>
                <ThemedText type="defaultSemiBold" style={styles.expenseAmount}>
                  {formatCurrency(entry.amount)}
                </ThemedText>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => handleDeleteExpense(entry.id)}
                >
                  <ThemedText style={styles.deleteText}>✕</ThemedText>
                </Pressable>
              </View>
            </ThemedView>
          )}
        />
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 0.1,
    backgroundColor: '#f3f4f6',
  },
  headerBar: {
    backgroundColor: '#1f2937',
    paddingHorizontal: 18,
    paddingVertical: 18,
    borderRadius: 2,
    marginBottom: 10,
    marginTop: 25,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  totalCard: {
    borderRadius: 20,
    backgroundColor: '#10b981',
    padding: 25,
    marginBottom: 10,
    paddingHorizontal: 25,
    marginLeft: 18,
    marginRight: 18,
  },
  totalLabel: {
    color: '#ecfdf5',
    letterSpacing: 1.5,
    marginBottom: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  totalValue: {
    color: '#FFFFFF',
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
    paddingBottom: 2,
  },
  formCard: {
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 18,
    gap: 9,
    marginBottom: 18,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E7EF',
    backgroundColor: '#FFFFFF',
    color: '#1f2937',
    fontSize: 16,
    paddingHorizontal: 25,
    paddingVertical: 14,
    height: 52,

  },
  categoryRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  categoryButton: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E7EF',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryButtonActive: {
    backgroundColor: '#0ea5e9',
    borderColor: '#0ea5e9',
  },
  categoryButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 8,
    letterSpacing: 0.8,
  },
  addButton: {
    borderRadius: 14,
    backgroundColor: '#111827',
    paddingVertical: 16,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  filterBar: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 10,
    justifyContent: 'center',
  
  
  },
  filterButton: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginLeft: 10,
    marginRight: 10,
    paddingHorizontal: 14,
  },
  filterButtonActive: {
    backgroundColor: '#1f2937',
    borderColor: '#1f2937',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#11181C',
    fontWeight: '700',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingBottom: 48,
    gap: 5,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 28,
    color: '#6B7280',
  },
  expenseCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderWidth: 1,
    borderColor: '#E8EDF4',
  },
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  expenseIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#E8F4FF',
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 22,
    lineHeight: 44,
  },
  expenseText: {
    flexShrink: 1,
  },
  expenseCategory: {
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '600',
  },
  expenseRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  expenseAmount: {
    color: '#C92A2A',
    fontWeight: '700',
  },
  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: '#ef4444',
    fontSize: 18,
    lineHeight: 18,
  },
});
