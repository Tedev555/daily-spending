import { 
  Transaction, 
  TransactionSummary, 
  Account, 
  InvestmentTransaction, 
  InvestmentHolding, 
  InvestmentSummary,
  UserSettings,
  ExchangeRate
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: response.statusText }));
    throw new ApiError(response.status, errorData.error || response.statusText);
  }

  return response.json();
}

export const api = {
  // Get all transactions (optionally filtered by date range)
  async getTransactions(startDate?: string, endDate?: string): Promise<Transaction[]> {
    let endpoint = '/transactions';
    if (startDate && endDate) {
      endpoint += `?start_date=${startDate}&end_date=${endDate}`;
    }
    const result = await fetchApi<Transaction[] | null>(endpoint);
    return result || [];
  },

  // Get category summary for a date range
  async getCategorySummary(startDate: string, endDate: string): Promise<{ categories: { category: string; spending: number; income: number }[] }> {
    return fetchApi<{ categories: { category: string; spending: number; income: number }[] }>(
      `/transactions/summary?start_date=${startDate}&end_date=${endDate}`
    );
  },

  // Get monthly trends
  async getMonthlyTrends(months: number = 6): Promise<{ trends: { month: string; income: number; spending: number }[] }> {
    return fetchApi<{ trends: { month: string; income: number; spending: number }[] }>(
      `/transactions/trends?months=${months}`
    );
  },

  // Get a single transaction
  async getTransaction(id: string): Promise<Transaction> {
    return fetchApi<Transaction>(`/transactions/${id}`);
  },

  // Create a new transaction
  async createTransaction(data: {
    type: 'income' | 'spending';
    amount: number;
    description: string;
    date: string;
    category?: string;
    tags?: string[];
    account_id?: string;
  }): Promise<Transaction> {
    return fetchApi<Transaction>('/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Update a transaction
  async updateTransaction(
    id: string,
    data: {
      type: 'income' | 'spending';
      amount: number;
      description: string;
      date: string;
      category?: string;
      tags?: string[];
      account_id?: string;
    }
  ): Promise<Transaction> {
    return fetchApi<Transaction>(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Delete a transaction
  async deleteTransaction(id: string): Promise<void> {
    await fetchApi<void>(`/transactions/${id}`, {
      method: 'DELETE',
    });
  },

  // Get summary
  async getSummary(): Promise<TransactionSummary> {
    return fetchApi<TransactionSummary>('/summary');
  },

  // Account methods
  async getAccounts(): Promise<Account[]> {
    return fetchApi<Account[]>('/accounts');
  },

  async getAccount(id: string): Promise<Account> {
    return fetchApi<Account>(`/accounts/${id}`);
  },

  async createAccount(data: {
    name: string;
    type: string;
    balance?: number;
    currency?: string;
  }): Promise<Account> {
    return fetchApi<Account>('/accounts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateAccount(id: string, data: {
    name?: string;
    balance?: number;
    currency?: string;
  }): Promise<Account> {
    return fetchApi<Account>(`/accounts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteAccount(id: string): Promise<void> {
    await fetchApi<void>(`/accounts/${id}`, {
      method: 'DELETE',
    });
  },

  // Investment methods
  async createInvestmentTransaction(data: {
    account_id: string;
    transaction_id?: string;
    type: string;
    symbol?: string;
    quantity?: number;
    price_per_share?: number;
    total_amount: number;
    fees?: number;
    date: string;
    notes?: string;
  }): Promise<InvestmentTransaction> {
    return fetchApi<InvestmentTransaction>('/investments/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getInvestmentTransactions(accountId?: string): Promise<InvestmentTransaction[]> {
    const url = accountId 
      ? `/investments/transactions?account_id=${accountId}`
      : '/investments/transactions';
    return fetchApi<InvestmentTransaction[]>(url);
  },

  async getHoldings(accountId?: string): Promise<InvestmentHolding[]> {
    const url = accountId 
      ? `/investments/holdings?account_id=${accountId}`
      : '/investments/holdings';
    return fetchApi<InvestmentHolding[]>(url);
  },

  async updateHolding(id: string, data: {
    current_price?: number;
    name?: string;
  }): Promise<InvestmentHolding> {
    return fetchApi<InvestmentHolding>(`/investments/holdings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getInvestmentSummary(accountId: string): Promise<InvestmentSummary> {
    return fetchApi<InvestmentSummary>(`/investments/summary/${accountId}`);
  },

  async getPortfolio(accountId: string): Promise<{
    holdings: InvestmentHolding[];
    portfolio_value: number;
  }> {
    return fetchApi<{
      holdings: InvestmentHolding[];
      portfolio_value: number;
    }>(`/investments/portfolio/${accountId}`);
  },

  // User settings methods
  async getUserSettings(): Promise<UserSettings> {
    return fetchApi<UserSettings>('/settings');
  },

  async updateUserSettings(data: { main_currency: string }): Promise<UserSettings> {
    return fetchApi<UserSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Exchange rate methods
  async getExchangeRates(): Promise<ExchangeRate[]> {
    return fetchApi<ExchangeRate[]>('/exchange-rates');
  },

  async createExchangeRate(data: {
    base_currency: string;
    target_currency: string;
    rate: number;
    date: string;
  }): Promise<ExchangeRate> {
    return fetchApi<ExchangeRate>('/exchange-rates', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async deleteExchangeRate(id: string): Promise<void> {
    await fetchApi<void>(`/exchange-rates/${id}`, {
      method: 'DELETE',
    });
  },
};

export { ApiError };

