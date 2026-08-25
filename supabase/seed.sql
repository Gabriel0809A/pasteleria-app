-- ========================================================
-- SEED DATA FOR OUR SWEET BAKERY HAVEN
-- ========================================================

-- Clean up existing seed records (optional)
TRUNCATE public.order_items, public.orders, public.cart_items, public.wishlist, public.product_weights, public.products, public.sellers, public.categories CASCADE;

-- 1. SEED CATEGORIES
INSERT INTO public.categories (id, name, slug, icon_name, sort_order) VALUES
('c1000000-0000-0000-0000-000000000001', 'Cup Cake', 'cup-cake', 'cake-variant', 1),
('c1000000-0000-0000-0000-000000000002', 'Cookies', 'cookies', 'cookie', 2),
('c1000000-0000-0000-0000-000000000003', 'Donuts', 'donuts', 'doughnut', 3),
('c1000000-0000-0000-0000-000000000004', 'Breads', 'breads', 'bread-slice', 4),
('c1000000-0000-0000-0000-000000000005', 'Cakes', 'cakes', 'cake', 5);

-- 2. SEED SELLERS
INSERT INTO public.sellers (id, name, role, avatar_url, phone, rating) VALUES
('s1000000-0000-0000-0000-000000000001', 'Jenny Wilson', 'Master Baker', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80', '+1 234 567 8900', 4.9),
('s1000000-0000-0000-0000-000000000002', 'Robert Fox', 'Pastry Chef', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80', '+1 234 567 8901', 4.8);

-- 3. SEED PRODUCTS
INSERT INTO public.products (id, seller_id, category_id, name, description, price_base, rating, reviews_count, is_featured, is_veg, discount_percentage, image_url, gallery_urls) VALUES
(
    'p1000000-0000-0000-0000-000000000001',
    's1000000-0000-0000-0000-000000000001',
    'c1000000-0000-0000-0000-000000000005',
    'Chocolate Cake',
    'Indulge in our rich, moist triple-chocolate layer cake topped with handcrafted chocolate truffles, smooth ganache drip, and fresh berries. Baked fresh daily with premium Belgian cocoa.',
    25.00,
    4.9,
    154,
    true,
    true,
    15,
    'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=800&q=80"]'::jsonb
),
(
    'p1000000-0000-0000-0000-000000000002',
    's1000000-0000-0000-0000-000000000001',
    'c1000000-0000-0000-0000-000000000001',
    'Strawberry Delight Cupcake',
    'Soft vanilla bean sponge topped with fresh strawberry buttercream and organic berry compote infusion.',
    12.00,
    4.8,
    98,
    true,
    true,
    10,
    'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80"]'::jsonb
),
(
    'p1000000-0000-0000-0000-000000000003',
    's1000000-0000-0000-0000-000000000002',
    'c1000000-0000-0000-0000-000000000002',
    'Choco Chip Cookies Box',
    'Crispy on the edges, chewy in the center. Loaded with 70% dark chocolate chips and sea salt flakes.',
    18.50,
    4.7,
    84,
    true,
    true,
    0,
    'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80"]'::jsonb
),
(
    'p1000000-0000-0000-0000-000000000004',
    's1000000-0000-0000-0000-000000000002',
    'c1000000-0000-0000-0000-000000000003',
    'Glazed Chocolate Donuts',
    'Fluffy brioche donuts coated in rich cocoa glaze and rainbow sprinkles.',
    14.00,
    4.9,
    210,
    true,
    true,
    40,
    'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80',
    '["https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80"]'::jsonb
);

-- 4. SEED PRODUCT WEIGHTS
INSERT INTO public.product_weights (product_id, weight_label, price_multiplier, is_default) VALUES
('p1000000-0000-0000-0000-000000000001', '0.5 Kg', 1.00, true),
('p1000000-0000-0000-0000-000000000001', '1 Kg', 1.80, false),
('p1000000-0000-0000-0000-000000000001', '1.5 Kg', 2.60, false),
('p1000000-0000-0000-0000-000000000001', '2 Kg', 3.40, false),
('p1000000-0000-0000-0000-000000000001', '4 Kg', 6.00, false);
