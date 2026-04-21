import { useState } from 'react';
import { format } from 'date-fns';
import { formatMonthYear } from '@/src/lib/dateUtils';
import { Expense } from '@/src/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trash2, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { EditExpenseModal } from './EditExpenseModal';
import { useExpenses } from '@/src/hooks/useExpenses';
import { auth } from '@/src/lib/firebase';
import { useLanguage } from '@/src/lib/i18n';

interface ExpenseListProps {
  expenses: Expense[];
  selectedMonth: string;
}

const getValidDate = (dateVal: any): Date | null => {
  if (!dateVal) return null;
  if (typeof dateVal.toDate === 'function') return dateVal.toDate();
  if (dateVal.seconds) return new Date(dateVal.seconds * 1000);
  if (dateVal instanceof Date) return dateVal;
  if (typeof dateVal === 'string' || typeof dateVal === 'number') return new Date(dateVal);
  return null;
};

export function ExpenseList({ expenses, selectedMonth }: ExpenseListProps) {
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const { deleteExpense } = useExpenses(auth.currentUser?.uid);
  const { t, privacyMode } = useLanguage();

  const filteredExpenses = expenses.filter((e) => e.month === selectedMonth);
  
  const total = filteredExpenses.reduce((acc, curr) => acc + curr.amount, 0);

  const handleDelete = async (id: string) => {
    try {
      await deleteExpense(id);
      toast.success(t('expenseDeleted'));
    } catch (error) {
      toast.error(t('errorDeleting'));
    }
  };

  return (
    <>
      <Card className="w-full bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.3)] p-6 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 px-0 pt-0 pb-8 border-b border-white/[0.06]">
        <CardTitle className="text-xl font-bold text-white uppercase tracking-tight">
          {t('expensesFor')} <span className="text-purple-400">{formatMonthYear(selectedMonth)}</span>
        </CardTitle>
        <div className="text-2xl font-black text-purple-400 drop-shadow-[0_0_10px_rgba(168,85,247,0.3)]">
          {privacyMode ? '****' : `${total.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
        </div>
      </CardHeader>
      <CardContent className="px-0 pb-0 pt-6">
        <ScrollArea className="h-[calc(100vh-320px)] w-full rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
          <Table>
            <TableHeader>
              <TableRow className="border-[rgba(255,255,255,0.08)] hover:bg-transparent">
                <TableHead className="text-[#CBD5E1]">{t('date')}</TableHead>
                <TableHead className="text-[#CBD5E1]">{t('category')}</TableHead>
                <TableHead className="text-right text-[#CBD5E1]">{t('amount')}</TableHead>
                <TableHead className="text-right text-[#CBD5E1] w-[100px]">{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout">
                {filteredExpenses.length === 0 ? (
                  <motion.tr 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }}
                    className="border-none hover:bg-transparent"
                  >
                    <TableCell colSpan={4} className="text-center py-10 text-[#CBD5E1]">
                      {t('noExpenses')}
                    </TableCell>
                  </motion.tr>
                ) : (
                  filteredExpenses.sort((a, b) => {
                    const dateA = getValidDate(a.date)?.getTime() || 0;
                    const dateB = getValidDate(b.date)?.getTime() || 0;
                    return dateB - dateA;
                  }).map((expense) => {
                    const parsedDate = getValidDate(expense.date);
                    return (
                      <motion.tr 
                        key={expense.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                        className="border-[rgba(255,255,255,0.08)] hover:bg-white/5 transition-colors group"
                      >
                        <TableCell className="font-medium text-white/90">
                          {parsedDate ? format(parsedDate, 'dd/MM/yyyy') : t('noDate')}
                        </TableCell>
                        <TableCell className="text-white/80">
                          <div className="flex flex-col gap-1">
                            <span>{expense.category || t('other')}</span>
                            {expense.recurring && (
                              <span className="text-[10px] text-purple-400/60 font-medium uppercase tracking-tighter">
                                {t('recurring') || 'Përsëritet'}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-white">
                          {privacyMode ? '****' : `${expense.amount.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setEditingExpense(expense)} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(expense.id)} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    );
                  })
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
    {editingExpense && (
      <EditExpenseModal 
        expense={editingExpense} 
        onClose={() => setEditingExpense(null)} 
      />
    )}
    </>
  );
}
