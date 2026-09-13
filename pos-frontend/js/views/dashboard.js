window.renderDashboard = function renderDashboard() {
    const store = window.store;
    const finance = store.getFinance();
    const inventory = store.getInventory();
    
    const lowStockItems = inventory.filter(item => item.stock < 5);
    const topCustomers = store.data.topCustomers; // For unpaid mock

    const container = document.createElement('div');
    container.className = 'dashboard-container';

    container.innerHTML = `
        <div class="dashboard-grid">
            <div class="card stat-card">
                <div class="stat-icon primary">
                    <i data-lucide="banknote"></i>
                </div>
                <div class="stat-details">
                    <h3>Pendapatan Hari Ini</h3>
                    <div class="value">${window.formatCurrency(finance.todayIncome)}</div>
                </div>
            </div>
            
            <div class="card stat-card">
                <div class="stat-icon success">
                    <i data-lucide="trending-up"></i>
                </div>
                <div class="stat-details">
                    <h3>Laba Bersih Hari Ini</h3>
                    <div class="value">${window.formatCurrency(finance.todayProfit)}</div>
                </div>
            </div>
        </div>

        <div class="alerts-grid">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title text-danger d-flex align-items-center gap-2">
                        <i data-lucide="alert-triangle"></i> Peringatan Stok Menipis
                    </h3>
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Nama Barang</th>
                                <th>Sisa Stok</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${lowStockItems.length > 0 ? lowStockItems.map(item => `
                                <tr>
                                    <td class="text-semibold">${item.name}</td>
                                    <td><span class="status-badge danger">${item.stock}</span></td>
                                    <td><button class="btn btn-secondary btn-sm">Restock</button></td>
                                </tr>
                            `).join('') : `<tr><td colspan="3" class="text-center text-muted">Stok aman.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3 class="card-title text-warning d-flex align-items-center gap-2">
                        <i data-lucide="clock"></i> Tagihan TOP Jatuh Tempo
                    </h3>
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Pelanggan</th>
                                <th>Tagihan</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                             ${topCustomers.length > 0 ? topCustomers.map(c => `
                                <tr>
                                    <td class="text-semibold">${c.name}</td>
                                    <td class="text-danger text-semibold">${window.formatCurrency(c.debt)}</td>
                                    <td><button class="btn btn-primary btn-sm">Tagih</button></td>
                                </tr>
                            `).join('') : `<tr><td colspan="3" class="text-center text-muted">Tidak ada tagihan jatuh tempo.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    return container;
}
