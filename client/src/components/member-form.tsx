import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Member } from '@/lib/types';

const memberSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50, 'Name is too long'),
});

type MemberFormData = z.infer<typeof memberSchema>;

interface MemberFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (member: { name: string; initials: string; color: string }) => void;
  member?: Member;
}

const COLORS = [
  '#1976D2', '#388E3C', '#F57C00', '#D32F2F', '#7B1FA2',
  '#1565C0', '#00796B', '#F57C00', '#C62828', '#5E35B1'
];

export function MemberForm({ isOpen, onClose, onSubmit, member }: MemberFormProps) {
  const [selectedColor, setSelectedColor] = useState(member?.color || COLORS[0]);

  const form = useForm<MemberFormData>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: member?.name || '',
    },
  });

  const handleSubmit = (data: MemberFormData) => {
    const initials = data.name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    onSubmit({
      name: data.name,
      initials,
      color: selectedColor,
    });

    form.reset();
    setSelectedColor(COLORS[0]);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="member-form-modal">
        <DialogHeader>
          <DialogTitle>{member ? 'Edit Member' : 'Add New Member'}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter member name" 
                      {...field} 
                      data-testid="input-member-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <FormLabel>Avatar Color</FormLabel>
              <div className="flex gap-2 mt-2">
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      selectedColor === color ? 'border-gray-900' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setSelectedColor(color)}
                    data-testid={`color-${color}`}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button 
                type="submit" 
                className="flex-1"
                data-testid="button-save-member"
              >
                {member ? 'Update' : 'Add'} Member
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                className="flex-1" 
                onClick={onClose}
                data-testid="button-cancel-member"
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
