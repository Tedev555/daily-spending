import { useState, useEffect, useRef } from 'react';
import { Transaction } from './types';
import { saveTransactions, loadTransactions } from './utils/storage';
import { calculateSummary } from './utils/calculations';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import SummaryCard from './components/SummaryCard';

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const isInitialMount = useRef(true);

  useEffect(() => {
    const loaded = loadTransactions();
    setTransactions(loaded);
  }, []);

  useEffect(() => {
    // Skip saving on initial mount to prevent overwriting loaded data
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    saveTransactions(transactions);
  }, [transactions]);
  const handleAddTransaction = (
    type: 'income' | 'spending',
    amount: number,
    description: string,
    category: string,
    date: string,
    tags: string[]
  ) => {
    const newTransaction: Transaction = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      type,
      amount,
      description,
      category,
      date: new Date(date).toISOString(),
      tags: tags.length > 0 ? tags : undefined,
    };
    setTransactions([...transactions, newTransaction]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const summary = calculateSummary(transactions);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Daily Spending Tracker</h1>
        <p>Track your income and expenses</p>
      </header>

      <main className="app-main">
        <SummaryCard summary={summary} />

        <div className="content-section">
          <div className="form-section">
            <h2>Add Transaction</h2>
            <TransactionForm onSubmit={handleAddTransaction} />
          </div>

          <div className="list-section">
            <TransactionList
              transactions={transactions}
              onDelete={handleDeleteTransaction}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

