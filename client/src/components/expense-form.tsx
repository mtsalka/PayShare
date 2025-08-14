import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Member, UIExpense } from '@/lib/types';

const expenseSchema = z.object({
  description: z.string().min(1, 'Description is required').max(100, 'Description is too long'),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  paidBy: z.string().min(1, 'Please select who paid'),
  splitAmong: z.array(z.string()).min(1, 'Select at least one person to split among'),
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

interface ExpenseFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (expense: { description: string; amount: number; paidBy: string; splitAmong: string[]; isPaid: boolean }) => void;
  members: Member[];
  expense?: UIExpense;
}

export function ExpenseForm({ isOpen, onClose, onSubmit, members, expense }: ExpenseFormProps) {
  const form = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: expense?.description || '',
      amount: expense?.amount || 0,
      paidBy: expense?.paidBy || '',
      splitAmong: expense?.splitAmong || [],
    },
  });

  const handleSubmit = (data: ExpenseFormData) => {
    onSubmit({
      description: data.description,
      amount: data.amount,
      paidBy: data.paidBy,
      splitAmong: data.splitAmong,
      isPaid: expense?.isPaid || false,
    });

    form.reset();
    onClose();
  };

  const handleSelectAll = () => {
    const allMemberIds = members.map(m => m.id);
    const currentSelection = form.getValues('splitAmong');
    
    if (currentSelection.length === members.length) {
      form.setValue('splitAmong', []);
    } else {
      form.setValue('splitAmong', allMemberIds);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto" data-testid="expense-form-modal">
        <DialogHeader>
          <DialogTitle>{expense ? 'Edit Expense' : 'Add New Expense'}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="What was this expense for?" 
                      {...field} 
                      data-testid="input-expense-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-gray-500">$</span>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        className="pl-8"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        data-testid="input-expense-amount"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="paidBy"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Paid by</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-paid-by">
                        <SelectValue placeholder="Select who paid" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {members.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="splitAmong"
              render={() => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Split among</FormLabel>
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 text-sm"
                      onClick={handleSelectAll}
                      data-testid="button-select-all"
                    >
                      {form.watch('splitAmong').length === members.length ? 'Deselect All' : 'Select All'}
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {members.map((member) => (
                      <FormField
                        key={member.id}
                        control={form.control}
                        name="splitAmong"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(member.id)}
                                onCheckedChange={(checked) => {
                                  return checked
                                    ? field.onChange([...field.value, member.id])
                                    : field.onChange(field.value?.filter((value) => value !== member.id));
                                }}
                                data-testid={`checkbox-member-${member.id}`}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              {member.name}
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-3 pt-4">
              <Button 
                type="submit" 
                className="flex-1"
                data-testid="button-save-expense"
              >
                {expense ? 'Update' : 'Add'} Expense
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                className="flex-1" 
                onClick={onClose}
                data-testid="button-cancel-expense"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
