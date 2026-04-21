import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileDown, Loader2 } from 'lucide-react';
import { useExpenses } from '@/src/hooks/useExpenses';
import { useIncomes } from '@/src/hooks/useIncomes';
import { auth } from '@/src/lib/firebase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { useLanguage } from '@/src/lib/i18n';

export function ExportPDF() {
  const { expenses } = useExpenses(auth.currentUser?.uid);
  const { incomes } = useIncomes(auth.currentUser?.uid);
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useLanguage();
  
  const generateMonths = () => {
    const months = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = format(d, 'yyyy-MM');
      // Using simple format for now, could be translated better
      const label = format(d, 'MMMM yyyy');
      months.push({ value, label });
    }
    return months;
  };

  const availableMonths = generateMonths();
  const [selectedMonth, setSelectedMonth] = useState(availableMonths[0].value);

  const generatePDF = () => {
    const filteredExpenses = expenses.filter(e => e.month === selectedMonth);
    const filteredIncomes = incomes.filter(i => i.month === selectedMonth);
    
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalIncomes = filteredIncomes.reduce((sum, i) => sum + i.amount, 0);
    const balance = totalIncomes - totalExpenses;

    const monthLabel = availableMonths.find(m => m.value === selectedMonth)?.label || selectedMonth;

    const doc = new jsPDF();

    // Colors
    const primaryColor = [124, 58, 237]; // #7c3aed
    const textColor = [40, 40, 40];
    const lightGray = [150, 150, 150];
    const greenColor = [16, 185, 129];
    const redColor = [239, 68, 68];

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(t('appTitle'), 14, 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(14);
    doc.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.text(t('monthlyReport'), 14, 30);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(`${t('month')}: ${monthLabel}`, 14, 40);

    let currentY = 45;

    // Incomes Table
    if (filteredIncomes.length > 0) {
      doc.setFontSize(14);
      doc.setTextColor(greenColor[0], greenColor[1], greenColor[2]);
      doc.text(t('income'), 14, currentY);
      currentY += 5;

      const incomeData = filteredIncomes.map(i => {
        let dateStr = '';
        if (i.date) {
          let d = i.date.toDate ? i.date.toDate() : new Date(i.date);
          dateStr = format(d, 'dd/MM/yyyy');
        }
        return [dateStr, t(i.category as any) || i.category, `${i.amount.toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`];
      });

      autoTable(doc, {
        startY: currentY,
        head: [[t('date'), t('category'), `${t('amount')} (€)`]],
        body: incomeData,
        theme: 'grid',
        headStyles: { fillColor: greenColor as [number, number, number], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { font: 'helvetica', fontSize: 11, cellPadding: 5 },
        alternateRowStyles: { fillColor: [245, 250, 245] },
        columnStyles: { 0: { cellWidth: 40 }, 1: { cellWidth: 'auto' }, 2: { cellWidth: 40, halign: 'right' } }
      });
      currentY = (doc as any).lastAutoTable.finalY + 15;
    }

    // Expenses Table
    if (filteredExpenses.length > 0) {
      doc.setFontSize(14);
      doc.setTextColor(redColor[0], redColor[1], redColor[2]);
      doc.text(t('expensesFor').replace(' për', ''), 14, currentY);
      currentY += 5;

      const expenseData = filteredExpenses.map(e => {
        let dateStr = '';
        if (e.date) {
          let d = e.date.toDate ? e.date.toDate() : new Date(e.date);
          dateStr = format(d, 'dd/MM/yyyy');
        }
        return [dateStr, e.category || t('uncategorized'), `${e.amount.toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`];
      });

      autoTable(doc, {
        startY: currentY,
        head: [[t('date'), t('category'), `${t('amount')} (€)`]],
        body: expenseData,
        theme: 'grid',
        headStyles: { fillColor: redColor as [number, number, number], textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { font: 'helvetica', fontSize: 11, cellPadding: 5 },
        alternateRowStyles: { fillColor: [250, 245, 245] },
        columnStyles: { 0: { cellWidth: 40 }, 1: { cellWidth: 'auto' }, 2: { cellWidth: 40, halign: 'right' } }
      });
      currentY = (doc as any).lastAutoTable.finalY + 15;
    }

    // Summary
    doc.setFontSize(12);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.text(`${t('totalIncome')}: ${totalIncomes.toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2})} €`, 196, currentY, { align: 'right' });
    currentY += 8;
    doc.text(`${t('totalExpenses')}: ${totalExpenses.toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2})} €`, 196, currentY, { align: 'right' });
    currentY += 10;
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    if (balance >= 0) {
      doc.setTextColor(greenColor[0], greenColor[1], greenColor[2]);
    } else {
      doc.setTextColor(redColor[0], redColor[1], redColor[2]);
    }
    doc.text(`${t('balance')}: ${balance > 0 ? '+' : ''}${balance.toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2})} €`, 196, currentY, { align: 'right' });

    return { doc, fileNameMonth: monthLabel.replace(' ', '-') };
  };

  const handlePreview = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 100));
    try {
      const { doc } = generatePDF();
      doc.output('dataurlnewwindow');
    } catch (error) {
      console.error("Error generating PDF preview:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      const { doc, fileNameMonth } = generatePDF();
      doc.save(`Raporti-${fileNameMonth}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-[#1E293B]/80 backdrop-blur-md border border-[rgba(255,255,255,0.08)] rounded-3xl p-4 shadow-[0_10px_40px_rgba(0,0,0,0.3)]">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-purple-500/20 rounded-xl">
            <FileDown className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-white text-base font-medium">Eksporto si PDF</h3>
            <p className="text-[#CBD5E1] text-xs">Shkarko raportin mujor</p>
          </div>
        </div>

        <div className="space-y-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth} disabled={isLoading}>
            <SelectTrigger className="w-full bg-[#0F172A]/50 border-[rgba(255,255,255,0.08)] text-white h-12 rounded-xl focus:ring-purple-500 focus:shadow-[0_0_15px_rgba(128,0,255,0.3)]">
              <SelectValue placeholder="Zgjidh muajin" />
            </SelectTrigger>
            <SelectContent className="bg-[#1E293B] border-[rgba(255,255,255,0.08)] text-white">
              {availableMonths.map(m => (
                <SelectItem key={m.value} value={m.value} className="focus:bg-purple-500/20 focus:text-purple-300">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-2">
            <Button 
              onClick={handlePreview}
              disabled={isLoading}
              variant="outline"
              className="flex-1 h-12 rounded-xl border-[rgba(255,255,255,0.2)] text-[#CBD5E1] hover:text-white hover:bg-[#0F172A]/50"
            >
              {t('previewPDF')}
            </Button>
            <Button 
              onClick={handleExport}
              disabled={isLoading}
              className="flex-1 h-12 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white shadow-[0_8px_20px_rgba(128,0,255,0.3)] hover:shadow-[0_8px_25px_rgba(128,0,255,0.5)] border-none transition-all"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              ) : (
                <FileDown className="w-5 h-5 mr-2" />
              )}
              {t('exportPDF')}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
