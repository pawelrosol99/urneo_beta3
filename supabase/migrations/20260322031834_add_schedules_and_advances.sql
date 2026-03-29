-- Create schedules table
CREATE TABLE IF NOT EXISTS public.schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  start_time TIME WITHOUT TIME ZONE,
  end_time TIME WITHOUT TIME ZONE,
  type TEXT NOT NULL DEFAULT 'WORK',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT schedules_type_check CHECK (type IN ('WORK', 'VACATION', 'SICK_LEAVE')),
  CONSTRAINT schedules_location_check CHECK (
    (branch_id IS NOT NULL AND shop_id IS NULL) OR 
    (shop_id IS NOT NULL AND branch_id IS NULL)
  )
);

-- Enable RLS for schedules
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;

-- Create salary_advances table
CREATE TABLE IF NOT EXISTS public.salary_advances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE CASCADE,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  given_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  notes TEXT,
  added_by_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT advances_location_check CHECK (
    (branch_id IS NOT NULL AND shop_id IS NULL) OR 
    (shop_id IS NOT NULL AND branch_id IS NULL)
  )
);

-- Enable RLS for salary_advances
ALTER TABLE public.salary_advances ENABLE ROW LEVEL SECURITY;

-- RLS Policies for schedules
-- SELECT policy
CREATE POLICY "Users can view their own schedules and admins can view all" ON public.schedules
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.global_role = 'SUPERADMIN'
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.branch_id = schedules.branch_id
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.company_id = (SELECT company_id FROM public.branches WHERE id = schedules.branch_id)
      AND ucr.branch_id IS NULL
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_shop_roles usr 
      WHERE usr.user_id = auth.uid() 
      AND usr.role = 'ADMIN' 
      AND usr.shop_id = schedules.shop_id
    )
  );

-- INSERT/UPDATE/DELETE policies (Admin only)
CREATE POLICY "Admins can manage schedules" ON public.schedules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.global_role = 'SUPERADMIN'
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.branch_id = schedules.branch_id
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.company_id = (SELECT company_id FROM public.branches WHERE id = schedules.branch_id)
      AND ucr.branch_id IS NULL
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_shop_roles usr 
      WHERE usr.user_id = auth.uid() 
      AND usr.role = 'ADMIN' 
      AND usr.shop_id = schedules.shop_id
    )
  );

-- RLS Policies for salary_advances
-- SELECT policy
CREATE POLICY "Users can view their own advances and admins can view all" ON public.salary_advances
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.global_role = 'SUPERADMIN'
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.branch_id = salary_advances.branch_id
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.company_id = (SELECT company_id FROM public.branches WHERE id = salary_advances.branch_id)
      AND ucr.branch_id IS NULL
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_shop_roles usr 
      WHERE usr.user_id = auth.uid() 
      AND usr.role = 'ADMIN' 
      AND usr.shop_id = salary_advances.shop_id
    )
  );

-- INSERT/UPDATE/DELETE policies (Admin only)
CREATE POLICY "Admins can manage salary_advances" ON public.salary_advances
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.global_role = 'SUPERADMIN'
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.branch_id = salary_advances.branch_id
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_company_roles ucr 
      WHERE ucr.user_id = auth.uid() 
      AND ucr.role = 'ADMIN' 
      AND ucr.company_id = (SELECT company_id FROM public.branches WHERE id = salary_advances.branch_id)
      AND ucr.branch_id IS NULL
    ) OR
    EXISTS (
      SELECT 1 FROM public.user_shop_roles usr 
      WHERE usr.user_id = auth.uid() 
      AND usr.role = 'ADMIN' 
      AND usr.shop_id = salary_advances.shop_id
    )
  );
