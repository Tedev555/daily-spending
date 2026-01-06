import { useState, useEffect } from 'react';
import { Transaction, TransactionSummary } from './types';
import { api, ApiError } from './utils/api';
import { exportTransactionsAsJSON } from './utils/storage';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import SummaryCard from './components/SummaryCard';

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    totalIncome: 0,
    totalSpending: 0,
    balance: 0,
  });
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load transactions and summary on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [transactionsData, summaryData] = await Promise.all([
        api.getTransactions(),
        api.getSummary(),
      ]);
      // Ensure transactions is always an array
      setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      setSummary(summaryData);
    } catch (err) {
      const message = err instanceof ApiError 
        ? `Failed to load data: ${err.message}` 
        : 'Failed to load data. Please check if the API server is running.';
      setError(message);
      console.error('Error loading data:', err);
      // Ensure transactions is always an array even on error
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async (
    type: 'income' | 'spending',
    amount: number,
    description: string,
    category: string,
    date: string,
    tags: string[]
  ) => {
    try {
      setError(null);
      const newTransaction = await api.createTransaction({
        type,
        amount,
        description,
        date,
        category: category || undefined,
        tags: tags.length > 0 ? tags : undefined,
      });
      setTransactions([...transactions, newTransaction]);
      // Reload summary to get updated totals
      const summaryData = await api.getSummary();
      setSummary(summaryData);
    } catch (err) {
      const message = err instanceof ApiError 
        ? `Failed to create transaction: ${err.message}` 
        : 'Failed to create transaction';
      setError(message);
      console.error('Error creating transaction:', err);
    }
  };

  const handleEditTransaction = async (
    type: 'income' | 'spending',
    amount: number,
    description: string,
    category: string,
    date: string,
    tags: string[]
  ) => {
    if (!editingTransaction) return;

    try {
      setError(null);
      const updatedTransaction = await api.updateTransaction(editingTransaction.id, {
        type,
        amount,
        description,
        date,
        category: category || undefined,
        tags: tags.length > 0 ? tags : undefined,
      });
      setTransactions(transactions.map(t => t.id === editingTransaction.id ? updatedTransaction : t));
      setEditingTransaction(null);
      // Reload summary to get updated totals
      const summaryData = await api.getSummary();
      setSummary(summaryData);
    } catch (err) {
      const message = err instanceof ApiError 
        ? `Failed to update transaction: ${err.message}` 
        : 'Failed to update transaction';
      setError(message);
      console.error('Error updating transaction:', err);
    }
  };

  const handleStartEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
  };

  const handleCancelEdit = () => {
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = async (id: string) => {
    try {
      setError(null);
      await api.deleteTransaction(id);
      setTransactions(transactions.filter(t => t.id !== id));
      // Reload summary to get updated totals
      const summaryData = await api.getSummary();
      setSummary(summaryData);
    } catch (err) {
      const message = err instanceof ApiError 
        ? `Failed to delete transaction: ${err.message}` 
        : 'Failed to delete transaction';
      setError(message);
      console.error('Error deleting transaction:', err);
    }
  };

  const handleExportTransactions = () => {
    try {
      exportTransactionsAsJSON();
    } catch (err) {
      setError('Failed to export transactions');
      console.error('Error exporting transactions:', err);
    }
  };

  if (loading) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Daily Spending Tracker</h1>
          <p>Track your income and expenses</p>
        </header>
        <main className="app-main">
          <div className="loading-state">
            <p>Loading...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div>
            <h1>Daily Spending Tracker</h1>
            <p>Track your income and expenses</p>
          </div>
          <button onClick={handleExportTransactions} className="export-btn">
            Export JSON
          </button>
        </div>
      </header>

      <main className="app-main">
        {error && (
          <div className="error-message">
            <p>{error}</p>
            <button onClick={loadData} className="retry-btn">
              Retry
            </button>
          </div>
        )}

        <SummaryCard summary={summary} />

        <div className="content-section">
          <div className="form-section">
            <h2>{editingTransaction ? 'Edit Transaction' : 'Add Transaction'}</h2>
            <TransactionForm
              onSubmit={editingTransaction ? handleEditTransaction : handleAddTransaction}
              initialTransaction={editingTransaction}
              onCancel={editingTransaction ? handleCancelEdit : undefined}
              transactions={transactions}
            />
          </div>

          <div className="list-section">
            <TransactionList
              transactions={transactions}
              onDelete={handleDeleteTransaction}
              onEdit={handleStartEdit}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

