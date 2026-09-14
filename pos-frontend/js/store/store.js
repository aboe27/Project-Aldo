// API-based Store Implementation
const API_URL = `http://${window.location.hostname}:3000/api`;

class Store {
    constructor() {
        this.data = {
            inventory: [],
            members: [],
            topCustomers: [],
            transactions: [],
            users: [],
            roles: [],
            suppliers: [],
            purchases: [],
            finance: { income: 0, expense: 0, todayIncome: 0, todayProfit: 0 }
        };
        this.listeners = [];
        // Fetch all data on init
        this.fetchAll();
    }

    subscribe(listener) {
        this.listeners.push(listener);
    }

    emitChange() {
        this.listeners.forEach(listener => listener());
    }

    async fetchAll() {
        try {
            const [inv, mem, top, trx, users, roles, fin, purchases, suppliers] = await Promise.all([
                fetch(`${API_URL}/inventory`).then(r => r.json()),
                fetch(`${API_URL}/members`).then(r => r.json()),
                fetch(`${API_URL}/top`).then(r => r.json()),
                fetch(`${API_URL}/transactions`).then(r => r.json()),
                fetch(`${API_URL}/users`).then(r => r.json()),
                fetch(`${API_URL}/roles`).then(r => r.json()),
                fetch(`${API_URL}/finance`).then(r => r.json()),
                fetch(`${API_URL}/purchases`).then(r => r.json()),
                fetch(`${API_URL}/suppliers`).then(r => r.json())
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
        const res = await fetch(`${API_URL}/inventory`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });
        const saved = await res.json();
        this.data.inventory.push(saved);
        return saved;
    }

    async editInventory(id, updatedData) {
        const res = await fetch(`${API_URL}/inventory/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const updated = await res.json();
        const index = this.data.inventory.findIndex(i => i.id === id);
        if (index !== -1) this.data.inventory[index] = updated;
        return true;
    }

    async updateStock(id, qtyChange) {
        const item = this.data.inventory.find(i => i.id === id);
        if (item) {
            await this.editInventory(id, { stock: item.stock + qtyChange });
        }
    }

    async splitUnit(sourceId, targetName, targetCost, targetPrice, conversionRate) {
        const res = await fetch(`${API_URL}/inventory/split`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourceId, targetName, targetCost, targetPrice, conversionRate })
        });
        if (res.ok) {
            await this.fetchAll();
            return true;
        }
        return false;
    }

    // -------------------------------------
    // MEMBERS
    // -------------------------------------
    getMembers() { return this.data.members; }

    async addMember(data) {
        const res = await fetch(`${API_URL}/members`, {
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
        const res = await fetch(`${API_URL}/members/${id}`, {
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
        const res = await fetch(`${API_URL}/top`, {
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
        const res = await fetch(`${API_URL}/top/${id}/settle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount })
        });
        if (res.ok) {
            await this.fetchAll();
            return true;
        }
        return false;
    }

    // -------------------------------------
    // TRANSACTIONS
    // -------------------------------------
    getTransactions() { return this.data.transactions; }

    async addTransaction(trx) {
        const res = await fetch(`${API_URL}/transactions`, {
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

    async addSupplier(data) {
        const res = await fetch(`${API_URL}/suppliers`, {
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
        const res = await fetch(`${API_URL}/purchases`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const saved = await res.json();
        await this.fetchAll();
        return saved;
    }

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
        const res = await fetch(`${API_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            alert('Gagal menambah user');
            return null;
        }
        const saved = await res.json();
        this.data.users.push(saved);
        this.emitChange();
        return saved;
    }

    async updateUser(id, updatedData) {
        const res = await fetch(`${API_URL}/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const updated = await res.json();
        const index = this.data.users.findIndex(u => u.id === id);
        if (index !== -1) {
            this.data.users[index] = updated;
            this.emitChange();
        }
        return true;
    }

    async deleteUser(id) {
        const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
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
        const res = await fetch(`${API_URL}/roles`, {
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
        const res = await fetch(`${API_URL}/roles/${id}`, {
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
        const res = await fetch(`${API_URL}/roles/${id}`, { method: 'DELETE' });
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

window.store = new Store();
