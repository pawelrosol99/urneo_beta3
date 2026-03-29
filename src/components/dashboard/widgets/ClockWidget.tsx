'use client';

import { useEffect, useState } from 'react';
import { Clock as ClockIcon, Calendar } from 'lucide-react';

export function ClockWidget() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString('pl-PL', { 
    hour: '2-digit', 
    minute: '2-digit',
    second: '2-digit'
  });

  const dayName = time.toLocaleDateString('pl-PL', { weekday: 'long' });
  const formattedDate = time.toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="h-full flex flex-col justify-center items-center text-center p-6 bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl border border-primary/10">
      <div className="flex items-center gap-2 text-primary/60 mb-2">
        <ClockIcon className="w-4 h-4" />
        <span className="text-[10px] font-bold uppercase tracking-widest">{dayName}</span>
      </div>
      
      <div className="text-5xl font-black tracking-tighter text-foreground tabular-nums mb-1">
        {formattedTime}
      </div>
      
      <div className="flex items-center gap-2 text-muted-foreground">
        <Calendar className="w-3.5 h-3.5" />
        <span className="text-sm font-medium">{formattedDate}</span>
      </div>
    </div>
  );
}
