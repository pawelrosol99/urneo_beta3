# 🏗️ Architektura Systemu Urneo

## Przegląd

Urneo to wielopoziomowy SaaS multitenant. Każda firma (tenant) funkcjonuje niezależnie w ramach jednej wspólnej bazy danych, z izolacją po `company_id` i `branch_id`.

---

## Struktura katalogów

```
src/
├── app/                    # Next.js App Router (strony i layouty)
│   ├── api/               # Endpointy (auth/session, GUS)
│   ├── company/           # Panel firmy (admin)
│   ├── branch/            # Panel oddziału (pracownicy)
│   ├── dashboard/         # Dashboard ogólny
│   ├── superadmin/        # Panel superadmina
│   ├── store/             # Urneo Store (zakup subskrypcji)
│   ├── login/             # Logowanie
│   ├── register/          # Rejestracja
│   └── profile/           # Profil użytkownika
│
├── modules/               # Logika biznesowa (33 moduły)
│   ├── auth/             # requireAuth, requireAuthSession
│   ├── companies/        # Zarządzanie firmami
│   ├── branches/         # Zarządzanie oddziałami
│   ├── work-sessions/    # Sesje pracy (clock-in/out)
│   ├── payroll/          # Moduł płac i rozliczeń
│   ├── funerals/         # Zarządzanie pogrzebami
│   ├── cremations/       # Zarządzanie kremacjami
│   ├── orders/           # Zamówienia ze sklepów
│   ├── notifications/    # System powiadomień
│   ├── leave-requests/   # Wnioski urlopowe
│   ├── employees/        # Zarządzanie pracownikami
│   ├── superadmin/       # Akcje superadmina
│   └── ...
│
├── components/            # Komponenty UI
│   ├── ui/               # Prymitywy (Button, Input, Modal...)
│   ├── layout/           # Nawigacja, Header, Sidebar
│   └── superadmin/       # Komponenty panelu superadmina
│
├── lib/
│   ├── auth.ts           # NextAuth konfiguracja + JWT
│   └── supabase.ts       # supabaseAdmin + supabaseClient
│
└── contexts/
    └── AuthContext.tsx   # Kontekst sesji po stronie klienta
```

---

## Moduły aplikacji (33)

### Rdzeń platformy
| Moduł | Folder | Opis |
|-------|--------|------|
| Auth | `/modules/auth` | `requireAuth()`, JWT validation |
| Companies | `/modules/companies` | CRUD firm, setup wizard |
| Branches | `/modules/branches` | CRUD oddziałów |
| Users | `/modules/users` | Profile, dane pracownicze |
| Superadmin | `/modules/superadmin` | Zarządzanie platformą |

### HR i Praca
| Moduł | Opis |
|-------|------|
| `work-sessions` | Rejestracja czasu pracy (clock-in/out), sesje aktywne |
| `payroll` | Okresy rozliczeniowe, obliczanie wynagrodzeń |
| `leave-requests` | Wnioski urlopowe (VACATION/SICK_LEAVE) |
| `employees` | Dane pracownicze, zatrudnienie |
| `schedules` | Grafiki zmianowe |
| `shift-schemes` | Szablony zmian wielotygodniowych |
| `supplements` | Dodatki do wynagrodzenia |

### Operacje pogrzebowe  
| Moduł | Opis |
|-------|------|
| `funerals` | Pełne zarządzanie pogrzebami (dane zm., zleceniodawca, ZUS) |
| `cremations` | Zarządzanie kremacjami, harmonogram pieców |
| `funeral-links` | Linki kategorii dla oddziałów |
| `checklists` | Listy kontrolne dla oddziałów |

### Handel i Magazyn
| Moduł | Opis |
|-------|------|
| `orders` | Zamówienia z koszyka sklepu |
| `products` | Katalog produktów |
| `shops` | Sklepy zewnętrzne |
| `categories` | Drzewo kategorii (produkt/usługa) |

### Pozostałe
| Moduł | Opis |
|-------|------|
| `notifications` | System powiadomień in-app |
| `partners` | Firmy partnerskie i kierowcy |
| `vehicles` | Flota pojazdów |
| `documents` | Szablony dokumentów (PDF builder) |
| `themes` | Motywy kolorystyczne |
| `subscriptions` | Plany subskrypcji (store) |
| `widgets` | Widgety dashboardu (drag & drop) |

---

## Przepływ rejestracji firmy (Company Registration Flow)

```
1. /register          → Rejestracja użytkownika (email+hasło → DB)
2. /store             → Wybór planu subskrypcji (FIRMA/KREMATORIUM)
3. /company/setup     → Formularz danych firmy (NIP, nazwa, adres...)
4. createCompanyAction → Tworzy: company + branch + user_company_roles (ADMIN)
5. window.location.href = '/company/panel'
6. CompanyPanelPage   → Pobiera adminRole z DB (supabaseAdmin) → wchodzi
```

**WAŻNE**: Krok 6 używa **świeżego zapytania do DB** (nie JWT), bo JWT może mieć stare dane.

---

## Przepływ sesji pracy (Work Session Flow)

```
1. Pracownik klika "Rozpocznij dzień" → createWorkSessionAction
2. work_sessions.started_at = NOW(), ended_at = NULL (sesja aktywna)
3. Dashboard polling co N sekund → getMyGlobalActiveWorkSessionAction
4. "Zakończ dzień" → updateWorkSessionAction (ended_at = NOW())
5. Sesja zamknięta → wchodzi do periodu rozliczeniowego
```

---

## System Subskrypcji

### Typy planów
- `FIRMA` — zakład pogrzebowy (podstawowy)
- `KREMATORIUM` — krematorium (+ moduł kremacji)
- `SKLEP` — sklep zewnętrzny

### Statusy subskrypcji
- `DEMO` — domyślny przy rejestracji (14 dni free trial)
- `ACTIVE` — aktywna subskrypcja
- `EXPIRED` — wygasła
- `PAST_DUE` — zaległa płatność

---

## Panel Superadmina

### Zakładki
1. **Baza firm** — lista wszystkich firm + CompanyCommandCenter (modal)
2. **Użytkownicy** — lista wszystkich userów + szczegóły (modal)
3. **Subskrypcje** — zarządzanie planami
4. **Ustawienia** — globalne ustawienia platformy

### Tryb podglądu oddziału (Preview Mode)
- Superadmin może wejść w panel dowolnego oddziału
- Widoczny żółto-pomarańczowy baner "TRYB PODGLĄDU"
- Context: `BranchPreviewPanel` renderowany w `/superadmin/companies`

---

## Klient bazodanowy — supabaseAdmin vs supabaseClient

```typescript
// supabaseAdmin — używaj do WSZYSTKICH operacji w Server Actions
// Pomija RLS, wymaga ręcznej izolacji po branch_id/company_id
import { supabaseAdmin } from '@/lib/supabase'

// supabaseClient — tylko do read-only publicznych danych (rzadko)
import { createSupabaseClient } from '@/lib/supabase'
```

**Zasada**: W `*.actions.ts` zawsze `supabaseAdmin`. RLS wyłączone na większości tabel.
