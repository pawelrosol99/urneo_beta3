-- Lista magazynu: WHERE owner_type = ? AND owner_id = ? ORDER BY updated_at

CREATE INDEX IF NOT EXISTS idx_inventory_owner_type_owner_id
  ON public.inventory (owner_type, owner_id);

CREATE INDEX IF NOT EXISTS idx_inventory_owner_updated_at_desc
  ON public.inventory (owner_type, owner_id, updated_at DESC);
