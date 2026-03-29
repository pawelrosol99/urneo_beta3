import { NextResponse } from 'next/server';

/**
 * Obsługa GET /tailwindcss – żądanie często wysyłane przez rozszerzenia
 * (np. Tailwind IntelliSense). Zwracamy 204, żeby nie generować 404 i nie blokować.
 */
export function GET() {
  return new NextResponse(null, { status: 204 });
}
