import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, CartesianGrid } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Expense, Income } from '@/src/types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { useLanguage } from '@/src/lib/i18n';

const COLORS = ['#8B5CF6', '#F59E0B', '#10B981', '#EF4444', '#3B82F6', '#EC4899', '#6366F1'];

const getValidDate = (dateVal: any): Date | null => {
  if (!dateVal) return null;
  if (typeof dateVal.toDate === 'function') return dateVal.toDate();
  if (dateVal.seconds) return new Date(dateVal.seconds * 1000);
  if (dateVal instanceof Date) return dateVal;
  if (typeof dateVal === 'string' || typeof dateVal === 'number') return new Date(dateVal);
  return null;
};

interface StatisticsViewProps {
  expenses: Expense[];
  incomes: Income[];
  selectedMonth: string;
}

export function StatisticsView({ expenses, incomes, selectedMonth }: StatisticsViewProps) {
  const { t, privacyMode } = useLanguage();
  const currentMonthExpenses = expenses.filter(e => e.month === selectedMonth);

  const currentYear = selectedMonth.split('-')[0];
  
  const yearlyExpenses = useMemo(() => {
    return expenses.filter(e => e.month.startsWith(currentYear)).reduce((sum, e) => sum + e.amount, 0);
  }, [expenses, currentYear]);

  const yearlyIncomes = useMemo(() => {
    return incomes.filter(i => i.month.startsWith(currentYear)).reduce((sum, i) => sum + i.amount, 0);
  }, [incomes, currentYear]);

  const yearlyProfit = yearlyIncomes - yearlyExpenses;

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    currentMonthExpenses.forEach(e => {
      const cat = e.category || t('other');
      map.set(cat, (map.get(cat) || 0) + e.amount);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses, t]);

  const trendData = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(startDate);
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    
    const map = new Map<string, number>();
    days.forEach(d => map.set(format(d, 'dd'), 0));

    currentMonthExpenses.forEach(e => {
      const d = getValidDate(e.date);
      if (d) {
        const dayStr = format(d, 'dd');
        if (map.has(dayStr)) {
          map.set(dayStr, map.get(dayStr)! + e.amount);
        }
      }
    });
    return Array.from(map.entries()).map(([day, amount]) => ({ day, amount }));
  }, [currentMonthExpenses, selectedMonth]);

  const monthlyTrendData = useMemo(() => {
    const expensesMap = new Map<string, number>();
    const incomesMap = new Map<string, number>();
    const allMonths = new Set<string>();

    expenses.forEach(e => {
      if (e.month) {
        expensesMap.set(e.month, (expensesMap.get(e.month) || 0) + e.amount);
        allMonths.add(e.month);
      }
    });

    incomes.forEach(i => {
      if (i.month) {
        incomesMap.set(i.month, (incomesMap.get(i.month) || 0) + i.amount);
        allMonths.add(i.month);
      }
    });

    return Array.from(allMonths)
      .sort((a, b) => a.localeCompare(b))
      .map((monthStr) => {
        const [y, m] = monthStr.split('-');
        const date = new Date(Number(y), Number(m) - 1, 1);
        const exp = expensesMap.get(monthStr) || 0;
        const inc = incomesMap.get(monthStr) || 0;
        return {
          monthStr,
          label: format(date, 'MMM yy'),
          expenses: exp,
          incomes: inc,
          profit: inc - exp
        };
      });
  }, [expenses, incomes]);

  return (
    <div className="space-y-6 pb-8">
      <h2 className="text-2xl font-bold text-white mb-6">{t('statistics')}</h2>

      {/* Yearly Summary */}
      <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-xl font-bold text-white uppercase tracking-tight">{t('yearlySummary')} ({currentYear})</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0 pt-4">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div className="space-y-1">
              <p className="text-[10px] text-[#CBD5E1] font-bold uppercase tracking-widest opacity-80">{t('yearlyIncome')}</p>
              <p className="text-xl font-black text-emerald-400 drop-shadow-[0_0_10px_rgba(16,185,129,0.3)]">
                {privacyMode ? '****' : `${yearlyIncomes.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] text-[#CBD5E1] font-bold uppercase tracking-widest opacity-80">{t('yearlyExpenses')}</p>
              <p className="text-xl font-black text-orange-400 drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                {privacyMode ? '****' : `${yearlyExpenses.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] text-[#CBD5E1] font-bold uppercase tracking-widest opacity-80">{t('yearlyProfit')}</p>
              <p className={`text-xl font-black drop-shadow-[0_0_10px_rgba(59,130,246,0.3)] ${yearlyProfit >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                {privacyMode ? '****' : `${yearlyProfit > 0 ? '+' : ''}${yearlyProfit.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {monthlyTrendData.length > 0 && (
        <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
          <CardHeader className="px-0 pt-0">
            <CardTitle className="text-lg font-bold text-white uppercase tracking-tight opacity-90">{t('monthlyTrend')}</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0 pt-4">
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrendData}>
                  <XAxis dataKey="label" stroke="rgba(255,255,255,0.3)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ backgroundColor: '#0F172A', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                    formatter={(value: number, name: string) => [
                      privacyMode ? '****' : `${value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`, 
                      name === 'expenses' ? t('totalExpenses') : name === 'incomes' ? t('totalIncome') : t('profit')
                    ]}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="incomes" fill="#10B981" radius={[4, 4, 0, 0]} name="incomes" />
                  <Bar dataKey="expenses" fill="#F59E0B" radius={[4, 4, 0, 0]} name="expenses" />
                  <Bar dataKey="profit" fill="#3B82F6" radius={[4, 4, 0, 0]} name="profit" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
      
      {currentMonthExpenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-[#CBD5E1]">
          <p>{t('noData')}</p>
        </div>
      ) : (
        <>
          <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
            <CardHeader className="px-0 pt-0">
              <CardTitle className="text-lg font-bold text-white uppercase tracking-tight opacity-90">{t('expensesByCategory')}</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0 pt-4">
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={65} outerRadius={85} paddingAngle={8}>
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(255,255,255,0.1)" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: 'rgba(255,255,255,0.1)', borderWidth: '1px', borderRadius: '16px', color: '#fff', boxShadow: '0 10px 25px rgba(0,0,0,0.4)' }}
                      itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                      formatter={(value: number) => privacyMode ? '****' : `${value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-6">
                {categoryData.map((cat, i) => (
                  <div key={cat.name} className="flex items-center text-sm group">
                    <div className="w-3 h-3 rounded-full mr-3 shrink-0 ring-4 ring-white/5" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="truncate text-[#CBD5E1] group-hover:text-white transition-colors font-medium tracking-tight">{cat.name}</span>
                    <span className="ml-auto font-bold text-white/90">
                      {privacyMode ? '****' : `${cat.value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-6 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
            <CardHeader className="px-0 pt-0">
              <CardTitle className="text-lg font-bold text-white uppercase tracking-tight opacity-90">{t('dailyTrend')}</CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0 pt-4">
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData}>
                    <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      contentStyle={{ backgroundColor: '#0F172A', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                      formatter={(value: number) => [privacyMode ? '****' : `${value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`, t('amount')]}
                      labelFormatter={(label) => `${t('date')} ${label}`}
                    />
                    <Bar dataKey="amount" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
