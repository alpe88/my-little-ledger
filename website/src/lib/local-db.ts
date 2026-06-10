import Dexie, { type Table } from "dexie";
import type { BudgetCategory, ColumnMapping, Tag, Transaction } from "../types/budget";
import type { Source } from "../types/source";
import type { TransactionRule } from "../types/rule";
import type { TransactionSplit } from "../types/split";

export interface LocalUser {
  id: string;
  email: string;
  display_name?: string;
  password_hash: string;
  password_salt: string;
  created_at: string;
  updated_at: string;
}

export interface LocalSession {
  id: string;
  user_id: string;
  created_at: string;
  last_seen_at: string;
}

export interface LocalCategory extends BudgetCategory {
  exclude_from_budget?: boolean;
  created_at?: string;
}

export type LocalSource = Source;

export type LocalSourceMapping = ColumnMapping;

export interface LocalBudgetRow {
  id: string;
  month: string;
  category_id: string;
  allocated_amount: number;
}

export type LocalTransactionSplit = TransactionSplit;

export interface LocalTransactionTag {
  id: string;
  transaction_id: string;
  tag_id: string;
  created_at: string;
}

export interface LocalTransaction extends Transaction {
  notes?: string | null;
  updated_at?: string;
}

class LedgerDatabase extends Dexie {
  users!: Table<LocalUser, string>;
  sessions!: Table<LocalSession, string>;
  transactions!: Table<LocalTransaction, string>;
  categories!: Table<LocalCategory, string>;
  sources!: Table<LocalSource, string>;
  sourceMappings!: Table<LocalSourceMapping, string>;
  budgets!: Table<LocalBudgetRow, string>;
  transactionRules!: Table<TransactionRule, string>;
  transactionSplits!: Table<LocalTransactionSplit, string>;
  tags!: Table<Tag, string>;
  transactionTags!: Table<LocalTransactionTag, string>;

  constructor() {
    super("my-little-ledger-local-db");

    this.version(1).stores({
      users: "id,&email",
      sessions: "id,user_id",
      transactions: "id,date,category_id,source,type,transfer_linked_transaction_id",
      categories: "id,&name,parent_id,exclude_from_budget",
      sources: "id,&name,type,account_type,include_in_net_worth",
      sourceMappings: "id,&source_id",
      budgets: "id,[month+category_id],month,category_id",
      transactionRules: "id,category_id,source_id,priority,created_at",
      transactionSplits: "id,transaction_id,category_id",
      tags: "id,&name",
      transactionTags: "id,[transaction_id+tag_id],transaction_id,tag_id",
    });
  }
}

export const db = new LedgerDatabase();

export function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

const defaultCategories: LocalCategory[] = [
  { id: "housing", name: "Housing", allocated_amount: 0, color: "#1976d2", parent_id: null, exclude_from_budget: false },
  { id: "utilities", name: "Utilities", allocated_amount: 0, color: "#388e3c", parent_id: null, exclude_from_budget: false },
  { id: "food-dining", name: "Food & Dining", allocated_amount: 0, color: "#f57c00", parent_id: null, exclude_from_budget: false },
  { id: "transportation", name: "Transportation", allocated_amount: 0, color: "#7b1fa2", parent_id: null, exclude_from_budget: false },
  { id: "entertainment", name: "Entertainment", allocated_amount: 0, color: "#c2185b", parent_id: null, exclude_from_budget: false },
  { id: "shopping", name: "Shopping", allocated_amount: 0, color: "#0288d1", parent_id: null, exclude_from_budget: false },
  { id: "healthcare", name: "Healthcare", allocated_amount: 0, color: "#00796b", parent_id: null, exclude_from_budget: false },
  { id: "travel", name: "Travel", allocated_amount: 0, color: "#E91E63", parent_id: null, exclude_from_budget: false },
  { id: "savings", name: "Savings", allocated_amount: 0, color: "#558b2f", parent_id: null, exclude_from_budget: false },
  { id: "interest-fees", name: "Interest & Fees", allocated_amount: 0, color: "#F44336", parent_id: null, exclude_from_budget: false },
  { id: "other", name: "Other", allocated_amount: 0, color: "#757575", parent_id: null, exclude_from_budget: false },
  { id: "credit-card-payment", name: "Credit Card Payment", allocated_amount: 0, color: "#4CAF50", parent_id: null, is_transfer: true, exclude_from_budget: true },
  { id: "transfer", name: "Transfer", allocated_amount: 0, color: "#2196F3", parent_id: null, is_transfer: true, exclude_from_budget: true },
];

let seedPromise: Promise<void> | null = null;

export function ensureLocalDbReady() {
  seedPromise ??= seedDefaultData();
  return seedPromise;
}

async function seedDefaultData() {
  const categoryCount = await db.categories.count();
  if (categoryCount > 0) return;

  const created_at = nowIso();
  await db.categories.bulkPut(
    defaultCategories.map((category) => ({
      ...category,
      created_at,
    }))
  );
}

export function byNameAscending<T extends { name: string }>(left: T, right: T) {
  return left.name.localeCompare(right.name);
}

export function byDateDescending<T extends { date: string }>(left: T, right: T) {
  return right.date.localeCompare(left.date);
}
