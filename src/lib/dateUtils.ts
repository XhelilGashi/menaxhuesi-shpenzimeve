export const monthsSQ = [
  "Janar",
  "Shkurt",
  "Mars",
  "Prill",
  "Maj",
  "Qershor",
  "Korrik",
  "Gusht",
  "Shtator",
  "Tetor",
  "Nëntor",
  "Dhjetor"
];

export function getMonthName(date: Date | string): string {
  if (typeof date === 'string' && date.length >= 7) {
    // Handle 'yyyy-MM' or 'yyyy-MM-dd' strings safely to avoid timezone shifts
    const parts = date.split('-');
    if (parts.length >= 2) {
      const monthIndex = parseInt(parts[1], 10) - 1;
      if (monthIndex >= 0 && monthIndex <= 11) {
        return monthsSQ[monthIndex];
      }
    }
  }
  const d = new Date(date);
  return monthsSQ[d.getMonth()];
}

export function formatMonthYear(date: Date | string): string {
  if (typeof date === 'string' && date.length >= 7) {
    const parts = date.split('-');
    if (parts.length >= 2) {
      const monthIndex = parseInt(parts[1], 10) - 1;
      const year = parts[0];
      if (monthIndex >= 0 && monthIndex <= 11) {
        return `${monthsSQ[monthIndex]} ${year}`;
      }
    }
  }
  const d = new Date(date);
  const month = monthsSQ[d.getMonth()];
  const year = d.getFullYear();
  return `${month} ${year}`;
}
