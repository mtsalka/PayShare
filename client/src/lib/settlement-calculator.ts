import { Member, MemberBalance, UiSettlement, convertDbAmountToUI } from './types';

// Define UI expense type for the calculator
interface UIExpense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitAmong: string[];
  date: string;
  isPaid: boolean;
}

export class SettlementCalculator {
  static calculateMemberBalances(members: Member[], expenses: UIExpense[], paidSettlements: UiSettlement[] = []): MemberBalance[] {
    const balances: Record<string, number> = {};
    
    // Initialize all member balances to 0
    members.forEach(member => {
      balances[member.id] = 0;
    });

    // Calculate balances from expenses
    expenses.forEach(expense => {
      const splitAmount = expense.amount / expense.splitAmong.length;
      
      // Add amount to payer
      balances[expense.paidBy] += expense.amount;
      
      // Subtract split amount from each person involved
      expense.splitAmong.forEach((memberId: string) => {
        balances[memberId] -= splitAmount;
      });
    });

    // Apply paid settlements to balances
    paidSettlements.forEach(settlement => {
      // When someone pays a settlement, their balance goes up (they've settled their debt)
      // and the recipient's balance goes down (they've been paid back)
      balances[settlement.from] += settlement.amount;
      balances[settlement.to] -= settlement.amount;
    });

    return members.map(member => ({
      memberId: member.id,
      balance: Math.round(balances[member.id] * 100) / 100, // Round to 2 decimal places
    }));
  }

  static optimizeSettlements(memberBalances: MemberBalance[], members: Member[]): UiSettlement[] {
    const settlements: UiSettlement[] = [];
    
    // Separate creditors (positive balance) and debtors (negative balance)
    const creditors = memberBalances
      .filter(balance => balance.balance > 0.01)
      .sort((a, b) => b.balance - a.balance);
    
    const debtors = memberBalances
      .filter(balance => balance.balance < -0.01)
      .map(balance => ({ ...balance, balance: Math.abs(balance.balance) }))
      .sort((a, b) => b.balance - a.balance);

    let creditorIndex = 0;
    let debtorIndex = 0;

    while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
      const creditor = creditors[creditorIndex];
      const debtor = debtors[debtorIndex];

      const settlementAmount = Math.min(creditor.balance, debtor.balance);
      
      if (settlementAmount > 0.01) {
        settlements.push({
          id: `${debtor.memberId}-${creditor.memberId}-${Date.now()}`,
          from: debtor.memberId,
          to: creditor.memberId,
          amount: Math.round(settlementAmount * 100) / 100,
          isPaid: false,
        });
      }

      creditor.balance -= settlementAmount;
      debtor.balance -= settlementAmount;

      if (creditor.balance < 0.01) creditorIndex++;
      if (debtor.balance < 0.01) debtorIndex++;
    }

    return settlements;
  }

  static getTotalExpenses(expenses: UIExpense[]): number {
    return expenses.reduce((total, expense) => total + expense.amount, 0);
  }

  static getPendingSettlementsCount(settlements: UiSettlement[]): number {
    return settlements.filter(settlement => !settlement.isPaid).length;
  }

  // Check if all settlements related to expenses are resolved (all members have zero balance)
  static areAllSettlementsResolved(memberBalances: MemberBalance[]): boolean {
    return memberBalances.every(balance => Math.abs(balance.balance) < 0.01);
  }

  // Get expenses that should be marked as paid (when all related settlements are resolved)
  static getExpensesToMarkAsPaid(members: Member[], expenses: UIExpense[], paidSettlements: UiSettlement[]): string[] {
    // Calculate balances for each expense individually to see which ones are settled
    const expensesToMarkPaid: string[] = [];
    
    expenses.forEach(expense => {
      if (expense.isPaid) return; // Already marked as paid
      
      // Calculate balances considering only this expense and relevant paid settlements
      const expenseBalances = this.calculateMemberBalancesForExpense(members, expense, paidSettlements);
      
      // If all balances are near zero, this expense is fully settled
      if (this.areAllSettlementsResolved(expenseBalances)) {
        expensesToMarkPaid.push(expense.id);
      }
    });
    
    return expensesToMarkPaid;
  }

  // Helper method to calculate balances for a specific expense
  private static calculateMemberBalancesForExpense(members: Member[], expense: UIExpense, paidSettlements: UiSettlement[]): MemberBalance[] {
    const balances: Record<string, number> = {};
    
    // Initialize all member balances to 0
    members.forEach(member => {
      balances[member.id] = 0;
    });

    // Calculate balances from this specific expense
    const splitAmount = expense.amount / expense.splitAmong.length;
    
    // Add amount to payer
    balances[expense.paidBy] += expense.amount;
    
    // Subtract split amount from each person involved
    expense.splitAmong.forEach((memberId: string) => {
      balances[memberId] -= splitAmount;
    });

    // Apply relevant paid settlements (only those involving members of this expense)
    const expenseMembers = new Set([expense.paidBy, ...expense.splitAmong]);
    paidSettlements.forEach(settlement => {
      // Only apply settlements between members involved in this expense
      if (expenseMembers.has(settlement.from) && expenseMembers.has(settlement.to)) {
        balances[settlement.from] += settlement.amount;
        balances[settlement.to] -= settlement.amount;
      }
    });

    return members
      .filter(member => expenseMembers.has(member.id))
      .map(member => ({
        memberId: member.id,
        balance: Math.round(balances[member.id] * 100) / 100,
      }));
  }
}
