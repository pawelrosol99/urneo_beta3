-- Ustaw branch_id = null dla jednego admina firmy na firmę (najwcześniej przypisany = twórca)
-- Dzięki temu twórca firmy ma dostęp do panelu firmy i wszystkich oddziałów.
UPDATE user_company_roles u
SET branch_id = null
WHERE u.role = 'ADMIN'
  AND u.id IN (
    SELECT id FROM (
      SELECT id, ROW_NUMBER() OVER (PARTITION BY company_id ORDER BY created_at ASC) AS rn
      FROM user_company_roles
      WHERE role = 'ADMIN'
    ) sub
    WHERE sub.rn = 1
  );
