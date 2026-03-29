# Odtworzenie bazy danych Supabase — jedna pełna instrukcja

Ten plik zawiera **jedną pełną instrukcję** odtworzenia bazy danych projektu (schemat + użytkownik SUPERADMIN) w Supabase.

---

## Kiedy używać

- Baza została wyczyszczona lub zmieniona i chcesz przywrócić pełny schemat.
- Chcesz odtworzyć projekt na nowym projekcie Supabase.
- Potrzebujesz mieć w systemie użytkownika SUPERADMIN (login: `super@admin.pl`, hasło: `jogi123`).

---

## Krok po kroku

1. **Wejdź do panelu Supabase**  
   [https://supabase.com/dashboard](https://supabase.com/dashboard) → wybierz swój projekt.

2. **Otwórz SQL Editor**  
   W lewym menu wybierz **SQL Editor**.

3. **Nowy query**  
   Kliknij **New query**.

4. **Wklej cały skrypt SQL**  
   Skopiuj **całą** zawartość pliku `restore_database_full.sql` z katalogu `docs/` (lub sekcji „Pełny skrypt SQL” poniżej) i wklej do edytora.

5. **(Opcjonalnie) Pełny reset**  
   Jeśli chcesz **wymazać całą bieżącą bazę** i stworzyć ją od zera:
   - Na **początku** skryptu jest sekcja **„Opcjonalny reset”**.
   - Odkomentuj (usuń `--` na początku) linie z `DROP SCHEMA` i `CREATE SCHEMA`, zapisz, a następnie uruchom cały skrypt.  
   **Uwaga:** To usunie wszystkie dane w schemacie `public`.

6. **Uruchom skrypt**  
   Kliknij **Run** (lub Ctrl+Enter). Skrypt tworzy tabele w dobrej kolejności i na końcu dodaje/aktualizuje użytkownika SUPERADMIN.

7. **Sprawdzenie**  
   - W tabeli **Table Editor** powinny być widoczne tabele (m.in. `users`, `companies`, `branches`, `themes`, `app_settings`).
   - Użytkownik: **email** `super@admin.pl`, **hasło** `jogi123`, **global_role** `SUPERADMIN`.  
   - Logowanie w aplikacji: `/login` → wpisz powyższy email i hasło.

---

## Plik ze skryptem

Pełny skrypt SQL znajduje się w pliku:

**`docs/restore_database_full.sql`**

Możesz otworzyć ten plik, skopiować całą zawartość i wkleić ją do Supabase SQL Editor, a następnie uruchomić (Run). Nie trzeba uruchamiać żadnych innych plików ani migracji — ten jeden skrypt odtwarza całą bazę i seed SUPERADMIN.

---

## Po odtworzeniu

- Aplikacja łączy się z bazą przez zmienne z `.env.local`:  
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Upewnij się, że NextAuth ma ustawione `NEXTAUTH_SECRET` i `NEXTAUTH_URL`.
- Domyślny użytkownik po odtworzeniu: **super@admin.pl** / **jogi123** (rola SUPERADMIN).

---

## Rozwiązywanie problemów

| Problem | Co zrobić |
|--------|-----------|
| Błąd „relation already exists” | Skrypt używa `CREATE TABLE IF NOT EXISTS` — zwykle można go uruchomić ponownie. Jeśli wciąż się pojawia, uruchom najpierw opcjonalny reset (krok 5). |
| Brak rozszerzenia pgcrypto | W Supabase jest włączone domyślnie. Jeśli błąd: w SQL Editor wykonaj `CREATE EXTENSION IF NOT EXISTS pgcrypto;`, potem ponownie cały skrypt. |
| SUPERADMIN się nie loguje | Sprawdź w Table Editor tabelę `users`: czy jest wiersz z `email = 'super@admin.pl'` i `global_role = 'SUPERADMIN'`. Jeśli nie ma, uruchom tylko fragment „Seed SUPERADMIN” ze skryptu. |

---

Koniec instrukcji. Skrypt SQL jest w pliku **`docs/restore_database_full.sql`**.
