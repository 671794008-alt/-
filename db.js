// ==========================================================================
// DATABASE LAYER (db.js) - SUPABASE & LOCAL MOCK FALLBACK
// ==========================================================================

const db = {
    supabase: null,
    isMock: true,
    config: {
        url: '',
        key: ''
    },

    // 1. Initial configuration and setup
    async init() {
        // Load settings from localStorage
        const savedUrl = localStorage.getItem('coffee_pos_supabase_url');
        const savedKey = localStorage.getItem('coffee_pos_supabase_key');
        
        if (savedUrl && savedKey) {
            this.config.url = savedUrl;
            this.config.key = savedKey;
            
            try {
                // Initialize Supabase from the CDN script (loaded in index.html)
                // The library attaches itself to window.supabase
                if (window.supabase) {
                    this.supabase = window.supabase.createClient(savedUrl, savedKey);
                    // Test connection briefly
                    const { data, error } = await this.supabase.from('products').select('count', { count: 'exact', head: true });
                    if (!error) {
                        this.isMock = false;
                        console.log("Supabase connected successfully!");
                        return true;
                    }
                }
            } catch (err) {
                console.error("Failed to connect to Supabase, falling back to mock database.", err);
            }
        }
        
        // Fallback to local storage mock database
        this.isMock = true;
        this.initMockDatabase();
        console.log("Using Mock Database (Offline Mode)");
        return false;
    },

    // 2. Test Supabase connection helper
    async testConnection(url, key) {
        try {
            if (!window.supabase) return { success: false, error: 'Supabase library not loaded' };
            const client = window.supabase.createClient(url, key);
            const { error } = await client.from('products').select('count', { head: true });
            if (error) throw error;
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message || err };
        }
    },

    // 3. Save Supabase config to local storage
    saveConfig(url, key) {
        localStorage.setItem('coffee_pos_supabase_url', url);
        localStorage.setItem('coffee_pos_supabase_key', key);
        this.config.url = url;
        this.config.key = key;
    },

    // 4. Clear Supabase config
    clearConfig() {
        localStorage.removeItem('coffee_pos_supabase_url');
        localStorage.removeItem('coffee_pos_supabase_key');
        this.config.url = '';
        this.config.key = '';
        this.supabase = null;
        this.isMock = true;
        this.initMockDatabase();
    },

    // ==========================================
    // MOCK DATABASE SEEDING & LOGIC
    // ==========================================
    initMockDatabase() {
        if (!localStorage.getItem('mock_staff')) {
            const defaultStaff = [
                { id: 's1', username: 'admin', password: 'admin123', name: 'สมชาย แอดมิน', role: 'admin' },
                { id: 's2', username: 'cashier1', password: 'cashier123', name: 'สมศรี สุขใจ', role: 'cashier' },
                { id: 's3', username: 'cashier2', password: 'cashier123', name: 'นรินทร์ รักดี', role: 'cashier' }
            ];
            localStorage.setItem('mock_staff', JSON.stringify(defaultStaff));
        }

        if (!localStorage.getItem('mock_products')) {
            const defaultProducts = [
                // Coffee
                { id: 'p1', name: 'เอสเพรสโซ่ร้อน (Hot Espresso)', price: 50.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-151097252790b-af4f982c9f63?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p2', name: 'เอสเพรสโซ่เย็น (Iced Espresso)', price: 60.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p3', name: 'อเมริกาโน่ร้อน (Hot Americano)', price: 55.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p4', name: 'อเมริกาโน่เย็น (Iced Americano)', price: 65.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1517701553060-d518be46d3fd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p5', name: 'คาปูชิโน่ร้อน (Hot Cappuccino)', price: 60.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p6', name: 'คาปูชิโน่เย็น (Iced Cappuccino)', price: 70.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1553909489-cd47e0907980?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p7', name: 'ลาเต้ร้อน (Hot Latte)', price: 60.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p8', name: 'ลาเต้เย็น (Iced Latte)', price: 70.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p9', name: 'คาราเมลมัคคิอาโต้เย็น (Iced Caramel Macchiato)', price: 80.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p10', name: 'มัทฉะลาเต้เย็น (Iced Matcha Latte)', price: 75.00, category: 'coffee', points_value: 1, image_url: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                // Bakery
                { id: 'p11', name: 'ครัวซองต์เนยสด (Butter Croissant)', price: 65.00, category: 'bakery', points_value: 0, image_url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p12', name: 'เค้กช็อกโกแลตหน้านิ่ม (Chocolate Cake)', price: 85.00, category: 'bakery', points_value: 0, image_url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p13', name: 'สตรอว์เบอร์รี่ชีสเค้ก (Strawberry Cheesecake)', price: 95.00, category: 'bakery', points_value: 0, image_url: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p14', name: 'บลูเบอร์รี่มัฟฟิน (Blueberry Muffin)', price: 60.00, category: 'bakery', points_value: 0, image_url: 'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p15', name: 'บราวนี่หน้าฟิล์ม (Chocolate Brownie)', price: 55.00, category: 'bakery', points_value: 0, image_url: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                // Other
                { id: 'p16', name: 'ชาไทยเย็น (Iced Thai Tea)', price: 55.00, category: 'other', points_value: 0, image_url: 'https://images.unsplash.com/photo-1586944210601-3f41fc915778?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p17', name: 'ชามะนาวเย็น (Iced Lemon Tea)', price: 55.00, category: 'other', points_value: 0, image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' },
                { id: 'p18', name: 'น้ำดื่มขวด (Water)', price: 15.00, category: 'other', points_value: 0, image_url: 'https://images.unsplash.com/photo-1608885898957-a599fb18ec3d?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3' }
            ];
            localStorage.setItem('mock_products', JSON.stringify(defaultProducts));
        }

        if (!localStorage.getItem('mock_customers')) {
            const defaultCustomers = [
                { id: 'c1', phone: '0812345678', name: 'ใจดี เรียนเก่ง', points: 15, created_at: new Date().toISOString() },
                { id: 'c2', phone: '0898765432', name: 'สมศรี รักเรียน', points: 8, created_at: new Date().toISOString() },
                { id: 'c3', phone: '0855551234', name: 'วันชัย มั่นคง', points: 2, created_at: new Date().toISOString() },
                { id: 'c4', phone: '0866667777', name: 'อรัญญา สวยงาม', points: 25, created_at: new Date().toISOString() }
            ];
            localStorage.setItem('mock_customers', JSON.stringify(defaultCustomers));
        }

        if (!localStorage.getItem('mock_orders')) {
            // Generate some mock orders for dashboard analytics (past 7 days)
            const mockOrders = [];
            const mockOrderItems = [];
            const products = JSON.parse(localStorage.getItem('mock_products'));
            const customers = JSON.parse(localStorage.getItem('mock_customers'));
            const staff = JSON.parse(localStorage.getItem('mock_staff'));
            const paymentMethods = ['cash', 'promptpay', 'card'];

            for (let i = 6; i >= 0; i--) {
                // Set order date
                const orderDate = new Date();
                orderDate.setDate(orderDate.getDate() - i);
                
                // Number of orders per day (2 to 5)
                const numOrders = Math.floor(Math.random() * 4) + 2;
                
                for (let j = 0; j < numOrders; j++) {
                    const orderId = 'o_' + Math.random().toString(36).substr(2, 9);
                    const randomStaff = staff[Math.floor(Math.random() * staff.length)];
                    const hasCustomer = Math.random() > 0.4;
                    const randomCustomer = hasCustomer ? customers[Math.floor(Math.random() * customers.length)] : null;
                    const payMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
                    
                    // Add items (1 to 3 items)
                    const numItems = Math.floor(Math.random() * 3) + 1;
                    let totalAmount = 0;
                    let pointsEarned = 0;
                    
                    for (let k = 0; k < numItems; k++) {
                        const randomProduct = products[Math.floor(Math.random() * products.length)];
                        const qty = Math.floor(Math.random() * 2) + 1;
                        const subtotal = randomProduct.price * qty;
                        totalAmount += subtotal;
                        
                        // Points only on Coffee
                        if (randomProduct.category === 'coffee') {
                            pointsEarned += (randomProduct.points_value || 1) * qty;
                        }
                        
                        mockOrderItems.push({
                            id: 'oi_' + Math.random().toString(36).substr(2, 9),
                            order_id: orderId,
                            product_id: randomProduct.id,
                            product_name: randomProduct.name, // for mock lookup simplicity
                            quantity: qty,
                            unit_price: randomProduct.price,
                            subtotal: subtotal
                        });
                    }

                    // Simulated discount/redeem randomly if customer has points
                    let pointsRedeemed = 0;
                    let discountAmount = 0;
                    if (randomCustomer && randomCustomer.points >= 10 && Math.random() > 0.7) {
                        pointsRedeemed = 10;
                        discountAmount = 60.00; // Free coffee discount
                        totalAmount = Math.max(0, totalAmount - discountAmount);
                    }

                    mockOrders.push({
                        id: orderId,
                        staff_id: randomStaff.id,
                        staff_name: randomStaff.name,
                        customer_id: randomCustomer ? randomCustomer.id : null,
                        customer_name: randomCustomer ? randomCustomer.name : 'ลูกค้าทั่วไป',
                        customer_phone: randomCustomer ? randomCustomer.phone : '-',
                        total_amount: totalAmount,
                        discount_amount: discountAmount,
                        points_earned: pointsEarned,
                        points_redeemed: pointsRedeemed,
                        payment_method: payMethod,
                        created_at: orderDate.toISOString()
                    });

                    // Update mock customer points
                    if (randomCustomer) {
                        randomCustomer.points = Math.max(0, randomCustomer.points + pointsEarned - pointsRedeemed);
                    }
                }
            }
            
            localStorage.setItem('mock_orders', JSON.stringify(mockOrders));
            localStorage.setItem('mock_order_items', JSON.stringify(mockOrderItems));
            localStorage.setItem('mock_customers', JSON.stringify(customers));
        }
    },

    // ==========================================
    // API OPERATIONS (SUPABASE OR MOCK SELECTORS)
    // ==========================================

    // Get all active staff
    async getStaff() {
        if (this.isMock) {
            return JSON.parse(localStorage.getItem('mock_staff'));
        } else {
            const { data, error } = await this.supabase
                .from('staff')
                .select('*')
                .order('name', { ascending: true });
            if (error) throw error;
            return data;
        }
    },

    // Authenticate a staff member
    async authenticateStaff(username, password) {
        if (this.isMock) {
            const staffList = JSON.parse(localStorage.getItem('mock_staff'));
            const user = staffList.find(s => s.username === username && s.password === password);
            if (user) {
                return { success: true, user };
            }
            return { success: false, error: 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง' };
        } else {
            // Read from staff table
            const { data, error } = await this.supabase
                .from('staff')
                .select('*')
                .eq('username', username)
                .eq('password', password) // plaintext for simple setup
                .single();
            
            if (error || !data) {
                return { success: false, error: 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง' };
            }
            return { success: true, user: data };
        }
    },

    // Fetch all products
    async getProducts() {
        if (this.isMock) {
            return JSON.parse(localStorage.getItem('mock_products'));
        } else {
            const { data, error } = await this.supabase
                .from('products')
                .select('*')
                .order('category', { ascending: true })
                .order('name', { ascending: true });
            if (error) throw error;
            return data;
        }
    },

    // Fetch all customers
    async getCustomers() {
        if (this.isMock) {
            return JSON.parse(localStorage.getItem('mock_customers'));
        } else {
            const { data, error } = await this.supabase
                .from('customers')
                .select('*')
                .order('name', { ascending: true });
            if (error) throw error;
            return data;
        }
    },

    // Find customer by phone
    async findCustomerByPhone(phone) {
        if (this.isMock) {
            const customers = JSON.parse(localStorage.getItem('mock_customers'));
            const customer = customers.find(c => c.phone === phone);
            return customer || null;
        } else {
            const { data, error } = await this.supabase
                .from('customers')
                .select('*')
                .eq('phone', phone)
                .maybeSingle();
            if (error) {
                console.error("Error finding customer:", error);
                return null;
            }
            return data;
        }
    },

    // Create a new customer
    async createCustomer(name, phone) {
        if (this.isMock) {
            const customers = JSON.parse(localStorage.getItem('mock_customers'));
            // Check duplicate
            if (customers.some(c => c.phone === phone)) {
                throw new Error('เบอร์โทรศัพท์นี้ถูกใช้งานแล้ว');
            }
            const newCustomer = {
                id: 'c_' + Math.random().toString(36).substr(2, 9),
                name,
                phone,
                points: 0,
                created_at: new Date().toISOString()
            };
            customers.push(newCustomer);
            localStorage.setItem('mock_customers', JSON.stringify(customers));
            return newCustomer;
        } else {
            const { data, error } = await this.supabase
                .from('customers')
                .insert([{ name, phone, points: 0 }])
                .select()
                .single();
            if (error) throw error;
            return data;
        }
    },

    // Update customer points
    async updateCustomerPoints(id, pointsChange) {
        if (this.isMock) {
            const customers = JSON.parse(localStorage.getItem('mock_customers'));
            const index = customers.findIndex(c => c.id === id);
            if (index !== -1) {
                customers[index].points = Math.max(0, customers[index].points + pointsChange);
                localStorage.setItem('mock_customers', JSON.stringify(customers));
                return customers[index];
            }
            throw new Error('ไม่พบข้อมูลลูกค้า');
        } else {
            // Requires first fetching current points or writing a raw SQL update RPC
            // For client-side simplicity, we fetch first, then update
            const { data: customer, error: fetchErr } = await this.supabase
                .from('customers')
                .select('points')
                .eq('id', id)
                .single();
            if (fetchErr) throw fetchErr;

            const newPoints = Math.max(0, customer.points + pointsChange);

            const { data, error } = await this.supabase
                .from('customers')
                .update({ points: newPoints })
                .eq('id', id)
                .select()
                .single();
            if (error) throw error;
            return data;
        }
    },

    // Submit a completed order
    async createOrder(orderData, itemsData) {
        if (this.isMock) {
            const orders = JSON.parse(localStorage.getItem('mock_orders')) || [];
            const orderItems = JSON.parse(localStorage.getItem('mock_order_items')) || [];
            
            const newOrderId = 'o_' + Math.random().toString(36).substr(2, 9);
            
            // Get staff name
            const staffList = JSON.parse(localStorage.getItem('mock_staff'));
            const staffMember = staffList.find(s => s.id === orderData.staff_id);
            const staffName = staffMember ? staffMember.name : 'Unknown';

            // Get customer details if any
            let customerName = 'ลูกค้าทั่วไป';
            let customerPhone = '-';
            if (orderData.customer_id) {
                const customers = JSON.parse(localStorage.getItem('mock_customers'));
                const cust = customers.find(c => c.id === orderData.customer_id);
                if (cust) {
                    customerName = cust.name;
                    customerPhone = cust.phone;
                    
                    // Update points in customer profile
                    const pointDiff = orderData.points_earned - orderData.points_redeemed;
                    cust.points = Math.max(0, cust.points + pointDiff);
                    localStorage.setItem('mock_customers', JSON.stringify(customers));
                }
            }

            const newOrder = {
                id: newOrderId,
                staff_id: orderData.staff_id,
                staff_name: staffName,
                customer_id: orderData.customer_id,
                customer_name: customerName,
                customer_phone: customerPhone,
                total_amount: Number(orderData.total_amount),
                discount_amount: Number(orderData.discount_amount || 0),
                points_earned: Number(orderData.points_earned || 0),
                points_redeemed: Number(orderData.points_redeemed || 0),
                payment_method: orderData.payment_method,
                created_at: new Date().toISOString()
            };

            orders.unshift(newOrder); // Add to beginning
            
            // Add items
            itemsData.forEach(item => {
                orderItems.push({
                    id: 'oi_' + Math.random().toString(36).substr(2, 9),
                    order_id: newOrderId,
                    product_id: item.product_id,
                    product_name: item.product_name,
                    quantity: item.quantity,
                    unit_price: item.unit_price,
                    subtotal: item.subtotal
                });
            });

            localStorage.setItem('mock_orders', JSON.stringify(orders));
            localStorage.setItem('mock_order_items', JSON.stringify(orderItems));

            return newOrder;
        } else {
            // Write to Supabase inside a transaction if we had RPC, 
            // but for simple JS we write orders first, then items, then update customer points.
            
            // 1. Insert Order
            const { data: order, error: orderErr } = await this.supabase
                .from('orders')
                .insert([{
                    staff_id: orderData.staff_id,
                    customer_id: orderData.customer_id,
                    total_amount: orderData.total_amount,
                    discount_amount: orderData.discount_amount || 0,
                    points_earned: orderData.points_earned || 0,
                    points_redeemed: orderData.points_redeemed || 0,
                    payment_method: orderData.payment_method
                }])
                .select()
                .single();
            
            if (orderErr) throw orderErr;

            // 2. Insert Order Items
            const itemsToInsert = itemsData.map(item => ({
                order_id: order.id,
                product_id: item.product_id,
                quantity: item.quantity,
                unit_price: item.unit_price,
                subtotal: item.subtotal
            }));

            const { error: itemsErr } = await this.supabase
                .from('order_items')
                .insert(itemsToInsert);
            
            if (itemsErr) throw itemsErr;

            // 3. Update Customer Points if applicable
            if (orderData.customer_id) {
                const pointDiff = orderData.points_earned - orderData.points_redeemed;
                await this.updateCustomerPoints(orderData.customer_id, pointDiff);
            }

            return order;
        }
    },

    // Fetch orders listing
    async getOrders() {
        if (this.isMock) {
            return JSON.parse(localStorage.getItem('mock_orders')) || [];
        } else {
            // Perform join query on Supabase (orders + staff + customers)
            const { data, error } = await this.supabase
                .from('orders')
                .select(`
                    *,
                    staff:staff_id (name),
                    customer:customer_id (name, phone)
                `)
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            
            // Format to match mock structure for consistency
            return data.map(o => ({
                id: o.id,
                staff_id: o.staff_id,
                staff_name: o.staff?.name || 'พนักงานดั้งเดิม',
                customer_id: o.customer_id,
                customer_name: o.customer?.name || 'ลูกค้าทั่วไป',
                customer_phone: o.customer?.phone || '-',
                total_amount: o.total_amount,
                discount_amount: o.discount_amount,
                points_earned: o.points_earned,
                points_redeemed: o.points_redeemed,
                payment_method: o.payment_method,
                created_at: o.created_at
            }));
        }
    },

    // Fetch single order details (items included)
    async getOrderItems(orderId) {
        if (this.isMock) {
            const allItems = JSON.parse(localStorage.getItem('mock_order_items')) || [];
            return allItems.filter(item => item.order_id === orderId);
        } else {
            const { data, error } = await this.supabase
                .from('order_items')
                .select(`
                    *,
                    product:product_id (name)
                `)
                .eq('order_id', orderId);
            if (error) throw error;
            
            return data.map(item => ({
                id: item.id,
                order_id: item.order_id,
                product_id: item.product_id,
                product_name: item.product?.name || 'สินค้าลบไปแล้ว',
                quantity: item.quantity,
                unit_price: item.unit_price,
                subtotal: item.subtotal
            }));
        }
    },

    // Retrieve stats needed for Dashboard
    async getDashboardStats() {
        const orders = await this.getOrders();
        const customers = await this.getCustomers();
        
        // Filter orders for today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const todayOrders = orders.filter(o => new Date(o.created_at) >= today);
        const todayRevenue = todayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
        const totalCustomers = customers.length;
        
        // Calculate category breakdown from order items
        let coffeeSales = 0;
        let bakerySales = 0;
        let otherSales = 0;

        if (this.isMock) {
            const items = JSON.parse(localStorage.getItem('mock_order_items')) || [];
            const products = JSON.parse(localStorage.getItem('mock_products')) || [];
            
            items.forEach(item => {
                const prod = products.find(p => p.id === item.product_id);
                if (prod) {
                    if (prod.category === 'coffee') coffeeSales += Number(item.subtotal);
                    else if (prod.category === 'bakery') bakerySales += Number(item.subtotal);
                    else otherSales += Number(item.subtotal);
                }
            });
        } else {
            // On Supabase, query all order items with product category
            const { data, error } = await this.supabase
                .from('order_items')
                .select(`
                    subtotal,
                    product:product_id (category)
                `);
            
            if (!error && data) {
                data.forEach(item => {
                    const category = item.product?.category;
                    if (category === 'coffee') coffeeSales += Number(item.subtotal);
                    else if (category === 'bakery') bakerySales += Number(item.subtotal);
                    else otherSales += Number(item.subtotal);
                });
            }
        }

        // Daily trend (last 7 days)
        const dailyTrend = {};
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateString = date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
            dailyTrend[dateString] = 0;
        }

        orders.forEach(o => {
            const orderDate = new Date(o.created_at);
            const dateString = orderDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
            if (dateString in dailyTrend) {
                dailyTrend[dateString] += Number(o.total_amount);
            }
        });

        return {
            todayRevenue,
            todayOrdersCount: todayOrders.length,
            totalCustomers,
            bakeryRevenue: bakerySales,
            categoryBreakdown: {
                coffee: coffeeSales,
                bakery: bakerySales,
                other: otherSales
            },
            dailyTrend
        };
    }
};

// Bind to window to allow access from other files without modules
window.db = db;
