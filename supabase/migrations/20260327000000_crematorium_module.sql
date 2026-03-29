-- Add is_crematorium to branches if not exists
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'branches' AND column_name = 'is_crematorium') THEN
        ALTER TABLE branches ADD COLUMN is_crematorium BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Table for Crematorium Ovens
CREATE TABLE IF NOT EXISTS crematorium_ovens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#3b82f6',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table for Crematorium Options (e.g., Urn, Music, Ritual)
CREATE TABLE IF NOT EXISTS crematorium_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    category TEXT NOT NULL, -- 'URN', 'MUSIC', 'RITUAL', 'OTHER'
    name TEXT NOT NULL,
    price DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table for Cremations
CREATE TABLE IF NOT EXISTS cremations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    funeral_id UUID REFERENCES funerals(id) ON DELETE SET NULL, -- Optional, can be a direct cremation
    oven_id UUID REFERENCES crematorium_ovens(id) ON DELETE SET NULL,
    
    -- Deceased data (if not linked to funeral)
    deceased_first_name TEXT,
    deceased_last_name TEXT,
    date_of_death DATE,
    
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER DEFAULT 120,
    
    status TEXT DEFAULT 'SCHEDULED', -- 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'
    notes TEXT,
    
    selected_options JSONB DEFAULT '[]', -- List of {option_id, price}
    total_price DECIMAL(10,2) DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE crematorium_ovens ENABLE ROW LEVEL SECURITY;
ALTER TABLE crematorium_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE cremations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated access to ovens" ON crematorium_ovens FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated access to options" ON crematorium_options FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated access to cremations" ON cremations FOR ALL USING (auth.role() = 'authenticated');
