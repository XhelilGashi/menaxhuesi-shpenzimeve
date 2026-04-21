import { format, subMonths, startOfMonth } from 'date-fns';
import { formatMonthYear } from '@/src/lib/dateUtils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface MonthPickerProps {
  selectedMonth: string;
  onChange: (month: string) => void;
}

export function MonthPicker({ selectedMonth, onChange }: MonthPickerProps) {
  // Generate last 12 months
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(startOfMonth(new Date()), i);
    return {
      value: format(date, 'yyyy-MM'),
      label: formatMonthYear(date),
    };
  });

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-[#CBD5E1]">Zgjidh Muajin:</span>
      <Select value={selectedMonth} onValueChange={onChange}>
        <SelectTrigger className="w-[180px] rounded-full bg-white/[0.05] backdrop-blur-[10px] border border-white/10 shadow-sm text-white focus:ring-purple-500 focus:shadow-[0_0_15px_rgba(128,0,255,0.3)]">
          <SelectValue placeholder="Zgjidh muajin" />
        </SelectTrigger>
        <SelectContent className="bg-[#1E293B] border-[rgba(255,255,255,0.08)] rounded-xl shadow-xl text-white">
          {months.map((m) => (
            <SelectItem key={m.value} value={m.value} className="focus:bg-purple-500/20 focus:text-purple-300 rounded-lg cursor-pointer transition-colors">
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
