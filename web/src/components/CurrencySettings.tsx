import { useState, useEffect } from 'react';
import { api, ApiError } from '../utils/api';
import { UserSettings } from '../types';

const CURRENCIES = ['USD', 'LAK', 'SAT'];

export default function CurrencySettings() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getUserSettings();
      setSettings(data);
    } catch (err) {
      setError('Failed to load settings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (currency: string) => {
    try {
      setSaving(true);
      setError(null);
      const updated = await api.updateUserSettings({ main_currency: currency });
      setSettings(updated);
    } catch (err) {
      const message = err instanceof ApiError
        ? `Failed to update settings: ${err.message}`
        : 'Failed to update settings';
      setError(message);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="currency-settings">
        <p>Loading currency settings...</p>
      </div>
    );
  }

  return (
    <div className="currency-settings">
      <h3>Main Currency</h3>
      {error && (
        <div className="error-message">
          <p>{error}</p>
        </div>
      )}
      <div className="form-group">
        <label htmlFor="main-currency">Default Currency for Balances</label>
        <select
          id="main-currency"
          value={settings?.main_currency || 'USD'}
          onChange={(e) => handleUpdate(e.target.value)}
          disabled={saving}
          className="form-select"
        >
          {CURRENCIES.map(currency => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
        <p className="help-text">
          All balances will be converted and displayed in this currency by default
        </p>
      </div>
    </div>
  );
}
