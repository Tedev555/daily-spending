import { useState, useEffect, useRef } from 'react';
import { TransactionType, Transaction, Account } from '../types';
import AccountSelector from './AccountSelector';

interface TransactionFormProps {
  onSubmit: (type: TransactionType, amount: number, description: string, category: string, date: string, tags: string[], accountId?: string) => void;
  initialTransaction?: Transaction | null;
  onCancel?: () => void;
  transactions: Transaction[];
  accounts?: Account[];
  isLoading?: boolean;
}

const categories = {
  income: ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'],
  spending: ['Food', 'Transport', 'Shopping', 'Wife', 'Bills', 'Alcohol', 'Entertainment', 'Health', 'Housing', 'Utilities', 'Savings', 'Education', 'Travel', 'Personal Care', 'Subscriptions', 'Insurance', 'Taxes', 'Charity', 'Pets', 'Hobbies', 'Other'],
};

const getTodayDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get all unique tags from transactions
const getAllUniqueTags = (transactions: Transaction[]): string[] => {
  const allTags = new Set<string>();
  transactions.forEach(transaction => {
    if (transaction.tags && transaction.tags.length > 0) {
      transaction.tags.forEach(tag => allTags.add(tag));
    }
  });
  return Array.from(allTags).sort();
};

export default function TransactionForm({ onSubmit, initialTransaction, onCancel, transactions, accounts = [], isLoading = false }: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>('spending');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState<string>(getTodayDate());
  const [tags, setTags] = useState<string[]>([]);
  const [accountId, setAccountId] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string; description?: string }>({});
  const [touched, setTouched] = useState<{ amount?: boolean; description?: boolean }>({});
  const tagInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialTransaction) {
      setType(initialTransaction.type);
      setAmount(initialTransaction.amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','));
      setDescription(initialTransaction.description);
      setCategory(initialTransaction.category || '');
      // Convert ISO date to YYYY-MM-DD format
      const dateObj = new Date(initialTransaction.date);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      setDate(`${year}-${month}-${day}`);
      setTags(initialTransaction.tags || []);
      setAccountId(initialTransaction.account_id || '');
      setTagInput('');
      setErrors({});
      setTouched({});
    } else {
      // Reset form when not editing
      setType('spending');
      setAmount('');
      setDescription('');
      setCategory('');
      setDate(getTodayDate());
      setTags([]);
      setAccountId('');
      setTagInput('');
      setErrors({});
      setTouched({});
    }
  }, [initialTransaction]);

  // Update tag suggestions based on input
  useEffect(() => {
    if (tagInput.trim().length > 0) {
      const allTags = getAllUniqueTags(transactions);
      const filtered = allTags.filter(tag =>
        tag.toLowerCase().includes(tagInput.toLowerCase()) &&
        !tags.includes(tag)
      );
      setTagSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setTagSuggestions([]);
      setShowSuggestions(false);
    }
  }, [tagInput, tags, transactions]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        tagInputRef.current &&
        !tagInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Auto-focus amount field when switching transaction type
  useEffect(() => {
    if (!initialTransaction && amountInputRef.current) {
      amountInputRef.current.focus();
    }
  }, [type, initialTransaction]);

  const validateAmount = (value: string): string | undefined => {
    const numAmount = parseFloat(value.replace(/,/g, ''));
    if (!value || value.trim() === '') {
      return 'Amount is required';
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      return 'Amount must be greater than 0';
    }
    return undefined;
  };

  const validateDescription = (value: string): string | undefined => {
    if (!value || value.trim() === '') {
      return 'Description is required';
    }
    if (value.trim().length < 2) {
      return 'Description must be at least 2 characters';
    }
    return undefined;
  };

  const formatAmount = (value: string): string => {
    // Remove all non-digit characters except decimal point
    const numericValue = value.replace(/[^\d.]/g, '');

    // Prevent multiple decimal points
    const parts = numericValue.split('.');
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('');
    }

    // Format with thousand separators
    if (parts[0]) {
      const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return parts.length > 1 ? `${integerPart}.${parts[1]}` : integerPart;
    }

    return numericValue;
  };

  const parseAmount = (value: string): number => {
    return parseFloat(value.replace(/,/g, '')) || 0;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatAmount(e.target.value);
    setAmount(formatted);
    
    if (touched.amount) {
      const error = validateAmount(formatted);
      setErrors(prev => ({ ...prev, amount: error }));
    }
  };

  const handleAmountBlur = () => {
    setTouched(prev => ({ ...prev, amount: true }));
    const error = validateAmount(amount);
    setErrors(prev => ({ ...prev, amount: error }));
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDescription(value);
    
    if (touched.description) {
      const error = validateDescription(value);
      setErrors(prev => ({ ...prev, description: error }));
    }
  };

  const handleDescriptionBlur = () => {
    setTouched(prev => ({ ...prev, description: true }));
    const error = validateDescription(description);
    setErrors(prev => ({ ...prev, description: error }));
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent, tagToAdd?: string) => {
    e.preventDefault();
    const trimmedTag = (tagToAdd || tagInput.trim());
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = (suggestion: string) => {
    setTags([...tags, suggestion]);
    setTagInput('');
    setShowSuggestions(false);
    tagInputRef.current?.focus();
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const amountError = validateAmount(amount);
    const descriptionError = validateDescription(description);
    
    setTouched({ amount: true, description: true });
    setErrors({
      amount: amountError,
      description: descriptionError,
    });
    
    if (amountError || descriptionError) {
      return;
    }
    
    const numAmount = parseAmount(amount);
    if (numAmount > 0) {
      // Add any remaining tag input before submitting
      const finalTags = [...tags];
      const trimmedTag = tagInput.trim();
      if (trimmedTag && !finalTags.includes(trimmedTag)) {
        finalTags.push(trimmedTag);
      }
      onSubmit(type, numAmount, description.trim(), category || 'Other', date, finalTags, accountId || undefined);
      // Form reset is handled by useEffect when initialTransaction changes
    }
  };

  const isFormValid = !errors.amount && !errors.description && amount && description.trim();

  return (
    <form onSubmit={handleSubmit} className="transaction-form">
      <div className="form-group">
        <label>Type</label>
        <div className="type-buttons">
          <button
            type="button"
            className={`type-btn ${type === 'income' ? 'active' : ''}`}
            onClick={() => setType('income')}
            disabled={isLoading}
          >
            Income
          </button>
          <button
            type="button"
            className={`type-btn ${type === 'spending' ? 'active' : ''}`}
            onClick={() => setType('spending')}
            disabled={isLoading}
          >
            Spending
          </button>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="date">Date</label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>

      <div className={`form-group ${errors.amount && touched.amount ? 'has-error' : ''}`}>
        <label htmlFor="amount">Amount *</label>
        <div className="amount-input-wrapper">
          <span className="currency-prefix">$</span>
          <input
            ref={amountInputRef}
            id="amount"
            type="text"
            value={amount}
            onChange={handleAmountChange}
            onBlur={handleAmountBlur}
            placeholder="0.00"
            required
            disabled={isLoading}
            className={errors.amount && touched.amount ? 'error' : ''}
          />
        </div>
        {errors.amount && touched.amount && (
          <span className="error-message">{errors.amount}</span>
        )}
      </div>

      <div className={`form-group ${errors.description && touched.description ? 'has-error' : ''}`}>
        <label htmlFor="description">Description *</label>
        <input
          id="description"
          type="text"
          value={description}
          onChange={handleDescriptionChange}
          onBlur={handleDescriptionBlur}
          placeholder="Enter description"
          required
          disabled={isLoading}
          className={errors.description && touched.description ? 'error' : ''}
        />
        {errors.description && touched.description && (
          <span className="error-message">{errors.description}</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="category">Category</label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          disabled={isLoading}
        >
          <option value="">Select category</option>
          {categories[type].map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {accounts.length > 0 && (
        <div className="form-group">
          <label htmlFor="account">Account</label>
          <AccountSelector
            accounts={accounts}
            value={accountId}
            onChange={setAccountId}
          />
        </div>
      )}

      <div className="form-group">
        <label htmlFor="tag">Tags</label>
        <div className="tag-input-wrapper">
          <div className="tag-input-container">
            <input
              ref={tagInputRef}
              id="tag"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onFocus={() => {
                if (tagSuggestions.length > 0) {
                  setShowSuggestions(true);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (showSuggestions && tagSuggestions.length > 0) {
                    // If suggestions are shown, select the first one
                    handleSelectSuggestion(tagSuggestions[0]);
                  } else {
                    handleAddTag(e);
                  }
                } else if (e.key === 'Escape') {
                  setShowSuggestions(false);
                }
              }}
              placeholder="Enter tag and press Enter (optional)"
              disabled={isLoading}
            />
            <button
              type="button"
              className="add-tag-btn"
              onClick={handleAddTag}
              disabled={!tagInput.trim() || isLoading}
            >
              Add
            </button>
          </div>
          {showSuggestions && tagSuggestions.length > 0 && (
            <div ref={suggestionsRef} className="tag-suggestions">
              {tagSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="tag-suggestion-item"
                  onClick={() => handleSelectSuggestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
        {tags.length > 0 && (
          <div className="tags-list">
            {tags.map((tag) => (
              <span key={tag} className="tag-item">
                {tag}
                <button
                  type="button"
                  className="tag-remove"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  disabled={isLoading}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="form-actions">
        <button 
          type="submit" 
          className="submit-btn"
          disabled={!isFormValid || isLoading}
        >
          {isLoading ? (
            <span className="loading-spinner"></span>
          ) : (
            initialTransaction ? 'Update' : `Add ${type === 'income' ? 'Income' : 'Spending'}`
          )}
        </button>
        {initialTransaction && onCancel && (
          <button 
            type="button" 
            className="cancel-btn" 
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
