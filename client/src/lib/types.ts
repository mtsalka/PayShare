export interface Member {
  id: string;
  name: string;
  initials: string;
  color: string;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  date: string;
  isPaid: boolean;
  category?: string;
}

export interface Settlement {
  id: string;
  from: string;
  to: string;
  amount: number;
  isPaid: boolean;
}

export interface MemberBalance {
  memberId: string;
  balance: number;
}
