# 📋 TODO Log — Urneo SaaS

> Aktualizowany na bieżąco. Data ostatniej aktualizacji: **2026-04-04**

---

## ✅ ZROBIONE

### Rdzeń platformy
- [x] Schemat bazy danych (55 tabel, FK constraints, CHECK constraints)
- [x] Autentykacja NextAuth.js (credentials, JWT, bcrypt)
- [x] Routing Next.js App Router z middleware auth
- [x] Multi-tenancy isolacja po branch_id/company_id
- [x] Globalna nawigacja i layout aplikacji
- [x] System motywów (14 motywów kolorystycznych, CSS variables)

### Użytkownicy
- [x] Rejestracja użytkowników (`/register`)
- [x] Logowanie użytkowników (`/login`)
- [x] Profil użytkownika (`/profile`)
- [x] Historia logowań (`login_history`)
- [x] Powiadomienia in-app (bell, modal, read/unread)

### Panel Firmowy (Company Panel)
- [x] Tworzenie firmy po wyborze subskrypcji (store → setup → panel)
- [x] CompanyPanelPage — czyta role z DB (nie JWT) → naprawione
- [x] Zaproszenia pracowników do firmy (`company_invitations`)
- [x] Zarządzanie oddziałami z poziomu firmy
- [x] Ustawienia firmy (logo, dane kontaktowe)

### Panel Oddziału (Branch Panel)
- [x] Panel pracownika ze zmiennymi widgetami
- [x] Sesje pracy (clock-in/clock-out, work_sessions)
- [x] Grafiki zmianowe (shift_schemes, shift_scheme_weeks, day_rules)
- [x] Przypisania pracowników do schematów (employee_shift_assignments)
- [x] Wnioski urlopowe (leave_requests, VACATION/SICK_LEAVE)
- [x] Zarządzanie pracownikami (employment_details)
- [x] Dokumenty (document_templates, PDF builder)
- [x] Checklists oddziału
- [x] Notatki oddziału (branch_notes)
- [x] Firmy partnerskie (partner_companies, partner_tags, partner_drivers)
- [x] Pojazdy (vehicles)
- [x] Zarządzanie pogrzebami (funerals — pełny moduł)
- [x] Kremacje (cremations + piec + opcje)
- [x] Zamówienia i koszyk (orders, carts, order_items)
- [x] Magazyn (inventory)

### Dashboard
- [x] Drag-and-drop widgety dashboardu
- [x] Widget: Zegar
- [x] Widget: Sesja pracy (aktywna/nieaktywna)
- [x] Widget: Zamówienia (lista aktywnych)
- [x] Widget: Notatnik oddziału
- [x] Widget: Grafik (schedule)
- [x] Widget: Pogrzeby (lista)
- [x] Widget: Timeline (oś czasu dnia)
- [x] Widget: Aplikacje pracownicze
- [x] Widget: Zaliczki
- [x] Zarządzanie widgetami z poziomu Superadmina (toggle is_enabled)

### Superadmin
- [x] Panel Superadmina (`/superadmin`)
- [x] Baza firm — lista firm z CompanyCommandCenter (5 zakładek)
- [x] Baza użytkowników — lista + pełny modal (zakładki)
- [x] Tryb podglądu oddziału (BranchPreviewPanel z banerem)
- [x] Eksplorator bazy danych oddziału (BranchDatabaseView, inline edit)
- [x] Zarządzanie subskrypcjami firm
- [x] Usuwanie użytkowników (z obsługą FK constraint)

### Płatności i Rozliczenia
- [x] Moduł płac (payroll_periods — OPEN/CLOSED)
- [x] Obliczanie wynagrodzeń (stawka godzinowa × sesje)
- [x] Dodatki do wynagrodzenia (pay_supplements, user_pay_supplements)
- [x] Zaliczki (salary_advances)

### Techniczne
- [x] Naprawa FK constraint (cremations.created_by_user_id SET NULL przy delete user)
- [x] Naprawa ambiguous relationship companies→subscription_plans
- [x] CompanyPanelPage: role pobierane z DB (supabaseAdmin), nie JWT
- [x] Kolumny subskrypcji w companies (start_date, end_date, subscription_plan_id)
- [x] supabaseAdmin z SERVICE_ROLE_KEY (wszystkie Server Actions)
- [x] createCompanyAction: zapis subscription_start/end_date, subscription_plan_id, status='DEMO' (2026-04-04)
- [x] Redesign systemu subskrypcji: tabela company_subscriptions, branch_type, 4 typy (FIRMA/KREMATORIUM/FIRMA_KREMATORIUM/SKLEP) (2026-04-04)
- [x] Nowe Server Actions: addSubscriptionToCompanyAction, getCompanySubscriptionsAction, updateBranchTypeAction
- [x] Sidebar/Navbar/BranchSettingsTab: logika branch_type zamiast is_crematorium
- [x] Wyczyszczenie danych testowych z bazy (zachowano: superadmin, motywy, kategorie, sklepy, ogłoszenia)
- [x] Optymalizacja N+1 i przejście na batching dla modułów pogrzebów, inwentarzu zamówień koszyka oraz siatki kalendarza zmian grafiku. (2026-04-04)
- [x] Zwalidowana pełna zgodność statycznych typów TypeScript z wyeliminowaniem przestarzałych importów po refaktoryzacji N+1. (2026-04-04)
---

## 🔄 W TRAKCIE / DO SPRAWDZENIA

- [x] **Weryfikacja flow rejestracji firmy** — przetestować wszystkie 4 typy subskrypcji
  - FIRMA → `/company/setup` → panel z menu Pogrzeby
  - KREMATORIUM → `/company/setup` → panel z menu Kremacje
  - FIRMA+KREMATORIUM → `/company/setup` → panel z oboma menu
  - SPRAWDŹ: czy po rejestracji użytkownik trafia do panelu firmy

- [x] **Widok subskrypcji w panelu firmy** — wyświetlić listę subskrypcji z datami i przycisk "Dokup krematorium"

- [x] **updateBranchTypeAction w UI** — w ustawieniach oddziału dodać select FIRMA/KREMATORIUM/OBE

- [ ] **Polling optimization** — Dashboard i CompanyPanel pollują co ~5s
  - Zidentyfikowane jako problem wydajnościowy
  - Do rozwiązania: Supabase Realtime lub zwiększone interwały

---

## ⏳ PLANOWANE / TODO

### Wysoki priorytet
- [ ] **RLS Policies** — większość tabel ma `rls_enabled: false`. Docelowo włączyć RLS i napisać polityki:
  - `users` — user może czytać tylko swojego usera
  - `work_sessions` — user czyta swoje + admin czyta oddziałowe
  - `funerals` — filtr po branch_id
  - Itd. dla każdej tabeli
  
- [ ] **Supabase Realtime** — zastąpienie pollingu dla kluczowych danych:
  - Aktywna sesja pracy (work_sessions)
  - Powiadomienia (notifications)
  - Status zamówień (orders)

- [ ] **Email notifications** — system emailowy przy:
  - Zaproszeniu użytkownika do firmy
  - Przyjęciu/odrzuceniu wniosku urlopowego
  - Nowym zamówieniu do sklepu

### Średni priorytet
- [ ] **Urneo Store** — pełna strona wyboru planów subskrypcji
  - Aktualizacja danych firmy przy zakupie planu
  - Integracja płatności (Stripe/Przelewy24 — TODO)

- [ ] **Setup Wizard** — kreator konfiguracji po rejestracji firmy
  - Krok 1: Dane oddziału
  - Krok 2: Dodaj pierwszego pracownika
  - Krok 3: Skonfiguruj grafik
  - Oznaczenie ukończenia: `companies.setup_wizard_completed_at`

- [ ] **BranchDatabaseView** — rozszerzenie o więcej tabel:
  - `warehouse` / `inventory` (inline edit)
  - `leave_requests` (inline edit)
  - `schedules` (inline edit)

- [ ] **Raportowanie** — moduł statystyk:
  - Raport miesięczny pogrzebów
  - Raport godzin pracy
  - Raport przychodów (na podstawie zamówień)

- [ ] **Backupy i export** — export danych firmy do CSV/Excel

### Niski priorytet
- [/] **Referral system** (`referral_rewards`) — panel konfiguracyjny z nagrodą (1 część) gotowy, brak logiki przedłużania.
- [ ] **API publiczne** — REST API dla integracji zewnętrznych
- [ ] **App mobile** — wersja React Native lub PWA
- [ ] **Multilinguality** — i18n (pl/en)
- [ ] **Dark mode** — pełna implementacja dark theme
- [ ] **Audit log** — pełny log aktywności (`activity_logs` — tabela istnieje, brak implementacji)

---

## 🐛 ZNANE BUGI

| Bug | Status | Plik |
|-----|--------|------|
| JWT stale po stworzeniu firmy | ✅ Naprawiono | `/api/auth/me` |
| FK constraint przy usuwaniu usera | ✅ Naprawiono | `superadmin.actions.ts` |
| Ambiguous relationship companies→subscription_plans | ✅ Naprawiono | `superadmin.actions.ts` |
| Polling co 5s obciąża DB | ✅ Naprawiono (Supabase Realtime + optymalizacja zapytań) | Dashboard, CompanyPanel |
| `requireAuth()` zwraca stare logiki ról | ✅ Wyeliminowano JWT dla ról | `/api/auth/me` |

---

## 📊 Stan komponentów

### Moduły z pełną implementacją
✅ Auth, Companies, Branches, WorkSessions, Funerals, Cremations, LeaveRequests, Payroll, Notifications, Widgets, ShiftSchemes, Partners, Vehicles, Orders, Products, Superadmin

### Moduły częściowo zaimplementowane  
⚠️ Schedules (grafiki — wymaga weryfikacji), Shops (sklepy — podstawy), Documents (dokument templates — editor)

### Moduły zaczęte / placeholder
🔲 Notices (ogłoszenia — UI), Classifieds (giełda — placeholder)
