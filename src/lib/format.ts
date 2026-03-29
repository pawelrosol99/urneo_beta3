const MONTHS_PL = [
  'stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia',
];

export function formatDatePL(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getDate()} ${MONTHS_PL[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTimePL(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTimePL(dateStr: string): string {
  return `${formatDatePL(dateStr)}, ${formatTimePL(dateStr)}`;
}

export function formatPLN(value: number): string {
  return `${value.toFixed(2)} PLN`;
}
