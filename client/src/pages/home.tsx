import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { MemberForm } from '@/components/member-form';
import { ExpenseForm } from '@/components/expense-form';
import { SettlementCalculator } from '@/lib/settlement-calculator';
import { Member, UIExpense, UiSettlement, MemberBalance, ApiExpense, convertApiExpenseToUI, convertUIAmountToDb, convertDbSettlementToUI, convertDbAmountToUI } from '@/lib/types';
import { Receipt, Users, ChartPie, Handshake, Plus, Edit2, Trash2, CheckCircle, Clock, DollarSign, BarChart3, TrendingUp, ArrowRight, Lightbulb, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';

type Tab = 'overview' | 'members' | 'expenses' | 'settlements';

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | undefined>();
  const [editingExpense, setEditingExpense] = useState<UIExpense | undefined>();
  const [deletingMember, setDeletingMember] = useState<Member | undefined>();
  const [deletingExpense, setDeletingExpense] = useState<UIExpense | undefined>();
  
  const [expenseFilter, setExpenseFilter] = useState({ member: 'all', status: 'all' });

  const { toast } = useToast();

  // Fetch members from API
  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['/api/members'],
    select: (data: Member[]) => data,
  });

  // Fetch expenses from API
  const { data: apiExpenses = [], isLoading: expensesLoading } = useQuery<ApiExpense[]>({
    queryKey: ['/api/expenses'],
  });

  // Fetch settlements from API
  const { data: dbSettlements = [], isLoading: settlementsLoading } = useQuery<any[]>({
    queryKey: ['/api/settlements'],
  });

  // Convert API expenses to UI format with memoization to prevent infinite re-renders
  const expenses: UIExpense[] = useMemo(() => 
    apiExpenses.map(convertApiExpenseToUI), 
    [apiExpenses]
  );

  // Convert database settlements to UI format
  const settlements = useMemo(() => 
    dbSettlements.map(convertDbSettlementToUI), 
    [dbSettlements]
  );

  // Calculate member balances from expenses and paid settlements
  const memberBalances = useMemo(() => {
    if (members.length > 0 && expenses.length >= 0) {
      const paidSettlements = settlements.filter(s => s.isPaid);
      return SettlementCalculator.calculateMemberBalances(members, expenses, paidSettlements);
    }
    return [];
  }, [members, expenses, settlements]);

  // Generate suggested settlements from current balances (not stored ones)
  const suggestedSettlements = useMemo(() => {
    if (memberBalances.length > 0) {
      return SettlementCalculator.optimizeSettlements(memberBalances, members);
    }
    return [];
  }, [memberBalances, members]);

  // Member mutations
  const addMemberMutation = useMutation({
    mutationFn: (memberData: { name: string; initials: string; color: string }) =>
      apiRequest('POST', '/api/members', memberData),
    onSuccess: (newMember, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/members'] });
      toast({
        title: "Member added",
        description: `${variables.name} has been added to the group.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add member. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ id, memberData }: { id: string; memberData: { name: string; initials: string; color: string } }) =>
      apiRequest('PUT', `/api/members/${id}`, memberData),
    onSuccess: (updatedMember, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/members'] });
      setEditingMember(undefined);
      toast({
        title: "Member updated",
        description: `${variables.memberData.name} has been updated.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update member. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMemberMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest('DELETE', `/api/members/${id}`),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/members'] });
      setDeletingMember(undefined);
      const deletedMemberName = members.find(m => m.id === deletedId)?.name || 'Member';
      toast({
        title: "Member deleted",
        description: `${deletedMemberName} has been removed from the group.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete member. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddMember = (memberData: { name: string; initials: string; color: string }) => {
    addMemberMutation.mutate(memberData);
    setShowMemberForm(false);
  };

  const handleEditMember = (memberData: { name: string; initials: string; color: string }) => {
    if (!editingMember) return;
    updateMemberMutation.mutate({ id: editingMember.id, memberData });
  };

  const handleDeleteMember = () => {
    if (!deletingMember) return;
    
    // Check if member has expenses
    const memberExpenses = expenses.filter(expense => 
      expense.paidBy === deletingMember.id || expense.splitAmong.includes(deletingMember.id)
    );
    
    if (memberExpenses.length > 0) {
      toast({
        title: "Cannot delete member",
        description: "This member has associated expenses. Please remove or reassign their expenses first.",
        variant: "destructive",
      });
      setDeletingMember(undefined);
      return;
    }
    
    deleteMemberMutation.mutate(deletingMember.id);
  };

  // Expense mutations
  const addExpenseMutation = useMutation({
    mutationFn: (expenseData: { description: string; amount: number; paidBy: string; splitAmong: string[]; isPaid: boolean }) =>
      apiRequest('POST', '/api/expenses', {
        ...expenseData,
        amount: convertUIAmountToDb(expenseData.amount),
      }),
    onSuccess: (newExpense, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      toast({
        title: "Expense added",
        description: `${variables.description} has been added.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateExpenseMutation = useMutation({
    mutationFn: ({ id, expenseData }: { id: string; expenseData: { description: string; amount: number; paidBy: string; splitAmong: string[]; isPaid: boolean } }) =>
      apiRequest('PUT', `/api/expenses/${id}`, {
        ...expenseData,
        amount: convertUIAmountToDb(expenseData.amount),
      }),
    onSuccess: (updatedExpense, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      setEditingExpense(undefined);
      toast({
        title: "Expense updated",
        description: `${variables.expenseData.description} has been updated.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update expense. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest('DELETE', `/api/expenses/${id}`),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      setDeletingExpense(undefined);
      const deletedExpenseName = expenses.find(e => e.id === deletedId)?.description || 'Expense';
      toast({
        title: "Expense deleted",
        description: `${deletedExpenseName} has been deleted.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete expense. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddExpense = (expenseData: { description: string; amount: number; paidBy: string; splitAmong: string[]; isPaid: boolean }) => {
    addExpenseMutation.mutate(expenseData);
    setShowExpenseForm(false);
  };

  const handleEditExpense = (expenseData: { description: string; amount: number; paidBy: string; splitAmong: string[]; isPaid: boolean }) => {
    if (!editingExpense) return;
    updateExpenseMutation.mutate({ id: editingExpense.id, expenseData });
  };

  const handleDeleteExpense = () => {
    if (!deletingExpense) return;
    deleteExpenseMutation.mutate(deletingExpense.id);
  };

  const handleToggleExpensePaid = (expenseId: string) => {
    const expense = expenses.find(e => e.id === expenseId);
    if (!expense) return;
    
    updateExpenseMutation.mutate({ 
      id: expenseId, 
      expenseData: { 
        ...expense, 
        isPaid: !expense.isPaid 
      }
    });
  };

  // Settlement mutations (keeping for any legacy usage)
  const createSettlementMutation = useMutation({
    mutationFn: (settlementData: { fromMember: string; toMember: string; amount: number }) =>
      apiRequest('POST', '/api/settlements', {
        ...settlementData,
        amount: convertUIAmountToDb(settlementData.amount),
        isPaid: false,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settlements'] });
      toast({
        title: "Settlement created",
        description: "Settlement has been saved for tracking.",
      });
    },
  });

  const markSettlementPaidMutation = useMutation({
    mutationFn: async (id: string) => {
      // Mark settlement as paid
      await apiRequest('PUT', `/api/settlements/${id}`, { isPaid: true });
      
      // Get updated settlements to check for auto-paid expenses
      await queryClient.invalidateQueries({ queryKey: ['/api/settlements'] });
      const updatedSettlements = await queryClient.fetchQuery({ queryKey: ['/api/settlements'] });
      const updatedPaidSettlements = updatedSettlements.map(convertDbSettlementToUI).filter((s: UiSettlement) => s.isPaid);
      
      // Check which expenses should be marked as paid
      const expensesToMarkPaid = SettlementCalculator.getExpensesToMarkAsPaid(members, expenses, updatedPaidSettlements);
      
      // Mark expenses as paid if their settlements are resolved
      if (expensesToMarkPaid.length > 0) {
        const markExpensesPromises = expensesToMarkPaid.map(expenseId => 
          apiRequest('PUT', `/api/expenses/${expenseId}`, { isPaid: true })
        );
        
        await Promise.all(markExpensesPromises);
      }
      
      return { expensesToMarkPaid };
    },
    onSuccess: ({ expensesToMarkPaid }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/settlements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      
      toast({
        title: "Settlement marked as paid",
        description: `Settlement completed${expensesToMarkPaid.length > 0 ? ` and ${expensesToMarkPaid.length} expense(s) automatically marked as paid` : ''}.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to mark settlement as paid. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleMarkSettlementPaid = (settlementId: string) => {
    markSettlementPaidMutation.mutate(settlementId);
  };

  const handleMarkSuggestedSettlementPaid = async (suggestion: UiSettlement) => {
    try {
      // Create settlement as already paid
      await apiRequest('POST', '/api/settlements', {
        fromMember: suggestion.from,
        toMember: suggestion.to,
        amount: convertUIAmountToDb(suggestion.amount),
        isPaid: true,
      });

      // Refresh settlements data
      await queryClient.invalidateQueries({ queryKey: ['/api/settlements'] });
      
      // Get updated data to check for auto-paid expenses
      const updatedSettlements = await queryClient.fetchQuery({ queryKey: ['/api/settlements'] });
      const updatedPaidSettlements = updatedSettlements.map(convertDbSettlementToUI).filter((s: UiSettlement) => s.isPaid);
      
      // Check which expenses should be marked as paid
      const expensesToMarkPaid = SettlementCalculator.getExpensesToMarkAsPaid(members, expenses, updatedPaidSettlements);
      
      // Mark expenses as paid if their settlements are resolved
      if (expensesToMarkPaid.length > 0) {
        const markExpensesPromises = expensesToMarkPaid.map(expenseId => 
          apiRequest('PUT', `/api/expenses/${expenseId}`, { isPaid: true })
        );
        
        await Promise.all(markExpensesPromises);
        
        toast({
          title: "Settlement marked as paid",
          description: `Settlement completed${expensesToMarkPaid.length > 0 ? ` and ${expensesToMarkPaid.length} expense(s) automatically marked as paid` : ''}.`,
        });
      } else {
        toast({
          title: "Settlement marked as paid",
          description: "The settlement has been recorded as completed.",
        });
      }
      
      // Refresh all data
      queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      queryClient.invalidateQueries({ queryKey: ['/api/settlements'] });
      
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark settlement as paid. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getMemberName = (memberId: string) => {
    return members.find(m => m.id === memberId)?.name || 'Unknown';
  };

  const getMember = (memberId: string) => {
    return members.find(m => m.id === memberId);
  };

  const filteredExpenses = expenses.filter(expense => {
    if (expenseFilter.member !== 'all' && expense.paidBy !== expenseFilter.member) {
      return false;
    }
    
    if (expenseFilter.status === 'paid' && !expense.isPaid) {
      return false;
    }
    
    if (expenseFilter.status === 'pending' && expense.isPaid) {
      return false;
    }
    
    return true;
  });

  const totalExpenses = SettlementCalculator.getTotalExpenses(expenses);
  const pendingSettlementsCount = SettlementCalculator.getPendingSettlementsCount(settlements);
  const userBalance = memberBalances[0]?.balance || 0;

  const recentExpenses = expenses
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours === 1) return '1 hour ago';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    if (diffInHours < 48) return 'Yesterday';
    return `${Math.floor(diffInHours / 24)} days ago`;
  };

  const TabButton = ({ tab, icon: Icon, label }: { tab: Tab; icon: any; label: string }) => (
    <button
      className={`nav-tab flex items-center space-x-2 border-b-2 font-medium text-sm px-1 py-4 transition-colors ${
        activeTab === tab
          ? 'border-[#1976D2] text-[#1976D2]'
          : 'text-gray-500 hover:text-gray-700 border-transparent hover:border-gray-300'
      }`}
      onClick={() => setActiveTab(tab)}
      data-testid={`tab-${tab}`}
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-[#1976D2] rounded-lg flex items-center justify-center">
                <Receipt className="text-white w-5 h-5" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">SplitWise</h1>
            </div>
            <div className="text-sm text-gray-600 flex items-center">
              <Users className="w-4 h-4 mr-2" />
              <span data-testid="member-count">{members.length} members</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <TabButton tab="overview" icon={ChartPie} label="Overview" />
              <TabButton tab="members" icon={Users} label="Members" />
              <TabButton tab="expenses" icon={Receipt} label="Expenses" />
              <TabButton tab="settlements" icon={Handshake} label="Settlements" />
            </nav>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <DollarSign className="text-[#1976D2] w-6 h-6" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Expenses</p>
                      <p className="text-2xl font-bold text-gray-900" data-testid="total-expenses">
                        {formatCurrency(totalExpenses)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Clock className="text-[#F57C00] w-6 h-6" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Pending Settlements</p>
                      <p className="text-2xl font-bold text-gray-900" data-testid="pending-settlements">
                        {pendingSettlementsCount}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <BarChart3 className="text-[#388E3C] w-6 h-6" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Your Balance</p>
                      <p className={`text-2xl font-bold ${userBalance >= 0 ? 'text-green-600' : 'text-red-600'}`} data-testid="user-balance">
                        {userBalance >= 0 ? '+' : ''}{formatCurrency(userBalance)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
                  <Button 
                    variant="link" 
                    className="h-auto p-0 text-[#1976D2]"
                    onClick={() => setActiveTab('expenses')}
                    data-testid="view-all-expenses"
                  >
                    View All
                  </Button>
                </div>
                
                {recentExpenses.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No expenses yet. Add your first expense to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentExpenses.map((expense) => {
                      const payer = getMember(expense.paidBy);
                      return (
                        <div key={expense.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <Receipt className="text-[#1976D2] w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{expense.description}</p>
                              <p className="text-sm text-gray-600">
                                Paid by {payer?.name || 'Unknown'} • Split among {expense.splitAmong.length} people
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">{formatCurrency(expense.amount)}</p>
                            <p className="text-sm text-gray-600">{getTimeAgo(expense.date)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Members Tab */}
        {activeTab === 'members' && (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Group Members</h2>
                <Button 
                  onClick={() => setShowMemberForm(true)}
                  className="bg-[#1976D2] hover:bg-blue-700"
                  data-testid="button-add-member"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Member
                </Button>
              </div>

              {members.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No members yet. Add your first member to get started!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((member) => {
                    const balance = memberBalances.find(b => b.memberId === member.id)?.balance || 0;
                    return (
                      <div key={member.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div 
                              className="w-10 h-10 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: member.color }}
                            >
                              <span className="text-white font-medium text-sm">{member.initials}</span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{member.name}</p>
                              <p className={`text-sm ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                Balance: {balance >= 0 ? '+' : ''}{formatCurrency(balance)}
                              </p>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingMember(member);
                                setShowMemberForm(true);
                              }}
                              data-testid={`button-edit-member-${member.id}`}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeletingMember(member)}
                              data-testid={`button-delete-member-${member.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Expenses Tab */}
        {activeTab === 'expenses' && (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Expenses</h2>
                <Button 
                  onClick={() => setShowExpenseForm(true)}
                  className="bg-[#1976D2] hover:bg-blue-700"
                  disabled={members.length === 0}
                  data-testid="button-add-expense"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Expense
                </Button>
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                <Select value={expenseFilter.member} onValueChange={(value) => setExpenseFilter(prev => ({ ...prev, member: value }))}>
                  <SelectTrigger className="w-48" data-testid="filter-member">
                    <SelectValue placeholder="All Members" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Members</SelectItem>
                    {members.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={expenseFilter.status} onValueChange={(value) => setExpenseFilter(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger className="w-48" data-testid="filter-status">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Expenses List */}
              {members.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Add members first before creating expenses.</p>
                </div>
              ) : filteredExpenses.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Receipt className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No expenses found. Add your first expense to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredExpenses.map((expense) => {
                    const payer = getMember(expense.paidBy);
                    const splitNames = expense.splitAmong.map(id => getMemberName(id)).join(', ');
                    
                    return (
                      <div key={expense.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                              <Receipt className="text-[#1976D2] w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-gray-900">{expense.description}</h3>
                              <p className="text-sm text-gray-600">
                                Paid by <span className="font-medium">{payer?.name || 'Unknown'}</span> • {formatDate(expense.date)}
                              </p>
                              <p className="text-sm text-gray-600 mt-1">
                                Split among: {splitNames}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="text-2xl font-bold text-gray-900">{formatCurrency(expense.amount)}</span>
                              <Badge variant={expense.isPaid ? "secondary" : "outline"} className={expense.isPaid ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}>
                                {expense.isPaid ? 'Paid' : 'Pending'}
                              </Badge>
                            </div>
                            <div className="flex space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setEditingExpense(expense);
                                  setShowExpenseForm(true);
                                }}
                                data-testid={`button-edit-expense-${expense.id}`}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingExpense(expense)}
                                data-testid={`button-delete-expense-${expense.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleToggleExpensePaid(expense.id)}
                                data-testid={`button-toggle-paid-${expense.id}`}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Settlements Tab */}
        {activeTab === 'settlements' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Individual Balances */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Individual Balances</h2>
                {memberBalances.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No balances to show. Add members and expenses first.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {memberBalances.map((balance) => {
                      const member = getMember(balance.memberId);
                      if (!member) return null;
                      
                      return (
                        <div key={balance.memberId} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div 
                              className="w-10 h-10 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: member.color }}
                            >
                              <span className="text-white font-medium text-sm">{member.initials}</span>
                            </div>
                            <span className="font-medium text-gray-900">{member.name}</span>
                          </div>
                          <div className="text-right">
                            <span className={`text-lg font-bold ${balance.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {balance.balance >= 0 ? '+' : ''}{formatCurrency(balance.balance)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Suggested Settlements */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Suggested Settlements</h2>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      // Clear existing settlements and regenerate from current balances
                      queryClient.setQueryData(['/api/settlements'], []);
                      toast({
                        title: "Settlements recalculated",
                        description: "Settlement calculations have been updated based on current balances.",
                      });
                    }}
                    data-testid="button-optimize-settlements"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Optimize
                  </Button>
                </div>
                
                {/* Show stored settlements first, then suggested settlements if none exist */}
                {(() => {
                  const unpaidStoredSettlements = settlements.filter(s => !s.isPaid);
                  const hasUnpaidStored = unpaidStoredSettlements.length > 0;
                  const hasSuggested = suggestedSettlements.length > 0;
                  
                  if (!hasUnpaidStored && !hasSuggested) {
                    return (
                      <div className="text-center py-8 text-gray-500">
                        <CheckCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>All settled up! No pending settlements.</p>
                      </div>
                    );
                  }
                  
                  const displaySettlements = hasUnpaidStored ? unpaidStoredSettlements : suggestedSettlements;
                  
                  return (
                    <>
                      <div className="space-y-4">
                        {displaySettlements.map((settlement) => {
                        const fromMember = getMember(settlement.from);
                        const toMember = getMember(settlement.to);
                        
                        if (!fromMember || !toMember) return null;
                        
                        return (
                          <div key={settlement.id} className="bg-gray-50 rounded-lg p-4 border-l-4 border-[#1976D2]">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-3">
                                <div 
                                  className="w-8 h-8 rounded-full flex items-center justify-center"
                                  style={{ backgroundColor: fromMember.color }}
                                >
                                  <span className="text-white font-medium text-xs">{fromMember.initials}</span>
                                </div>
                                <ArrowRight className="text-gray-400 w-4 h-4" />
                                <div 
                                  className="w-8 h-8 rounded-full flex items-center justify-center"
                                  style={{ backgroundColor: toMember.color }}
                                >
                                  <span className="text-white font-medium text-xs">{toMember.initials}</span>
                                </div>
                              </div>
                              <span className="font-bold text-lg text-gray-900">{formatCurrency(settlement.amount)}</span>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">
                              {fromMember.name} owes {toMember.name}
                            </p>
                            <div className="flex space-x-2">
                              {hasUnpaidStored ? (
                                <Button
                                  size="sm"
                                  className="bg-[#388E3C] hover:bg-green-700"
                                  onClick={() => handleMarkSettlementPaid(settlement.id)}
                                  data-testid={`button-mark-settlement-paid-${settlement.id}`}
                                >
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                  Mark as Paid
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  className="bg-[#388E3C] hover:bg-green-700"
                                  onClick={() => handleMarkSuggestedSettlementPaid(settlement)}
                                  data-testid={`button-mark-settlement-paid-${settlement.id}`}
                                >
                                  <CheckCircle className="w-4 h-4 mr-1" />
                                  Mark as Paid
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                        <div className="flex items-center text-[#1976D2] mb-2">
                          <Lightbulb className="w-4 h-4 mr-2" />
                          <span className="font-medium">Settlement Summary</span>
                        </div>
                        <p className="text-sm text-gray-700">
                          With {displaySettlements.length} simple transaction{displaySettlements.length !== 1 ? 's' : ''}, all balances will be settled. 
                          {hasUnpaidStored 
                            ? "These are saved settlements that you can mark as paid when completed."
                            : "This is the most optimized solution requiring the minimum number of payments."
                          }
                        </p>
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Forms and Dialogs */}
      <MemberForm
        isOpen={showMemberForm}
        onClose={() => {
          setShowMemberForm(false);
          setEditingMember(undefined);
        }}
        onSubmit={editingMember ? handleEditMember : handleAddMember}
        member={editingMember}
      />

      <ExpenseForm
        isOpen={showExpenseForm}
        onClose={() => {
          setShowExpenseForm(false);
          setEditingExpense(undefined);
        }}
        onSubmit={editingExpense ? handleEditExpense : handleAddExpense}
        members={members}
        expense={editingExpense}
      />

      {/* Delete Member Confirmation */}
      <AlertDialog open={!!deletingMember} onOpenChange={() => setDeletingMember(undefined)}>
        <AlertDialogContent data-testid="delete-member-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {deletingMember?.name}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-member">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMember} data-testid="button-confirm-delete-member">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Expense Confirmation */}
      <AlertDialog open={!!deletingExpense} onOpenChange={() => setDeletingExpense(undefined)}>
        <AlertDialogContent data-testid="delete-expense-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingExpense?.description}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-expense">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteExpense} data-testid="button-confirm-delete-expense">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
