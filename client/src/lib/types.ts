import { Member as DbMember, Expense as DbExpense, Settlement as DbSettlement } from "@shared/schema";

// Re-export database types for consistency
export type Member = DbMember;
export type Expense = DbExpense;
export type Settlement = DbSettlement;

// Helper types for the UI
export interface MemberBalance {
  memberId: string;
  balance: number;
}

// Frontend-specific expense type with string date for compatibility with form handling
export interface UIExpense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  isPaid: boolean;
  date: string;
}

// Frontend-specific settlement type for compatibility with existing UI code
export interface UiSettlement {
  id: string;
  from: string;
  to: string;
  amount: number;
  isPaid: boolean;
}

// Conversion utilities
export const convertDbAmountToUI = (amountCents: number): number => {
  return amountCents / 100;
};

export const convertUIAmountToDb = (amount: number): number => {
  return Math.round(amount * 100);
};

export const convertDbSettlementToUI = (settlement: DbSettlement): UiSettlement => {
  return {
    id: settlement.id,
    from: settlement.fromMember,
    to: settlement.toMember,
    amount: convertDbAmountToUI(settlement.amount),
    isPaid: settlement.isPaid,
  };
};

export const convertDbExpenseToUI = (expense: DbExpense): UIExpense => {
  return {
    id: expense.id,
    description: expense.description,
    amount: convertDbAmountToUI(expense.amount),
    paidBy: expense.paidBy,
    splitAmong: expense.splitAmong,
    isPaid: expense.isPaid,
    date: typeof expense.date === 'string' ? expense.date : expense.date.toISOString(),
  };
};

export const convertUIExpenseToDb = (expense: Omit<Expense & { amount: number }, 'id' | 'date'>): { 
  description: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  isPaid: boolean;
} => {
  return {
    description: expense.description,
    amount: convertUIAmountToDb(expense.amount),
    paidBy: expense.paidBy,
    splitAmong: expense.splitAmong,
    isPaid: expense.isPaid,
  };
};
