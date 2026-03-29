'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function NoticesAddPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/notices?add=1');
  }, [router]);
  return (
    <div className="flex justify-center items-center min-h-[40vh]">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
