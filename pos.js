// ==========================================================================
// POS LOGIC (pos.js) - CART, LOYALTY POINTS, CHECKOUT
// ==========================================================================

const pos = {
    products: [],
    cart: [],
    activeCustomer: null,
    redeemChecked: false,
    paymentMethod: 'cash',
    
    init() {
        this.cart = [];
        this.activeCustomer = null;
        this.redeemChecked = false;
        this.paymentMethod = 'cash';
        
        // Cache DOM Elements
        this.productsGrid = document.getElementById('products-grid');
        this.searchProductInput = document.getElementById('search-product');
        this.categoryTabs = document.querySelectorAll('.tab-btn');
        this.customerPhoneInput = document.getElementById('customer-phone');
        this.btnSearchCustomer = document.getElementById('btn-search-customer');
        this.customerActiveBox = document.getElementById('customer-active');
        this.pointsRedeemBox = document.getElementById('points-redeem-box');
        this.cbRedeem = document.getElementById('cb-redeem');
        this.cartItemsContainer = document.getElementById('cart-items');
        this.btnPay = document.getElementById('btn-pay');
        
        // Modal Elements
        this.customerModal = document.getElementById('customer-modal');
        this.newCustPhoneInput = document.getElementById('new-cust-phone');
        this.newCustNameInput = document.getElementById('new-cust-name');
        
        this.checkoutModal = document.getElementById('checkout-modal');
        this.checkoutNetTotal = document.getElementById('checkout-net-total');
        this.cashReceivedInput = document.getElementById('cash-received');
        this.cashChangeLabel = document.getElementById('cash-change');
        this.btnConfirmPayment = document.getElementById('btn-confirm-payment');
        this.paymentMethodBtns = document.querySelectorAll('.payment-method-btn');
        
        this.receiptModal = document.getElementById('receipt-modal');
        this.receiptReceiptText = document.getElementById('receipt-receipt');
        
        // Setup Event Listeners
        this.setupEventListeners();
        
        // Load initial product catalog
        this.loadProducts();
    },

    setupEventListeners() {
        // Search Product
        this.searchProductInput.addEventListener('input', () => this.filterAndRenderProducts());
        
        // Category Tabs
        this.categoryTabs.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.categoryTabs.forEach(t => t.classList.remove('active'));
                e.currentTarget.classList.add('active');
                this.filterAndRenderProducts();
            });
        });
        
        // Search Customer
        this.btnSearchCustomer.addEventListener('click', () => this.searchCustomer());
        this.customerPhoneInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchCustomer();
        });
        
        // Clear Customer
        document.getElementById('btn-clear-customer').addEventListener('click', () => this.clearCustomer());
        
        // Redeem Points Checkbox Change
        this.cbRedeem.addEventListener('change', (e) => {
            this.redeemChecked = e.target.checked;
            this.renderCart();
        });
        
        // Pay Button
        this.btnPay.addEventListener('click', () => this.openCheckout());
        
        // Payment Method Selector in Checkout
        this.paymentMethodBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.paymentMethodBtns.forEach(b => b.classList.remove('active'));
                const target = e.currentTarget;
                target.classList.add('active');
                
                this.paymentMethod = target.getAttribute('data-method');
                this.updatePaymentContent();
            });
        });
        
        // Cash Received Change (Realtime Change calculation)
        this.cashReceivedInput.addEventListener('input', () => this.calculateChange());
        
        // Confirm Checkout
        this.btnConfirmPayment.addEventListener('click', () => this.confirmPayment());
    },

    // Load products from DB
    async loadProducts() {
        try {
            this.products = await window.db.getProducts();
            this.filterAndRenderProducts();
        } catch (err) {
            console.error("Error loading products:", err);
            window.app.showToast("เกิดข้อผิดพลาดในการโหลดเมนูสินค้า", "danger");
        }
    },

    // Filter and display products in grid
    filterAndRenderProducts() {
        const query = this.searchProductInput.value.toLowerCase().trim();
        const activeTab = document.querySelector('.category-tabs .tab-btn.active');
        const activeCategory = activeTab ? activeTab.getAttribute('data-category') : 'all';
        
        const filtered = this.products.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(query);
            const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
            return matchesSearch && matchesCategory;
        });
        
        this.productsGrid.innerHTML = '';
        
        if (filtered.length === 0) {
            this.productsGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">
                    <i data-lucide="info" style="margin: 0 auto 10px; display: block;"></i>
                    ไม่พบเมนูที่ค้นหา
                </div>
            `;
            // Re-render lucide icons for empty state
            if (window.lucide) window.lucide.createIcons();
            return;
        }
        
        filtered.forEach(p => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.addEventListener('click', () => this.addToCart(p.id));
            
            // Generate category icon/label
            let categoryName = 'ทั่วไป';
            if (p.category === 'coffee') categoryName = '☕ กาแฟ';
            else if (p.category === 'bakery') categoryName = '🥐 เบเกอรี่';
            
            // Point badge
            const pointsBadge = p.points_value > 0 
                ? `<span class="product-badge points">+${p.points_value} แต้ม</span>` 
                : '';
                
            card.innerHTML = `
                <div class="product-img-wrapper">
                    <img class="product-img" src="${p.image_url || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=300'}" alt="${p.name}">
                    <span class="product-badge">${categoryName}</span>
                    ${pointsBadge}
                </div>
                <div class="product-info">
                    <span class="product-name">${p.name}</span>
                    <div class="product-footer">
                        <span class="product-price">฿${Number(p.price).toFixed(2)}</span>
                        <button class="product-add-btn">
                            <i data-lucide="plus"></i>
                        </button>
                    </div>
                </div>
            `;
            this.productsGrid.appendChild(card);
        });
        
        // Init icons for added elements
        if (window.lucide) window.lucide.createIcons();
    },

    // Cart operations
    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;
        
        const existing = this.cart.find(item => item.product_id === productId);
        if (existing) {
            existing.quantity++;
            existing.subtotal = existing.quantity * existing.unit_price;
        } else {
            this.cart.push({
                product_id: product.id,
                product_name: product.name,
                category: product.category,
                unit_price: Number(product.price),
                quantity: 1,
                points_value: Number(product.points_value || 0),
                subtotal: Number(product.price)
            });
        }
        
        window.app.showToast(`เพิ่ม ${product.name} ลงตะกร้า`, "success");
        this.renderCart();
    },

    updateCartItemQuantity(productId, delta) {
        const item = this.cart.find(item => item.product_id === productId);
        if (!item) return;
        
        item.quantity += delta;
        if (item.quantity <= 0) {
            this.removeFromCart(productId);
            return;
        }
        item.subtotal = item.quantity * item.unit_price;
        this.renderCart();
    },

    removeFromCart(productId) {
        const item = this.cart.find(item => item.product_id === productId);
        this.cart = this.cart.filter(item => item.product_id !== productId);
        if (item) {
            window.app.showToast(`ลบ ${item.product_name} เรียบร้อย`, "info");
        }
        this.renderCart();
    },

    // Render cart items and calculate totals
    renderCart() {
        if (this.cart.length === 0) {
            this.cartItemsContainer.innerHTML = `
                <div class="empty-cart-state">
                    <i data-lucide="shopping-bag"></i>
                    <p>ไม่มีสินค้าในตะกร้า<br><span style="font-size: 12px; color: var(--text-muted);">คลิกเลือกสินค้าเพื่อเริ่มการขาย</span></p>
                </div>
            `;
            this.btnPay.disabled = true;
            this.btnPay.innerHTML = '<i data-lucide="credit-card"></i> ชำระเงิน';
            
            // Hide discount & point stats
            document.getElementById('row-discount').classList.add('hidden');
            document.getElementById('row-points').classList.add('hidden');
            document.getElementById('cart-subtotal').innerText = '฿0.00';
            document.getElementById('cart-total').innerText = '฿0.00';
            
            this.redeemChecked = false;
            this.cbRedeem.checked = false;
            this.pointsRedeemBox.classList.add('hidden');
            
            if (window.lucide) window.lucide.createIcons();
            return;
        }
        
        // Render List
        this.cartItemsContainer.innerHTML = '';
        this.cart.forEach(item => {
            const row = document.createElement('div');
            row.className = 'cart-item';
            row.innerHTML = `
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.product_name}</div>
                    <div class="cart-item-price">฿${item.unit_price.toFixed(2)} x ${item.quantity}</div>
                </div>
                <div class="cart-item-actions">
                    <div class="qty-controls">
                        <button class="qty-btn btn-minus" data-id="${item.product_id}"><i data-lucide="minus"></i></button>
                        <span class="qty-val">${item.quantity}</span>
                        <button class="qty-btn btn-plus" data-id="${item.product_id}"><i data-lucide="plus"></i></button>
                    </div>
                    <button class="cart-item-delete" data-id="${item.product_id}"><i data-lucide="trash-2"></i></button>
                </div>
            `;
            
            // Attach events
            row.querySelector('.btn-minus').addEventListener('click', (e) => {
                e.stopPropagation();
                this.updateCartItemQuantity(item.product_id, -1);
            });
            row.querySelector('.btn-plus').addEventListener('click', (e) => {
                e.stopPropagation();
                this.updateCartItemQuantity(item.product_id, 1);
            });
            row.querySelector('.cart-item-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeFromCart(item.product_id);
            });
            
            this.cartItemsContainer.appendChild(row);
        });
        
        if (window.lucide) window.lucide.createIcons();
        
        // Calculate figures
        let subtotal = this.cart.reduce((sum, item) => sum + item.subtotal, 0);
        let discount = 0;
        let pointsEarned = 0;
        
        // Determine point accumulation rules: only coffee items give points
        this.cart.forEach(item => {
            if (item.category === 'coffee') {
                pointsEarned += item.points_value * item.quantity;
            }
        });
        
        // Check if customer is set and qualifies for redemption
        const hasCoffeeInCart = this.cart.some(item => item.category === 'coffee');
        
        if (this.activeCustomer && this.activeCustomer.points >= 10 && hasCoffeeInCart) {
            this.pointsRedeemBox.classList.remove('hidden');
        } else {
            this.pointsRedeemBox.classList.add('hidden');
            this.redeemChecked = false;
            this.cbRedeem.checked = false;
        }
        
        // Apply point discount if checked
        if (this.redeemChecked && this.activeCustomer) {
            // Find coffee items in cart
            const coffeeItems = this.cart.filter(item => item.category === 'coffee');
            if (coffeeItems.length > 0) {
                // Find the first coffee's unit price
                const coffeePrice = coffeeItems[0].unit_price;
                // Maximum free coffee discount is 60 Baht
                discount = Math.min(coffeePrice, 60.00);
            }
        }
        
        const netTotal = Math.max(0, subtotal - discount);
        
        // Update summary display
        document.getElementById('cart-subtotal').innerText = `฿${subtotal.toFixed(2)}`;
        
        if (discount > 0) {
            document.getElementById('row-discount').classList.remove('hidden');
            document.getElementById('cart-discount').innerText = `-฿${discount.toFixed(2)}`;
        } else {
            document.getElementById('row-discount').classList.add('hidden');
        }
        
        if (this.activeCustomer) {
            document.getElementById('row-points').classList.remove('hidden');
            document.getElementById('cart-points-earned').innerText = `+${pointsEarned} แต้ม`;
        } else {
            document.getElementById('row-points').classList.add('hidden');
        }
        
        document.getElementById('cart-total').innerText = `฿${netTotal.toFixed(2)}`;
        this.btnPay.disabled = false;
        this.btnPay.innerHTML = `<i data-lucide="shopping-cart"></i> ชำระเงิน (฿${netTotal.toFixed(2)})`;
        if (window.lucide) window.lucide.createIcons();
    },

    // Customer section methods
    async searchCustomer() {
        const phone = this.customerPhoneInput.value.trim();
        if (phone.length < 9) {
            window.app.showToast("กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง (อย่างน้อย 9 หลัก)", "warning");
            return;
        }
        
        window.app.showToast("กำลังค้นหาสมาชิก...", "info");
        
        try {
            const customer = await window.db.findCustomerByPhone(phone);
            if (customer) {
                this.activeCustomer = customer;
                document.getElementById('active-cust-name').innerText = customer.name;
                document.getElementById('active-cust-points').innerText = `มี ${customer.points} แต้มสะสม`;
                this.customerActiveBox.classList.remove('hidden');
                this.customerPhoneInput.value = '';
                window.app.showToast(`พบสมาชิก: ${customer.name}`, "success");
                this.renderCart();
            } else {
                // Not found -> Open register customer modal
                this.newCustPhoneInput.value = phone;
                this.newCustNameInput.value = '';
                this.customerModal.classList.add('active');
            }
        } catch (err) {
            console.error("Error searching customer:", err);
            window.app.showToast("เกิดข้อผิดพลาดในการเชื่อมต่อค้นหาข้อมูล", "danger");
        }
    },

    clearCustomer() {
        this.activeCustomer = null;
        this.redeemChecked = false;
        this.cbRedeem.checked = false;
        this.customerActiveBox.classList.add('hidden');
        this.pointsRedeemBox.classList.add('hidden');
        window.app.showToast("ยกเลิกการเลือกสมาชิกบิลนี้", "info");
        this.renderCart();
    },

    closeNewCustomerModal() {
        this.customerModal.classList.remove('active');
    },

    async submitNewCustomer() {
        const name = this.newCustNameInput.value.trim();
        const phone = this.newCustPhoneInput.value.trim();
        
        if (!name) {
            window.app.showToast("กรุณากรอกชื่อลูกค้า", "warning");
            return;
        }
        
        try {
            const customer = await window.db.createCustomer(name, phone);
            window.app.showToast("ลงทะเบียนสมาชิกสำเร็จ!", "success");
            this.closeNewCustomerModal();
            
            // Set newly registered customer active
            this.activeCustomer = customer;
            document.getElementById('active-cust-name').innerText = customer.name;
            document.getElementById('active-cust-points').innerText = `มี ${customer.points} แต้มสะสม`;
            this.customerActiveBox.classList.remove('hidden');
            this.renderCart();
        } catch (err) {
            console.error("Error creating customer:", err);
            window.app.showToast(err.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูลสมาชิกใหม่", "danger");
        }
    },

    // Checkout modal actions
    openCheckout() {
        if (this.cart.length === 0) return;
        
        const subtotal = this.cart.reduce((sum, item) => sum + item.subtotal, 0);
        let discount = 0;
        
        if (this.redeemChecked && this.activeCustomer) {
            const coffeeItems = this.cart.filter(item => item.category === 'coffee');
            if (coffeeItems.length > 0) {
                discount = Math.min(coffeeItems[0].unit_price, 60.00);
            }
        }
        
        const netTotal = Math.max(0, subtotal - discount);
        
        this.checkoutNetTotal.innerText = `฿${netTotal.toFixed(2)}`;
        document.getElementById('pp-total-label').innerText = `฿${netTotal.toFixed(2)}`;
        
        // Reset Cash inputs
        this.cashReceivedInput.value = '';
        this.cashChangeLabel.innerText = '฿0.00';
        
        // Set payment method cash active
        this.paymentMethod = 'cash';
        this.paymentMethodBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-method') === 'cash') btn.classList.add('active');
        });
        
        this.updatePaymentContent();
        this.checkoutModal.classList.add('active');
    },

    closeCheckoutModal() {
        this.checkoutModal.classList.remove('active');
    },

    updatePaymentContent() {
        // Hide all details
        document.getElementById('pay-content-cash').classList.add('hidden');
        document.getElementById('pay-content-promptpay').classList.add('hidden');
        document.getElementById('pay-content-card').classList.add('hidden');
        
        // Show selected
        document.getElementById(`pay-content-${this.paymentMethod}`).classList.remove('hidden');
        
        if (this.paymentMethod === 'cash') {
            this.calculateChange();
        } else {
            // Cards or PromptPay do not require change calculation, button should be active immediately
            this.btnConfirmPayment.disabled = false;
        }
    },

    quickCash(amount) {
        const currentVal = Number(this.cashReceivedInput.value || 0);
        this.cashReceivedInput.value = currentVal + amount;
        this.calculateChange();
    },

    calculateChange() {
        const total = parseFloat(this.checkoutNetTotal.innerText.replace('฿', ''));
        const cashRec = parseFloat(this.cashReceivedInput.value || 0);
        const change = cashRec - total;
        
        if (change >= 0) {
            this.cashChangeLabel.innerText = `฿${change.toFixed(2)}`;
            this.cashChangeLabel.style.color = 'var(--success)';
            this.btnConfirmPayment.disabled = false;
        } else {
            this.cashChangeLabel.innerText = `ค้างชำระ: ฿${Math.abs(change).toFixed(2)}`;
            this.cashChangeLabel.style.color = 'var(--danger)';
            this.btnConfirmPayment.disabled = true;
        }
    },

    // Confirm Payment & Record Order
    async confirmPayment() {
        if (this.cart.length === 0) return;
        
        const staff = window.app.currentStaff;
        if (!staff) {
            window.app.showToast("กรุณาเข้าสู่ระบบพนักงานก่อนชำระเงิน", "warning");
            return;
        }
        
        // Totals breakdown
        let subtotal = this.cart.reduce((sum, item) => sum + item.subtotal, 0);
        let discount = 0;
        let pointsEarned = 0;
        
        this.cart.forEach(item => {
            if (item.category === 'coffee') {
                pointsEarned += item.points_value * item.quantity;
            }
        });
        
        if (this.redeemChecked && this.activeCustomer) {
            const coffeeItems = this.cart.filter(item => item.category === 'coffee');
            if (coffeeItems.length > 0) {
                discount = Math.min(coffeeItems[0].unit_price, 60.00);
            }
        }
        
        const netTotal = Math.max(0, subtotal - discount);
        
        // Prepare Order Data
        const orderData = {
            staff_id: staff.id,
            customer_id: this.activeCustomer ? this.activeCustomer.id : null,
            total_amount: netTotal,
            discount_amount: discount,
            points_earned: this.activeCustomer ? pointsEarned : 0,
            points_redeemed: this.redeemChecked ? 10 : 0,
            payment_method: this.paymentMethod
        };
        
        // Prepare Order Items
        const itemsData = this.cart.map(item => ({
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal
        }));
        
        window.app.showToast("กำลังประมวลผลคำสั่งซื้อ...", "info");
        this.btnConfirmPayment.disabled = true;
        
        try {
            const orderResult = await window.db.createOrder(orderData, itemsData);
            
            // Build receipt text
            this.generateReceiptText(orderResult, itemsData);
            
            // Close checkout modal, open Receipt modal
            this.closeCheckoutModal();
            this.receiptModal.classList.add('active');
            
            // Success Notification
            window.app.showToast("บันทึกการทำรายการชำระเงินสำเร็จ!", "success");
            
            // Reload DB lists (if we are on Dashboard) and reset cart
            this.cart = [];
            this.redeemChecked = false;
            this.cbRedeem.checked = false;
            
            // Re-fetch customer state if active to update points instantly in local POS state
            if (this.activeCustomer) {
                const refreshedCust = await window.db.findCustomerByPhone(this.activeCustomer.phone);
                this.activeCustomer = refreshedCust;
                if (this.activeCustomer) {
                    document.getElementById('active-cust-points').innerText = `มี ${this.activeCustomer.points} แต้มสะสม`;
                }
            }
            
            // Update cart display
            this.renderCart();
            
        } catch (err) {
            console.error("Error creating order:", err);
            window.app.showToast("เกิดข้อผิดพลาดในการบันทึกคำสั่งซื้อลงฐานข้อมูล", "danger");
            this.btnConfirmPayment.disabled = false;
        }
    },

    generateReceiptText(order, items) {
        const dateStr = new Date(order.created_at || new Date()).toLocaleString('th-TH');
        const paymentNames = { cash: 'เงินสด', promptpay: 'PromptPay QR', card: 'บัตร EDC/บัตรเครดิต' };
        
        let receipt = '';
        receipt += `      ==================================\n`;
        receipt += `                COFFEE CAFE\n`;
        receipt += `             (คาเฟ่ & เบเกอรี่)\n`;
        receipt += `      ==================================\n`;
        receipt += `      บิลเลขที่: ${order.id}\n`;
        receipt += `      วันที่: ${dateStr}\n`;
        receipt += `      พนักงานขาย: ${order.staff_name || window.app.currentStaff.name}\n`;
        receipt += `      ชำระเงิน: ${paymentNames[order.payment_method]}\n`;
        receipt += `      ----------------------------------\n`;
        
        items.forEach(item => {
            // Name line
            receipt += `      ${item.product_name.substr(0, 30)}\n`;
            // Qty & Price line
            const priceStr = `฿${Number(item.unit_price).toFixed(2)}`;
            const subStr = `฿${Number(item.subtotal).toFixed(2)}`;
            receipt += `        ${item.quantity} x ${priceStr.padEnd(10)} ${subStr.padStart(12)}\n`;
        });
        
        receipt += `      ----------------------------------\n`;
        receipt += `      ยอดรวมสินค้า:     ฿${Number(order.total_amount + order.discount_amount).toFixed(2).padStart(15)}\n`;
        
        if (order.discount_amount > 0) {
            receipt += `      ส่วนลดแลกแต้ม:  -฿${Number(order.discount_amount).toFixed(2).padStart(15)}\n`;
        }
        
        receipt += `      ยอดชำระสุทธิ:    ฿${Number(order.total_amount).toFixed(2).padStart(15)}\n`;
        
        // Show change details for Cash
        if (order.payment_method === 'cash') {
            const cashRec = parseFloat(this.cashReceivedInput.value || order.total_amount);
            const change = cashRec - order.total_amount;
            receipt += `      เงินที่รับมา:     ฿${cashRec.toFixed(2).padStart(15)}\n`;
            receipt += `      เงินทอน:        ฿${change.toFixed(2).padStart(15)}\n`;
        }
        
        receipt += `      ----------------------------------\n`;
        if (order.customer_name && order.customer_name !== 'ลูกค้าทั่วไป') {
            receipt += `      สมาชิก: ${order.customer_name}\n`;
            receipt += `      เบอร์โทร: ${order.customer_phone}\n`;
            receipt += `      แต้มที่ได้รับบิลนี้: +${order.points_earned} แต้ม\n`;
            if (order.points_redeemed > 0) {
                receipt += `      แต้มที่ใช้แลกบิลนี้: -${order.points_redeemed} แต้ม\n`;
            }
            if (this.activeCustomer) {
                receipt += `      แต้มสะสมคงเหลือ: ${this.activeCustomer.points} แต้ม\n`;
            }
        } else {
            receipt += `      สมาชิก: ไม่ได้ระบุสมาชิก\n`;
        }
        receipt += `      ==================================\n`;
        receipt += `             ขอบคุณที่ใช้บริการครับ!\n`;
        receipt += `      ==================================\n`;
        
        this.receiptReceiptText.textContent = receipt;
    },

    closeReceiptModal() {
        this.receiptModal.classList.remove('active');
        // If customer was active, clear them after transaction wraps up completely
        this.clearCustomer();
    },

    printReceipt() {
        // Use browser default print for the text area (simulated)
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`<pre style="font-family: 'Courier New', Courier, monospace; font-size: 14px; padding: 20px;">${this.receiptReceiptText.textContent}</pre>`);
        printWindow.document.close();
        printWindow.print();
        printWindow.close();
    }
};

// Bind to window
window.pos = pos;
