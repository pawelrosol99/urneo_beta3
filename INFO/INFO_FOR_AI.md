# 🤖 INFO DLA AI — Urneo SaaS Platform

> Przeczytaj ten plik JAKO PIERWSZY przed każdą sesją pracy. Zawiera esencję całego systemu.

---

## Czym jest Urneo?

Urneo to **multitenant SaaS** dla branży pogrzebowej i krematoryjnej w Polsce. Firmy (tenants) wykupują subskrypcje, zakładają konto, zarządzają oddziałami i pracownikami. Superadmin zarządza całą platformą.

---

## Stack technologiczny

| Warstwa | Technologia |
|---------|-------------|
| Framework | Next.js 15 (App Router) |
| Baza danych | Supabase (PostgreSQL) |
| Auth | Custom JWT via NextAuth.js v4 |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Server Actions | `'use server'` — WSZYSTKIE mutacje DB |
| Admin klient DB | `supabaseAdmin` (service_role key, pomija RLS) |

---

## Kluczowe zasady architektoniczne

### 1. Izolacja Tenantów (Multitenancy)
- Każda firma jest oddzielnym tenantem
- Wszystkie tabele mają `branch_id` lub `company_id` jako klucz izolacji
- **Reguła bezwzględna**: przed każdym zapytaniem sprawdź `branch_id` z sesji użytkownika
- `supabaseAdmin` (service_role) musi zawsze filtrować po `branch_id`/`company_id` też!

### 2. Autentykacja — WAŻNE
- NIE używamy Supabase Auth
- Używamy **NextAuth.js v4** z własnym `credentials` providerem
- Hasła: `bcrypt` hash w tabeli `users.password_hash`
- JWT zawiera: `id`, `email`, `global_role`, `company_id`, `branch_id`, `companyRoles[]`, `shopRoles[]`
- **PROBLEM ZNANY**: JWT jest cachowany od logowania — po zmianie ról użytkownika JWT jest stary
- **Rozwiązanie**: Strony serwerowe (Server Components) używają `supabaseAdmin` do pobierania świeżych ról z DB zamiast z JWT
- Przykład: `CompanyPanelPage` pobiera adminRole z DB, nie z `user.companyRoles`

### 3. Server Actions = jedyna warstwa mutacji
- Każda zmiana stanu → Server Action w `modules/[moduł]/[moduł].actions.ts`
- NIE piszemy API routes dla mutacji
- Używamy `supabaseAdmin` (nie anon client) bo RLS jest wyłączone na większości tabel

### 4. Hierarchia danych
```
SUPERADMIN (global)
  └── Company (firma)
       ├── Branch (oddział) ← główny tenant
       │    ├── Workers (pracownicy)
       │    ├── Work Sessions (sesje pracy)
       │    ├── Funerals (pogrzeby)
       │    ├── Cremations (kremacje)
       │    ├── Orders (zamówienia)
       │    └── ...
       └── Shop (sklep) [oddzielny kontener]
```

---

## Role użytkowników

| Rola | Gdzie | Uprawnienia |
|------|-------|-------------|
| `SUPERADMIN` | `users.global_role` | Widzi wszystko, panel superadmin |
| `ADMIN` | `user_company_roles.role` + `branch_id=null` | Panel firmy (`/company/panel`) |
| `WORKER` | `user_company_roles.role` + `branch_id=UUID` | Panel oddziału (`/branch/panel`) |
| Sklep | `user_shop_roles` | Panel sklepu |

**Zasada**: Użytkownik może mieć WIELE ról (w różnych firmach), ale `users.company_id` i `users.branch_id` to jego **aktywny kontekst**.

---

## System Subskrypcji (zaktualizowany 2026-04-04)

### 4 typy subskrypcji
| Typ | branch_type | Widoczne zakładki | Łączenie |
|-----|-------------|-------------------|----------|
| FIRMA | FIRMA | Pogrzeby ✅, Kremacje ❌ | Z KREMATORIUM ✅ |
| KREMATORIUM | KREMATORIUM | Pogrzeby ❌, Kremacje ✅ | Z FIRMA ✅ |
| FIRMA + KREMATORIUM | FIRMA_KREMATORIUM | Pogrzeby ✅, Kremacje ✅ | — |
| SKLEP | — | Panel sklepu | Nie łączy się |

### Klucze architektury subskrypcji
- **`company_subscriptions`** — tabela z wieloma subskrypcjami per firma (daty, status, plan_id)
- **`branches.branch_type`** — FIRMA | KREMATORIUM | FIRMA_KREMATORIUM (steruje nawigacją!)
- `is_crematorium` — **deprecated**, używaj `branch_type`
- Admin może oznaczyć każdy oddział niezależnie (FIRMA/KREMATORIUM/OBE)
- Dokupienie krematorium: `addSubscriptionToCompanyAction()` → zmień `branch_type` oddziału przez `updateBranchTypeAction()`

---

## Ścieżki aplikacji (routing)

```
/                   → Landing page
/login              → Logowanie
/register           → Rejestracja
/store              → Urneo Store (wybór subskrypcji)
/company/setup      → Formularz tworzenia firmy (po wyborze sub.)
/company/panel      → Panel ADMINA firmy
/branch/panel       → Panel PRACOWNIKA oddziału
/dashboard          → Dashboard (branch)
/superadmin         → Panel Superadmina
/profile            → Profil użytkownika
/orders             → Zamówienia
/shop               → Sklep/Magazyn
```

---

## Klucze do DB

- `SUPABASE_URL` — URL projektu
- `SUPABASE_ANON_KEY` — klucz publiczny (nie używamy do mutacji)
- `SUPABASE_SERVICE_ROLE_KEY` — klucz admin (używamy do wszystkich operacji przez `supabaseAdmin`)

**Projekt Supabase**: `wnklbbvapcfeyvflktcm`

---

## Pliki kluczowe

| Plik | Rola |
|------|------|
| `src/lib/auth.ts` | Konfiguracja NextAuth, JWT callback |
| `src/lib/supabase.ts` | Klienty Supabase (anon + admin) |
| `src/modules/auth/auth.service.ts` | `requireAuth()`, `requireAuthSession()` |
| `src/modules/[X]/[X].actions.ts` | Server Actions każdego modułu |
| `src/app/company/panel/page.tsx` | Panel admina firmy (czyta role z DB) |
| `src/app/branch/panel/page.tsx` | Panel oddziału |
| `src/app/superadmin/` | Panel Superadmina |

---

## Znane gotchas i pułapki

1. **JWT stale after company creation** → Zawsze czytaj role z DB (supabaseAdmin), nie z `user.companyRoles`
2. **FK constraint przy usuwaniu usera** → Wyzeruj `cremations.created_by_user_id` przed DELETE users
3. **Ambiguous relationship companies↔subscription_plans** → Użyj jawnej nazwy FK: `companies_subscription_plan_id_fkey`
4. **RLS**: Większość tabel ma RLS wyłączone — używamy supabaseAdmin + ręczna izolacja po branch_id
5. **Polling**: Dashboard i CompanyPanel mają agresywny polling (~5s) — może przeciążyć DB przy wielu użytkownikach

---

## Inne pliki INFO

- `ARCHITEKTURA.md` — Pełna architektura systemu i moduły
- `DB_RELATION.md` — Schemat bazy danych i relacje
- `CONVENTIONS.md` — Konwencje kodowania
- `TODO_LOG.md` — Log zadań: co zrobiono, co zostało
