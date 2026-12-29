// API-based Store Implementation
const API_URL = `http://${window.location.hostname}:3000/api`;

// Semua permintaan data lewat sini supaya token login selalu ikut terkirim
async function apiFetch(url, options = {}) {
    const token = sessionStorage.getItem('authToken');
    const res = await fetch(url, {
        ...options,
        headers: { ...options.headers, Authorization: `Bearer ${token}` }
    });
    if (res.status === 401 && token && token === sessionStorage.getItem('authToken')) {
        window.auth.handleLogout();
        window.showToast('Sesi berakhir, silakan login lagi.', 'warning');
    }
    return res;
}

// Data untuk menu yang tidak boleh diakses role ini dianggap kosong
async function loadData(path, fallback) {
    const res = await apiFetch(`${API_URL}${path}`);
    if (res.status === 403) return fallback;
    if (!res.ok) throw new Error(`Gagal memuat ${path} (${res.status})`);
    return res.json();
}

// Ubah karakter HTML menjadi teks biasa sebelum ditampilkan lewat innerHTML
function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}
window.esc = esc;

class Store {
    constructor() {
        // Data dimuat setelah login (lihat Auth.showApp)
        this.clear();
        this.listeners = [];
    }

    clear() {
        this.data = {
            inventory: [],
            members: [],
            topCustomers: [],
            transactions: [],
            users: [],
            roles: [],
            suppliers: [],
            purchases: [],
            employees: [],
            salaries: [],
            costs: [],
            backupWarning: '',
            finance: { income: 0, expense: 0, todayIncome: 0, todayProfit: 0 }
        };
    }

    subscribe(listener) {
        this.listeners.push(listener);
        return () => { this.listeners = this.listeners.filter(l => l !== listener); };
    }

    emitChange() {
        this.listeners.forEach(listener => listener());
    }

    async fetchAll() {
        try {
            const [inv, mem, top, trx, users, roles, fin, purchases, suppliers, employees, salaries, costs] = await Promise.all([
                loadData('/inventory', []),
                loadData('/members', []),
                loadData('/top', []),
                loadData('/transactions', []),
                loadData('/users', []),
                loadData('/roles', []),
                loadData('/finance', this.data.finance),
                loadData('/purchases', []),
                loadData('/suppliers', []),
                loadData('/employees', []),
                loadData('/salaries', []),
                loadData('/costs', [])
            ]);
            
            this.data.inventory = inv;
            this.data.members = mem;
            this.data.topCustomers = top;
            this.data.transactions = trx;
            this.data.users = users;
            this.data.roles = roles;
            this.data.finance = fin;
            this.data.purchases = purchases;
            this.data.suppliers = suppliers;
            this.data.employees = employees;
            this.data.salaries = salaries;
            this.data.costs = costs;
            this.data.backupWarning = await loadData('/backup/warning', {}).then(r => r.warning || '', () => '');

            this.emitChange();
        } catch (error) {
            console.error('Failed to fetch data from API:', error);
        }
    }

    // -------------------------------------
    // INVENTORY
    // -------------------------------------
    getInventory() { return this.data.inventory; }
    
    getLowStockItems() {
        return this.data.inventory.filter(item => item.stock < 5);
    }

    async addInventory(item) {
        const res = await apiFetch(`${API_URL}/inventory`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });
        const saved = await res.json();
        if (!res.ok) throw new Error(saved.error || 'Gagal menambah barang');
        this.data.inventory.push(saved);
        await this.refreshFinance();
        return saved;
    }

    async deleteAllInventory(confirm) {
        const res = await apiFetch(`${API_URL}/inventory`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirm })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menghapus barang.');
        this.data.inventory = [];
        return data.count;
    }

    async editInventory(id, updatedData) {
        const res = await apiFetch(`${API_URL}/inventory/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const updated = await res.json();
        if (!res.ok) throw new Error(updated.error || 'Gagal memperbarui barang');
        const index = this.data.inventory.findIndex(i => i.id === id);
        if (index !== -1) this.data.inventory[index] = updated;
        await this.refreshFinance();
        return true;
    }

    // Stok masuk dari Inventaris juga tercatat sebagai pengeluaran
    async refreshFinance() {
        try {
            const [purchases, finance] = await Promise.all([
                loadData('/purchases', []),
                loadData('/finance', this.data.finance)
            ]);
            this.data.purchases = purchases;
            this.data.finance = finance;
        } catch (error) {
            console.error('Gagal memperbarui data keuangan:', error);
        }
    }

    async updateStock(id, qtyChange) {
        const item = this.data.inventory.find(i => i.id === id);
        if (item) {
            await this.editInventory(id, { stock: item.stock + qtyChange });
        }
    }

    async splitUnit(sourceId, targetName, targetCost, targetPrice, conversionRate) {
        const res = await apiFetch(`${API_URL}/inventory/split`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourceId, targetName, targetCost, targetPrice, conversionRate })
        });
        if (!res.ok) throw new Error((await res.json()).error || 'Gagal memproses pemecahan stok.');
        await this.fetchAll();
        return true;
    }

    // -------------------------------------
    // MEMBERS
    // -------------------------------------
    getMembers() { return this.data.members; }

    async addMember(data) {
        const res = await apiFetch(`${API_URL}/members`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            alert('Gagal menambah member');
            return null;
        }
        const saved = await res.json();
        this.data.members.push(saved);
        this.emitChange();
        return saved;
    }

    async editMember(id, updatedData) {
        const res = await apiFetch(`${API_URL}/members/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const updated = await res.json();
        const index = this.data.members.findIndex(m => m.id === id);
        if (index !== -1) {
            this.data.members[index] = updated;
            this.emitChange();
        }
        return true;
    }

    // -------------------------------------
    // TOP CUSTOMERS
    // -------------------------------------
    getTopCustomers() { return this.data.topCustomers; }

    async addTopCustomer(data) {
        const res = await apiFetch(`${API_URL}/top`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const saved = await res.json();
        saved.unpaidItems = [];
        this.data.topCustomers.push(saved);
        this.emitChange();
        return saved;
    }

    async settleTopDebt(id, amount) {
        const res = await apiFetch(`${API_URL}/top/${id}/settle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount })
        });
        if (!res.ok) throw new Error((await res.json()).error || 'Gagal memproses pelunasan.');
        await this.fetchAll();
        return true;
    }

    // -------------------------------------
    // TRANSACTIONS
    // -------------------------------------
    getTransactions() { return this.data.transactions; }

    async addTransaction(trx) {
        const res = await apiFetch(`${API_URL}/transactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(trx)
        });
        const saved = await res.json();
        await this.fetchAll(); // Refresh all data to sync stock, points, and finance
        return saved;
    }

    // -------------------------------------
    // PURCHASES & SUPPLIERS
    // -------------------------------------
    getPurchases() { return this.data.purchases; }
    getSuppliers() { return this.data.suppliers; }

    // Sisa hutang ke supplier untuk satu pembelian
    getPurchaseDebt(purchase) {
        if (purchase.method !== 'HUTANG') return 0;
        return purchase.totalAmount - purchase.payments.reduce((sum, p) => sum + p.amount, 0)
            - purchase.returns.reduce((sum, r) => sum + r.debtCut, 0);
    }

    async payPurchase(id, amount) {
        const res = await apiFetch(`${API_URL}/purchases/${id}/pay`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount })
        });
        if (!res.ok) throw new Error((await res.json()).error || 'Gagal menyimpan pembayaran.');
        await this.fetchAll();
        return true;
    }

    async addSupplier(data) {
        const res = await apiFetch(`${API_URL}/suppliers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const saved = await res.json();
        if (res.ok) {
            this.data.suppliers.push(saved);
            this.emitChange();
            return saved;
        }
        return { error: 'Failed to add supplier' };
    }

    async addPurchase(data) {
        const res = await apiFetch(`${API_URL}/purchases`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const saved = await res.json();
        await this.fetchAll();
        return saved;
    }

    // -------------------------------------
    // EMPLOYEES & SALARIES
    // -------------------------------------
    getEmployees() { return this.data.employees; }
    getSalaries() { return this.data.salaries; }

    // Kirim perubahan lalu muat ulang data; melempar error jika ditolak server
    async sendAndRefresh(method, path, body) {
        const res = await apiFetch(`${API_URL}${path}`, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body && JSON.stringify(body)
        });
        if (!res.ok) throw new Error((await res.json()).error || 'Gagal menyimpan data.');
        await this.fetchAll();
    }

    saveEmployee(id, data) {
        return id ? this.sendAndRefresh('PUT', `/employees/${id}`, data) : this.sendAndRefresh('POST', '/employees', data);
    }
    deleteEmployee(id) { return this.sendAndRefresh('DELETE', `/employees/${id}`); }
    paySalary(data) { return this.sendAndRefresh('POST', '/salaries', data); }
    getCosts() { return this.data.costs; }
    addCost(data) { return this.sendAndRefresh('POST', '/costs', data); }
    deleteCost(id) { return this.sendAndRefresh('DELETE', `/costs/${id}`); }
    // kind: 'sales' (dari pelanggan) atau 'suppliers' (ke supplier)
    addReturn(kind, data) { return this.sendAndRefresh('POST', `/returns/${kind}`, data); }
    cancelReturn(kind, id) { return this.sendAndRefresh('DELETE', `/returns/${kind}/${id}`); }
    cancelSalary(id) { return this.sendAndRefresh('DELETE', `/salaries/${id}`); }

    // -------------------------------------
    // FINANCE
    // -------------------------------------
    getFinance() {
        return {
            todayIncome: this.data.finance.todayIncome,
            todayProfit: this.data.finance.todayProfit
        };
    }

    // -------------------------------------
    // USERS
    // -------------------------------------
    getUsers() { return this.data.users; }

    async addUser(data) {
        const res = await apiFetch(`${API_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const saved = await res.json();
        if (!res.ok) throw new Error(saved.error || 'Gagal menambah user');
        this.data.users.push(saved);
        this.emitChange();
        return saved;
    }

    async updateUser(id, updatedData) {
        const res = await apiFetch(`${API_URL}/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const updated = await res.json();
        if (!res.ok) throw new Error(updated.error || 'Gagal memperbarui user');
        const index = this.data.users.findIndex(u => u.id === id);
        if (index !== -1) {
            this.data.users[index] = updated;
            this.emitChange();
        }
        return true;
    }

    async deleteUser(id) {
        const res = await apiFetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
        if (res.ok) {
            const index = this.data.users.findIndex(u => u.id === id);
            if (index !== -1) {
                this.data.users.splice(index, 1);
                this.emitChange();
            }
            return true;
        }
        return false;
    }

    // -------------------------------------
    // ROLES
    // -------------------------------------
    getRoles() { return this.data.roles; }

    async addRole(data) {
        const res = await apiFetch(`${API_URL}/roles`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            alert('Gagal menambah role');
            return null;
        }
        const saved = await res.json();
        this.data.roles.push(saved);
        this.emitChange();
        return saved;
    }

    async updateRole(id, updatedData) {
        const res = await apiFetch(`${API_URL}/roles/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const updated = await res.json();
        const index = this.data.roles.findIndex(r => r.id === id);
        if (index !== -1) {
            this.data.roles[index] = updated;
            this.emitChange();
        }
        return true;
    }

    async deleteRole(id) {
        const res = await apiFetch(`${API_URL}/roles/${id}`, { method: 'DELETE' });
        if (res.ok) {
            const index = this.data.roles.findIndex(r => r.id === id);
            if (index !== -1) {
                this.data.roles.splice(index, 1);
                this.emitChange();
            }
            return true;
        } else {
            const data = await res.json();
            alert(data.error || 'Gagal menghapus role');
            return false;
        }
    }
}

// Harga terendah yang boleh dipakai kasir. Belum diisi = harga modal.
// Harga jual normal selalu boleh, walau di bawah modal. Sama dengan minSellPrice di server.js
window.minSellPrice = item => Math.min(item.price, item.minPrice || item.cost);

// Status expired satu barang, null kalau tidak punya tanggal expired.
// days = sisa hari; status hanya diisi kalau stoknya masih ada
const NEAR_EXPIRY_DAYS = 30;
window.expiryInfo = item => {
    if (!item.expiryDate) return null;
    const [y, m, d] = item.expiryDate.split('-').map(Number);
    const now = new Date();
    const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    const status = item.stock <= 0 ? '' : days < 0 ? 'expired' : days <= NEAR_EXPIRY_DAYS ? 'near' : '';
    return { days, status, date: `${d}/${m}/${y}` };
};

// Bagian transaksi yang benar-benar uang masuk (atau keluar, untuk retur). Kasbon dihitung saat dilunasi,
// dan retur kasbon hanya dihitung sebesar uang yang dikembalikan. Sama dengan cashShare di server.js
window.cashShare = trx => {
    if (trx.method === 'KASBON') return 0;
    return trx.debtCut ? 1 + trx.debtCut / trx.total : 1;
};

window.store = new Store();
