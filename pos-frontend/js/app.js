// Simple Router
const routes = {
    '/dashboard': { title: 'Dashboard Eksekutif', render: () => window.renderDashboard() },
    '/pos': { title: 'Kasir (POS)', render: () => window.renderPOS() },
    '/inventory': { title: 'Manajemen Inventaris', render: () => window.renderInventory() },
    '/members': { title: 'Member & Loyalitas', render: () => window.renderMembers() },
    '/returns': { title: 'Retur Barang', render: () => window.renderReturns() },
    '/top': { title: 'Pelanggan TOP', render: () => window.renderTOP() },
    '/purchases': { title: 'Pembelian Supplier', render: () => window.renderPurchases() },
    '/employees': { title: 'Karyawan & Penggajian', render: () => window.renderEmployees() },
    '/finance': { title: 'Keuangan & Laporan', render: () => window.renderFinance() },
    // access = izin menu yang dipakai; laporan ini menampilkan laba, jadi ikut izin Keuangan
    '/sales-report': { title: 'Laporan Penjualan', access: 'finance', render: () => window.renderSalesReport() },
    '/users': { title: 'Administrasi User', render: () => window.renderUsers() },
    '/settings': { title: 'System Setting', render: () => window.renderSettings() },
};

// Nama izin yang dibutuhkan untuk membuka sebuah route
const routeAccess = path => (routes[path] && routes[path].access) || path.replace('/', '');

function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

// Export for global use
window.formatCurrency = formatCurrency;

function showToast(message, type = 'success') {
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'check-circle';
    if (type === 'error') icon = 'x-circle';
    if (type === 'warning') icon = 'alert-triangle';

    toast.innerHTML = `
        <div class="toast-icon">
            <i data-lucide="${icon}"></i>
        </div>
        <div class="toast-message">${esc(message)}</div>
    `;

    toastContainer.appendChild(toast);
    
    if (window.lucide) {
        window.lucide.createIcons({ root: toast });
    }

    // Trigger animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300); // Wait for transition
    }, 3000);
}

window.showToast = showToast;

// Cegah klik ganda: tombol dikunci sampai proses simpan selesai
async function runOnce(button, task) {
    if (button.dataset.busy) return;
    button.dataset.busy = '1';
    button.disabled = true;
    try {
        await task();
    } catch (error) {
        console.error(error);
        showToast(error.message || 'Terjadi kesalahan.', 'error');
    } finally {
        delete button.dataset.busy;
        button.disabled = false;
    }
}

window.runOnce = runOnce;

class App {
    constructor() {
        this.viewContainer = document.getElementById('view-container');
        this.pageTitle = document.getElementById('page-title');
        this.navItems = document.querySelectorAll('.nav-item');
        
        this.init();
    }

    init() {
        // Clock
        this.updateTime();
        setInterval(() => this.updateTime(), 1000);

        // Menu samping di tablet dan HP
        this.sidebar = document.getElementById('sidebar');
        this.bottomNav = document.getElementById('bottom-nav');
        const toggleMenu = () => this.sidebar.classList.toggle('open');
        document.getElementById('mobile-menu-btn').addEventListener('click', toggleMenu);
        document.getElementById('sidebar-scrim').addEventListener('click', toggleMenu);
        this.bottomNav.addEventListener('click', e => { if (e.target.closest('button')) toggleMenu(); });
        this.navItems.forEach(item => { item.title = item.textContent.trim(); });

        // Router
        window.addEventListener('hashchange', () => this.handleRoute());
        
        // Initial route
        if (!window.location.hash) {
            window.location.hash = '#/dashboard';
        } else {
            this.handleRoute();
        }

        // React to store changes (resolves empty state on page refresh)
        if (window.store) {
            let initialRender = true;
            window.store.subscribe(() => {
                this.updateNotifications();
                this.applyRBAC();
                // Only re-render the route on the FIRST store load
                // After that, individual views handle their own reactivity
                if (initialRender) {
                    initialRender = false;
                    this.handleRoute();
                }
            });
        }
        
        this.applyRBAC();
        this.initNotifications();
    }

    applyRBAC() {
        const activeUserStr = sessionStorage.getItem('activeUser');
        if (!activeUserStr) return;
        
        try {
            const user = JSON.parse(activeUserStr);
            let perms = [];
            if (user.role && user.role.permissions) {
                perms = JSON.parse(user.role.permissions);
            }
            
            // If superadmin, ensure all are accessible in UI
            const isSuperadmin = user.role && user.role.name === 'Superadmin';
            
            this.navItems.forEach(item => {
                const route = routeAccess(item.getAttribute('data-route'));
                if (isSuperadmin || route === 'dashboard' || perms.includes(route)) {
                    item.style.display = 'flex';
                } else {
                    item.style.display = 'none';
                }
            });
            this.renderBottomNav();
        } catch (e) {
            console.error('Error applying RBAC', e);
        }
    }

    // Menu yang boleh dibuka user ini
    canOpen(path) {
        const item = [...this.navItems].find(n => n.getAttribute('data-route') === path);
        return !!item && item.style.display !== 'none';
    }

    // HP: empat menu tersering yang boleh dibuka, sisanya lewat tombol Menu
    renderBottomNav() {
        document.querySelectorAll('.nav-group').forEach(group => {
            group.hidden = ![...group.querySelectorAll('.nav-item')].some(n => n.style.display !== 'none');
        });
        const labels = { '/dashboard': 'Dashboard', '/pos': 'Kasir', '/inventory': 'Inventaris', '/finance': 'Keuangan', '/returns': 'Retur', '/purchases': 'Pembelian', '/members': 'Member', '/top': 'TOP' };
        const icons = { '/dashboard': 'layout-dashboard', '/pos': 'calculator', '/inventory': 'boxes', '/finance': 'pie-chart', '/returns': 'undo-2', '/purchases': 'shopping-cart', '/members': 'users', '/top': 'credit-card' };
        const paths = Object.keys(labels).filter(path => this.canOpen(path)).slice(0, 4);
        if (this.bottomNav.dataset.paths === paths.join()) return;
        this.bottomNav.dataset.paths = paths.join();
        this.bottomNav.innerHTML = paths.map(path => `
            <a href="#${path}" data-route="${path}"><i data-lucide="${icons[path]}"></i><span>${labels[path]}</span></a>`).join('')
            + '<button type="button"><i data-lucide="menu"></i><span>Menu</span></button>';
        this.markActive();
        if (window.lucide) window.lucide.createIcons({ root: this.bottomNav });
    }

    markActive() {
        const hash = window.location.hash.substring(1) || '/dashboard';
        [...this.navItems, ...this.bottomNav.querySelectorAll('a')].forEach(item => {
            const active = item.getAttribute('data-route') === hash;
            item.classList.toggle('active', active);
            if (active) item.setAttribute('aria-current', 'page');
            else item.removeAttribute('aria-current');
        });
    }

    initNotifications() {
        const btnNotifications = document.getElementById('btn-notifications');
        const dropdown = document.getElementById('notification-dropdown');

        if (btnNotifications && dropdown) {
            btnNotifications.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdown.classList.toggle('hidden');
            });

            // Close when clicking outside
            document.addEventListener('click', (e) => {
                if (!btnNotifications.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.classList.add('hidden');
                }
            });
            
            // Prevent closing when clicking inside the dropdown
            dropdown.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        }
    }

    updateNotifications() {
        if (!window.store) return;
        
        const lowStockItems = window.store.getLowStockItems() || [];
        const badge = document.getElementById('notification-badge');
        const count = document.getElementById('notification-count');
        const list = document.getElementById('notification-list');
        
        if (!badge || !count || !list) return;

        // Update counts
        const backupWarning = window.store.data.backupWarning;
        const num = lowStockItems.length + (backupWarning ? 1 : 0);
        if (num > 0) {
            badge.style.display = 'flex';
            badge.textContent = num;
            count.textContent = `${num} Baru`;
            
            // Generate list
            list.innerHTML = (backupWarning ? `
                <div class="notification-item">
                    <div class="icon-wrapper">
                        <i data-lucide="database-backup"></i>
                    </div>
                    <div class="content">
                        <p><strong>Backup data:</strong> ${esc(backupWarning)}</p>
                        <div class="time">Periksa di System Setting</div>
                    </div>
                </div>
            ` : '') + lowStockItems.map(item => `
                <div class="notification-item">
                    <div class="icon-wrapper">
                        <i data-lucide="alert-triangle"></i>
                    </div>
                    <div class="content">
                        <p><strong>Stok Menipis:</strong> ${esc(item.name)} (${esc(item.code)}) tersisa <strong>${item.stock} pcs</strong>.</p>
                        <div class="time">Segera lakukan restock</div>
                    </div>
                </div>
            `).join('');
            
        } else {
            badge.style.display = 'none';
            count.textContent = `0 Baru`;
            list.innerHTML = `
                <div class="notification-empty">
                    <i data-lucide="bell-off"></i>
                    <p>Tidak ada notifikasi baru</p>
                </div>
            `;
        }

        if (window.lucide) window.lucide.createIcons({ root: list });
    }

    updateTime() {
        const now = new Date();
        document.getElementById('current-time').textContent = now.toLocaleTimeString('id-ID');
    }

    handleRoute() {
        const hash = window.location.hash.substring(1) || '/dashboard';
        const route = routes[hash];

        if (route) {
            // RBAC Check for Route
            const activeUserStr = sessionStorage.getItem('activeUser');
            if (activeUserStr) {
                try {
                    const user = JSON.parse(activeUserStr);
                    const isSuperadmin = user.role && user.role.name === 'Superadmin';
                    let perms = [];
                    if (user.role && user.role.permissions) {
                        perms = JSON.parse(user.role.permissions);
                    }
                    const routeKey = routeAccess(hash);
                    
                    if (!isSuperadmin && routeKey !== 'dashboard' && !perms.includes(routeKey)) {
                        alert('Anda tidak memiliki akses ke halaman ini.');
                        window.location.hash = '#/dashboard';
                        return;
                    }
                } catch(e) {}
            }

            this.pageTitle.textContent = route.title;
            
            // Update Active Nav
            this.markActive();

            // Close sidebar on mobile after navigation
            this.sidebar.classList.remove('open');

            // Render view
            this.viewContainer.scrollTop = 0;
            const content = route.render();
            if (typeof content === 'string') {
                this.viewContainer.innerHTML = content;
            } else if (content instanceof HTMLElement) {
                this.viewContainer.innerHTML = '';
                this.viewContainer.appendChild(content);
            }
            
            // Re-initialize icons in case new ones were added
            if (window.lucide) {
                window.lucide.createIcons();
            }
        }
    }
}

// Start App
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
