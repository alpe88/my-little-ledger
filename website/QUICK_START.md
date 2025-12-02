# Quick Start Guide 🚀

## You're All Set!

Your budgeting app is ready to run. All dependencies are installed and the project builds successfully.

## Run the App

```bash
cd /Users/aleksandarpetrovic/Projects/Work/alpe88/my-little-ledger/website
npm run dev
```

Open your browser to **http://localhost:5173**

## What You Get

### ✅ Fully Functional Features

1. **Dashboard** (`/`) - Overview with feature cards
2. **Budget Allocation** (`/budget`) - Set and manage budget categories
3. **Import Transactions** (`/import`) - Upload CSV files from banks
4. **Transactions** (`/transactions`) - View and categorize expenses
5. **Trends** (`/trends`) - Analyze spending patterns

### ✅ Complete Theme System

- 🌓 **Light/Dark Mode Toggle** - Click the icon in the top navigation
- 🎨 **Material UI v7** - Latest version with custom styling
- 🔤 **Inter Font** - Professional typography
- 💅 **Responsive Design** - Works on mobile, tablet, and desktop

### ✅ Mock Data

The app currently uses sample data to demonstrate functionality:

- Pre-defined budget categories (Housing, Utilities, Groceries, etc.)
- Example transactions showing debits and credits
- Sample monthly trends

## Key Terminology

- **Debit** = Money IN (salary, deposits, income)
- **Credit** = Money OUT (bills, purchases, expenses)
- **Net Flow** = Total Debits - Total Credits

This matches banking terminology where:

- Your account is **debited** when you receive money
- Your account is **credited** when money leaves

## Try It Out

### 1. Set Your Budget

- Go to **Budget** page
- Set amounts for each category
- Add custom categories if needed

### 2. Import Transactions

- Go to **Import** page
- Try the example CSV format shown
- Upload a CSV file (or create one based on the template)

### 3. Categorize Spending

- Go to **Transactions** page
- Use dropdowns to categorize each expense
- See your net flow update automatically

### 4. View Trends

- Go to **Trends** page
- Compare budget vs actual spending
- See which categories are over/under budget
- Track your savings rate

## Next Steps

### Add Data Persistence

Currently, data resets on page refresh. To make it persistent:

1. **LocalStorage** (Simplest)

```typescript
// Save data
localStorage.setItem("transactions", JSON.stringify(transactions));

// Load data
const saved = localStorage.getItem("transactions");
if (saved) setTransactions(JSON.parse(saved));
```

2. **IndexedDB** (Better for large datasets)

- Use a library like `dexie` or `idb`
- Store thousands of transactions efficiently

3. **Backend API** (Production-ready)

- Add a Node.js/Express backend
- Store in PostgreSQL or MongoDB
- Add user authentication

### Customize Colors

Edit `src/theme/themePrimitives.ts`:

```typescript
export const brand = {
  400: "hsl(210, 98%, 48%)", // Change primary color
  // Adjust other shades accordingly
};
```

### Add More Features

Ideas from the README:

- Recurring transaction detection
- Bill reminders
- Export reports (PDF/Excel)
- Budget templates
- Multi-currency support
- Receipt uploads

## Tech Stack

- **React 19** + **TypeScript**
- **TanStack Router** (file-based routing)
- **Material UI v7** (component library)
- **Vite** (fast build tool)

## Keyboard Shortcuts

- `Ctrl/Cmd + K` - Search (if you add it)
- Theme toggle in navigation bar

## Need Help?

Check these files:

- `README.md` - Full documentation
- `src/types/budget.ts` - Data structure definitions
- `src/routes/` - Page components

---

**Happy Budgeting! 💰**

Your personal finance journey starts now. Track wisely, spend consciously, save intentionally.


