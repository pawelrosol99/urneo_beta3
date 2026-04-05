# 📏 Konwencje Kodowania — Urneo

## Nazewnictwo i struktura

### Pliki
```
modules/[moduł]/[moduł].actions.ts    → Server Actions (mutacje i fetche)
modules/[moduł]/[moduł].service.ts    → Logika biznesowa (pure functions)
modules/[moduł]/[moduł].types.ts      → Typy TypeScript
modules/[moduł]/[moduł].hooks.ts      → React hooks (opcjonalnie)
```

### Nazewnictwo funkcji
```typescript
// Server Actions — zawsze kończą się 'Action'
createFuneralAction(data: CreateFuneralInput)
updateFuneralAction(id: string, data: UpdateFuneralInput)
deleteFuneralAction(id: string)
getFuneralAction(id: string)
getFuneralsAction(branchId: string)

// Service functions — logika biznesowa
calculatePayrollForPeriod(periodId: string)
generateWorkSessions(assignment: ShiftAssignment)
```

---

## Reguły Server Actions

### Szablon — każda akcja MUSI:
```typescript
'use server'

import { supabaseAdmin } from '@/lib/supabase'
import { requireAuthSession } from '@/modules/auth/auth.service'

export async function createFuneralAction(data: CreateFuneralInput) {
  // 1. Zawsze weryfikuj sesję
  const session = await requireAuthSession()
  
  // 2. Weryfikuj dostęp do branch_id
  if (!session.branch_id) throw new Error('Brak dostępu do oddziału')
  
  // 3. Zawsze filtruj po branch_id (izolacja danych!)
  const { data: result, error } = await supabaseAdmin
    .from('funerals')
    .insert({
      ...data,
      branch_id: session.branch_id,    // ZAWSZE ustawiaj branch_id z sesji!
      company_id: session.company_id,   // ZAWSZE ustawiaj company_id z sesji!
    })
    .select()
    .single()
  
  if (error) throw new Error(error.message)
  
  // 4. Revalidate jeśli potrzebne
  revalidatePath('/dashboard')
  
  return result
}
```

### Zakaz w Server Actions
- NIE używaj `anon` klienta Supabase
- NIE ufaj danym `branch_id` z formularza klienta — zawsze bierz z sesji
- NIE zapisuj danych bez `branch_id`/`company_id`

---

## Autentykacja i autoryzacja

### `requireAuth()` vs `requireAuthSession()`

```typescript
// requireAuth() — pobiera pełny user object z DB (dane osobowe + role)
// Używaj w Server Components gdy potrzebujesz danych usera
const user = await requireAuth()
// user.companyRoles - UWAGA: mogą być nieaktualne (z JWT)!

// requireAuthSession() — pobiera tylko dane z JWT (szybsze)
// Używaj gdy potrzebujesz tylko user.id, user.branch_id, user.company_id
const session = await requireAuthSession()
// session.id, session.branch_id, session.company_id - z JWT
```

### Sprawdzanie ról — zasada
```typescript
// ❌ ŹLE — JWT może być nieaktualny
const adminRole = user.companyRoles?.find(r => r.role === 'ADMIN')

// ✅ DOBRZE — zawsze świeże dane z DB
const { data: adminRole } = await supabaseAdmin
  .from('user_company_roles')
  .select('*')
  .eq('user_id', session.id)
  .eq('role', 'ADMIN')
  .is('branch_id', null)
  .order('created_at', { ascending: false })
  .maybeSingle()
```

---

## Izolacja danych Multitenancy

### Zasada #1 — Filtrowanie
Każde zapytanie do DB (poza SUPERADMIN) MUSI mieć filtr:
```typescript
.eq('branch_id', session.branch_id)
// lub
.eq('company_id', session.company_id)
```

### Zasada #2 — Wstawianie
Każdy INSERT dla danych oddziału MUSI zawierać:
```typescript
.insert({
  ...data,
  branch_id: session.branch_id,    // z sesji, nie z formularza!
  company_id: session.company_id,   // z sesji, nie z formularza!
})
```

### Zasada #3 — Superadmin
Superadmin może czytać wszystko bez filtrów. Sprawdzaj:
```typescript
if (session.global_role === 'SUPERADMIN') {
  // Pełny dostęp
} else {
  // Filtruj po branch_id
}
```

---

## Komponenty UI

### Prymitywy (src/components/ui/)
| Komponent | Użycie |
|-----------|--------|
| `Button` | Przyciski (variant: default/ghost/outline/destructive) |
| `Input` | Pola tekstowe (z label prop) |
| `Modal` | Modalne okna dialogowe |
| `Badge` | Etykiety statusów |
| `Tabs` | Zakładki |

### Zasady stylowania
```
- Używaj zmienne CSS (--color-primary, --color-background itp.)
- Klasy Tailwind prefixowane z wariantu: hover:, focus:, dark:
- Nie używaj inline styles (wyjątek: dynamiczne kolory z backendu)
- Rozmiary fontów: text-xs, text-sm (główny), text-base (nagłówki)
- Zaokrąglenia: rounded-lg (karty), rounded-xl (modalne)
```

---

## Numery rekordów

Wszystkie główne encje mają numery generowane automatycznie:
```
Firmy:     F-XXXXX  (company_number)
Oddziały:  B-XXXXX  (branch_number)
Użytkownicy: U-XXXXX (user_number)
Pogrzeby:  F-XXXXX  (funeral_number)
Kremacje:  K-XXXXX  (cremation_number)
Zamówienia: ZAM-XXXXX (order_number)
Koszyki:   KS-XXXXX  (cart_number)
Pojazdy:   P-XXXXX   (vehicle_number)
```
Generowane jako `'PREFIKS-' || floor(random() * 99999)`.

---

## Obsługa błędów

```typescript
// Pattern dla Server Actions
try {
  const { data, error } = await supabaseAdmin.from('...').select()
  if (error) throw new Error(error.message)
  return data
} catch (err) {
  // W przypadku krytycznych błędów rzucaj dalej
  // W Server Actions Next.js obsługuje boundary
  throw err
}
```

---

## Konwencje TypeScript

```typescript
// Typy wejściowe akcji — zawsze zdefiniowane w modelu
type CreateFuneralInput = {
  deceased_first_name: string
  deceased_last_name: string
  // ...
}

// Nigdy `any` w argumentach funkcji publicznych
// Używaj `any` tylko dla danych z Supabase (dopóki nie mamy generated types)

// Generowane typy Supabase (cmd: npm run generate-types)
// Plik: src/types/database.types.ts
```

---

## Polling i refetch

**Znany problem**: Dashboard i CompanyPanel mają polling co ~5 sekund.

```typescript
// Wzorzec polling (unikaj gdzie możliwe)
useEffect(() => {
  const interval = setInterval(loadData, 5000)
  return () => clearInterval(interval)
}, [])

// Lepiej: Supabase Realtime (docelowo)
const subscription = supabaseClient
  .channel('work_sessions')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'work_sessions' }, handler)
  .subscribe()
```

---

## Easy Backup Log

Po każdej zmianie kodu dopisz do `.easy_backup/ai_changes.md`:
```
N. YYYY-MM-DD HH:MM - Opis co zostało zmienione
```
