# 🗄️ Schemat Bazy Danych — Urneo

## Zasady ogólne

- Wszystkie klucze główne: **UUID** (`gen_random_uuid()`)
- Znaczniki czasu: `created_at`, `updated_at` (timestamptz, default `now()`)
- Izolacja danych: **zawsze** `branch_id` lub `company_id` w tabeli
- RLS: wyłączone na większości tabel (używamy `supabaseAdmin` + ręczna izolacja)
- Tabele ze statusami używają **CHECK constraints** na wartości enum

---

## Diagram głównych relacji

```
subscription_plans (plany)
    │
    ├─── companies (firmy / tenanci)
    │        │
    │        ├─── branches (oddziały) ◄─ GŁÓWNY SCOPE DANYCH
    │        │        │
    │        │        ├─── users (pracownicy oddziału)
    │        │        ├─── work_sessions
    │        │        ├─── leave_requests
    │        │        ├─── funerals
    │        │        ├─── cremations
    │        │        ├─── orders / carts
    │        │        ├─── schedules
    │        │        ├─── payroll_periods
    │        │        ├─── shift_schemes
    │        │        ├─── vehicles
    │        │        ├─── partner_companies
    │        │        ├─── pay_supplements
    │        │        ├─── branch_checklists
    │        │        ├─── branch_notes
    │        │        ├─── document_templates
    │        │        └─── dashboard_widgets
    │        │
    │        └─── shops (sklepy)
    │                 │
    │                 ├─── user_shop_roles
    │                 ├─── products
    │                 ├─── carts / orders
    │                 ├─── shop_advertisements
    │                 └─── payroll_periods
    │
    └─── user_company_roles (role pracowników)
```

---

## Tabele — szczegóły

### 👤 USERS (Użytkownicy)
```sql
id               UUID PK
user_number      VARCHAR UNIQUE (generowany: U-XXXXX)
first_name       VARCHAR
last_name        VARCHAR
email            VARCHAR UNIQUE
password_hash    TEXT
global_role      VARCHAR DEFAULT 'USER' -- USER | SUPERADMIN
photo_url        TEXT nullable
birth_date       DATE nullable
city             VARCHAR nullable
phone            VARCHAR nullable
has_driving_license BOOLEAN DEFAULT false
company_id       UUID → companies (aktywna firma, nullable)
branch_id        UUID → branches (aktywny oddział, nullable)
notification_preferences JSONB DEFAULT '{"orders":true,"system":true}'
created_at, updated_at
```

**Zasada**: `company_id` i `branch_id` to "aktywny kontekst" użytkownika.  
Użytkownik może mieć role w wielu firmach (tabela `user_company_roles`), ale aktywna jest tylko jedna.

---

### 🏢 COMPANIES (Firmy — Tenanci)
```sql
id                    UUID PK
company_number        VARCHAR UNIQUE (F-XXXXX)
nip                   VARCHAR nullable
name                  VARCHAR
street, city, email, phone (nullable)
subscription          VARCHAR nullable -- FIRMA | KREMATORIUM
subscription_status   TEXT DEFAULT 'DEMO' -- DEMO|ACTIVE|EXPIRED|PAST_DUE
subscription_valid_until TIMESTAMPTZ nullable
subscription_start_date DATE nullable
subscription_end_date   DATE nullable
current_plan_id       UUID → subscription_plans (nullable)
subscription_plan_id  UUID → subscription_plans (nullable) [UWAGA: 2 FK do plans!]
created_by_user_id    UUID → users (nullable)
logo_url              TEXT nullable
setup_wizard_completed_at TIMESTAMPTZ nullable
referred_by_company_id UUID → companies (nullable, self-ref)
```

> ⚠️ **UWAGA**: Tabela companies ma DWA klucze obce do subscription_plans:
> - `current_plan_id` (FK: `companies_current_plan_id_fkey`)
> - `subscription_plan_id` (FK: `companies_subscription_plan_id_fkey`)
> 
> Przy joinach Supabase **ZAWSZE** podawaj jawną nazwę FK, np.:
> `.select('subscription_plans!companies_subscription_plan_id_fkey(*)')`

---

### 🏪 BRANCHES (Oddziały)
```sql
id                    UUID PK
branch_number         VARCHAR (B-XXXXX)
company_id            UUID → companies (NOT NULL)
name                  VARCHAR
street, city, email, phone (nullable)
is_crematorium        BOOLEAN DEFAULT false
billing_cycle_start_day SMALLINT DEFAULT 1 (CHECK 1-28)
```

---

### 🔑 USER_COMPANY_ROLES (Role w Firmach)
```sql
id                UUID PK
user_id           UUID → users
company_id        UUID → companies
branch_id         UUID → branches (nullable!)  -- null = rola na poziomie firmy
role              VARCHAR -- ADMIN | WORKER
contract_start    DATE nullable
contract_end      DATE nullable
hourly_rate       NUMERIC nullable
vacation_days_total  INTEGER nullable
vacation_days_used   INTEGER nullable
added_at          TIMESTAMPTZ
added_by_user_id  UUID → users nullable
```

**Semantyka `branch_id`**:
- `branch_id = null` → Rola na poziomie FIRMY (np. ADMIN firmy)
- `branch_id = UUID` → Rola na poziomie ODDZIAŁU (pracownik konkretnego oddziału)

---

### ⏱️ WORK_SESSIONS (Sesje pracy)
```sql
id                    UUID PK
user_id               UUID → users
company_id            UUID → companies (dla szybkiego filtrowania)
branch_id             UUID → branches
started_at            TIMESTAMPTZ DEFAULT NOW()
ended_at              TIMESTAMPTZ nullable (null = sesja aktywna!)
hourly_rate_multiplier NUMERIC DEFAULT 1
premium_percent       NUMERIC nullable
expected_start_time   TIME nullable
expected_end_time     TIME nullable
shift_scheme_id       UUID → shift_schemes nullable
shift_scheme_week_index INTEGER nullable
shift_day_of_week     SMALLINT nullable
absence_type          TEXT nullable -- CHECK: VACATION | SICK_LEAVE
absence_leave_request_id UUID → leave_requests nullable
started_despite_absence BOOLEAN DEFAULT false
period_id             UUID → payroll_periods nullable (twarde przypisanie do okresu)
```

**Aktywna sesja**: `ended_at IS NULL`

---

### ⚰️ FUNERALS (Pogrzeby)
```sql
id, funeral_number (F-XXXXX)
company_id, branch_id
-- Dane zmarłego:
deceased_first_name, deceased_last_name, deceased_street, deceased_city
deceased_date_of_death, deceased_date_of_birth, deceased_place_of_birth
death_certificate_number, registry_office
-- Dane zleceniodawcy:
commissioning_first_name/last_name/phone/street/city/email
commissioning_id_number/id_series
-- Partnerzy usług:
partner_company_id, cremation_partner_company_id
cemetery_partner_company_id, mass_partner_company_id, farewell_partner_company_id
-- Daty wydarzeń:
body_pickup_departure_at, cremation_at, mass_at, farewell_at
-- ZUS:
zus_status (BRAK|W_TRAKCIE|ZŁOŻONE|WYPŁACONE)
zus_allowance_amount DEFAULT 4000.00
-- Pliki (URL Supabase Storage):
death_certificate_url, kinship_certificate_url, deceased_id_front_url...
funeral_type VARCHAR DEFAULT 'NORMAL' -- NORMAL | CREMATION
```

---

### 🔥 CREMATIONS (Kremacje — moduł dodatkowy)
```sql
id, cremation_number
branch_id, company_id
scheduled_at TIMESTAMPTZ
duration_minutes INTEGER DEFAULT 120
cremation_oven_id UUID → cremation_ovens nullable
status VARCHAR DEFAULT 'PLANNED' -- PLANNED|IN_PROGRESS|DONE|CANCELLED
notes TEXT nullable
family_present BOOLEAN nullable
created_by_user_id UUID → users nullable (UWAGA: przy DELETE usera → SET NULL!)
assigned_user_id UUID → users nullable
funeral_id UUID → funerals nullable
partner_company_id UUID → partner_companies nullable
-- Dane osobowe (jako snapshot):
deceased_first_name, deceased_last_name, deceased_city...
commissioning_first_name, commissioning_phone...
payment_method, payment_status
```

> ⚠️ Przy usuwaniu usera: `UPDATE cremations SET created_by_user_id = NULL WHERE created_by_user_id = userId`

---

### 💰 PAYROLL_PERIODS (Okresy rozliczeniowe)
```sql
id                UUID PK
branch_id         UUID → branches nullable (lub shop_id dla sklepów)
shop_id           UUID → shops nullable
company_id        UUID → companies
period_year       INTEGER
period_month      INTEGER
status            TEXT DEFAULT 'OPEN' -- OPEN | CLOSED
totals            JSONB nullable (obliczone sumy)
```

**Uproszczona logika kalkulacji płac**:
```
Wynagrodzenie = Σ(sesje w okresie)
  × hourly_rate (z user_company_roles)
  × hourly_rate_multiplier (z work_session)
  + (premium_percent / 100) × stawka  [dla sesji premium]
  + Σ(salary_advances) [odliczane]
  + Σ(user_pay_supplements) [dodatki]
```

---

### 📋 SUBSCRIPTION_PLANS (Plany subskrypcji)
```sql
id               UUID PK
code             TEXT UNIQUE -- np. 'FIRMA_BASIC', 'KREMATORIUM_PRO'
name             TEXT
price_per_year   NUMERIC
demo_days        INTEGER DEFAULT 14
max_branches     INTEGER DEFAULT 1
includes_crematorium BOOLEAN DEFAULT false
plan_type        TEXT DEFAULT 'FIRMA' -- FIRMA | SKLEP | KREMATORIUM
is_active        BOOLEAN DEFAULT true
```

---

### 📣 COMPANY_INVITATIONS (Zaproszenia do firmy)
```sql
id              UUID PK
company_id      UUID → companies
invited_user_id UUID → users
invited_by_user_id UUID → users
company_role    VARCHAR DEFAULT 'WORKER' -- CHECK: ADMIN | WORKER
status          VARCHAR DEFAULT 'PENDING' -- PENDING | ACCEPTED | REJECTED
responded_at    TIMESTAMPTZ nullable
branch_id       UUID → branches nullable
branch_role     VARCHAR nullable DEFAULT 'WORKER'
contract_start  DATE nullable
contract_end    DATE nullable
hourly_rate     NUMERIC nullable
vacation_days_total INTEGER nullable
shift_scheme_id UUID → shift_schemes nullable
shift_anchor_date DATE nullable
```

---

### 📅 SHIFT_SCHEMES + TYGODNIE + REGUŁY DNI

```
shift_schemes (szablon)
  └── shift_scheme_weeks (tygodnie: week_index 0,1,2...)
       └── shift_scheme_day_rules (reguły: dzień tygodnia, start, end, NORMAL/PREMIUM)

employee_shift_assignments (przypisanie użytkownika do schematu)
  - user_id, branch_id, scheme_id
  - anchor_date (poniedziałek tygodnia 0 cyklu)
```

---

## Tabele pomocnicze

| Tabela | Opis |
|--------|------|
| `login_history` | Historia logowań (IP, user_agent, status) |
| `activity_logs` | Logi akcji użytkownika (action, module, entity_id, details JSONB) |
| `notifications` | Powiadomienia in-app (type, title, body, read_at) |
| `branch_notes` | Notatki oddziału (is_important) |
| `dashboard_widgets` | Pozycje widgetów (x,y,w,h,config JSONB) dla user/branch |
| `widgets` | Dostępne typy widgetów (key, label, is_enabled) |
| `themes` | Motywy kolorystyczne (css_code) |
| `app_settings` | Globalne ustawienia (key/value) |
| `pay_supplements` | Typy dodatków (kwota stała per branch) |
| `user_pay_supplements` | Przypisanie dodatków do sesji pracy |
| `salary_advances` | Zaliczki na wynagrodzenie |
| `vehicles` | Flota pojazdów firmy |
| `funeral_vehicles` | M2M: pogrzeb ↔ pojazd |
| `funeral_employees` | M2M: pogrzeb ↔ pracownik |
| `funeral_events` | Zdarzenia pogrzebu (event_type, scheduled_at) |
| `funeral_edit_history` | Historia edycji pogrzebu |
| `partner_companies` | Firmy partnerskie (cmentarze, krematoriumy...) |
| `partner_tags` | Tagi firm partnerskich |
| `partner_drivers` | Kierowcy firm partnerskich |
| `cremation_ovens` | Piece kremacyjne oddziału |
| `cremation_option_groups` | Grupy opcji kremacji |
| `cremation_options` | Opcje kremacji (cena, kolor) |
| `cremation_selected_options` | M2M: kremacja ↔ opcja |
| `crematorium_settings` | Ustawienia krematorium (godziny, czas slotu) |
| `products` | Katalog produktów |
| `inventory` | Stan magazynowy (BRANCH/SHOP) |
| `carts` / `cart_items` | Koszyk zakupowy |
| `orders` / `order_items` | Zamówienia |
| `order_status_history` | Historia statusów zamówienia |
| `shops` | Sklepy zewnętrzne |
| `user_shop_roles` | Role w sklepach |
| `shop_advertisements` | Reklamy sklepu |
| `categories` / `category_groups` | Drzewo kategorii produktów |
| `document_templates` | Szablony dokumentów PDF |
| `document_categories` | Kategorie szablonów |
| `branch_checklists` + `branch_checklist_items` | Listy kontrolne |
| `branch_funeral_links` | Linki kategorii pogrzebów dla oddziału |
| `notices` | Ogłoszenia (marketplace) |
| `notice_categories` / `notice_subcategories` | Kategorie ogłoszeń |
| `employment_details` | Pełne dane zatrudnienia (1:1 z users) |
| `user_leaves` | Urlopy (VACATION/SICK_LEAVE/EMERGENCY/OTHER) |
| `leave_requests` | Wnioski urlopowe (VACATION/SICK_LEAVE) |
| `referral_rewards` | Nagrody za polecenia |
| `schedules` | Grafiki zmianowe |

---

## Krytyczne FK Constraints

```
cremations.created_by_user_id → users     [SET NULL przed DELETE user!]
companies.current_plan_id → subscription_plans
companies.subscription_plan_id → subscription_plans  [AMBIGUOUS - podaj FK name!]
work_sessions.period_id → payroll_periods [sesja "zamrożona" w okresie]
```
