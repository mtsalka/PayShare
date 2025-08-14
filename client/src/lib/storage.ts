import { Member, Expense, Settlement } from './types';

const STORAGE_KEYS = {
  MEMBERS: 'splitwise_members',
  EXPENSES: 'splitwise_expenses',
  SETTLEMENTS: 'splitwise_settlements',
} as const;

export class LocalStorage {
  static getMembers(): Member[] {
    const stored = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    return stored ? JSON.parse(stored) : [];
  }

  static saveMembers(members: Member[]): void {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(members));
  }

  static getExpenses(): Expense[] {
    const stored = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    return stored ? JSON.parse(stored) : [];
  }

  static saveExpenses(expenses: Expense[]): void {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }

  static getSettlements(): Settlement[] {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTLEMENTS);
    return stored ? JSON.parse(stored) : [];
  }

  static saveSettlements(settlements: Settlement[]): void {
    localStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(settlements));
  }

  static clearAll(): void {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  }
}
