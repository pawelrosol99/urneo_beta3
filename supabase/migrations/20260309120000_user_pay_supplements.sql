CREATE TABLE IF NOT EXISTS user_pay_supplements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references users(id) not null,
  branch_id uuid references branches(id) not null,
  supplement_id uuid references pay_supplements(id) not null,
  work_session_id uuid references work_sessions(id),
  created_at timestamptz default now() not null
);

ALTER TABLE user_pay_supplements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own added supplements"
  ON user_pay_supplements FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own added supplements"
  ON user_pay_supplements FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all user supplements"
  ON user_pay_supplements FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_company_roles
      WHERE user_company_roles.user_id = auth.uid()
        AND user_company_roles.role = 'ADMIN'
    )
  );
