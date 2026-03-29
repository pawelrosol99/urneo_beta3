-- Listy zamówień i zapytania pod dzwonek filtrują po branch_id / shop_id + ordered_at + status.
-- Bez indeksów Postgres często robi seq scan na większych tabelach (setki ms).

CREATE INDEX IF NOT EXISTS idx_orders_branch_id_ordered_at_desc
  ON public.orders (branch_id, ordered_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_shop_id_ordered_at_desc
  ON public.orders (shop_id, ordered_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_branch_id_status
  ON public.orders (branch_id, status);

CREATE INDEX IF NOT EXISTS idx_orders_shop_id_status
  ON public.orders (shop_id, status);
