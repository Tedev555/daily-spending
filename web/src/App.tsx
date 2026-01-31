import { useState, useEffect } from 'react';
import { Transaction, TransactionSummary, Account, InvestmentTransaction, InvestmentHolding, InvestmentSummary, ExchangeRate } from './types';
import { api, ApiError } from './utils/api';
import Sidebar from './components/Sidebar';
import QuickStats from './components/QuickStats';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';

import AccountForm from './components/AccountForm';
import AccountList from './components/AccountList';
import InvestmentTransactionForm from './components/InvestmentTransactionForm';
import PortfolioView from './components/PortfolioView';
import InvestmentSummaryCard from './components/InvestmentSummaryCard';
import InvestmentTransactionList from './components/InvestmentTransactionList';
import CurrencySettings from './components/CurrencySettings';
import ExchangeRateForm from './components/ExchangeRateForm';
import ExchangeRateList from './components/ExchangeRateList';
import DashboardSection from './components/DashboardSection';
import { useToast, ToastContainer } from './components/Toast';

type View = 'transactions' | 'accounts' | 'investments';

function App() {
  const [view, setView] = useState<View>('transactions');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    totalIncome: 0,
    totalSpending: 0,
    balance: 0,
  });
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [investmentTransactions, setInvestmentTransactions] = useState<InvestmentTransaction[]>([]);
  const [holdings, setHoldings] = useState<InvestmentHolding[]>([]);
  const [investmentSummary, setInvestmentSummary] = useState<InvestmentSummary | null>(null);
  const [selectedInvestmentAccount, setSelectedInvestmentAccount] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const [mainCurrency, setMainCurrency] = useState<string>('USD');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { toasts, addToast, removeToast } = useToast();

  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);

  // Load investment data when investment account is selected
  useEffect(() => {
    if (view === 'investments' && selectedInvestmentAccount) {
      loadInvestmentData(selectedInvestmentAccount);
    }
  }, [view, selectedInvestmentAccount]);

  // Load exchange rates and main currency when accounts view is shown
  useEffect(() => {
    if (view === 'accounts') {
      loadExchangeRates();
      loadMainCurrency();
    }
  }, [view]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [transactionsData, summaryData, accountsData] = await Promise.all([
        api.getTransactions(),
        api.getSummary(),
        api.getAccounts(),
      ]);
      // Ensure transactions is always an array
      setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      setSummary(summaryData);
      setAccounts(Array.isArray(accountsData) ? accountsData : []);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to load data: ${err.message}`
        : 'Failed to load data. Please check if the API server is running.';
      setError(message);
      console.error('Error loading data:', err);
      // Ensure transactions is always an array even on error
      setTransactions([]);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  const loadInvestmentData = async (accountId: string) => {
    try {
      const [transactionsData, holdingsData, summaryData] = await Promise.all([
        api.getInvestmentTransactions(accountId),
        api.getHoldings(accountId),
        api.getInvestmentSummary(accountId),
      ]);
      setInvestmentTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      setHoldings(Array.isArray(holdingsData) ? holdingsData : []);
      setInvestmentSummary(summaryData);
    } catch (err) {
      console.error('Error loading investment data:', err);
      // Ensure arrays are set to empty on error
      setInvestmentTransactions([]);
      setHoldings([]);
      setInvestmentSummary(null);
    }
  };

  const handleAddTransaction = async (
    type: 'income' | 'spending',
    amount: number,
    description: string,
    category: string,
    date: string,
    tags: string[],
    accountId?: string
  ) => {
    try {
      setIsSubmitting(true);
      setError(null);
      const newTransaction = await api.createTransaction({
        type,
        amount,
        description,
        date,
        category: category || undefined,
        tags: tags.length > 0 ? tags : undefined,
        account_id: accountId,
      });
      setTransactions([...transactions, newTransaction]);
      // Reload summary to get updated totals
      const summaryData = await api.getSummary();
      setSummary(summaryData);
      addToast(`Transaction "${description}" added successfully`, 'success');
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to create transaction: ${err.message}`
        : 'Failed to create transaction';
      setError(message);
      addToast(message, 'error');
      console.error('Error creating transaction:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditTransaction = async (
    type: 'income' | 'spending',
    amount: number,
    description: string,
    category: string,
    date: string,
    tags: string[],
    accountId?: string
  ) => {
    if (!editingTransaction) return;

    try {
      setIsSubmitting(true);
      setError(null);
      const updatedTransaction = await api.updateTransaction(editingTransaction.id, {
        type,
        amount,
        description,
        date,
        category: category || undefined,
        tags: tags.length > 0 ? tags : undefined,
        account_id: accountId,
      });
      setTransactions(transactions.map(t => t.id === editingTransaction.id ? updatedTransaction : t));
      setEditingTransaction(null);
      // Reload summary to get updated totals
      const summaryData = await api.getSummary();
      setSummary(summaryData);
      addToast(`Transaction "${description}" updated successfully`, 'success');
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to update transaction: ${err.message}`
        : 'Failed to update transaction';
      setError(message);
      addToast(message, 'error');
      console.error('Error updating transaction:', err);
    } finally {
      setIsSubmitting(false);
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
      addToast('Transaction deleted successfully', 'success');
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to delete transaction: ${err.message}`
        : 'Failed to delete transaction';
      setError(message);
      addToast(message, 'error');
      console.error('Error deleting transaction:', err);
    }
  };

  const handleScrollToForm = () => {
    const formSection = document.querySelector('.form-section');
    if (formSection) {
      formSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Account handlers
  const handleAddAccount = async (name: string, type: string, balance: number, currency: string) => {
    try {
      setError(null);
      const newAccount = await api.createAccount({ name, type, balance, currency });
      setAccounts([...accounts, newAccount]);
      setEditingAccount(null);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to create account: ${err.message}`
        : 'Failed to create account';
      setError(message);
      console.error('Error creating account:', err);
    }
  };

  const handleUpdateAccount = async (name: string, _type: string, balance: number, currency: string) => {
    if (!editingAccount) return;
    try {
      setError(null);
      const updatedAccount = await api.updateAccount(editingAccount.id, { name, balance, currency });
      setAccounts(accounts.map(a => a.id === editingAccount.id ? updatedAccount : a));
      setEditingAccount(null);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to update account: ${err.message}`
        : 'Failed to update account';
      setError(message);
      console.error('Error updating account:', err);
    }
  };

  const handleStartEditAccount = (account: Account) => {
    setEditingAccount(account);
  };

  const handleCancelEditAccount = () => {
    setEditingAccount(null);
  };

  const handleDeleteAccount = async (id: string) => {
    try {
      setError(null);
      await api.deleteAccount(id);
      setAccounts(accounts.filter(a => a.id !== id));
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to delete account: ${err.message}`
        : 'Failed to delete account';
      setError(message);
      console.error('Error deleting account:', err);
    }
  };

  // Exchange rate handlers
  const loadExchangeRates = async () => {
    try {
      const rates = await api.getExchangeRates();
      setExchangeRates(Array.isArray(rates) ? rates : []);
    } catch (err) {
      console.error('Error loading exchange rates:', err);
      setExchangeRates([]);
    }
  };

  const loadMainCurrency = async () => {
    try {
      const settings = await api.getUserSettings();
      setMainCurrency(settings.main_currency || 'USD');
    } catch (err) {
      console.error('Error loading main currency:', err);
      setMainCurrency('USD');
    }
  };

  const handleAddExchangeRate = async (
    baseCurrency: string,
    targetCurrency: string,
    rate: number,
    date: string
  ) => {
    try {
      setError(null);
      const newRate = await api.createExchangeRate({
        base_currency: baseCurrency,
        target_currency: targetCurrency,
        rate,
        date,
      });
      setExchangeRates([...exchangeRates, newRate]);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to create exchange rate: ${err.message}`
        : 'Failed to create exchange rate';
      setError(message);
      console.error('Error creating exchange rate:', err);
    }
  };

  const handleDeleteExchangeRate = async (id: string) => {
    try {
      setError(null);
      await api.deleteExchangeRate(id);
      setExchangeRates(exchangeRates.filter(r => r.id !== id));
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to delete exchange rate: ${err.message}`
        : 'Failed to delete exchange rate';
      setError(message);
      console.error('Error deleting exchange rate:', err);
    }
  };

  // Currency conversion helper
  const convertCurrency = (amount: number, fromCurrency: string, toCurrency: string): number => {
    if (fromCurrency === toCurrency) {
      return amount;
    }

    const today = new Date().toISOString().split('T')[0];

    // Try direct rate: fromCurrency -> toCurrency
    const rate = exchangeRates
      .filter(r => {
        const rateDate = r.date.split('T')[0];
        return r.base_currency === fromCurrency &&
          r.target_currency === toCurrency &&
          rateDate <= today;
      })
      .sort((a, b) => {
        const dateA = a.date.split('T')[0];
        const dateB = b.date.split('T')[0];
        return dateB.localeCompare(dateA);
      })[0];

    if (rate) {
      return amount * rate.rate;
    }

    // Try reverse rate: toCurrency -> fromCurrency, then invert
    const reverseRate = exchangeRates
      .filter(r => {
        const rateDate = r.date.split('T')[0];
        return r.base_currency === toCurrency &&
          r.target_currency === fromCurrency &&
          rateDate <= today;
      })
      .sort((a, b) => {
        const dateA = a.date.split('T')[0];
        const dateB = b.date.split('T')[0];
        return dateB.localeCompare(dateA);
      })[0];

    if (reverseRate) {
      return amount / reverseRate.rate;
    }

    // If no rate found, return original amount
    console.warn(`No exchange rate found for ${fromCurrency} to ${toCurrency}`);
    return amount;
  };

  // Calculate total balance in main currency
  const calculateTotalBalance = (): number => {
    return accounts.reduce((total, account) => {
      const convertedBalance = convertCurrency(account.balance, account.currency, mainCurrency);
      return total + convertedBalance;
    }, 0);
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  };

  // Investment handlers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleCreateInvestmentTransaction = async (data: any) => {
    try {
      setError(null);
      const newTransaction = await api.createInvestmentTransaction(data);
      setInvestmentTransactions([newTransaction, ...investmentTransactions]);

      // Reload investment data
      if (selectedInvestmentAccount) {
        await loadInvestmentData(selectedInvestmentAccount);
      }

      // Reload transactions and summary since investment transactions now create regular transactions
      const [transactionsData, summaryData] = await Promise.all([
        api.getTransactions(),
        api.getSummary(),
      ]);
      setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      setSummary(summaryData);

      // Reload accounts to get updated balances
      const accountsData = await api.getAccounts();
      setAccounts(Array.isArray(accountsData) ? accountsData : []);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to create investment transaction: ${err.message}`
        : 'Failed to create investment transaction';
      setError(message);
      console.error('Error creating investment transaction:', err);
    }
  };

  if (loading) {
    return (
      <>
        <Sidebar activeView={view} onViewChange={setView} />
        <div className="app-container">
          <header className="app-header">
            <h1>Personal Finance Board</h1>
          </header>
          <main className="app-main">
            <div className="loading-state">
              <p>Loading...</p>
            </div>
          </main>
        </div>
      </>
    );
  }

  return (
    <>
      <Sidebar activeView={view} onViewChange={setView} />
      <div className="app-container">
        <header className="app-header">
          <h1>Personal Finance Board</h1>
          <QuickStats summary={summary} accounts={accounts} />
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

        {view === 'transactions' && (
          <>
            <DashboardSection
              onTransactionsChange={setTransactions}
              onSummaryChange={setSummary}
            />
            <div className="content-section">
              <div className="form-section">
                <h2>{editingTransaction ? 'Edit Transaction' : 'Add Transaction'}</h2>
                <TransactionForm
                  onSubmit={editingTransaction ? handleEditTransaction : handleAddTransaction}
                  initialTransaction={editingTransaction}
                  onCancel={editingTransaction ? handleCancelEdit : undefined}
                  transactions={transactions}
                  accounts={accounts}
                  isLoading={isSubmitting}
                />
              </div>
              <div className="list-section">
                <TransactionList
                  transactions={transactions}
                  onDelete={handleDeleteTransaction}
                  onEdit={handleStartEdit}
                  onAddTransaction={handleScrollToForm}
                />
              </div>
            </div>
          </>
        )}

        {view === 'accounts' && (
          <div className="content-section">
            <div className="form-section">
              <h2>Currency Settings</h2>
              <CurrencySettings />
            </div>
            <div className="form-section">
              <h2>Exchange Rates</h2>
              <ExchangeRateForm
                onSubmit={handleAddExchangeRate}
              />
            </div>
            <div className="list-section">
              <h2>Exchange Rates</h2>
              <ExchangeRateList
                rates={exchangeRates}
                onDelete={handleDeleteExchangeRate}
              />
            </div>
            <div className="form-section">
              <h2>{editingAccount ? 'Edit Account' : 'Add Account'}</h2>
              <AccountForm
                onSubmit={editingAccount ? handleUpdateAccount : handleAddAccount}
                initialAccount={editingAccount}
                onCancel={editingAccount ? handleCancelEditAccount : undefined}
              />
            </div>
            <div className="list-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2>Accounts</h2>
                <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
                  Total Balance: {formatCurrency(calculateTotalBalance(), mainCurrency)}
                </div>
              </div>
              <AccountList
                accounts={accounts}
                onEdit={handleStartEditAccount}
                onDelete={handleDeleteAccount}
              />
            </div>
          </div>
        )}

        {view === 'investments' && (
          <div className="content-section">
            {accounts.length === 0 ? (
              <div className="empty-state">
                <p>No investment accounts found. Create an investment account first.</p>
                <button onClick={() => setView('accounts')} className="btn btn-primary">
                  Go to Accounts
                </button>
              </div>
            ) : (
              <>
                <div className="form-section">
                  <h2>Select Investment Account</h2>
                  <select
                    value={selectedInvestmentAccount}
                    onChange={(e) => setSelectedInvestmentAccount(e.target.value)}
                    className="form-select"
                  >
                    <option value="">Select an investment account</option>
                    {accounts.map(account => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedInvestmentAccount && (
                  <>
                    <div className="form-section">
                      <h2>Add Investment Transaction</h2>
                      <InvestmentTransactionForm
                        accounts={accounts}
                        onSubmit={handleCreateInvestmentTransaction}
                      />
                    </div>

                    {investmentSummary && (
                      <InvestmentSummaryCard summary={investmentSummary} />
                    )}

                    <div className="list-section">
                      <h2>Portfolio</h2>
                      <PortfolioView holdings={holdings} />
                    </div>

                    <div className="list-section">
                      <h2>Investment Transactions</h2>
                      <InvestmentTransactionList transactions={investmentTransactions} />
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </main>
      </div>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
}

export default App;
