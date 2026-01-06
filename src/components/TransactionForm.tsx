import { useState, useEffect } from 'react';
import { TransactionType, Transaction } from '../types';

interface TransactionFormProps {
  onSubmit: (type: TransactionType, amount: number, description: string, category: string, date: string, tags: string[]) => void;
  initialTransaction?: Transaction | null;
  onCancel?: () => void;
}

const categories = {
  income: ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'],
  spending: ['Food', 'Transport', 'Shopping', 'Wife', 'Bills', 'Alcohol', 'Entertainment', 'Health', 'Housing', 'Utilities', 'Education', 'Travel', 'Personal Care', 'Subscriptions', 'Insurance', 'Taxes', 'Charity', 'Pets', 'Hobbies', 'Other'],
};

const getTodayDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function TransactionForm({ onSubmit, initialTransaction, onCancel }: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>('spending');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState<string>(getTodayDate());
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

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
      setTagInput('');
    } else {
      // Reset form when not editing
      setType('spending');
      setAmount('');
      setDescription('');
      setCategory('');
      setDate(getTodayDate());
      setTags([]);
      setTagInput('');
    }
  }, [initialTransaction]);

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
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent) => {
    e.preventDefault();
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseAmount(amount);
    if (numAmount > 0 && description.trim()) {
      // Add any remaining tag input before submitting
      const finalTags = [...tags];
      const trimmedTag = tagInput.trim();
      if (trimmedTag && !finalTags.includes(trimmedTag)) {
        finalTags.push(trimmedTag);
      }
      onSubmit(type, numAmount, description.trim(), category || 'Other', date, finalTags);
      // Form reset is handled by useEffect when initialTransaction changes
    }
  };

  return (
    <form onSubmit={handleSubmit} className="transaction-form">
      <div className="form-group">
        <label>Type</label>
        <div className="type-buttons">
          <button
            type="button"
            className={`type-btn ${type === 'income' ? 'active' : ''}`}
            onClick={() => setType('income')}
          >
            Income
          </button>
          <button
            type="button"
            className={`type-btn ${type === 'spending' ? 'active' : ''}`}
            onClick={() => setType('spending')}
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
        />
      </div>

      <div className="form-group">
        <label htmlFor="amount">Amount</label>
        <input
          id="amount"
          type="text"
          value={amount}
          onChange={handleAmountChange}
          placeholder="0.00"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="description">Description</label>
        <input
          id="description"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter description"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="category">Category</label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Select category</option>
          {categories[type].map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="tag">Tags</label>
        <div className="tag-input-container">
          <input
            id="tag"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleAddTag(e);
              }
            }}
            placeholder="Enter tag and press Enter (optional)"
          />
          <button
            type="button"
            className="add-tag-btn"
            onClick={handleAddTag}
            disabled={!tagInput.trim()}
          >
            Add
          </button>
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
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="submit-btn">
          {initialTransaction ? 'Update' : `Add ${type === 'income' ? 'Income' : 'Spending'}`}
        </button>
        {initialTransaction && onCancel && (
          <button type="button" className="cancel-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

