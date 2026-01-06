# Daily Spending Tracker

A modern React application built with Vite and TypeScript to track your daily income and spending.

## Features

- ✅ Add income and spending transactions
- ✅ Categorize transactions
- ✅ View transaction history
- ✅ Real-time balance calculation
- ✅ Local storage persistence
- ✅ Beautiful, responsive UI

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to the URL shown in the terminal (usually `http://localhost:5173`)

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
daily-spending/
├── src/
│   ├── components/       # React components
│   │   ├── TransactionForm.tsx
│   │   ├── TransactionList.tsx
│   │   └── SummaryCard.tsx
│   ├── utils/           # Utility functions
│   │   ├── storage.ts
│   │   └── calculations.ts
│   ├── types.ts         # TypeScript type definitions
│   ├── App.tsx          # Main app component
│   ├── main.tsx         # Entry point
│   └── index.css        # Global styles
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Technologies Used

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Local Storage** - Data persistence

## License

MIT

