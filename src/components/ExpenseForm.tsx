import React, { useState } from 'react';
import { auth } from '@/src/lib/firebase';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Plus, Check, X, Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCategories } from '@/src/hooks/useCategories';
import { useExpenses } from '@/src/hooks/useExpenses';
import { useLanguage } from '@/src/lib/i18n';
import { EditCategoryModal } from './EditCategoryModal';

export function ExpenseForm() {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isRecurring, setIsRecurring] = useState(false);
  const { categories, addCategory } = useCategories(auth.currentUser?.uid);
  const { addExpense } = useExpenses(auth.currentUser?.uid);
  const [category, setCategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const { t } = useLanguage();

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    const success = await addCategory(newCategory);
    if (success) {
      setCategory(newCategory.trim());
      setNewCategory('');
      setIsAddingCategory(false);
      toast.success(t('categoryAdded'), {
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #8B5CF6' }
      });
    } else {
      toast.error(t('categoryExists'), {
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #EF4444' }
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    const normalizedAmount = amount.replace(',', '.');
    const parsedAmount = parseFloat(normalizedAmount);
    
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error(t('error'), { 
        description: t('amountError'),
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #EF4444' }
      });
      return;
    }

    if (!category) {
      toast.error(t('error'), { 
        description: t('selectCategoryError'),
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #EF4444' }
      });
      return;
    }

    if (!date) {
      toast.error(t('error'), { description: t('noDate') });
      return;
    }

    setLoading(true);
    
    try {
      let selectedDate: Date;
      let isoDate: string;

      if (date.includes('.')) {
        const [day, monthStr, year] = date.split('.');
        selectedDate = new Date(Number(year), Number(monthStr) - 1, Number(day));
        isoDate = `${year}-${monthStr.padStart(2, '0')}-${day.padStart(2, '0')}`;
      } else if (date.includes('-')) {
        const [year, monthStr, day] = date.split('-');
        selectedDate = new Date(Number(year), Number(monthStr) - 1, Number(day));
        isoDate = date;
      } else {
        selectedDate = new Date(date);
        isoDate = format(selectedDate, 'yyyy-MM-dd');
      }

      if (isNaN(selectedDate.getTime())) {
        throw new Error("Invalid date");
      }

      const month = format(selectedDate, 'yyyy-MM');
      
      const expenseData = {
        amount: parsedAmount,
        category: category,
        date: selectedDate,
        recurring: isRecurring === true
      };

      console.log('Expense Data before saving:', expenseData);

      await addExpense({
        ...expenseData,
        userId: auth.currentUser.uid,
        month: month
      } as any);
      
      setAmount('');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setIsRecurring(false);
      
      toast.success(t('expenseAdded'), {
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #10B981' }
      });
      
    } catch (error) {
      console.error('Error saving expense:', error);
      toast.error(t('errorAdding'), {
        description: t('tryAgain'),
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #EF4444' }
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <Card className="w-full bg-white/[0.04] backdrop-blur-[10px] border border-white/[0.08] rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.3)] p-8 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
      <CardHeader className="px-0 pt-0 pb-8">
        <CardTitle className="text-2xl font-bold flex items-center gap-4 text-white uppercase tracking-tight">
          <div className="p-3 bg-purple-600/20 rounded-2xl text-purple-400 border border-purple-500/20 shadow-[0_0_20px_rgba(168,85,247,0.15)]">
            <PlusCircle className="w-7 h-7" />
          </div>
          {t('addExpense')}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-3">
            <Label htmlFor="amount" className="text-white font-semibold text-sm uppercase tracking-widest ml-1 opacity-90">{t('amount')}</Label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <span className="text-white/60 text-xl font-bold">€</span>
              </div>
              <Input
                id="amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="pl-12 h-16 text-2xl font-bold rounded-2xl bg-white/[0.06] border-white/10 text-white focus-visible:ring-purple-500 focus-visible:border-purple-500/50 focus-visible:shadow-[0_0_25px_rgba(168,85,247,0.2)] placeholder:text-white/10 transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label htmlFor="category" className="text-white font-semibold text-sm uppercase tracking-widest ml-1 opacity-90">{t('category')}</Label>
            {!isAddingCategory ? (
              <div className="flex gap-4">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="flex-1 h-16 rounded-2xl bg-white/[0.06] border-white/10 text-white text-lg font-medium focus:ring-purple-500 focus:shadow-[0_0_25px_rgba(168,85,247,0.2)] transition-all duration-300">
                    <SelectValue placeholder={categories.length === 0 ? t('addCategory') : t('selectCategory')} />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1e293b] border-white/10 text-white rounded-2xl shadow-2xl">
                    {categories.length === 0 ? (
                      <div className="p-6 text-sm text-[#CBD5E1] text-center font-medium">{t('noCategories')}</div>
                    ) : (
                      categories.map(c => (
                        <SelectItem key={c} value={c} className="focus:bg-purple-600/20 focus:text-purple-300 cursor-pointer py-4 px-4 relative group rounded-xl mx-1 my-0.5">
                          <span className="font-medium text-base">{c}</span>
                          <button 
                            type="button"
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setEditingCategory(c);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 text-[#CBD5E1] hover:text-white opacity-0 group-hover:opacity-100 transition-all hover:bg-white/10 rounded-lg"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  onClick={() => setIsAddingCategory(true)}
                  className="h-16 w-16 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-purple-400 shrink-0 transition-all duration-300 shadow-lg"
                >
                  <Plus className="w-7 h-7" />
                </Button>
              </div>
            ) : (
              <div className="flex gap-3">
                <Input
                  autoFocus
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder={t('categoryName')}
                  className="flex-1 h-16 text-lg rounded-2xl bg-white/[0.06] border-white/10 text-white focus-visible:ring-purple-500 focus-visible:shadow-[0_0_25px_rgba(168,85,247,0.2)] transition-all duration-300"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategory();
                    } else if (e.key === 'Escape') {
                      setIsAddingCategory(false);
                    }
                  }}
                />
                <Button
                  type="button"
                  onClick={handleAddCategory}
                  className="h-16 w-16 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shrink-0 shadow-[0_8px_25px_rgba(168,85,247,0.3)] transition-all duration-300 active:scale-95"
                >
                  <Check className="w-6 h-6" />
                </Button>
                <Button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
                  className="h-16 w-16 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#CBD5E1] shrink-0 transition-all duration-300 shadow-lg active:scale-95"
                >
                  <X className="w-6 h-6" />
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <Label htmlFor="date" className="text-white font-semibold text-sm uppercase tracking-widest ml-1 opacity-90">{t('date')}</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="h-16 text-lg font-medium rounded-2xl bg-white/[0.06] border-white/10 text-white focus-visible:ring-purple-500 focus-visible:border-purple-500/50 focus-visible:shadow-[0_0_25px_rgba(168,85,247,0.2)] [color-scheme:dark] transition-all duration-300 cursor-pointer"
            />
          </div>

          <div className="flex items-center space-x-4 bg-white/[0.03] p-5 rounded-2xl border border-white/[0.06] mt-4 hover:bg-white/[0.06] transition-all duration-300 cursor-pointer group">
            <div className="relative flex items-center">
              <input
                type="checkbox"
                id="recurring"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-6 h-6 rounded-lg border-white/20 bg-white/5 text-purple-600 focus:ring-purple-500 focus:ring-offset-0 transition-all cursor-pointer accent-purple-600"
              />
            </div>
            <Label htmlFor="recurring" className="text-[#CBD5E1] group-hover:text-white font-medium text-base cursor-pointer transition-colors flex-1 uppercase tracking-tight">
              Përsëritet çdo muaj
            </Label>
          </div>

          <Button 
            type="submit" 
            className="w-full h-16 mt-8 text-xl font-bold rounded-2xl bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-500 hover:via-violet-500 hover:to-indigo-500 text-white border-none shadow-[0_10px_30px_rgba(140,0,255,0.4)] hover:shadow-[0_10px_40px_rgba(140,0,255,0.6)] active:scale-[0.98] transition-all duration-500 uppercase tracking-widest" 
            disabled={loading}
          >
            {loading ? t('saving') : t('addExpense')}
          </Button>
        </form>
      </CardContent>
    </Card>
    {editingCategory && (
      <EditCategoryModal 
        category={editingCategory} 
        onClose={(newName) => {
          if (newName && category === editingCategory) {
            setCategory(newName);
          }
          setEditingCategory(null);
        }} 
      />
    )}
    </>
  );
}
