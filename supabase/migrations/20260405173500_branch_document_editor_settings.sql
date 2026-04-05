-- Dodanie kolumny document_editor_settings do tabeli branches
ALTER TABLE branches ADD COLUMN IF NOT EXISTS document_editor_settings JSONB DEFAULT '{}'::jsonb;
