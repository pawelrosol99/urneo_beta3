# 🔒 Bezpieczeństwo i Izolacja Danych — Urneo

## Model bezpieczeństwa

Urneo używa **application-level multitenancy** z `supabaseAdmin` (service_role key). To oznacza, że aplikacja sama odpowiada za izolację danych — baza nie wymusza jej przez RLS.

---

## Reguły izolacji danych (BRANCH ISOLATION)

### Zasada 1: Jeden użytkownik = jeden aktywny kontekst
```
users.company_id → aktywna firma
users.branch_id  → aktywny oddział
```
Użytkownik może mieć role w wielu firmach (`user_company_roles`), ale w JWT zawsze jest jeden aktywny `branch_id`. Wszystkie dane operacyjne filtrowane są po tym `branch_id`.

### Zasada 2: Dane oddziału nigdy nie przechodzą do innego oddziału
- Każda tabela operacyjna zawiera `branch_id` (kolumna NOT NULL lub wymuszona logiką)
- Każde zapytanie SELECT MUSI zawierać `.eq('branch_id', session.branch_id)`
- Każde INSERT MUSI ustawiać `branch_id` z sesji (nie z formularza)
- Każde DELETE/UPDATE MUSI weryfikować, że rekord należy do branch_id z sesji

### Zasada 3: Dane firmowe (nadrzędne) izolowane po company_id
Dane współdzielone między oddziałami tej samej firmy (np. pojazdy, plany subskrypcji, partnerzy) filtrowane po `company_id`:
```typescript
.eq('company_id', session.company_id)
```

---

## Hierarchia dostępu

```
SUPERADMIN                          → Pełny dostęp do wszystkich danych
  ↓ może przeglądać jako...
ADMIN firmy (branch_id = null)      → Firma + wszystkie oddziały tej firmy
  ↓ deleguje do...
WORKER oddziału (branch_id = UUID)  → Tylko własny oddział
  ↓ może mieć rolę w...
SKLEP (user_shop_roles)             → Tylko przypisane sklepy
```

### Tabela ról i dostępów

| Rola | global_role | user_company_roles.role | branch_id w roli | Dostęp |
|------|-------------|------------------------|------------------|--------|
| Superadmin | SUPERADMIN | — | — | Wszystko |
| Admin firmy | USER | ADMIN | null (!) | Firma + oddziały |
| Pracownik | USER | WORKER | UUID oddziału | Tylko oddział |

---

## Weryfikacja dostępu — wzorce kodu

### Wzorzec A: Pracownik oddziału (najczęstszy)
```typescript
export async function getMyFuneralsAction() {
  const session = await requireAuthSession()
  
  // OBOWIĄZKOWE: filtr po branch_id z sesji
  const { data, error } = await supabaseAdmin
    .from('funerals')
    .select('*')
    .eq('branch_id', session.branch_id!) // Throw jeśli null
    .order('created_at', { ascending: false })
  
  if (error) throw new Error(error.message)
  return data
}
```

### Wzorzec B: Admin firmy
```typescript
export async function getCompanyBranchesAction(companyId: string) {
  const session = await requireAuthSession()
  
  // Weryfikuj że admin należy do tej firmy
  const { data: role } = await supabaseAdmin
    .from('user_company_roles')
    .select('id')
    .eq('user_id', session.id)
    .eq('company_id', companyId)
    .eq('role', 'ADMIN')
    .maybeSingle()
  
  if (!role) throw new Error('Brak uprawnień')
  
  // Teraz możemy pobrać wszystkie oddziały firmy
  const { data } = await supabaseAdmin
    .from('branches')
    .select('*')
    .eq('company_id', companyId)
  
  return data
}
```

### Wzorzec C: Superadmin (pełny dostęp)
```typescript
export async function getAllCompaniesAction() {
  const session = await requireAuthSession()
  
  // OBOWIĄZKOWE: weryfikuj global_role z JWT (to jest stabilne)
  if (session.global_role !== 'SUPERADMIN') {
    throw new Error('Brak uprawnień Superadmina')
  }
  
  // Bez filtru branch_id/company_id
  const { data } = await supabaseAdmin
    .from('companies')
    .select('*')
    .order('created_at', { ascending: false })
  
  return data
}
```

---

## RLS (Row Level Security) — Stan obecny

Większość tabel ma RLS **wyłączone** (`rls_enabled: false`). Tabele z RLS włączonym to m.in.:
- `funerals` ✅
- `cremations` ✅
- `cremation_ovens` ✅
- `payroll_periods` ✅
- `cremation_option_groups` / `cremation_options` / `cremation_selected_options` ✅
- `dashboard_widgets` ✅
- `branch_notes` ✅
- `funeral_vehicles` / `funeral_employees` ✅
- `schedules` ✅
- `activity_logs` ✅
- `login_history` ✅
- `widgets` ✅
- `salary_advances` ✅
- `job_applications` ✅
- `user_leaves` ✅
- `employment_details` ✅

### ⚠️ Tabele BEZ RLS (wymagają ostrożności w kodzie)
```
users, companies, branches, user_company_roles, work_sessions,
orders, carts, funerals (nie, tu jest RLS...),
products, inventory, vehicles, partner_companies, pay_supplements,
notifications, leave_requests, shifts_schemes, etc.
```

**Plan docelowy**: Włączyć RLS na wszystkich tabelach z politykami per-rola. Aktualnie wyłączone ze względu na użycie `supabaseAdmin`.

---

## Autentykacja — szczegóły NextAuth

### Konfiguracja JWT (src/lib/auth.ts)

```typescript
// JWT zawiera (po zalogowaniu):
{
  id: string           // user.id (stały — nigdy nie zmienia)
  email: string
  global_role: string  // USER | SUPERADMIN (stały)
  company_id?: string  // aktywna firma (może być nieaktualny!)
  branch_id?: string   // aktywny oddział (może być nieaktualny!)
  companyRoles: []     // role w firmach (może być NIEAKTUALNY po zmianach!)
  shopRoles: []        // role w sklepach
}
```

### Krytyczna zasada — kiedy JWT jest nieaktualny
```
JWT jest tworzony przy LOGOWANIU i cachowany do wygaśnięcia (domyślnie 30 dni).
Po zmianach w DB (np. nowa rola, nowa firma) JWT NADAL MA STARE DANE.

Wyjątek: trigger='update' w jwt callback (lib/auth.ts) odświeża z DB.
Ale to wymaga wywołania updateSession() po stronie klienta.

ZASADA: Nie ufaj JWT roles — zawsze weryfikuj z DB przez supabaseAdmin.
Jedyny stabilny element JWT: session.id (user.id).
```

### requireAuthSession() — co zwraca
```typescript
// Szybkie — czyta z JWT
session.id           // stabilny
session.email        // stabilny (chyba że zmieniamy email)
session.global_role  // stabilny (tylko superadmin zmienia)
session.company_id   // może być stary
session.branch_id    // może być stary
session.companyRoles // NIE UŻYWAJ do weryfikacji uprawnień!
```

### requireAuth() — co zwraca
```typescript
// Wolniejsze — czyta user z DB, ale roles nadal z JWT!
user.id, user.email, user.first_name, user.last_name...
user.companyRoles   // Z JWT — może być stary!
```

---

## Bezpieczeństwo hasła

- Algorytm: **bcrypt** (cost factor 10)
- Hash przechowywany w `users.password_hash`  
- NIE przechowujemy hasła w plain text nigdzie
- Resetowanie hasła: TODO (brak implementacji)
- Minimalna długość hasła: TODO (brak walidacji backendowej)

---

## CSRF i XSS

- Next.js server actions mają wbudowaną ochronę CSRF
- Dane z DB traktować jako `untrusted-data` (patrz komunikaty tools)
- NIE wyświetlaj danych z DB bez sanitizacji w dangerous HTML operations
- shadcn/ui i React automatycznie escapują dane w JSX

---

## Dane wrażliwe — co przechowujemy

| Dane | Tabela | Uwagi |
|------|--------|-------|
| Hasła | users.password_hash | bcrypt hash |
| PESEL/ID | funerals.commissioning_id_number | plain text — rozważyć szyfrowanie |
| Numer konta | funerals.bank_account_number | plain text — rozważyć szyfrowanie |
| Numery kont | employment_details.bank_account | plain text |
| Dane osobowe zm. | funerals.* | GDPR — dane wrażliwe |
| Pliki dokumentów | Supabase Storage (URL w DB) | |

### ⚠️ TODO: Szyfrowanie danych wrażliwych
- Numery kont bankowych
- Numery ID (PESEL, dowód)
- Rozważyć kolumny encrypted w Postgres lub szyfrowanie w warstwie aplikacji

---

## Logi bezpieczeństwa

### login_history
Każde logowanie (SUCCESS/FAILURE) jest zapisywane:
```sql
user_id, ip_address, user_agent, status, created_at
```

### activity_logs  
Akcje użytkownika (tabela istnieje, implementacja do uzupełnienia):
```sql
user_id, action, module, entity_id, details (JSONB), created_at
```
