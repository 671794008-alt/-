// ==========================================================================
// DASHBOARD LOGIC (dashboard.js) - STATS & CHART RENDERING
// ==========================================================================

const dashboard = {
    salesChart: null,
    categoryChart: null,

    async init() {
        this.recentOrdersList = document.getElementById('recent-orders-list');
        this.customerListTable = document.getElementById('customer-list-table');
        
        // Update display date
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('dashboard-date').innerText = new Date().toLocaleDateString('th-TH', options);

        // Fetch stats and render
        await this.refreshData();
    },

    async refreshData() {
        try {
            // Get stats from DB layer
            const stats = await window.db.getDashboardStats();
            const recentOrders = await window.db.getOrders();
            const customers = await window.db.getCustomers();

            // 1. Update stats cards
            document.getElementById('stat-revenue').innerText = `฿${Number(stats.todayRevenue).toFixed(2)}`;
            document.getElementById('stat-orders').innerText = `${stats.todayOrdersCount} บิล`;
            document.getElementById('stat-members').innerText = `${stats.totalCustomers} คน`;
            document.getElementById('stat-bakery').innerText = `฿${Number(stats.bakeryRevenue).toFixed(2)}`;

            // 2. Render Charts
            this.renderSalesTrendChart(stats.dailyTrend);
            this.renderCategoryChart(stats.categoryBreakdown);

            // 3. Populate Recent Orders Table
            this.renderRecentOrdersTable(recentOrders.slice(0, 10)); // Top 10

            // 4. Populate Customers Table
            this.renderCustomersTable(customers);

        } catch (err) {
            console.error("Error refreshing dashboard metrics:", err);
            window.app.showToast("ไม่สามารถอัปเดตสถิติในแดชบอร์ดได้", "danger");
        }
    },

    // 1. Render Line Chart: Daily Sales Trend
    renderSalesTrendChart(dailyTrendData) {
        const ctx = document.getElementById('salesTrendChart').getContext('2d');
        
        // Destroy existing instance to prevent overlapping glitches
        if (this.salesChart) {
            this.salesChart.destroy();
        }

        const labels = Object.keys(dailyTrendData);
        const data = Object.values(dailyTrendData);

        this.salesChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'ยอดรวมรายวัน (บาท)',
                    data: data,
                    borderColor: '#8c6239', // --coffee-primary
                    backgroundColor: 'rgba(140, 98, 57, 0.05)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: '#2d1d12', // --coffee-dark
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: '#f1f1f1' },
                        ticks: {
                            callback: function(value) { return '฿' + value; }
                        }
                    },
                    x: {
                        grid: { display: false }
                    }
                }
            }
        });
    },

    // 2. Render Doughnut Chart: Category Distribution
    renderCategoryChart(categoryData) {
        const ctx = document.getElementById('categoryDistributionChart').getContext('2d');
        
        if (this.categoryChart) {
            this.categoryChart.destroy();
        }

        const labels = ['☕ กาแฟ', '🥐 เบเกอรี่', '🥤 อื่นๆ'];
        const data = [categoryData.coffee, categoryData.bakery, categoryData.other];
        
        // Check if no sales yet, display placeholders to keep it beautiful
        const totalSales = data.reduce((a, b) => a + b, 0);
        const chartData = totalSales === 0 ? [1, 1, 1] : data;
        const chartColors = totalSales === 0 ? ['#f1f1f1', '#e9e9e9', '#e0e0e0'] : ['#8c6239', '#af8a68', '#cbb39d'];

        this.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: chartData,
                    backgroundColor: chartColors,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            boxWidth: 12,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (totalSales === 0) {
                                    return ` ${context.label}: ยังไม่มีการขาย`;
                                }
                                return ` ${context.label}: ฿${data[context.dataIndex].toFixed(2)}`;
                            }
                        }
                    }
                },
                cutout: '65%'
            }
        });
    },

    // 3. Render recent orders table
    renderRecentOrdersTable(orders) {
        this.recentOrdersList.innerHTML = '';

        if (orders.length === 0) {
            this.recentOrdersList.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align:center; color: var(--text-muted);">ยังไม่มีรายการประวัติการขายในระบบ</td>
                </tr>
            `;
            return;
        }

        orders.forEach(o => {
            const tr = document.createElement('tr');
            
            // Format order time
            const date = new Date(o.created_at);
            const timeStr = date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
            
            // Shorten ID
            const shortId = o.id.replace('o_', '#');
            
            // Payment method styling
            let payMethodName = 'เงินสด';
            let payClass = 'cash';
            if (o.payment_method === 'promptpay') { payMethodName = 'PromptPay'; payClass = 'promptpay'; }
            else if (o.payment_method === 'card') { payMethodName = 'บัตรเครดิต'; payClass = 'card'; }

            tr.innerHTML = `
                <td><strong>${shortId}</strong></td>
                <td>${timeStr}</td>
                <td>${o.staff_name}</td>
                <td><span class="badge-pill ${payClass}">${payMethodName}</span></td>
                <td><strong>฿${Number(o.total_amount).toFixed(2)}</strong></td>
            `;
            this.recentOrdersList.appendChild(tr);
        });
    },

    // 4. Render customers points directory table
    renderCustomersTable(customers) {
        this.customerListTable.innerHTML = '';

        if (customers.length === 0) {
            this.customerListTable.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align:center; color: var(--text-muted);">ยังไม่มีลูกค้าสมาชิกสะสมแต้ม</td>
                </tr>
            `;
            return;
        }

        // Sort by points descending (Leaderboard style)
        const sorted = [...customers].sort((a, b) => b.points - a.points);

        sorted.forEach(c => {
            const tr = document.createElement('tr');
            
            // Format join date
            const date = new Date(c.created_at);
            const dateStr = date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });

            tr.innerHTML = `
                <td><strong>${c.name}</strong></td>
                <td>${c.phone}</td>
                <td><span style="font-weight:700; color: var(--success);">${c.points} แต้ม</span></td>
                <td>${dateStr}</td>
            `;
            this.customerListTable.appendChild(tr);
        });
    }
};

// Bind to window
window.dashboard = dashboard;
