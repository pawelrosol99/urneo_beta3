export function getBillingCycleDates(year: number, month: number, startDay: number) {
  // month is 1-12
  // We want the start date to be: year, month-1 (0-indexed), startDay.
  // We want the end date to be exactly before startDay of the NEXT month.
  
  // JS Date handles month overflow automatically (e.g. month=12 -> next year Jan)
  // However, day overflow (e.g. Feb 31 -> Mar 3) is a bit tricky. 
  // We'll calculate the true starting date. If startDay > days in month, we'll cap it.
  
  function getSafeDate(y: number, m: number, d: number, endOfDay: boolean = false) {
    const lastDayOfMonth = new Date(y, m + 1, 0).getDate();
    const safeDay = Math.min(d, lastDayOfMonth);
    if (endOfDay) {
      return new Date(y, m, safeDay, 23, 59, 59, 999);
    }
    return new Date(y, m, safeDay, 0, 0, 0, 0);
  }

  const startDate = getSafeDate(year, month - 1, startDay);
  
  // End date is one day before startDay of NEXT month
  // We can just construct startDay of next month, then subtract 1 millisecond.
  // Safe next month day:
  let nextYear = year;
  let nextMonth = month; // which is month-1 + 1
  if (nextMonth > 11) {
    nextYear++;
    nextMonth = 0;
  }
  
  const rawNextMonthStart = getSafeDate(nextYear, nextMonth, startDay);
  const endDate = new Date(rawNextMonthStart.getTime() - 1); // 1ms before

  return {
    startDate,
    endDate,
    startDateIso: startDate.toISOString(),
    endDateIso: endDate.toISOString(),
  };
}
