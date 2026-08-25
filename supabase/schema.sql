-- ========================================================
-- DATABASE SCHEMA FOR PASTELERIA / BAKERY APP (SUPABASE)
-- RLS DISABLED FOR DIRECT READ/WRITE ACCESS
-- ========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------
-- 1. PROFILES TABLE (User Accounts: Cliente vs Vendedor)
-- --------------------------------------------------------
DROP TABLE IF EXISTS public.favorites CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.product_weights CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.sellers CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL DEFAULT 'Usuario',
    last_name TEXT NOT NULL DEFAULT '',
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    address TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'cliente', -- 'cliente' OR 'vendedor'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Automatically create a Profile whenever a new user registers via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'first_name', 'Usuario'),
    COALESCE(new.raw_user_meta_data->>'last_name', 'Nuevo'),
    COALESCE(new.raw_user_meta_data->>'role', 'cliente')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- --------------------------------------------------------
-- 2. CATEGORIES TABLE
-- --------------------------------------------------------
CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    icon_name TEXT,
    image_url TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.categories DISABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------
-- 3. SELLERS / REPOSTEROS TABLE
-- --------------------------------------------------------
CREATE TABLE public.sellers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'Chef Repostera',
    avatar_url TEXT,
    phone TEXT,
    rating NUMERIC(2,1) DEFAULT 4.9,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.sellers DISABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------
-- 4. PRODUCTS TABLE (Linked to Seller and Category)
-- --------------------------------------------------------
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    seller_id UUID REFERENCES public.sellers(id) ON DELETE SET NULL,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    price_base NUMERIC(10,2) NOT NULL,
    rating NUMERIC(2,1) DEFAULT 4.8,
    reviews_count INT DEFAULT 120,
    sales_count INT DEFAULT 0, -- For top-selling featured calculations
    favorites_count INT DEFAULT 0, -- For favorites popularity calculations
    is_featured BOOLEAN DEFAULT false,
    is_veg BOOLEAN DEFAULT true,
    discount_percentage INT DEFAULT 0,
    image_url TEXT NOT NULL,
    gallery_urls JSONB DEFAULT '[]'::jsonb,
    weights JSONB DEFAULT '[{"label": "0.5 Kg", "multiplier": 1.0}]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------
-- 5. FAVORITES TABLE (Wishlist linkage)
-- --------------------------------------------------------
CREATE TABLE public.favorites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

ALTER TABLE public.favorites DISABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------
-- 6. ORDERS TABLE
-- --------------------------------------------------------
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_price NUMERIC(10,2) NOT NULL,
    status TEXT DEFAULT 'pendiente', -- 'pendiente', 'preparando', 'completado', 'cancelado'
    delivery_address TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------
-- 7. ORDER ITEMS TABLE
-- --------------------------------------------------------
CREATE TABLE public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    quantity INT NOT NULL DEFAULT 1,
    selected_weight TEXT DEFAULT '0.5 Kg',
    unit_price NUMERIC(10,2) NOT NULL
);

ALTER TABLE public.order_items DISABLE ROW LEVEL SECURITY;

-- ========================================================
-- SEED INITIAL DATA (CATEGORIES, SELLERS, PRODUCTS, PROFILES)
-- ========================================================

-- Seed Categories
INSERT INTO public.categories (id, name, slug, icon_name, sort_order) VALUES
('40000000-0000-0000-0000-000000000001', 'Cupcakes', 'cup-cake', 'cake', 1),
('40000000-0000-0000-0000-000000000002', 'Galletas', 'cookies', 'cookie', 2),
('40000000-0000-0000-0000-000000000003', 'Donas', 'donuts', 'donut-large', 3),
('40000000-0000-0000-0000-000000000004', 'Panes', 'breads', 'bakery-dining', 4),
('40000000-0000-0000-0000-000000000005', 'Pasteles', 'cakes', 'cake', 5)
ON CONFLICT (id) DO NOTHING;

-- Seed Auth Users & Profiles
INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud) VALUES
('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'jenny.wilson@bakery.com', '', NOW(), '{"provider":"email","providers":["email"]}', '{"first_name":"Jenny","last_name":"Wilson","role":"vendedor"}', NOW(), NOW(), 'authenticated', 'authenticated'),
('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'aroni.solis@example.com', '', NOW(), '{"provider":"email","providers":["email"]}', '{"first_name":"Aroni","last_name":"Solís","role":"cliente"}', NOW(), NOW(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, first_name, last_name, email, phone, address, role, avatar_url) VALUES
('10000000-0000-0000-0000-000000000001', 'Jenny', 'Wilson', 'jenny.wilson@bakery.com', '+1 234 567 8900', 'Av. Pastelera 456, Lima', 'vendedor', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80'),
('10000000-0000-0000-0000-000000000002', 'Aroni', 'Solís', 'aroni.solis@example.com', '+51 987 654 321', 'Av. La Marina 1234, Lima', 'cliente', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sellers (id, profile_id, name, role, avatar_url, phone, rating) VALUES
('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Jenny Wilson', 'Maestra Repostera', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80', '+1 234 567 8900', 4.9)
ON CONFLICT (id) DO NOTHING;

-- Seed Products
INSERT INTO public.products (
    id, seller_id, category_id, name, description, price_base, rating, reviews_count, sales_count, favorites_count, is_featured, is_veg, discount_percentage, image_url, gallery_urls, weights
) VALUES
(
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000005',
    'Pastel de Chocolate',
    'Deléitate con nuestro rico y húmedo pastel de tres capas de chocolate cubierto con trufas de chocolate artesanales, suave ganache y bayas frescas. Horneado fresco diariamente con cacao belga premium.',
    25.00, 4.9, 154, 320, 85, true, true, 15,
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=800&q=80", "https://videos.pexels.com/video-files/35667874/35667874-sd_640_360_30fps.mp4"]'::jsonb,
    '[{"label": "0.5 Kg", "multiplier": 1.0}, {"label": "1 Kg", "multiplier": 1.8}, {"label": "1.5 Kg", "multiplier": 2.6}, {"label": "2 Kg", "multiplier": 3.4}, {"label": "4 Kg", "multiplier": 6.0}]'::jsonb
),
(
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    'Cupcake Delicia de Fresa',
    'Suave bizcocho de vainilla cubierto con crema de mantequilla de fresa fresca y compota de frutos rojos orgánicos.',
    12.00, 4.8, 98, 210, 42, true, true, 10,
    'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80"]'::jsonb,
    '[{"label": "0.5 Kg", "multiplier": 1.0}, {"label": "1 Kg", "multiplier": 1.8}]'::jsonb
),
(
    '30000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000002',
    'Caja de Galletas Especiales',
    'Variedad de galletas artesanales horneadas diariamente: chispas de chocolate, avena con miel y mantequilla.',
    15.00, 4.7, 76, 180, 29, true, true, 0,
    'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=800&q=80"]'::jsonb,
    '[{"label": "0.5 Kg", "multiplier": 1.0}]'::jsonb
),
(
    '30000000-0000-0000-0000-000000000004',
    '20000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000003',
    'Pack de Donas Glaseadas',
    'Caja de 6 donas esponjosas con glaseado artesanal de frambuesa, chocolate belga y vainilla.',
    14.00, 4.9, 210, 450, 95, true, true, 20,
    'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"]'::jsonb,
    '[{"label": "0.5 Kg", "multiplier": 1.0}]'::jsonb
)
ON CONFLICT (id) DO NOTHING;
