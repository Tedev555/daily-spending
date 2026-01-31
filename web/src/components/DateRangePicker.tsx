import { useState, useEffect } from 'react';
import { format, subDays, startOfMonth, endOfMonth, subMonths, startOfDay, endOfDay } from 'date-fns';

interface DateRange {
  startDate: string;
  endDate: string;
}

interface DateRangePickerProps {
  onChange: (range: DateRange) => void;
  initialRange?: DateRange;
}

type PresetRange = '7days' | '30days' | 'thisMonth' | 'lastMonth' | 'custom';

export default function DateRangePicker({ onChange, initialRange }: DateRangePickerProps) {
  const today = new Date();
  
  const [selectedPreset, setSelectedPreset] = useState<PresetRange>('30days');
  const [startDate, setStartDate] = useState<string>(
    initialRange?.startDate || format(subDays(today, 30), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState<string>(
    initialRange?.endDate || format(today, 'yyyy-MM-dd')
  );
  const [showCustomInputs, setShowCustomInputs] = useState(false);

  // Apply preset date ranges
  const applyPreset = (preset: PresetRange) => {
    setSelectedPreset(preset);
    
    let newStart: Date;
    let newEnd: Date;
    
    switch (preset) {
      case '7days':
        newStart = subDays(today, 7);
        newEnd = today;
        setShowCustomInputs(false);
        break;
      case '30days':
        newStart = subDays(today, 30);
        newEnd = today;
        setShowCustomInputs(false);
        break;
      case 'thisMonth':
        newStart = startOfMonth(today);
        newEnd = today;
        setShowCustomInputs(false);
        break;
      case 'lastMonth':
        const lastMonth = subMonths(today, 1);
        newStart = startOfMonth(lastMonth);
        newEnd = endOfMonth(lastMonth);
        setShowCustomInputs(false);
        break;
      case 'custom':
        setShowCustomInputs(true);
        return;
      default:
        newStart = subDays(today, 30);
        newEnd = today;
    }
    
    const formattedStart = format(newStart, 'yyyy-MM-dd');
    const formattedEnd = format(newEnd, 'yyyy-MM-dd');
    
    setStartDate(formattedStart);
    setEndDate(formattedEnd);
    onChange({ startDate: formattedStart, endDate: formattedEnd });
  };

  // Handle custom date changes
  const handleCustomDateChange = () => {
    if (startDate && endDate) {
      onChange({ startDate, endDate });
    }
  };

  // Initial load
  useEffect(() => {
    if (initialRange) {
      setStartDate(initialRange.startDate);
      setEndDate(initialRange.endDate);
    } else {
      // Default to last 30 days
      onChange({ startDate, endDate });
    }
  }, []);

  const presets: { value: PresetRange; label: string }[] = [
    { value: '7days', label: 'Last 7 Days' },
    { value: '30days', label: 'Last 30 Days' },
    { value: 'thisMonth', label: 'This Month' },
    { value: 'lastMonth', label: 'Last Month' },
    { value: 'custom', label: 'Custom Range' },
  ];

  return (
    <div className="date-range-picker">
      <div className="date-range-presets">
        {presets.map((preset) => (
          <button
            key={preset.value}
            className={`date-range-preset-btn ${selectedPreset === preset.value ? 'active' : ''}`}
            onClick={() => applyPreset(preset.value)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      
      {showCustomInputs && (
        <div className="date-range-custom">
          <div className="date-range-inputs">
            <div className="date-range-field">
              <label htmlFor="start-date">From:</label>
              <input
                type="date"
                id="start-date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (selectedPreset === 'custom') {
                    setTimeout(handleCustomDateChange, 0);
                  }
                }}
                max={endDate}
              />
            </div>
            <div className="date-range-field">
              <label htmlFor="end-date">To:</label>
              <input
                type="date"
                id="end-date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  if (selectedPreset === 'custom') {
                    setTimeout(handleCustomDateChange, 0);
                  }
                }}
                min={startDate}
                max={format(today, 'yyyy-MM-dd')}
              />
            </div>
          </div>
        </div>
      )}
      
      {!showCustomInputs && (
        <div className="date-range-display">
          <span className="date-range-text">
            {format(new Date(startDate), 'MMM d, yyyy')} - {format(new Date(endDate), 'MMM d, yyyy')}
          </span>
        </div>
      )}
    </div>
  );
}
