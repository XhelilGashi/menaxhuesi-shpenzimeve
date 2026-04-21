import React, { useState } from 'react';
import { auth } from '@/src/lib/firebase';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useIncomes } from '@/src/hooks/useIncomes';
import { useLanguage } from '@/src/lib/i18n';

export function IncomeForm() {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [category, setCategory] = useState('');
  const [recurring, setRecurring] = useState(false);
  const { addIncome } = useIncomes(auth.currentUser?.uid);
  const [loading, setLoading] = useState(false);
  const { t } = useLanguage();

  const incomeCategories = [
    { id: 'salary', name: t('salary') },
    { id: 'bonus', name: t('bonus') },
    { id: 'freelance', name: t('freelance') },
    { id: 'other', name: t('otherIncome') }
  ];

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
      
      const incomeData = {
        userId: auth.currentUser.uid,
        amount: parsedAmount,
        category,
        date: selectedDate,
        month,
        recurring: recurring === true
      };

      console.log('Income Data before saving:', incomeData);

      await addIncome(incomeData);
      
      setAmount('');
      setCategory('');
      setDate(format(new Date(), 'yyyy-MM-dd'));
      setRecurring(false);
      
      toast.success(t('incomeAdded'), {
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #10B981' }
      });
      
    } catch (error) {
      console.error('Error saving income:', error);
      toast.error(t('errorAddingIncome'), {
        description: t('tryAgain'),
        style: { background: '#1A1A1F', color: '#fff', border: '1px solid #EF4444' }
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full bg-white/[0.04] backdrop-blur-[10px] border border-white/[0.08] rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.3)] p-8 relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
      <CardHeader className="px-0 pt-0 pb-8">
        <CardTitle className="text-2xl font-bold flex items-center gap-4 text-white uppercase tracking-tight">
          <div className="p-3 bg-emerald-600/20 rounded-2xl text-emerald-400 border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
            <PlusCircle className="w-7 h-7" />
          </div>
          {t('addIncome')}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-3">
            <Label htmlFor="income-amount" className="text-white font-semibold text-sm uppercase tracking-widest ml-1 opacity-90">{t('amount')}</Label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <span className="text-white/60 text-xl font-bold">€</span>
              </div>
              <Input
                id="income-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="pl-12 h-16 text-2xl font-bold rounded-2xl bg-white/[0.06] border-white/10 text-white focus-visible:ring-emerald-500 focus-visible:border-emerald-500/50 focus-visible:shadow-[0_0_25px_rgba(16,185,129,0.2)] placeholder:text-white/10 transition-all duration-300"
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-white font-semibold text-sm uppercase tracking-widest ml-1 opacity-90">{t('category')}</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-16 text-lg font-medium rounded-2xl bg-white/[0.06] border-white/10 text-white focus:ring-emerald-500 focus:shadow-[0_0_25px_rgba(16,185,129,0.2)] transition-all duration-300">
                <SelectValue placeholder={t('selectCategory')} />
              </SelectTrigger>
              <SelectContent className="bg-[#1e293b] border-white/10 text-white rounded-2xl shadow-2xl">
                {incomeCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id} className="focus:bg-emerald-600/20 focus:text-emerald-300 rounded-xl cursor-pointer py-4 px-4 m-1 transition-colors">
                    <span className="font-medium text-base">{cat.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label htmlFor="income-date" className="text-white font-semibold text-sm uppercase tracking-widest ml-1 opacity-90">{t('date')}</Label>
            <Input
              id="income-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="h-16 text-lg font-medium rounded-2xl bg-white/[0.06] border-white/10 text-white focus-visible:ring-emerald-500 focus-visible:border-emerald-500/50 focus-visible:shadow-[0_0_25px_rgba(16,185,129,0.2)] [color-scheme:dark] transition-all duration-300 cursor-pointer"
            />
          </div>

          <div className="flex items-center space-x-4 bg-white/[0.03] p-5 rounded-2xl border border-white/[0.06] mt-4 hover:bg-white/[0.06] transition-all duration-300 cursor-pointer group">
            <div className="relative flex items-center">
              <input
                type="checkbox"
                id="income-recurring"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-6 h-6 rounded-lg border-white/20 bg-white/5 text-emerald-600 focus:ring-emerald-500 focus:ring-offset-0 transition-all cursor-pointer accent-emerald-600"
              />
            </div>
            <Label htmlFor="income-recurring" className="text-[#CBD5E1] group-hover:text-white font-medium text-base cursor-pointer transition-colors flex-1 uppercase tracking-tight">
              Përsëritet çdo muaj
            </Label>
          </div>

          <Button 
            type="submit" 
            className="w-full h-16 mt-8 text-xl font-bold rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-green-600 hover:from-emerald-500 hover:via-teal-500 hover:to-green-500 text-white border-none shadow-[0_10px_30px_rgba(16,185,129,0.4)] hover:shadow-[0_10px_40px_rgba(16,185,129,0.6)] active:scale-[0.98] transition-all duration-500 uppercase tracking-widest"
            disabled={loading}
          >
            {loading ? t('saving') : t('save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
