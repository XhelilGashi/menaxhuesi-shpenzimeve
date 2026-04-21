import { useState, useEffect, useRef } from 'react';
import { 
  onAuthStateChanged, 
  signOut,
  signInAnonymously,
  User
} from 'firebase/auth';
import { auth, db } from '@/src/lib/firebase';
import { Expense } from '@/src/types';
import { format, subMonths, parse } from 'date-fns';
import { formatMonthYear, getMonthName } from '@/src/lib/dateUtils';
import { doc, collection, writeBatch } from 'firebase/firestore';
import { ExpenseForm } from './components/ExpenseForm';
import { ExpenseList } from './components/ExpenseList';
import { IncomeForm } from './components/IncomeForm';
import { IncomeList } from './components/IncomeList';
import { MonthPicker } from './components/MonthPicker';
import { BottomNav } from './components/BottomNav';
import { StatisticsView } from './components/StatisticsView';
import { SettingsView } from './components/SettingsView';
import { AnimatedNumber } from './components/AnimatedNumber';
import { useExpenses } from '@/src/hooks/useExpenses';
import { useIncomes } from '@/src/hooks/useIncomes';
import { useProfile } from '@/src/hooks/useProfile';
import { useLanguage } from '@/src/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  LogOut, 
  TrendingUp, 
  Calendar as CalendarIcon
} from 'lucide-react';
import { Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Toaster, toast } from 'sonner';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { expenses, addExpense } = useExpenses(user?.uid);
  const { incomes, addIncome } = useIncomes(user?.uid);
  const { profile, updateProfile } = useProfile(user?.uid);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [activeTab, setActiveTab] = useState('home');
  const [formType, setFormType] = useState<'expense' | 'income'>('expense');
  const [searchQuery, setSearchQuery] = useState('');
  const { t, privacyMode } = useLanguage();

  useEffect(() => {
    // Force dark mode on body
    document.documentElement.classList.add('dark');
  }, []);

  const hasProcessedRecurring = useRef(false);

  useEffect(() => {
    // Wait for auth and data to be ready
    if (loading || !user || (expenses.length === 0 && incomes.length === 0) || hasProcessedRecurring.current) return;
    
    const checkAndGenerateRecurring = async () => {
      hasProcessedRecurring.current = true;
      const currentMonth = format(new Date(), 'yyyy-MM');
      
      // Recurring Expenses
      const recurringExpensePool = expenses.filter(e => e.recurring);
      if (recurringExpensePool.length > 0) {
        console.log('Checking for recurring expenses to generate for:', currentMonth);
        for (const recurringItem of recurringExpensePool) {
          const alreadyExists = expenses.some(e => 
            e.month === currentMonth && 
            e.category === recurringItem.category && 
            e.amount === recurringItem.amount
          );

          if (!alreadyExists) {
            const firstDay = new Date();
            firstDay.setDate(1);
            firstDay.setHours(0, 0, 0, 0);

            const newExpense = {
              userId: user.uid,
              amount: recurringItem.amount,
              category: recurringItem.category,
              date: firstDay,
              month: currentMonth,
              recurring: true
            };

            console.log('Generating recurring expense:', newExpense);
            try {
              await addExpense(newExpense as any);
            } catch (err) {
              console.error('Failed to generate recurring expense:', err);
            }
          }
        }
      }

      // Recurring Incomes
      const recurringIncomePool = incomes.filter(i => i.recurring);
      if (recurringIncomePool.length > 0) {
        console.log('Checking for recurring incomes to generate for:', currentMonth);
        for (const recurringItem of recurringIncomePool) {
          const alreadyExists = incomes.some(i => 
            i.month === currentMonth && 
            i.category === recurringItem.category && 
            i.amount === recurringItem.amount
          );

          if (!alreadyExists) {
            const firstDay = new Date();
            firstDay.setDate(1);
            firstDay.setHours(0, 0, 0, 0);

            const newIncome = {
              userId: user.uid,
              amount: recurringItem.amount,
              category: recurringItem.category,
              date: firstDay,
              month: currentMonth,
              recurring: true
            };

            console.log('Generating recurring income:', newIncome);
            try {
              await addIncome(newIncome as any);
            } catch (err) {
              console.error('Failed to generate recurring income:', err);
            }
          }
        }
      }
    };

    checkAndGenerateRecurring();
  }, [loading, user, expenses, incomes, addExpense, addIncome]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
        setLoading(false);
      } else {
        signInAnonymously(auth)
          .then(() => {
            console.log("Anonymous login success");
          })
          .catch((error) => {
            console.error("Anonymous login error:", error);
            setLoading(false);
          });
      }
    });
    return () => unsubscribe();
  }, [t]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user && !loading) {
    // This should theoretically not happen if anonymous login works,
    // but just in case, we can show a loading or fallback state.
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentMonthExpenses = expenses.filter(e => e.month === selectedMonth);
  const totalExpenses = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const currentMonthIncomes = incomes.filter(e => e.month === selectedMonth);
  const totalIncome = currentMonthIncomes.reduce((sum, e) => sum + e.amount, 0);

  const balance = totalIncome - totalExpenses;

  // Format numbers at the data level to prevent flickering
  const fmtTotalIncome = totalIncome.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtTotalExpenses = totalExpenses.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtBalance = balance.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Previous Month Comparison
  const prevMonthDate = subMonths(parse(selectedMonth, 'yyyy-MM', new Date()), 1);
  const prevMonthStr = format(prevMonthDate, 'yyyy-MM');
  
  const prevMonthExpenses = expenses.filter(e => e.month === prevMonthStr);
  const prevMonthTotalExp = prevMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  
  const prevMonthIncomes = incomes.filter(e => e.month === prevMonthStr);
  const prevMonthTotalInc = prevMonthIncomes.reduce((sum, e) => sum + e.amount, 0);
  
  const prevBalance = prevMonthTotalInc - prevMonthTotalExp;
  
  const balanceDiff = balance - prevBalance;
  const balancePercentChange = prevBalance !== 0 
    ? ((balance - prevBalance) / Math.abs(prevBalance)) * 100 
    : balance !== 0 ? 100 : 0;

  const fmtBalanceDiff = Math.abs(balanceDiff).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const getProcessedHistoryData = (data: any[], query: string) => {
    if (!query) return data;
    const lowerQuery = query.toLowerCase();
    return data.filter(item => {
      const catMatch = item.category?.toLowerCase().includes(lowerQuery) || false;
      const amountMatch = item.amount?.toString().includes(lowerQuery) || false;
      
      let dateMatch = false;
      if (item.date) {
        let parsedDate: Date | null = null;
        if (typeof item.date.toDate === 'function') parsedDate = item.date.toDate();
        else if (item.date.seconds) parsedDate = new Date(item.date.seconds * 1000);
        else if (item.date instanceof Date) parsedDate = item.date;
        else parsedDate = new Date(item.date);

        if (parsedDate && !isNaN(parsedDate.getTime())) {
          dateMatch = format(parsedDate, 'dd/MM/yyyy').includes(lowerQuery);
        }
      }
      
      return catMatch || amountMatch || dateMatch;
    });
  };

  const searchedExpenses = getProcessedHistoryData(expenses, searchQuery);
  const searchedIncomes = getProcessedHistoryData(incomes, searchQuery);

  let insightText = "";
  if (prevMonthTotalExp > 0 && totalExpenses > 0) {
    const expDiff = totalExpenses - prevMonthTotalExp;
    const expPercentChange = Math.abs((expDiff / prevMonthTotalExp) * 100).toFixed(0);
    if (expDiff > 0) {
      insightText = `💡 Këtë muaj keni shpenzuar ${expPercentChange}% më shumë se muajin e kaluar.`;
    } else if (expDiff < 0) {
      insightText = `💡 Këtë muaj keni shpenzuar ${expPercentChange}% më pak se muajin e kaluar.`;
    } else {
      insightText = `💡 Shpenzimet janë të njëjta me muajin e kaluar.`;
    }
  } else if (currentMonthExpenses.length > 0) {
    const categoryTotals = currentMonthExpenses.reduce((acc, curr) => {
      acc[curr.category || 'Tjera'] = (acc[curr.category || 'Tjera'] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);
    let maxCat = '';
    let maxAmt = 0;
    Object.entries(categoryTotals).forEach(([cat, amt]) => {
      if (amt > maxAmt) {
        maxAmt = amt;
        maxCat = cat;
      }
    });
    insightText = `💡 Kategoria më e madhe e shpenzimeve: ${maxCat} (${maxAmt.toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2})} €)`;
  } else if (currentMonthIncomes.length > 0) {
    insightText = `💡 Nuk keni shpenzime ende për këtë muaj.`;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F172A] to-[#1E293B] pb-12 text-white">
      <Toaster position="top-center" />
      {/* Header */}
      <header className="bg-white/[0.05] backdrop-blur-[12px] border-b border-white/10 sticky top-0 z-50 shadow-[0_8px_30px_rgba(0,0,0,0.3)] before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
        <div className="max-w-5xl mx-auto px-4 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-4 shrink min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shadow-lg border border-white/10 shrink-0 overflow-hidden bg-white/5 backdrop-blur-md">
              <img src="https://i.postimg.cc/FsxrXtrC/Logo-1-(1).png" alt="App Logo" className="w-[85%] h-[85%] object-contain" referrerPolicy="no-referrer" />
            </div>
            <div className="flex flex-col min-w-0">
              <h1 className="font-bold text-lg sm:text-2xl tracking-tight bg-gradient-to-br from-[#FFD700] via-[#FDB931] to-[#FFC300] bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(255,215,0,0.3)] truncate uppercase">
                {t('appTitle') || 'Menaxhuesi i Shpenzimeve'}
              </h1>
              <span className="text-[10px] sm:text-xs text-[#CBD5E1] font-medium tracking-widest truncate opacity-80 uppercase">Developed by Xhelil Gashi</span>
            </div>
          </div>
          
          <div className="flex items-center shrink-0 pr-1 sm:pr-3">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-emerald-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
              <img 
                src="https://i.postimg.cc/GhQ4J7fY/Baner-123.png" 
                alt="Banner" 
                className="relative w-[120px] sm:w-[150px] md:w-[180px] h-[48px] sm:h-[60px] object-contain rounded-xl bg-white/5 backdrop-blur-md p-1 border border-white/10"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-10 pb-36 space-y-12">

        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div 
              key="home" 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }} 
              transition={{ duration: 0.2 }}
              className="space-y-10"
            >
              {/* Welcome & Month Selector */}
              <div className="flex flex-col mb-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight text-white mb-1">
                      Mirësevini 👋
                    </h2>
                    <p className="text-[#CBD5E1]">Këtu është përmbledhja e financave tuaja.</p>
                  </div>
                  <MonthPicker selectedMonth={selectedMonth} onChange={setSelectedMonth} />
                </div>
              </div>

              {/* Stats Grid */}
              <div className="max-w-xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
                <Card className="h-[185px] bg-gradient-to-br from-emerald-500 to-teal-400 text-white border-none shadow-[0_10px_30px_rgba(16,185,129,0.3)] rounded-3xl overflow-hidden relative p-3">
                  <div className="absolute inset-0 bg-white/5 mix-blend-overlay"></div>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                    <CardTitle className="text-sm font-medium text-white/90">{t('totalIncome')}</CardTitle>
                    <TrendingUp className="h-5 w-5 text-white/90" />
                  </CardHeader>
                  <CardContent className="relative z-10">
                    <div className="h-8 text-2xl font-bold tracking-tight">
                      {privacyMode ? '****' : `${fmtTotalIncome} €`}
                    </div>
                  </CardContent>
                </Card>

                <Card className="h-[185px] bg-gradient-to-br from-purple-500 to-orange-400 text-white border-none shadow-[0_10px_30px_rgba(168,85,247,0.3)] rounded-3xl overflow-hidden relative p-3">
                  <div className="absolute inset-0 bg-white/5 mix-blend-overlay"></div>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                    <CardTitle className="text-sm font-medium text-white/90">{t('totalExpenses')}</CardTitle>
                    <TrendingUp className="h-5 w-5 text-white/90" />
                  </CardHeader>
                  <CardContent className="relative z-10">
                    <div className="h-8 text-2xl font-bold tracking-tight">
                      {privacyMode ? '****' : `${fmtTotalExpenses} €`}
                    </div>
                  </CardContent>
                </Card>

                <Card className={`h-[185px] bg-gradient-to-br ${
                  balance === 0 
                  ? 'from-slate-600 to-slate-400 shadow-[0_10px_30px_rgba(148,163,184,0.3)]' 
                  : balance > 0 
                    ? 'from-emerald-500 to-teal-400 shadow-[0_10px_30px_rgba(16,185,129,0.3),0_0_20px_rgba(16,185,129,0.2)]' 
                    : 'from-red-500 to-rose-400 shadow-[0_10px_30px_rgba(239,68,68,0.3),0_0_20px_rgba(239,68,68,0.2)]'
                } text-white border-none rounded-3xl overflow-hidden relative p-3 transition-shadow duration-500`}>
                  <div className="absolute inset-0 bg-white/5 mix-blend-overlay"></div>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                    <CardTitle className="text-sm font-medium text-white/90">{t('remaining')}</CardTitle>
                    <TrendingUp className="h-5 w-5 text-white/90" />
                  </CardHeader>
                  <CardContent className="relative z-10">
                    <div className="h-8 text-2xl font-bold tracking-tight">
                      {privacyMode ? '****' : `${balance > 0 ? '+' : ''}${fmtBalance} €`}
                    </div>
                    <p className="text-xs text-white/80 mt-1 font-medium italic opacity-90 uppercase tracking-wider">
                      {balance === 0 ? t('zero') : balance > 0 ? t('profit') : t('loss')}
                    </p>
                    
                    {/* Comparison UI */}
                    <div className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          balanceDiff >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                        }`}>
                          {balanceDiff >= 0 ? '+' : ''}
                          <AnimatedNumber value={balancePercentChange} suffix="%" duration={0.6} decimals={0} />
                        </span>
                        <span className="text-[10px] text-white/90 font-medium">
                          {t('vsLastMonth')}
                        </span>
                      </div>
                      <div className="text-[10px] text-white/90 font-medium">
                        {privacyMode ? '****' : `${balanceDiff >= 0 ? '+' : '-'}${fmtBalanceDiff} €`}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {insightText && (
                <div className="max-w-xl mx-auto text-center mt-2">
                  <p className="text-[13px] text-white/50 font-medium italic tracking-wide">{insightText}</p>
                </div>
              )}

              <div className="max-w-xl mx-auto">
                <div className="flex gap-2 mb-4 p-1 bg-white/[0.05] backdrop-blur-[10px] rounded-2xl border border-white/10 shadow-[0_4px_15px_rgba(0,0,0,0.1)]">
                  <button
                    onClick={() => setFormType('expense')}
                    className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all ${formType === 'expense' ? 'bg-purple-600 text-white shadow-[0_4px_15px_rgba(168,85,247,0.4)]' : 'text-[#CBD5E1] hover:text-white'}`}
                  >
                    {t('addExpense')}
                  </button>
                  <button
                    onClick={() => setFormType('income')}
                    className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all ${formType === 'income' ? 'bg-emerald-600 text-white shadow-[0_4px_15px_rgba(16,185,129,0.4)]' : 'text-[#CBD5E1] hover:text-white'}`}
                  >
                    {t('addIncome')}
                  </button>
                </div>
                {formType === 'expense' ? <ExpenseForm /> : <IncomeForm />}
              </div>
            </motion.div>
          )}

          {activeTab === 'stats' && (
            <motion.div 
              key="stats" 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-white">{t('stats')}</h2>
                  <p className="text-[#CBD5E1]">{t('whereMoneyGoes')}</p>
                </div>
                <MonthPicker selectedMonth={selectedMonth} onChange={setSelectedMonth} />
              </div>

              <div className="relative rounded-3xl overflow-hidden">
                <div className="">
                  <StatisticsView expenses={expenses} incomes={incomes} selectedMonth={selectedMonth} />
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div 
              key="history" 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-white">{t('history')}</h2>
                  <p className="text-[#CBD5E1]">{t('allTransactions')}</p>
                </div>
                <MonthPicker selectedMonth={selectedMonth} onChange={setSelectedMonth} />
              </div>

              <div className="mb-6 relative group">
                <input
                  type="text"
                  placeholder="Kërko transaksione..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-14 pl-12 pr-10 bg-white/[0.03] border border-white/10 text-white placeholder:text-white/20 text-sm font-medium tracking-wide rounded-2xl focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-500/50 focus-visible:border-purple-500/50 transition-all hover:bg-white/[0.05]"
                />
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none h-14">
                  <Search className="w-5 h-5 text-white/40" />
                </div>
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/40 hover:text-white/80 transition-colors h-14"
                  >
                    <div className="p-1 bg-white/10 rounded-full">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </div>
                  </button>
                )}
                <div className="text-[11px] text-white/40 mt-1.5 ml-1 font-normal tracking-wide">
                  p.sh. banesa, 100€, 17/04
                </div>
              </div>

              <div className="space-y-8">
                <ExpenseList expenses={searchedExpenses} selectedMonth={selectedMonth} />
                <IncomeList incomes={searchedIncomes} selectedMonth={selectedMonth} />
              </div>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div 
              key="settings" 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsView />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}
