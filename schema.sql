-- ==========================================
-- SUPABASE SQL SCHEMA - COFFEE SHOP POS
-- ==========================================

-- 1. Create Staff Table (ตารางพนักงาน)
CREATE TABLE IF NOT EXISTS staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'cashier')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Create Customers Table (ตารางลูกค้าสมาชิก)
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    points INTEGER DEFAULT 0 NOT NULL CHECK (points >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. Create Products Table (ตารางสินค้า)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    category TEXT NOT NULL CHECK (category IN ('coffee', 'bakery', 'other')),
    image_url TEXT,
    points_value INTEGER DEFAULT 0 NOT NULL CHECK (points_value >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. Create Orders Table (ตารางประวัติการสั่งซื้อ)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    discount_amount NUMERIC(10, 2) DEFAULT 0 NOT NULL CHECK (discount_amount >= 0),
    points_earned INTEGER DEFAULT 0 NOT NULL,
    points_redeemed INTEGER DEFAULT 0 NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'promptpay', 'card')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 5. Create Order Items Table (ตารางรายละเอียดสินค้าในใบเสร็จ)
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0)
);

-- Enable RLS (Row Level Security) - optional, for simplicity in local setups we can disable or set public policies
-- For this POS web app, we'll create simple access policies allowing all operations for testing.
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations for public staff" ON staff FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations for public customers" ON customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations for public products" ON products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations for public orders" ON orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations for public order_items" ON order_items FOR ALL USING (true) WITH CHECK (true);


-- ==========================================
-- SEED DATA (ข้อมูลเริ่มต้น)
-- ==========================================

-- Insert sample staff (รหัสผ่านง่ายๆ สำหรับทดสอบ: admin123, cashier123)
INSERT INTO staff (username, password, name, role) VALUES
('admin', 'admin123', 'สมชาย แอดมิน', 'admin'),
('cashier1', 'cashier123', 'สมศรี สุขใจ', 'cashier'),
('cashier2', 'cashier123', 'นรินทร์ รักดี', 'cashier')
ON CONFLICT (username) DO NOTHING;

-- Insert sample products (สินค้าตัวอย่าง)
-- Coffee (สะสมแต้มได้ 1 แต้มต่อแก้ว)
INSERT INTO products (name, price, category, image_url, points_value) VALUES
('เอสเพรสโซ่ร้อน (Hot Espresso)', 50.00, 'coffee', 'https://images.unsplash.com/photo-151097252790b-af4f982c9f63?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('เอสเพรสโซ่เย็น (Iced Espresso)', 60.00, 'coffee', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('อเมริกาโน่ร้อน (Hot Americano)', 55.00, 'coffee', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('อเมริกาโน่เย็น (Iced Americano)', 65.00, 'coffee', 'https://images.unsplash.com/photo-1517701553060-d518be46d3fd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('คาปูชิโน่ร้อน (Hot Cappuccino)', 60.00, 'coffee', 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('คาปูชิโน่เย็น (Iced Cappuccino)', 70.00, 'coffee', 'https://images.unsplash.com/photo-1553909489-cd47e0907980?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('ลาเต้ร้อน (Hot Latte)', 60.00, 'coffee', 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('ลาเต้เย็น (Iced Latte)', 70.00, 'coffee', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('คาราเมลมัคคิอาโต้เย็น (Iced Caramel Macchiato)', 80.00, 'coffee', 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1),
('มัทฉะลาเต้เย็น (Iced Matcha Latte)', 75.00, 'coffee', 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 1);

-- Bakery (ไม่สะสมแต้ม = 0 แต้ม)
INSERT INTO products (name, price, category, image_url, points_value) VALUES
('ครัวซองต์เนยสด (Butter Croissant)', 65.00, 'bakery', 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0),
('เค้กช็อกโกแลตหน้านิ่ม (Chocolate Cake)', 85.00, 'bakery', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0),
('สตรอว์เบอร์รี่ชีสเค้ก (Strawberry Cheesecake)', 95.00, 'bakery', 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0),
('บลูเบอร์รี่มัฟฟิน (Blueberry Muffin)', 60.00, 'bakery', 'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0),
('บราวนี่หน้าฟิล์ม (Chocolate Brownie)', 55.00, 'bakery', 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0);

-- Other Drinks/Items (ไม่สะสมแต้ม = 0 แต้ม)
INSERT INTO products (name, price, category, image_url, points_value) VALUES
('ชาไทยเย็น (Iced Thai Tea)', 55.00, 'other', 'https://images.unsplash.com/photo-1586944210601-3f41fc915778?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0),
('ชามะนาวเย็น (Iced Lemon Tea)', 55.00, 'other', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0),
('น้ำดื่มขวด (Water)', 15.00, 'other', 'https://images.unsplash.com/photo-1608885898957-a599fb18ec3d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3', 0);

-- Insert sample customers (ลูกค้าตัวอย่าง)
INSERT INTO customers (phone, name, points) VALUES
('0812345678', 'ใจดี เรียนเก่ง', 15),
('0898765432', 'สมศรี รักเรียน', 8),
('0855551234', 'วันชัย มั่นคง', 2),
('0866667777', 'อรัญญา สวยงาม', 25)
ON CONFLICT (phone) DO NOTHING;
