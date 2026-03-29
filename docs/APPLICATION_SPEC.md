# Specyfikacja aplikacji URNEO — dokument wieloetapowy dla AI

Dokument opisuje **każdą funkcję aplikacji**, relacje w bazie, logikę biznesową oraz wygląd stron. Ma służyć jako **wieloetapowy prompt do odtworzenia takiej aplikacji z kilku promptów** (np. „Etap 1: auth i routing”, „Etap 2: firma i oddziały”, itd.). Zawiera także **ulepszenia i dobre praktyki** (autoryzacja, RLS, transakcje, cache, a11y, testy, DevOps).

---

## Wersja specyfikacji

| Wersja | Data       | Opis |
|--------|------------|------|
| 1.0    | (pierwotna) | Pierwsza wersja: auth, routing, moduły, strony, etapy. |
| 1.1    | (aktualna) | Ulepszenia: warstwa autoryzacji, RLS, transakcje, numeracja w DB, soft delete, cache frontend, obsługa błędów i a11y, edytor (throttle, undo/redo), testy i kryteria, env i migracje, przykłady JSON i diagram relacji. |

---

## Wymagania środowiska (.env)

W katalogu głównym projektu należy utworzyć plik `.env.local` (oraz opcjonalnie `.env.example` bez wartości wrażliwych) z zmiennymi:

- `NEXTAUTH_URL` — URL aplikacji (np. `http://localhost:3000`).
- `NEXTAUTH_SECRET` — klucz do JWT (min. 32 znaki).
- `NEXT_PUBLIC_SUPABASE_URL` — URL projektu Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — klucz anon Supabase.

Przykład `.env.example`:

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

---

## Spis treści

1. [Przegląd techniczny i stos](#1-przegląd-techniczny-i-stos)
2. [Autentykacja i autoryzacja](#2-autentykacja-i-autoryzacja)
3. [Routing i middleware](#3-routing-i-middleware)
4. [Schemat bazy danych i relacje](#4-schemat-bazy-danych-i-relacje)
5. [Moduły i logika biznesowa](#5-moduły-i-logika-biznesowa)
6. [Strony i widoki](#6-strony-i-widoki)
7. [Layout, nawigacja i motywy](#7-layout-nawigacja-i-motywy)
8. [Podział na etapy (prompty) dla AI](#8-podział-na-etapy-prompty-dla-ai)
9. [Ulepszenia i dobre praktyki](#9-ulepszenia-i-dobre-praktyki)

---

# 1. Przegląd techniczny i stos

- **Framework:** Next.js (App Router).
- **Język:** TypeScript.
- **Stylowanie:** Tailwind CSS, zmienne CSS (light/dark), motywy z zapisem w localStorage.
- **Autentykacja:** NextAuth (Credentials + JWT), sesja 7 dni.
- **Baza:** Supabase (PostgreSQL), dostęp przez `@/lib/supabase` (anon key).
- **Logika serwera:** Server Actions (`'use server'`) w modułach pod `src/modules/*/`. Brak osobnych route handlers API poza auth.
- **Konteksty React:** `AuthContext` (użytkownik z rolami), `ThemeContext` (dark/light, layout sidebar/topbar, aktywny motyw CSS).
- **Ochrona tras:** middleware-style proxy (`proxy.ts`) — sprawdza JWT, przekierowuje niezalogowanych na `/login`, nie-SUPERADMIN z `/superadmin` na `/dashboard`.
- **Struktura katalogów:**
  - `src/app/` — strony i layouty (App Router).
  - `src/modules/` — moduły z server actions (auth, companies, branches, shops, orders, documents, notices, itd.).
  - `src/components/` — komponenty UI (layout, settings, warehouse, orders, documents, itd.).
  - `src/contexts/` — AuthContext, ThemeContext.
  - `src/lib/` — supabase, auth, format, numbers, jwt.
  - `src/types/` — typy globalne (User, Company, Branch, Shop, Order, AuthUser, role).
  - `supabase/migrations/` — migracje SQL.

---

# 2. Autentykacja i autoryzacja

## 2.1 Role

- **Globalna (użytkownik):** `GlobalRole = 'USER' | 'SUPERADMIN'`. Przechowywana w `users.global_role`, w JWT jako `globalRole`. Tylko SUPERADMIN ma dostęp do ścieżek `/superadmin/*`.
- **Firma:** `CompanyRole = 'ADMIN' | 'WORKER'`. W tabeli `user_company_roles`: `user_id`, `company_id`, `branch_id` (nullable), `role`. `branch_id === null` oznacza rolę na poziomie **całej firmy** (np. admin firmy); `branch_id` ustawiony — rolę w **konkretnym oddziale**.
- **Sklep:** `ShopRole = 'ADMIN' | 'WORKER'`. W tabeli `user_shop_roles`: `user_id`, `shop_id`, `role`.

Relacja: jeden użytkownik może mieć wiele wpisów w `user_company_roles` (różne firmy i/lub oddziały) oraz wiele w `user_shop_roles` (różne sklepy). W UI często brane jest „pierwsze” przypisanie (np. pierwszy oddział, pierwszy sklep) do wyświetlenia w Sidebarze.

## 2.2 Rejestracja

- **Endpoint:** POST `/api/auth/register`.
- **Dane:** `first_name`, `last_name`, `email`, `password`.
- **Przykład body (JSON):**
```json
{
  "first_name": "Jan",
  "last_name": "Kowalski",
  "email": "jan.kowalski@example.com",
  "password": "bezpieczneHaslo123"
}
```
- **Logika (auth.service):** sprawdzenie czy email nie istnieje; hash hasła bcrypt (12 rund); generowanie `user_number` (np. z `lib/numbers`); insert do `users` z `global_role: 'USER'`. Zwraca `{ user }`.
- **Strona:** `/register` — formularz, po sukcesie przekierowanie na `/login`.

## 2.3 Logowanie

- **NextAuth:** Credentials provider. `authorize`: odczyt użytkownika z `users` po `email`; `bcrypt.compare(hasło, password_hash)`; zwraca `{ id, email, globalRole }`.
- **Sesja:** strategy `jwt`, maxAge 7 dni. W JWT zapisywane: `id`, `email`, `globalRole`. Callback `session` dopisuje je do `session.user`.
- **Strona logowania:** `/login`. Po zalogowaniu przekierowanie na `redirect` z query lub na `/dashboard`.

## 2.4 Pełny użytkownik (AuthUser)

- **Endpoint:** GET `/api/auth/me`. Wywoływany przez front (AuthContext) po załadowaniu.
- **Logika:** `getAuthUser()` w `auth.service.ts`: `getServerSession` (NextAuth) z przekazaniem cookies/headers; po `session.user.id` ładowanie z Supabase: `users` (pełny wiersz), `user_company_roles` z joinami `company`, `branch`, `user_shop_roles` z joinem `shop`. Zwraca obiekt typu **AuthUser**: User + `companyRoles: UserCompanyRole[]`, `shopRoles: UserShopRole[]`.
- **AuthContext:** trzyma `user: AuthUser | null`, `loading`, `refresh()`, `logout()`. `refresh` robi fetch na `/api/auth/me` i ustawia `user`. Na starcie aplikacji wywoływane jest `refresh()`.

## 2.5 Wymuszanie uprawnień w Server Actions

- **requireAuth():** pobiera `getAuthUser()`; jeśli `null`, rzuca błąd. Używane na początku niemal każdej server action.
- **requireSuperAdmin():** wywołuje `requireAuth()`, potem sprawdza `authUser.global_role === 'SUPERADMIN'`; jeśli nie — rzuca błąd. Używane w akcjach superadmin (kategorie globalne, kategorie dokumentów, motywy, ogłoszenia superadmin).
- **Wspólna warstwa dostępu do zasobów (zalecane):** zamiast powielać logikę w każdej akcji, wprowadzić pomocnicze funkcje wywoływane na początku akcji:
  - **requireBranchAccess(branchId):** po `requireAuth()` sprawdza, czy użytkownik ma wpis w `companyRoles` z `branch_id === branchId` lub jest adminem firmy (ta firma, `branch_id === null`) albo SUPERADMIN; w przeciwnym razie rzuca błąd. Zwraca AuthUser.
  - **requireShopAccess(shopId):** analogicznie — `shopRoles` zawiera `shopId` lub SUPERADMIN. Dzięki temu nowe akcje nie pomijają sprawdzenia dostępu.
- Dostęp do zamówienia / szablonu dokumentu itd. nadal można weryfikować w akcji, ale bazując na wcześniejszym wywołaniu `requireBranchAccess` / `requireShopAccess` lub na jawnym sprawdzeniu branch_id/shop_id zasobu.

---

# 3. Routing i middleware

## 3.1 Plik proxy (ochrona tras)

- **Plik:** `src/proxy.ts` (lub odpowiednik middleware).
- **Ścieżki publiczne:** `/`, `/login`, `/register` — bez wymagania tokenu. Jeśli użytkownik jest zalogowany i wchodzi na `/login` lub `/register`, przekierowanie na `/dashboard`.
- **Pozostałe ścieżki (poza `/_next`, `/api`, `/favicon`):** jeśli brak tokenu JWT — redirect na `/login?redirect=<pathname>`.
- **Ścieżki superadmin:** wszystko pod `/superadmin` — jeśli token istnieje ale `token.globalRole !== 'SUPERADMIN'` — redirect na `/dashboard`.
- **Matcher:** wyklucza `_next/static`, `_next/image`, `favicon.ico`.

## 3.2 Mapowanie tras (strony)

| Ścieżka | Opis |
|--------|------|
| `/` | Landing (np. komponent LandingPage). |
| `/login` | Logowanie. |
| `/register` | Rejestracja. |
| `/dashboard` | Dashboard: przekierowuje w zależności od roli (SUPERADMIN → `/superadmin/categories`, admin firmy → `/company/panel`, użytkownik z oddziałem → `/branch/[branchId]`, tylko sklep → `/shop/[shopId]`, inaczej → `/profile`). |
| `/profile` | Profil użytkownika (AppShell). |
| `/company/setup` | Konfiguracja firmy (np. pierwsza konfiguracja). |
| `/company/panel` | Panel firmy: oddziały, użytkownicy, zaproszenia (AppShell). |
| `/branch/[branchId]` | Panel oddziału: zakładki dashboard, magazyn, sklepy, zamówienia, pracownicy, pogrzeby, ustawienia (AppShell, Sidebar/Navbar). |
| `/branch/[branchId]/shop/[shopId]` | Widok sklepu w kontekście oddziału. |
| `/shop/setup` | Konfiguracja sklepu. |
| `/shop/[shopId]` | Panel sklepu: zakładki informacje, magazyn, zamówienia, dokumenty (AppShell). |
| `/notices` | Lista ogłoszeń (AppShell). |
| `/notices/[id]` | Pojedyncze ogłoszenie. |
| `/notices/add` | Dodawanie ogłoszenia. |
| `/orders/[id]` | Szczegóły zamówienia. |
| `/store` | Sklep (np. widok sklepu dla klienta). |
| `/superadmin/categories` | Super Admin: kategorie i sklepy. |
| `/superadmin/themes` | Super Admin: motywy. |
| `/superadmin/notices` | Super Admin: tablica ogłoszeń. |
| `/superadmin/documents` | Super Admin: kategorie dokumentów (CRUD). |

Layouty: `dashboard`, `profile`, `company`, `shop`, `branch`, `store`, `superadmin` używają **AppShell** (Sidebar lub Navbar w zależności od motywu).

---

# 4. Schemat bazy danych i relacje

(Poniżej opis na podstawie typów i użyć w kodzie; migracje w repo mogą nie zawierać wszystkich tabel — np. `document_categories`, `document_templates` wynikają z interfejsów w `documents.actions.ts`.)

## 4.0 Diagram relacji (Mermaid)

```mermaid
erDiagram
  users ||--o{ user_company_roles : has
  users ||--o{ user_shop_roles : has
  users }o--o| companies : "created company"
  users }o--o| branches : "default branch"
  companies ||--o{ branches : has
  user_company_roles }o--|| companies : "in"
  user_company_roles }o--o| branches : "in"
  user_shop_roles }o--|| shops : "in"
  branches }o--o{ orders : "branch"
  shops }o--o{ orders : "shop"
  users ||--o{ orders : "placed"
  orders ||--o{ order_items : has
  carts }o--|| branches : "branch"
  carts }o--|| shops : "shop"
  carts ||--o{ cart_items : has
  document_categories ||--o{ document_templates : has
  document_templates }o--o| branches : "branch"
  document_templates }o--o| shops : "shop"
  category_groups ||--o{ categories : has
  categories }o--o| branches : "branch"
  products }o--o{ inventory : "stock"
  branches ||--o{ inventory : "owner BRANCH"
  shops ||--o{ inventory : "owner SHOP"
```

## 4.1 Użytkownicy i role

- **users:** id, user_number, first_name, last_name, email, password_hash, global_role, photo_url, birth_date, city, phone, has_driving_license, company_id (FK companies, nullable), branch_id (FK branches, nullable), created_at, updated_at.  
  - `company_id` / `branch_id`: ustawiane przy tworzeniu firmy przez użytkownika (twórca = admin firmy, pierwszy oddział przypisany).
- **user_company_roles:** id, user_id (FK users), company_id (FK companies), branch_id (FK branches, nullable), role (ADMIN/WORKER), created_at. Unikalność: (user_id, company_id, branch_id).
- **user_shop_roles:** id, user_id (FK users), shop_id (FK shops), role (ADMIN/WORKER), created_at.

## 4.2 Firma i oddziały

- **companies:** id, company_number, nip, name, street, city, email, phone, subscription (FIRMA/SKLEP), created_by_user_id, created_at, updated_at.
- **branches:** id, branch_number, company_id (FK companies), name, street, city, email, phone, created_at, updated_at.

Relacja: Company 1:N Branches.

## 4.3 Sklepy

- **shops:** id, shop_number, nip, name, street, city, email, phone, created_at, updated_at.  
  (W aplikacji sklepy są „globalne” w sensie listy; powiązanie z zamówieniami i koszykami przez branch_id + shop_id.)

## 4.4 Kategorie produktów

- **category_groups:** id, name, is_products_type, created_at.
- **categories:** id, group_id (FK category_groups), parent_id (FK categories, nullable), name, is_global (boolean), branch_id (nullable), created_at.  
  Kategorie mogą być globalne (superadmin) lub przypisane do oddziału; drzewo przez parent_id.

## 4.5 Produkty i magazyn

- **products:** id, product_number, name, description, dimensions, purchase_price, sale_price, category_group_id, category_id, subcategory_id, photo_url, created_by_shop_id, created_by_branch_id, created_at, updated_at.
- **inventory:** (np. inventory_items) product_id, quantity, owner_type ('BRANCH'|'SHOP'), owner_id (UUID oddziału lub sklepu), updated_at. Stan magazynowy per produkt i „właściciel”.

## 4.6 Koszyki i zamówienia

- **carts:** id, cart_number, user_id, branch_id, shop_id, status (ACTIVE/CHECKED_OUT/ABANDONED), delivery_method, payment_method, created_at, updated_at.
- **cart_items:** id, cart_id, product_id, quantity, added_at.
- **orders:** id, order_number, cart_id (nullable), user_id, branch_id, shop_id, status (WAITING, IN_PREPARATION, SENT, RECEIVED, CANCELLED), delivery_method, payment_method, payment_status, notes, ordered_at, received_at, received_by_user_id, created_at, updated_at.
- **order_items:** id, order_id, product_id (nullable), product_number_snapshot, product_name_snapshot, quantity, purchase_price_snapshot, sale_price_snapshot, is_verified, created_at.
- **order_status_history:** id, order_id, from_status, to_status, changed_by (user_id), user_name, changed_at.

Relacje: Cart należy do user, branch, shop. Order powstaje z koszyka (lub bez), ma branch_id, shop_id; pozycje to snapshoty produktów.

## 4.7 Dokumenty (wzory i kategorie)

Tabele do utworzenia w migracji (jeśli nie istnieją):

- **document_categories:** id (uuid, PK), name (text), parent_id (uuid, nullable, FK self), created_at (timestamptz). Drzewo kategorii globalnych (tylko superadmin je CRUD).
- **document_templates:** id (uuid, PK), document_category_id (uuid, FK document_categories), name (text), orientation (text: 'portrait'|'landscape'), content (jsonb: { layers: [], width: number, height: number }), branch_id (uuid, nullable, FK branches), shop_id (uuid, nullable, FK shops), created_at, updated_at (timestamptz).  
  Szablon może być globalny (oba null), dla oddziału (branch_id) lub dla sklepu (shop_id). Warstwy w `content.layers`: typ text/image, pozycja, rozmiar, zIndex, style (font, kolor, opacity), dla obrazu src.

**Gotowa migracja SQL (do skopiowania do pliku w `supabase/migrations/`):**

```sql
-- document_categories: drzewo kategorii dokumentów (tylko superadmin CRUD)
create table if not exists public.document_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  parent_id uuid references public.document_categories(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- document_templates: wzory dokumentów (globalne / per branch / per shop)
create table if not exists public.document_templates (
  id uuid primary key default gen_random_uuid(),
  document_category_id uuid not null references public.document_categories(id) on delete cascade,
  name text not null,
  orientation text not null check (orientation in ('portrait', 'landscape')),
  content jsonb not null default '{"layers":[],"width":595,"height":842}',
  branch_id uuid references public.branches(id) on delete set null,
  shop_id uuid references public.shops(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_document_templates_category
  on public.document_templates(document_category_id);
create index if not exists idx_document_templates_branch
  on public.document_templates(branch_id) where branch_id is not null;
create index if not exists idx_document_templates_shop
  on public.document_templates(shop_id) where shop_id is not null;
```

## 4.8 Pozostałe (z migracji / kontekstu)

- **work_sessions** — sesje pracy.
- **branch_checklists**, **branch_checklist_items** — checklisty oddziału.
- **notices** (tablica ogłoszeń) — np. title, content, city, created_at, scope (superadmin/global).
- **themes** — motywy (np. id, name, css).
- **notifications / invitations** — zaproszenia do firmy (company_id, invited_user_id, company_role, status).
- **funerals**, **funeral_events**, **funeral_vehicles**, **funeral_employees**, **funeral_edit_history** — moduł pogrzebów.
- **branch_funeral_links** — powiązania oddziału z pogrzebami.
- **user_pay_supplements** — dodatki płacowe (np. branch_id, user_id, kwota/typ).
- **vehicles** — pojazdy (flota) przypisane do oddziału.
- **partners** — firmy współpracujące (np. branch/company).

## 4.9 Spójność danych (transakcje, numeracja, soft delete) — zalecenia

- **Transakcje:** operacje wielokrokowe (np. `createCompanyAction`: insert company + branch + 2× user_company_roles + update users) należy wykonywać w jednej transakcji. W Supabase/Postgres: najlepiej jedna procedura/funkcja PL/pgSQL wywoływana przez `supabase.rpc('create_company_with_branch', payload)` albo użycie transakcji po stronie klienta, jeśli dostępne. W razie błędu w połowie — rollback, brak niespójnego stanu.
- **Numeracja:** `order_number`, `cart_number`, `branch_number`, `company_number` — zalecane generowanie w bazie (sekwencje lub funkcje, np. `next_order_number(branch_id)`), aby uniknąć duplikatów przy równoległych requestach i mieć jedno źródło prawdy. W aplikacji można wywołać `select next_order_number($1)` przed insertem zamówienia.
- **Soft delete:** dla kategorii dokumentów, szablonów, ogłoszeń, ewentualnie kategorii produktów — zamiast fizycznego DELETE dodać kolumnę `deleted_at (timestamptz, nullable)`. Wszystkie selecty: `WHERE deleted_at IS NULL`. Update przy „usuwaniu”: `SET deleted_at = now()`. Daje to historię i brak zerwanych referencji (np. stare zamówienia odwołujące się do szablonu).

---

# 5. Moduły i logika biznesowa

(Każdy moduł to katalog pod `src/modules/<nazwa>/` z plikami `*.actions.ts` lub `*.service.ts`; wywołania z komponentów przez import i wywołanie funkcji.)

## 5.1 auth

- **registerUser(data):** sprawdza email, hash hasła, generuje user_number, insert users, zwraca { user }.
- **getAuthUser():** sesja NextAuth → loadFullUserById (users + user_company_roles z company/branch + user_shop_roles z shop) → AuthUser.
- **requireAuth(), requireSuperAdmin():** jak w rozdziale 2.

## 5.2 companies

- **createCompanyAction(data):** requireAuth. Generuje company_number, insert companies (z created_by_user_id). Tworzy pierwszy branch (generateBranchNumber), insert branches. Dodaje user_company_roles: (user, company, branch_id=null, ADMIN) oraz (user, company, branch_id=branch.id, ADMIN). Aktualizuje users: company_id, branch_id. Zwraca { company, branch }.
- **getCompanyAction(companyId):** requireAuth; sprawdza dostęp (companyRoles lub SUPERADMIN). Pobiera company, branches, role, zaproszenia, twórcę.
- **updateCompanyUserRoleAction,** **assignBranchUserAction,** **removeBranchUserAction,** **updateBranchUserRoleAction** — zarządzanie rolami w firmie/oddziale (zależnie od implementacji).
- **createInvitationAction,** **deleteInvitationAction** (np. w notifications) — zaproszenia do firmy.

## 5.3 branches

- **getMyBranchesAction():** requireAuth. Zbiera branch_id z companyRoles (gdzie branch_id nie null) oraz company_id (admin firmy); dla tych company_id pobiera wszystkie branches. Zwraca listę { id, name, number, company_id }.
- **getBranchAction(id):** requireAuth. Pobiera branch z company, listę shops. Sprawdza dostęp: companyRoles (branch_id lub admin firmy), company_id twórcy lub SUPERADMIN. Zwraca { branch, shops }.
- **createBranchAction(data):** requireAuth; tylko admin firmy (company_id, branch_id null). Generuje branch_number, insert branches.
- **assignBranchUserAction, removeBranchUserAction, updateBranchUserRoleAction** — przypisywanie użytkowników do oddziału z rolami.

## 5.4 shops

- **getShopWithUsersAction(shopId):** requireAuth; dostęp przez shopRoles lub SUPERADMIN. Zwraca shop + lista ról (user_shop_roles z danymi użytkownika).
- **updateShopUserRoleAction(shopId, userId, role):** przypisanie/zmiana roli w sklepie (admin sklepu lub SUPERADMIN).
- **createShopAction** (jeśli jest) — tworzenie sklepu (np. superadmin).

## 5.5 categories (kategorie produktów)

- CRUD kategorii; kategorie globalne tylko SUPERADMIN. Grupy kategorii, drzewo parent_id. Powiązanie z branch_id dla kategorii lokalnych.

## 5.6 products / warehouse (magazyn)

- Produkty: CRUD; powiązanie z category_group, category, subcategory; created_by_shop_id / created_by_branch_id.
- Inventory: stan per (product_id, owner_type, owner_id). Akcje: zwiększanie/zmniejszanie stanu, przenoszenie między oddziałem a sklepem (w zależności od implementacji).

## 5.7 orders

- **getOrdersAction({ branch_id?, shop_id? }):** requireAuth; select orders z items, user, branch, shop, received_by_user, status_history. Filtrowanie po branch_id lub shop_id.
- **getOrderAction(id):** requireAuth; sprawdza dostęp (shop/branch przypisany lub SUPERADMIN). Zwraca order z items; dla każdego itemu można dołożyć shop_stock (stan w sklepie).
- **createOrderAction(cart_id):** requireAuth; pobiera cart z items; generuje order_number; insert orders (status WAITING); insert order_items ze snapshotami z cart (product_number, name, ceny); logowanie do order_status_history. Opcjonalnie: aktualizacja stanu magazynu, zmiana statusu koszyka.
- **updateOrderStatusAction(orderId, newStatus):** zmiana statusu zamówienia + wpis do order_status_history. Możliwe ograniczenia (np. kto może ustawić RECEIVED).
- **receiveOrderAction** (jeśli jest) — potwierdzenie odbioru (received_at, received_by_user_id).

## 5.8 documents

- **getDocumentCategoriesAction():** requireAuth; select document_categories, budowanie drzewa po parent_id, sortowanie po name. Zwraca drzewo DocumentCategory[].
- **addDocumentCategoryAction({ name, parent_id }):** requireSuperAdmin; insert document_categories.
- **deleteDocumentCategoryAction(id):** requireSuperAdmin; delete document_categories.
- **getDocumentTemplatesAction(documentCategoryId, { branchId?, shopId? }):** requireAuth; select document_templates gdzie document_category_id; filtrowanie: jeśli branchId — szablony gdzie branch_id === branchId LUB (branch_id i shop_id null); jeśli shopId — szablony gdzie shop_id === shopId LUB oba null; inaczej tylko globalne (oba null).
- **createDocumentTemplateAction(data):** requireAuth; insert document_templates (document_category_id, name, orientation, content JSONB, branch_id, shop_id).
- **updateDocumentTemplateAction(id, data):** requireAuth; update name/orientation/content, updated_at.
- **deleteDocumentTemplateAction(id):** requireAuth; delete document_templates.

## 5.9 notices (ogłoszenia)

- Lista ogłoszeń (np. z filtrem miasta, zakresem superadmin). CRUD; superadmin może zarządzać ogłoszeniami „globalnymi” lub tablicą.

## 5.10 themes

- Pobieranie listy motywów; ustawianie aktywnego motywu (zapis CSS w localStorage, ThemeContext). Superadmin: CRUD motywów (np. nazwa, CSS).

## 5.11 notifications

- Zaproszenia do firmy (company_id, email, rola); statusy (pending, accepted, rejected). Akcje: create, delete, ewentualnie accept/reject.

## 5.12 employees, leave-requests, work-sessions, supplements, vehicles, partners, checklists, funerals, funeral-links, gus, upload, users

- **employees:** lista pracowników oddziału/firmy (z user_company_roles), edycja ról.
- **leave-requests:** wnioski urlopowe (np. branch, user, daty).
- **work-sessions:** rejestracja sesji pracy.
- **supplements:** dodatki płacowe (user_pay_supplements) — powiązane z oddziałem.
- **vehicles:** flota — pojazdy przypisane do oddziału (CRUD w ustawieniach oddziału).
- **partners:** firmy współpracujące (np. per oddział).
- **checklists:** branch_checklists + items; CRUD w ustawieniach oddziału.
- **funerals / funeral-links:** moduł pogrzebów (funerals, events, vehicles, employees), linki oddziału do pogrzebów.
- **gus:** integracja z rejestrem GUS (np. NIP, dane firmy).
- **upload:** upload plików (np. zdjęcia produktów, załączniki).
- **users:** searchUserByEmailAction (do przypisywania użytkowników do sklepu/oddziału).

---

# 6. Strony i widoki

## 6.1 Landing (/)

- Strona główna: komponent LandingPage (np. hero, mockupy urządzeń, CTA). Bez AppShell. Język: polski.

## 6.2 Login (/login)

- Formularz: email, hasło. Submit → NextAuth signIn. Błędy wyświetlane na stronie. Po sukcesie redirect (query redirect lub /dashboard).

## 6.3 Register (/register)

- Formularz: first_name, last_name, email, password. Submit → POST /api/auth/register. Po sukcesie redirect na /login lub informacja o rejestracji.

## 6.4 Dashboard (/dashboard)

- Strona „rozjazdowa”: po załadowaniu AuthContext sprawdza user; jeśli SUPERADMIN → redirect /superadmin/categories; jeśli admin firmy (company role z branch_id null) → /company/panel; jeśli ma branch_id w companyRoles → /branch/[branchId]; jeśli tylko shopRoles → /shop/[firstShopId]; jeśli company_id bez oddziału/sklepu → /profile; w pozostałych przypadkach → /profile. Na stronie tylko loader (spinner).

## 6.5 Profil (/profile)

- Layout: AppShell. Wyświetlane dane użytkownika (imię, nazwisko, email, zdjęcie, itd.), ewentualnie edycja profilu. Linki do ustawień (jeśli są).

## 6.6 Company setup (/company/setup)

- Jednorazowa konfiguracja firmy: NIP, nazwa, adres, email, telefon, typ subskrypcji. Submit → createCompanyAction; po sukcesie redirect na /company/panel lub /branch/[id].

## 6.7 Company panel (/company/panel)

- Layout: AppShell. Tylko dla użytkowników z rolą admin firmy (lub SUPERADMIN). Zawartość: dane firmy; lista oddziałów (z możliwością dodania oddziału); lista użytkowników firmy i ich ról (company + per branch); zaproszenia (wysyłanie, lista, usuwanie). Wyszukiwanie użytkownika po email do przypisania do oddziału; wybór roli (ADMIN/WORKER). Collapsible dla oddziałów. Przyciski: dodaj oddział, zaproś użytkownika, zmień rolę, usuń z oddziału.

## 6.8 Branch panel (/branch/[branchId])

- Layout: AppShell (Sidebar lub Navbar). Zakładki (tab z query `?tab=...`): **dashboard**, **warehouse**, **shops**, **orders**, **employees**, **funerals**, **settings**.
- **Dashboard:** BranchDashboardView — podsumowanie (np. statystyki, ostatnie zamówienia, alerty).
- **Warehouse:** WarehouseView — lista produktów/magazynu dla ownerType=BRANCH, ownerId=branchId; dodawanie produktów, stany, kategorie.
- **Shops:** lista sklepów (karty); każdy link do `/branch/[branchId]/shop/[shopId]`.
- **Orders:** OrdersView z branchId, filtrowanie zamówień oddziału; lista zamówień, statusy, przycisk „Odbierz” / zmiana statusu.
- **Employees:** EmployeesView — lista pracowników oddziału (z companyRoles gdzie branch_id=branchId); tylko dla admina; przypisywanie ról.
- **Funerals:** FuneralsView — lista pogrzebów, dodawanie, edycja (zależnie od implementacji).
- **Settings:** podzakładki: Kategorie (magazyn), Dodatki płacowe, Firmy współpracujące, Flota, Checklisty, Pogrzeb, **Dokumenty**. W Dokumenty: komponent DocumentsSettings z branchId, shopId=null, isAdmin; dwukolumnowy layout: drzewo kategorii dokumentów | lista szablonów w wybranej kategorii; przyciski Nowy dokument, Edytuj, Usuń; po wyborze „Nowy dokument” lub Edytuj — DocumentEditorModal.

## 6.9 Branch → Shop (/branch/[branchId]/shop/[shopId])

- Widok sklepu w kontekście oddziału: informacje o sklepie, ewentualnie magazyn sklepu lub zamówienia dla tego sklepu (zależnie od implementacji).

## 6.10 Shop panel (/shop/[shopId])

- Layout: AppShell. Zakładki: **info**, **warehouse**, **orders**, **documents**.
- **Info:** karty z danymi sklepu (nr, NIP, nazwa, adres, kontakt); lista użytkowników sklepu (user_shop_roles) z rolami; przycisk „Przypisz użytkownika” — wyszukiwanie po email, wybór roli, zapis (updateShopUserRoleAction).
- **Warehouse:** WarehouseView dla ownerType=SHOP, ownerId=shopId.
- **Orders:** OrdersView z shopId.
- **Documents:** DocumentsSettings z shopId, branchId=null, isAdmin; jak w oddziale — kategorie, szablony, edytor wzorów.

## 6.11 Notices (/notices, /notices/[id], /notices/add)

- Lista ogłoszeń (karty/lista); filtr (np. miasto). Klik → szczegóły. Add — formularz dodawania (tylko dla uprawnionych). Język polski.

## 6.12 Order detail (/orders/[id])

- Szczegóły zamówienia: numer, status, użytkownik, oddział, sklep, lista pozycji (snapshot), historia statusów. Przyciski zmiany statusu, „Odbierz” (receive). Dostęp: użytkownik z rolą w tym branch/shop lub SUPERADMIN.

## 6.13 Store (/store)

- Widok „sklepu” (np. dla klienta zewnętrznego lub wybór oddziału/sklepu do składania zamówień). Może zawierać koszyk (CartSidebar), listę produktów, składanie zamówienia (createOrderAction z cart_id).

## 6.14 Super Admin

- **/superadmin/categories:** zarządzanie kategoriami produktów (globalne) i ewentualnie sklepami (lista, CRUD). Drzewo kategorii, dodawanie podkategorii.
- **/superadmin/themes:** lista motywów; dodawanie/edycja (nazwa, CSS); ustawianie domyślnego.
- **/superadmin/notices:** tablica ogłoszeń — lista, dodawanie, edycja, usuwanie; zakres (globalne/miasto).
- **/superadmin/documents:** drzewo kategorii dokumentów (document_categories). Dla każdej kategorii: nazwa, przycisk usuń; przycisk „Dodaj kategorię” — formularz (nazwa, parent: wybór z listy płaskiej z wcięciami). Brak listy szablonów na tej stronie (szablony są w panelu oddziału/sklepu w zakładce Dokumenty).

## 6.15 Edytor wzoru dokumentu (DocumentEditorModal)

- **Otwieranie:** z DocumentsSettings (oddział lub sklep) — „Nowy dokument” (wymaga wybranej kategorii) lub „Edytuj” na istniejącym szablonie.
- **Zawartość modala:** nagłówek z tytułem „Edytor wzoru dokumentu”; przełącznik orientacji (Pion/Poziom) A4; przyciski Import, Eksport (kod JSON), Zamknij. Pasek narzędzi (widoczny gdy wybrana warstwa): czcionka, rozmiar, kolor (dropdown: paleta + color picker), pogrubienie/kursywa/podkreślenie, przezroczystość (slider). Panel lewy: lista warstw (tekst/obraz), przyciski „Tekst”, „Obraz”; dla każdej warstwy — zaznaczenie, zmiana kolejności (góra/dół), usunięcie. Środek: podgląd A4 (canvas); zoom (przybliż/oddal, procent); na kartce warstwy wg zIndex; przeciąganie warstw (mysz: próg ruchu, żeby odróżnić klik od drag); linie pomocnicze (snap) przy przesuwaniu; edycja tekstu inline (contentEditable) na warstwie tekstowej. Panel prawy: edycja wybranej warstwy (dla obrazu: URL obrazu); nazwa wzoru — pokazywana dopiero przy Zapisz (modal „Podaj nazwę wzoru”). Zapisywanie: createDocumentTemplateAction / updateDocumentTemplateAction z content (layers, width, height), orientation, document_category_id, branch_id/shop_id (z kontekstu). Eksport/Import: JSON content do schowka / z wklejenia.

**Przykład obiektu `content` (Import/Eksport i zapis do JSONB):**

```json
{
  "width": 595,
  "height": 842,
  "layers": [
    {
      "id": "layer_abc123",
      "type": "text",
      "content": "Nagłówek dokumentu",
      "x": 50,
      "y": 30,
      "width": 300,
      "height": 40,
      "zIndex": 1,
      "opacity": 1,
      "fontFamily": "Inter",
      "fontSize": 18,
      "color": "#000000",
      "bold": true,
      "italic": false,
      "underline": false
    },
    {
      "id": "layer_def456",
      "type": "image",
      "x": 100,
      "y": 100,
      "width": 200,
      "height": 150,
      "zIndex": 0,
      "opacity": 0.9,
      "src": "https://example.com/logo.png"
    }
  ]
}
```

---

# 7. Layout, nawigacja i motywy

## 7.1 Root layout

- SessionProvider (NextAuth), ThemeProvider, DefaultThemeLoader (ładowanie domyślnego motywu z bazy/ustawień), AuthProvider, {children}, AppToaster (toasty). Font: Inter. Język: pl.

## 7.2 AppShell

- Wybór layoutu z ThemeContext: `layout === 'sidebar'` → Sidebar po lewej, main po prawej; inaczej → Navbar u góry, main poniżej. Main: flex-1, overflow stosownie do potrzeb.

## 7.3 Sidebar

- Stała szerokość (np. w-60). Logo (link do /dashboard). Nawigacja: sekcja Oddział (nazwa oddziału z companyRoles[0]) — linki: Dashboard, Magazyn, Sklepy, Zamówienia (href `/branch/[branchId]?tab=...`). Sekcja Sklep (nazwa z shopRoles[0]) — linki: Informacje, Magazyn, Zamówienia, Dokumenty (href `/shop/[shopId]?tab=...`). Na dole: ThemeToggle (dark/light), LayoutToggle (sidebar/topbar), ProfileDropdown, SettingsDropdown (widoczny np. dla SUPERADMIN), NotificationsBell, CartBadge (jeśli sklep/koszyk). Sidebar pokazywany tylko gdy user istnieje.

## 7.4 Navbar

- Górny pasek: logo, te same linki co w Sidebar (branch/shop), ThemeToggle, LayoutToggle, ProfileDropdown, SettingsDropdown, NotificationsBell, CartBadge. Spójne z Sidebar pod względem ról i linków.

## 7.5 ThemeContext

- **isDark, toggleDark:** zapis w localStorage (urneo-dark); klasa `dark` na documentElement.
- **layout, toggleLayout:** 'topbar' | 'sidebar'; zapis urneo-layout.
- **activeThemeId, setActiveTheme(id, css):** wstrzykiwanie CSS motywu (tag style#urneo-theme-css); zapis urneo-theme-id, urneo-theme-css. DefaultThemeLoader ładuje zapisany lub domyślny motyw po starcie.

## 7.6 ProfileDropdown

- Avatar/initials, menu: Profil (/profile), Wyloguj (logout).

## 7.7 SettingsDropdown

- Widoczny dla SUPERADMIN. Menu: Kategorie i sklepy (/superadmin/categories), Motywy (/superadmin/themes), Tablica ogłoszeń (/superadmin/notices), Dokumenty (/superadmin/documents).

---

# 8. Podział na etapy (prompty) dla AI

Poniżej sugerowany podział na **etapy implementacji**, które można podawać AI jako osobne prompty. Każdy etap buduje na poprzednim.

---

## Etap 1: Fundament — Next.js, auth, routing, layout

**Cel:** Aplikacja Next.js (App Router) z logowaniem, rejestracją, ochroną tras i podstawowym layoutem.

**Zadania:**

1. Projekt Next.js + TypeScript + Tailwind. Struktura: `app/`, `components/`, `lib/`, `contexts/`, `types/`, `modules/`. Plik `.env.example` jak w rozdziale „Wymagania środowiska (.env)”.
2. Supabase: klient w `lib/supabase.ts`. Tabela `users` (id, email, password_hash, global_role, first_name, last_name, user_number, company_id, branch_id, ...). Migracje w `supabase/migrations/` (nazewnictwo: `YYYYMMDDHHMMSS_opis.sql` — patrz 9.6).
3. NextAuth: Credentials provider, bcrypt, JWT (id, email, globalRole), sesja 7 dni. Strony: `/login`, `/register`. API: `/api/auth/[...nextauth]`, `/api/auth/register`, `/api/auth/me`.
4. AuthContext: fetch `/api/auth/me`, stan user (AuthUser: User + companyRoles + shopRoles). getAuthUser w auth.service ładuje users + user_company_roles (z company, branch) + user_shop_roles (z shop). requireAuth / requireSuperAdmin. Opcjonalnie od razu: requireBranchAccess(branchId), requireShopAccess(shopId) jak w 2.5 i 9.1.
5. Middleware/proxy: ścieżki publiczne `/`, `/login`, `/register`; zalogowani na login/register → /dashboard; brak tokenu → /login?redirect=; /superadmin tylko dla globalRole===SUPERADMIN.
6. Root layout: SessionProvider, ThemeProvider, DefaultThemeLoader, AuthProvider, AppToaster.
7. AppShell: z ThemeContext layout (sidebar/topbar); Sidebar lub Navbar; main z {children}.
8. Sidebar: logo, linki (na razie placeholder pod dashboard/profile). ThemeToggle, LayoutToggle, ProfileDropdown (Profil, Wyloguj). SettingsDropdown (tylko SUPERADMIN): linki do /superadmin/* (strony-placeholdery).
9. Dashboard: przekierowania wg roli (SUPERADMIN → /superadmin/categories, admin firmy → /company/panel, branch → /branch/[id], shop → /shop/[id], inaczej /profile). Strona profilu i placeholdery superadmin.

**Słownik:** User, AuthUser, GlobalRole, user_company_roles, user_shop_roles.

---

## Etap 2: Firma i oddziały

**Cel:** Tworzenie firmy, pierwszy oddział, panel firmy, lista oddziałów, przypisywanie użytkowników.

**Zadania:**

1. Tabele: companies (company_number, nip, name, street, city, email, phone, subscription, created_by_user_id), branches (branch_number, company_id, name, street, city, email, phone). user_company_roles (user_id, company_id, branch_id nullable, role ADMIN/WORKER). Unikalność (user_id, company_id, branch_id).
2. createCompanyAction: insert company, pierwszy branch, dwa wpisy user_company_roles (firma branch_id=null, oddział branch_id=branch.id), update users (company_id, branch_id). **Zalecane (patrz 4.9):** całość w jednej transakcji lub RPC w DB, żeby przy błędzie nie zostawać w niespójnym stanie.
3. getMyBranchesAction: z companyRoles + admin firmy zbiera branch_id i company_id; dla company_id pobiera branches; zwraca listę { id, name, number, company_id }.
4. getBranchAction(id): branch + company, shops (np. wszystkie sklepy); sprawdzenie dostępu przez requireBranchAccess(branchId) jeśli zaimplementowano (2.5, 9.1).
5. createBranchAction (tylko admin firmy), assignBranchUserAction, removeBranchUserAction, updateBranchUserRoleAction.
6. Strony: /company/setup (formularz firmy), /company/panel (lista oddziałów, użytkownicy firmy, zaproszenia — jeśli moduł zaproszeń w tym etapie). getCompanyAction, updateCompanyUserRoleAction.
7. Sidebar/Navbar: jeśli user ma companyRoles z branch_id, pokazać sekcję Oddział (nazwa) z linkami Dashboard, Magazyn, Sklepy, Zamówienia do `/branch/[branchId]?tab=...`.
8. Strona /branch/[branchId]: zakładki (tab) dashboard, warehouse, shops, orders, settings. Dashboard: placeholder. Shops: lista sklepów (getBranchAction zwraca shops) jako karty z linkiem do /branch/[branchId]/shop/[shopId]. Settings: placeholder.

**Słownik:** Company, Branch, CompanyRole, user_company_roles.branch_id null = admin firmy.

---

## Etap 3: Sklepy i magazyn (produkty, kategorie, inventory)

**Cel:** Sklepy w systemie, kategorie produktów, produkty, stany magazynowe (oddział/sklep).

**Zadania:**

1. Tabele: shops; category_groups; categories (group_id, parent_id, name, is_global, branch_id); products (product_number, name, purchase_price, sale_price, category_id, ...); inventory (product_id, owner_type BRANCH/SHOP, owner_id, quantity).
2. Moduły: categories (CRUD; globalne tylko SUPERADMIN), products (CRUD), warehouse (odczyt/zapis stanów, ewentualnie przenoszenie).
3. Strona /shop/[shopId]: zakładki info, warehouse, orders. Info: dane sklepu, lista user_shop_roles (getShopWithUsersAction), przypisywanie użytkownika po email (searchUserByEmailAction, updateShopUserRoleAction). Warehouse: WarehouseView(ownerType=SHOP, ownerId=shopId).
4. W branch panel: WarehouseView(ownerType=BRANCH, ownerId=branchId). Lista produktów z inventory dla danego owner; dodawanie produktu, edycja stanu.
5. Sidebar: sekcja Sklep (shopRoles[0]) z linkami Informacje, Magazyn, Zamówienia, Dokumenty do /shop/[shopId]?tab=...
6. Superadmin: /superadmin/categories — drzewo kategorii produktów (globalnych), CRUD.

**Słownik:** Shop, ShopRole, Product, InventoryItem, Category, CategoryGroup.

---

## Etap 4: Koszyk i zamówienia

**Cel:** Koszyk (cart), tworzenie zamówienia z koszyka, lista zamówień, szczegóły, zmiana statusu, odbiór.

**Zadania:**

1. Tabele: carts (user_id, branch_id, shop_id, status, delivery_method, payment_method), cart_items (cart_id, product_id, quantity); orders; order_items (snapshoty); order_status_history.
2. getOrdersAction({ branch_id | shop_id }), getOrderAction(id) z sprawdzeniem dostępu. createOrderAction(cart_id): snapshot pozycji, insert order + order_items, log status_history. updateOrderStatusAction, ewentualnie receiveOrderAction.
3. OrdersView: lista zamówień (branch lub shop), karty z numerem, statusem, datą; link do /orders/[id]. OrdersView przyjmuje branchId/shopId, flagi isBranchUser/isShopUser.
4. Strona /orders/[id]: szczegóły zamówienia, lista pozycji, historia statusów, przyciski zmiany statusu / Odbierz.
5. Store (/store): widok sklepu, koszyk (CartSidebar), dodawanie do koszyka, wybór dostawy/płatności, „Złóż zamówienie” → createOrderAction(cart_id). CartBadge w layout.
6. Dashboard branch/shop: w widoku dashboard można wyświetlić ostatnie zamówienia (opcjonalnie).

**Słownik:** Cart, CartItem, Order, OrderItem, OrderStatus, order_status_history.

---

## Etap 5: Dokumenty (kategorie i wzory)

**Cel:** Kategorie dokumentów (superadmin), wzory dokumentów per kategoria/oddział/sklep, edytor warstw (tekst/obraz) z podglądem A4.

**Zadania:**

1. Tabele: document_categories (id, name, parent_id, created_at); document_templates (id, document_category_id, name, orientation, content JSONB, branch_id, shop_id, created_at, updated_at).
2. getDocumentCategoriesAction (drzewo), addDocumentCategoryAction, deleteDocumentCategoryAction (requireSuperAdmin). getDocumentTemplatesAction(categoryId, { branchId?, shopId? }): filtrowanie globalne / per branch / per shop. createDocumentTemplateAction, updateDocumentTemplateAction, deleteDocumentTemplateAction.
3. /superadmin/documents: drzewo kategorii, przycisk Dodaj kategorię (nazwa, parent z listy płaskiej), przycisk Usuń przy kategorii.
4. DocumentsSettings (komponent): prop branchId?, shopId?, isAdmin. Lewa kolumna: drzewo kategorii (rozwijane). Prawa: po wyborze kategorii — lista szablonów (getDocumentTemplatesAction); przyciski Nowy dokument, Edytuj, Usuń. Nowy/Edytuj otwiera DocumentEditorModal.
5. DocumentEditorModal: props (initialName, initialOrientation, initialContent, onClose, onSave). Zawartość: orientacja A4 (portrait/landscape); lista warstw (tekst/obraz), dodawanie, kolejność, usuwanie; podgląd A4 z warstwami, przeciąganie (próg ruchu, window mousemove/mouseup), snap guides; edycja tekstu inline (contentEditable); toolbar (czcionka, rozmiar, kolor dropdown, B/I/U, opacity); panel warstwy (dla obrazu URL); zapis z nazwą (prompt „Podaj nazwę” przy Zapisz jeśli pusta); Import/Eksport JSON. Zapis: onSave(name, orientation, content) → create/update template z document_category_id, branch_id/shop_id z kontekstu. **Ulepszenia (9.4):** throttle mousemove przy drag; undo/redo (Ctrl+Z / Ctrl+Shift+Z) na stosie stanów content; opcjonalnie zapis przy zamknięciu z potwierdzeniem.
6. W branch settings podzakładka Dokumenty: DocumentsSettings(branchId, shopId=null, isAdmin). W shop panel zakładka Dokumenty: DocumentsSettings(shopId, branchId=null, isAdmin).

**Słownik:** DocumentCategory, DocumentTemplate, DocumentTemplateContent, DocumentTemplateLayer (type, content, x, y, width, height, zIndex, opacity, font*, color, src).

---

## Etap 6: Ogłoszenia, motywy, pracownicy, ustawienia oddziału

**Cel:** Tablica ogłoszeń, motywy superadmin, pracownicy oddziału, ustawienia (kategorie lokalne, dodatki płacowe, partnerzy, flota, checklisty, pogrzeby — w zależności od zakresu).

**Zadania:**

1. **Notices:** tabele notices (title, content, city?, scope?, created_at). CRUD; superadmin /superadmin/notices. Strony /notices, /notices/[id], /notices/add.
2. **Themes:** tabele themes (id, name, css). ThemeContext: setActiveTheme(id, css), zapis do localStorage, wstrzykiwanie <style>. /superadmin/themes: lista, dodawanie/edycja motywu (nazwa, pole CSS).
3. **Employees:** EmployeesView w branch: lista z user_company_roles gdzie branch_id=branchId; tylko dla admina; zmiana ról, ewentualnie zaproszenia.
4. **Ustawienia oddziału (settings):** podzakładki: Kategorie (CompanyCategoriesSettings — kategorie magazynowe dla oddziału), Dodatki płacowe (PaySupplementsSettings), Partnerzy (PartnerCompaniesSettings), Flota (FleetSettings — vehicles), Checklisty (ChecklistSettings), Pogrzeb (FuneralSettings), Dokumenty (już w etapie 5). Każdy komponent ładuje dane przez odpowiedni moduł (categories, supplements, partners, vehicles, checklists, funerals).
5. Zaproszenia do firmy: notifications (invitations), createInvitationAction, deleteInvitationAction, getCompanyInvitationsAction; w Company panel: sekcja Zaproszenia, formularz (email, rola), lista z usuń.

**Słownik:** Notice, Theme, Vehicle, Partner, Checklist, Funeral (wg istniejących tabel).

---

## Etap 7: Dopracowanie UX i edge cases

**Cel:** Spójna nawigacja, komunikaty błędów, toasty, ładowanie, puste stany, responsywność.

**Zadania:**

1. Wszędzie gdzie server action: obsługa błędów (try/catch), toast.error/success; rozróżnianie typów błędów (brak uprawnień, nie znaleziono, sieć) — 9.3. Ładowanie: stany loading, spinner/szkielet.
2. Puste listy: komunikaty „Brak oddziałów”, „Brak zamówień”, „Wybierz kategorię” itd.
3. Walidacja formularzy (required, email, NIP); komunikaty po polsku.
4. Responsywność: Sidebar może zwijać się na mobile; Navbar z menu hamburger jeśli potrzeba.
5. **Cache:** React Query lub SWR dla list (zamówienia, szablony, oddziały) z kluczem (branchId/shopId, tab) — 9.3.
6. **Dostępność (a11y):** labele/aria-label przy inputach, focus trap i Esc w modalach — 9.3.
7. **TypeScript:** bez `any` w nowym kodzie; w catch używać `unknown` — 9.5.
8. Dokumentacja: ten plik jako podstawa do dalszych promptów (np. „zaimplementuj Etap 5 zgodnie z APPLICATION_SPEC.md”).
9. **Kryteria gotowości (acceptance) dla każdego etapu:** użytkownik z odpowiednią rolą widzi dane i może wykonać opisane akcje; użytkownik bez uprawnień dostaje błąd lub redirect; brak błędów w konsoli; formularze walidowane; komunikaty po polsku. Dla Etapów 1–2 przykładowo: „Użytkownik bez roli firmy nie widzi /company/panel”, „Po utworzeniu firmy w users są ustawione company_id i branch_id”.

---

# 9. Ulepszenia i dobre praktyki

Poniższe punkty należy traktować jako **zalecenia przy implementacji** (w tym przy realizacji etapów z sekcji 8). Mogą być wdrożone od razu lub w osobnej iteracji „jakości”.

## 9.1 Warstwa autoryzacji i RLS (Supabase)

- **Wspólne funkcje dostępu:** w module auth (lub `lib/access.ts`) zaimplementować `requireBranchAccess(branchId)` oraz `requireShopAccess(shopId)` jak w rozdziale 2.5. Każda server action operująca na zasobie oddziału/sklepu na początku wywołuje odpowiednią funkcję — unikamy powielania warunków i pominięcia sprawdzenia w nowych akcjach.
- **Row Level Security (RLS):** włączyć RLS na tabelach zawierających dane wrażliwe (np. orders, document_templates, inventory, user_company_roles). Polityki SELECT/INSERT/UPDATE/DELETE powinny ograniczać wiersze do tych, gdzie `branch_id` / `shop_id` / `company_id` zgadza się z rolami użytkownika (np. przez `auth.uid()` mapowane na user_id i join z user_company_roles / user_shop_roles). Daje to drugą linię obrony: nawet przy błędzie w aplikacji baza nie zwróci cudzych danych.

## 9.2 Rate limiting i walidacja

- **Rate limiting:** na logowanie i rejestrację (np. max N prób na IP w oknie czasowym) — middleware lub zewnętrzny serwis; dla kosztownych akcji (masowe operacje, eksport) — limit wywołań na użytkownika. W specyfikacji przyjmujemy, że miejsce na limity: middleware Next.js lub Vercel / Supabase Edge Functions.
- **Walidacja wejścia:** wszystkie dane z formularzy i JSON (np. rejestracja, tworzenie firmy, content szablonu) walidować (długość, format email, NIP, zakres liczb). Unikać `any` w TypeScript; dla błędów używać `unknown` i type guardów lub typowanych klas błędów z modułów.

## 9.3 Frontend: cache, błędy, dostępność (a11y)

- **Cache danych:** przy przełączaniu zakładek (np. branch: magazyn → sklepy → magazyn) unikać zbędnego refetchu i migania. Użyć React Query (TanStack Query) lub SWR z kluczem zależnym od (branchId, tab) / (shopId, tab); staleTime/invalidate przy mutacjach. Listy (zamówienia, szablony) cache’ować do czasu invalidation po zapisie.
- **Obsługa błędów:** rozróżniać typy błędów (brak uprawnień, nie znaleziono, błąd sieci, walidacja). Wyświetlać konkretne komunikaty (np. „Brak dostępu do tego oddziału”, „Nie znaleziono zamówienia”) oraz opcjonalnie przycisk „Spróbuj ponownie” z retry. Nie ograniczać się do `console.error` i jednego toasta.
- **Dostępność (a11y):** formularze — każdy input z `<label>` lub `aria-label`; przyciski z czytelną treścią lub `aria-label`. Modale: focus trap (Tab nie wychodzi poza modal), zamknięcie Esc, przywrócenie focusu po zamknięciu. Kontrast kolorów zgodny z WCAG; stan focusu widoczny (outline). W specyfikacji wymagane: aria-label gdzie brak widocznej etykiety, focus trap w modalach, Esc zamyka modal.

## 9.4 Edytor dokumentów: wydajność, undo/redo, zapis

- **Wydajność:** przy przeciąganiu warstw `mousemove` wywołuje setState (pozycja, linie snap) — throttle’ować (np. max 1 update na 16 ms) lub trzymać pozycję w trakcie drag w ref i aktualizować state tylko na mouseup. Przy wielu warstwach ograniczyć re-rendery (np. memo dla listy warstw).
- **Undo/redo:** stos ostatnich stanów `content` (np. ostatnie 50 wersji); Ctrl+Z / Ctrl+Shift+Z cofa / przywraca. Przy każdej istotnej zmianie (dodanie/usunięcie warstwy, zmiana pozycji, edycja tekstu) push do stosu (z ewentualnym debounce dla ciągłego drag).
- **Zapis:** przy dużych szablonach rozważyć zapis przy zamknięciu modala z potwierdzeniem „Masz niezapisane zmiany. Zapisać?”; lub diff tylko zmienionych warstw zamiast wysyłania całego content za każdym „Zapisz”.

## 9.5 Testy i jakość kodu

- **Scenariusze testowe (kryteria akceptacji):** dla każdego etapu z sekcji 8 opisać krótko 2–4 scenariusze, np. „Użytkownik bez roli nie widzi panelu firmy”, „Nowe zamówienie pojawia się na liście w ciągu 2 s”, „Edycja szablonu zapisuje warstwy i orientację”. Mogą być realizowane jako testy E2E (Playwright) lub testy integracyjne (server actions + mock Supabase).
- **TypeScript:** w nowym kodzie unikać `any`; w catch używać `unknown` i sprawdzenia typu. Dążyć do `strict: true` w tsconfig; typowane błędy z modułów (np. `throw new ForbiddenError('...')` i sprawdzanie `err instanceof ForbiddenError`).

## 9.6 Workflow migracji i DevOps

- **Migracje:** pliki w `supabase/migrations/` z nazwą `YYYYMMDDHHMMSS_opis.sql`. Uruchamianie: `supabase db push` (lub `supabase migration up`) w środowisku dev; w CI/CD — migracje przed deployem. Nie hardcodować w migracjach danych zależnych od wygenerowanych ID (np. w data migrations używać relacji po nazwie lub seedów z ustalonymi UUID).
- **Zmienne środowiskowe:** lista w rozdziale „Wymagania środowiska (.env)”; plik `.env.example` w repo (bez wartości wrażliwych) i opis w README, jak skopiować do `.env.local` i uzupełnić.

---

Koniec specyfikacji. Plik można ciąć na mniejsze sekcje i podawać AI np. „Zaimplementuj Etap 2 z docs/APPLICATION_SPEC.md” lub „Zastosuj ulepszenia z sekcji 9.1 i 9.3 w istniejącym kodzie”.
