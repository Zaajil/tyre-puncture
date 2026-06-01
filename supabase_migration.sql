-- ============================================
-- TyreFix — Supabase Database Migration
-- ============================================
-- Run this SQL in your Supabase SQL Editor (Dashboard > SQL Editor)

-- 1. Create the shops table
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  opening_time TIME DEFAULT '08:00',
  closing_time TIME DEFAULT '21:00',
  days_open TEXT[] DEFAULT ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  rating REAL DEFAULT 0,
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Enable Row Level Security
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS policies

-- Allow anyone to read active shops (public read)
CREATE POLICY "Public can read active shops"
  ON public.shops
  FOR SELECT
  USING (is_active = true);

-- Allow anon users to insert shops (for admin panel without auth)
-- In production, you should use Supabase Auth and restrict this
CREATE POLICY "Allow insert for all"
  ON public.shops
  FOR INSERT
  WITH CHECK (true);

-- Allow anon users to update shops
CREATE POLICY "Allow update for all"
  ON public.shops
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Allow anon users to delete shops
CREATE POLICY "Allow delete for all"
  ON public.shops
  FOR DELETE
  USING (true);

-- Also allow reading inactive shops (for admin panel)
CREATE POLICY "Allow read all for admin"
  ON public.shops
  FOR SELECT
  USING (true);

-- 4. Enable realtime for the shops table
ALTER PUBLICATION supabase_realtime ADD TABLE public.shops;

-- 5. Create an index on latitude/longitude for faster geospatial queries
CREATE INDEX IF NOT EXISTS idx_shops_location ON public.shops (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_shops_active ON public.shops (is_active);

-- 6. Insert some sample data (optional — remove if using scraper)
INSERT INTO public.shops (name, address, phone, latitude, longitude, opening_time, closing_time, days_open, rating) VALUES
  ('Sri Balaji Tyre Works', 'No. 45, OMR Road, Thoraipakkam, Chennai', '+91 98765 43210', 12.9352, 80.2274, '07:00', '22:00', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], 4.3),
  ('Kumar Tyre Point', '12/3, Anna Nagar Main Road, Chennai', '+91 87654 32109', 13.0850, 80.2101, '08:00', '21:00', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat'], 4.1),
  ('Raj Puncture Shop', 'Near Bus Stand, Velachery, Chennai', '+91 76543 21098', 12.9815, 80.2180, '06:00', '23:00', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], 4.5),
  ('New Star Tyres', '78, Mount Road, Guindy, Chennai', '+91 65432 10987', 13.0067, 80.2206, '08:30', '20:30', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat'], 3.8),
  ('Amman Tyre Service', 'Perungudi Main Road, Chennai', '+91 54321 09876', 12.9611, 80.2414, '07:00', '21:00', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], 4.0),
  ('Speed Tyre Hub', 'Adyar Signal, Chennai', '+91 99887 76655', 13.0012, 80.2565, '06:30', '22:30', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], 4.6),
  ('Lucky Puncture & Tyres', 'Tambaram West, Chennai', '+91 88776 65544', 12.9249, 80.1000, '08:00', '20:00', ARRAY['Mon','Tue','Wed','Thu','Fri'], 3.5),
  ('Mahalakshmi Tyre Works', 'T. Nagar, Chennai', '+91 77665 54433', 13.0418, 80.2341, '09:00', '19:00', ARRAY['Mon','Tue','Wed','Thu','Fri','Sat'], 4.2);
