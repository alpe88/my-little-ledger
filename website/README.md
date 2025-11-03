# My Little Ledger 💰

A personal budgeting application built with React, TypeScript, TanStack Router, and Material UI.

## Features

### 🏷️ Budget Allocation

- Set monthly spending limits for different categories (utilities, housing, entertainment, etc.)
- Create custom categories with allocated amounts
- Track total monthly budget
- Visual category management with color coding

### 📥 Transaction Import

- Import CSV files from banks and credit cards
- Automatic parsing of transaction data
- Support for multiple account sources
- Preview imported transactions before saving

### 📊 Transaction Categorization

- View all transactions in a clean table format
- Categorize expenses with dropdown selectors
- Track debits (money in/income) vs credits (money out/expenses)
- Calculate net cash flow automatically
- Filter and sort transactions

### 📈 Spending Trends

- View monthly income vs expenses
- Compare current month to previous months
- Track budget vs actual spending by category
- See savings rate and monthly history
- Visual progress bars for each budget category
- Identify over-budget categories

## Tech Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **TanStack Router** - File-based routing
- **Material UI v7** - Component library with custom theme
- **Vite** - Build tool and dev server

## Theme

The app uses a comprehensive Material UI theme with:

- 🌓 Light/Dark mode support with system preference detection
- 🎨 HSL-based color palettes (brand, gray, green, orange, red)
- ✨ Custom component styling for consistent UX
- 🔤 Inter font for modern typography
- 💅 CSS variables for runtime theming

## Project Structure

```
src/
├── components/
│   └── Navigation.tsx        # Main navigation bar
├── routes/
│   ├── __root.tsx           # Root layout
│   ├── index.tsx            # Dashboard (home)
│   ├── budget.tsx           # Budget allocation page
│   ├── import.tsx           # CSV import page
│   ├── transactions.tsx     # Transaction list & categorization
│   └── trends.tsx           # Spending trends & analytics
├── theme/
│   ├── ThemeProvider.tsx    # MUI theme configuration
│   ├── ColorModeSelect.tsx  # Light/Dark mode toggle
│   ├── customizations.tsx   # Component style overrides
│   └── themePrimitives.ts   # Colors, typography, shadows
└── types/
    └── budget.ts            # TypeScript interfaces
```

## Getting Started

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## CSV Import Format

The app can parse CSV files with the following columns:

- **Date** (required) - Transaction date
- **Description** (required) - Merchant or transaction description
- **Amount** (required) - Transaction amount (positive for expenses, negative for income)

Example CSV:

```csv
Date,Description,Amount
2024-01-15,Grocery Store,45.23
2024-01-16,Salary Deposit,-2500.00
2024-01-17,Electric Bill,89.50
```

## Data Storage

Currently, the app uses **mock data and local state** for demonstration purposes. In a production version, you would want to add:

- LocalStorage persistence
- IndexedDB for larger datasets
- Backend API integration
- Database storage (PostgreSQL, MongoDB, etc.)

## Terminology

- **Debit** = Money IN (income, deposits)
- **Credit** = Money OUT (expenses, payments)
- **Net Flow** = Total debits - Total credits
- **Allocation** = Planned budget amount per category
- **Spent** = Actual amount spent in a category

## Future Enhancements

Potential features to add:

- [ ] Recurring transaction detection
- [ ] Budget templates (monthly, quarterly, yearly)
- [ ] Export reports to PDF/Excel
- [ ] Bill reminders and notifications
- [ ] Multi-currency support
- [ ] Split transactions across categories
- [ ] Receipt photo uploads
- [ ] Goal tracking (savings goals)
- [ ] Investment tracking
- [ ] Comparison with household averages

## Development Notes

### Type Safety

All major data structures are typed in `src/types/budget.ts`:

- `BudgetCategory` - Category definition
- `Transaction` - Individual transaction
- `Budget` - Monthly budget allocation
- `CashFlowSummary` - Income/expense summary
- `CategorySpending` - Budget vs actual comparison

### Theme Customization

To customize colors, edit `src/theme/themePrimitives.ts`:

```typescript
export const brand = {
  50: "hsl(210, 100%, 95%)", // Lightest
  // ...
  900: "hsl(210, 100%, 21%)", // Darkest
};
```

### Adding New Routes

1. Create a new file in `src/routes/` (e.g., `reports.tsx`)
2. Export a route using `createFileRoute()`
3. Run `npm run dev` - TanStack Router will auto-generate route types

## License

MIT - Feel free to use this for your personal budgeting needs!

## Contributing

This is a personal project, but suggestions and improvements are welcome via issues or pull requests.

---

**Happy Budgeting! 💵**
