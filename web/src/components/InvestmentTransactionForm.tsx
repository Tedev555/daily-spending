import { useState, useEffect } from 'react';
import { Account, InvestmentTransactionType } from '../types';
import AccountSelector from './AccountSelector';

interface InvestmentTransactionFormProps {
  accounts: Account[];
  onSubmit: (data: {
    account_id: string;
    type: string;
    symbol?: string;
    quantity?: number;
    price_per_share?: number;
    total_amount: number;
    fees?: number;
    date: string;
    notes?: string;
  }) => void;
  onCancel?: () => void;
}

const investmentTypes: InvestmentTransactionType[] = ['buy', 'sell', 'dividend', 'interest', 'fee', 'transfer_in', 'transfer_out'];

const getTodayDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function InvestmentTransactionForm({ accounts, onSubmit, onCancel }: InvestmentTransactionFormProps) {
  const [accountId, setAccountId] = useState('');
  const [type, setType] = useState<InvestmentTransactionType>('buy');
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [pricePerShare, setPricePerShare] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [fees, setFees] = useState('');
  const [date, setDate] = useState<string>(getTodayDate());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    // Auto-calculate total amount for buy/sell
    if ((type === 'buy' || type === 'sell') && quantity && pricePerShare) {
      const qty = parseFloat(quantity);
      const price = parseFloat(pricePerShare);
      if (!isNaN(qty) && !isNaN(price)) {
        setTotalAmount((qty * price).toFixed(2));
      }
    }
  }, [type, quantity, pricePerShare]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const data: any = {
      account_id: accountId,
      type,
      total_amount: parseFloat(totalAmount) || 0,
      date,
    };

    if (symbol) data.symbol = symbol;
    if (quantity) data.quantity = parseFloat(quantity);
    if (pricePerShare) data.price_per_share = parseFloat(pricePerShare);
    if (fees) data.fees = parseFloat(fees) || 0;
    if (notes) data.notes = notes;

    onSubmit(data);
  };

  const showSymbolField = type === 'buy' || type === 'sell';
  const showQuantityField = type === 'buy' || type === 'sell';
  const showPriceField = type === 'buy' || type === 'sell';

  const getTransactionInfo = () => {
    if (type === 'buy') {
      return 'A spending transaction will be automatically created for this purchase.';
    } else if (type === 'sell') {
      return 'An income transaction will be automatically created for this sale.';
    } else if (type === 'dividend' || type === 'interest') {
      return 'An income transaction will be automatically created for this payment.';
    } else if (type === 'fee') {
      return 'A spending transaction will be automatically created for this fee.';
    }
    return null;
  };

  const transactionInfo = getTransactionInfo();

  return (
    <form onSubmit={handleSubmit} className="transaction-form">
      {transactionInfo && (
        <div className="info-message" style={{
          padding: '10px',
          marginBottom: '15px',
          backgroundColor: '#e3f2fd',
          border: '1px solid #90caf9',
          borderRadius: '4px',
          fontSize: '0.9em',
          color: '#1565c0'
        }}>
          ℹ️ {transactionInfo}
        </div>
      )}
      <div className="form-group">
        <label htmlFor="account">Account</label>
        <AccountSelector
          accounts={accounts}
          value={accountId}
          onChange={setAccountId}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="type">Transaction Type</label>
        <select
          id="type"
          value={type}
          onChange={(e) => setType(e.target.value as InvestmentTransactionType)}
          required
        >
          {investmentTypes.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1).replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {showSymbolField && (
        <div className="form-group">
          <label htmlFor="symbol">Symbol</label>
          <input
            id="symbol"
            type="text"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder="e.g., AAPL"
          />
        </div>
      )}

      {showQuantityField && (
        <div className="form-group">
          <label htmlFor="quantity">Quantity</label>
          <input
            id="quantity"
            type="number"
            step="0.0001"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="0.0000"
          />
        </div>
      )}

      {showPriceField && (
        <div className="form-group">
          <label htmlFor="pricePerShare">Price per Share</label>
          <input
            id="pricePerShare"
            type="number"
            step="0.01"
            value={pricePerShare}
            onChange={(e) => setPricePerShare(e.target.value)}
            placeholder="0.00"
          />
        </div>
      )}

      <div className="form-group">
        <label htmlFor="totalAmount">Total Amount</label>
        <input
          id="totalAmount"
          type="number"
          step="0.01"
          value={totalAmount}
          onChange={(e) => setTotalAmount(e.target.value)}
          placeholder="0.00"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="fees">Fees</label>
        <input
          id="fees"
          type="number"
          step="0.01"
          value={fees}
          onChange={(e) => setFees(e.target.value)}
          placeholder="0.00"
        />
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
        <label htmlFor="notes">Notes</label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional notes"
          rows={3}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          Create Transaction
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
