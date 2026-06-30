// ==========================================================================
// MAIN APP ROUTER & LOGIN CONTROLLER (app.js)
// ==========================================================================

const app = {
    currentStaff: null,
    activeView: 'pos', // 'pos' or 'dashboard'
    
    async start() {
        console.log("Starting Coffee POS Application...");
        
        // 1. Initialize Database configuration
        const isOnline = await window.db.init();
        this.updateDbStatusIndicator(isOnline);
        
        // 2. Load staff list for Login selector
        await this.loadStaffSelector();
        
        // 3. Setup login form handlers
        const loginForm = document.getElementById('login-form');
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });
        
        // 4. Setup general navigation listeners
        document.getElementById('nav-pos').addEventListener('click', () => this.switchView('pos'));
        document.getElementById('nav-dashboard').addEventListener('click', () => this.switchView('dashboard'));
        document.getElementById('btn-logout').addEventListener('click', () => this.handleLogout());
        
        // Initialize Lucide Icons for static markup
        if (window.lucide) window.lucide.createIcons();
    },

    // Load staff profiles into login dropdown
    async loadStaffSelector() {
        const usernameSelect = document.getElementById('login-username');
        usernameSelect.innerHTML = '<option value="" disabled selected>-- เลือกพนักงาน --</option>';
        
        try {
            const staffList = await window.db.getStaff();
            staffList.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.username;
                opt.textContent = `${s.name} (${s.role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'พนักงานขาย (Cashier)'})`;
                usernameSelect.appendChild(opt);
            });
        } catch (err) {
            console.error("Error fetching staff profiles:", err);
            this.showToast("ไม่สามารถดึงรายชื่อพนักงานได้ กรุณาตรวจสอบฐานข้อมูล", "danger");
        }
    },

    // Authenticate Cashier
    async handleLogin() {
        const usernameSelect = document.getElementById('login-username');
        const passwordInput = document.getElementById('login-password');
        
        const username = usernameSelect.value;
        const password = passwordInput.value;
        
        if (!username || !password) {
            this.showToast("กรุณากรอกข้อมูลให้ครบถ้วน", "warning");
            return;
        }
        
        try {
            const result = await window.db.authenticateStaff(username, password);
            if (result.success) {
                this.currentStaff = result.user;
                
                // Update UI header with staff details
                document.getElementById('header-staff-name').innerText = this.currentStaff.name;
                document.getElementById('header-staff-role').innerText = this.currentStaff.role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'พนักงานขาย (Cashier)';
                
                // Transition screens
                document.getElementById('login-screen').classList.add('hidden');
                document.getElementById('app-header').classList.remove('hidden');
                
                this.showToast(`เข้าสู่ระบบสำเร็จ! สวัสดีคุณ ${this.currentStaff.name}`, "success");
                
                // Initialize POS module
                window.pos.init();
                this.switchView('pos');
            } else {
                this.showToast(result.error || "รหัสผ่านไม่ถูกต้อง", "danger");
            }
        } catch (err) {
            console.error("Login authentication error:", err);
            this.showToast("ระบบขัดข้องในการตรวจสอบข้อมูล", "danger");
        }
    },

    // Logout
    handleLogout() {
        this.currentStaff = null;
        document.getElementById('login-password').value = '';
        
        // Switch views back
        document.getElementById('app-header').classList.add('hidden');
        document.getElementById('login-screen').classList.remove('hidden');
        document.getElementById('pos-view').classList.add('hidden');
        document.getElementById('dashboard-view').classList.add('hidden');
        
        this.showToast("ออกจากระบบเรียบร้อย", "info");
    },

    // Toggle Screen views (POS vs Dashboard)
    switchView(viewName) {
        if (!this.currentStaff) return;
        
        this.activeView = viewName;
        
        // Handle nav buttons highlights
        document.getElementById('nav-pos').classList.remove('active');
        document.getElementById('nav-dashboard').classList.remove('active');
        
        // Hide panels
        document.getElementById('pos-view').classList.add('hidden');
        document.getElementById('dashboard-view').classList.add('hidden');
        
        if (viewName === 'pos') {
            document.getElementById('nav-pos').classList.add('active');
            document.getElementById('pos-view').classList.remove('hidden');
            window.pos.loadProducts(); // refresh products catalog list
        } else if (viewName === 'dashboard') {
            document.getElementById('nav-dashboard').classList.add('active');
            document.getElementById('dashboard-view').classList.remove('hidden');
            window.dashboard.init(); // fetch metrics and draw analytics charts
        }
    },

    // Settings Modal (Supabase Setup)
    openSettings() {
        document.getElementById('input-sb-url').value = window.db.config.url;
        document.getElementById('input-sb-key').value = window.db.config.key;
        document.getElementById('settings-modal').classList.add('active');
    },

    closeSettings() {
        document.getElementById('settings-modal').classList.remove('active');
    },

    async saveSettings() {
        const url = document.getElementById('input-sb-url').value.trim();
        const key = document.getElementById('input-sb-key').value.trim();
        
        if (!url || !key) {
            this.showToast("กรุณากรอกทั้ง URL และ Key เพื่อบันทึก หรือกดเคลียร์หากต้องการโหมดออฟไลน์", "warning");
            return;
        }
        
        this.showToast("กำลังตรวจสอบการเชื่อมต่อ...", "info");
        const check = await window.db.testConnection(url, key);
        
        if (check.success) {
            window.db.saveConfig(url, key);
            this.closeSettings();
            
            this.showToast("บันทึกการเชื่อมต่อและเปิดใช้งาน Supabase สำเร็จ!", "success");
            
            // Re-initialize DB context
            const isOnline = await window.db.init();
            this.updateDbStatusIndicator(isOnline);
            
            // Reload dropdown
            await this.loadStaffSelector();
        } else {
            this.showToast(`การเชื่อมต่อล้มเหลว: ${check.error}`, "danger");
        }
    },

    async testSettingsConnection() {
        const url = document.getElementById('input-sb-url').value.trim();
        const key = document.getElementById('input-sb-key').value.trim();
        
        if (!url || !key) {
            this.showToast("กรุณากรอกข้อมูลให้ครบถ้วนก่อนการทดสอบ", "warning");
            return;
        }
        
        this.showToast("กำลังทดสอบการเชื่อมต่อ...", "info");
        const check = await window.db.testConnection(url, key);
        
        if (check.success) {
            this.showToast("ทดสอบการเชื่อมต่อสำเร็จ! ฐานข้อมูลพร้อมใช้งาน", "success");
        } else {
            this.showToast(`ทดสอบล้มเหลว: ${check.error}`, "danger");
        }
    },

    async disconnectSupabase() {
        window.db.clearConfig();
        this.closeSettings();
        this.showToast("ปิดการเชื่อมต่อ Supabase เรียบร้อยแล้ว (เปลี่ยนเป็นโหมดออฟไลน์)", "info");
        
        const isOnline = await window.db.init();
        this.updateDbStatusIndicator(isOnline);
        
        // Reload mock staff dropdown list
        await this.loadStaffSelector();
    },

    // Update connection state badge on the top header
    updateDbStatusIndicator(isOnline) {
        const badge = document.getElementById('db-status-badge');
        const text = document.getElementById('db-status-text');
        
        if (isOnline) {
            badge.className = 'status-badge online';
            text.innerText = 'Supabase: เชื่อมต่อแล้ว';
        } else {
            badge.className = 'status-badge offline';
            text.innerText = 'โหมดออฟไลน์ (Mock Data)';
        }
        
        if (window.lucide) window.lucide.createIcons();
    },

    // Beautiful UI Toast System
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let iconName = 'info';
        if (type === 'success') iconName = 'check-circle-2';
        else if (type === 'warning') iconName = 'alert-triangle';
        else if (type === 'danger') iconName = 'alert-circle';
        
        toast.innerHTML = `
            <i data-lucide="${iconName}"></i>
            <div class="toast-content">${message}</div>
        `;
        
        container.appendChild(toast);
        if (window.lucide) window.lucide.createIcons();
        
        // Auto remove toast after 3.5 seconds
        setTimeout(() => {
            toast.style.animation = 'toastSlideIn 0.3s forwards reverse';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3500);
    }
};

// Bind to window
window.app = app;

// Auto start on document load
window.addEventListener('DOMContentLoaded', () => {
    window.app.start();
});
