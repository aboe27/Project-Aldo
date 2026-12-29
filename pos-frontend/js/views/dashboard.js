window.renderDashboard = function renderDashboard() {
    const store = window.store;
    const finance = store.getFinance();
    const inventory = store.getInventory();
    
    const lowStockItems = inventory.filter(item => item.stock < 5).sort((a, b) => a.stock - b.stock);
    const topCustomers = store.data.topCustomers.filter(c => c.debt > 0).sort((a, b) => b.debt - a.debt);

    const container = document.createElement('div');
    container.className = 'dashboard-container';

    const totalDebt = topCustomers.reduce((sum, c) => sum + c.debt, 0);

    const user = JSON.parse(sessionStorage.getItem('activeUser') || '{}');
    const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const canOpen = path => window.app && window.app.canOpen(path);
    const actions = [
        ['/pos', 'Buka Kasir', 'calculator', 'btn-primary'],
        ['/purchases', 'Beli Barang', 'shopping-cart', 'btn-secondary'],
        ['/returns', 'Retur', 'undo-2', 'btn-secondary'],
        ['/sales-report', 'Laporan', 'bar-chart-3', 'btn-secondary']
    ].filter(([path]) => canOpen(path));
    const stat = (title, value, icon, color) => `
            <div class="card stat-card">
                <div class="stat-icon ${color}"><i data-lucide="${icon}"></i></div>
                <div class="stat-details">
                    <h3>${title}</h3>
                    <div class="value">${value}</div>
                </div>
            </div>`;
    const moreLink = path => canOpen(path) ? `<a href="#${path}" class="btn btn-secondary btn-sm">Lihat</a>` : '';

    container.innerHTML = `
        <div class="welcome">
            <div>
                <h2>Halo, ${esc(user.name || '')}</h2>
                <p class="text-sm text-muted">${today}</p>
            </div>
            <div class="quick-actions">
                ${actions.map(([path, label, icon, style]) => `<a href="#${path}" class="btn ${style}"><i data-lucide="${icon}"></i> ${label}</a>`).join('')}
            </div>
        </div>

        <div class="dashboard-grid home-kpis">
            ${stat('Pendapatan Hari Ini', window.formatCurrency(finance.todayIncome), 'banknote', 'primary')}
            ${stat('Laba Bersih Hari Ini', window.formatCurrency(finance.todayProfit), 'trending-up', 'primary')}
            ${stat('Stok Menipis', `${lowStockItems.length} barang`, 'package-minus', lowStockItems.length ? 'danger' : 'neutral')}
            ${stat('Tagihan TOP', window.formatCurrency(totalDebt), 'clock', totalDebt ? 'warning' : 'neutral')}
        </div>

        <div class="alerts-grid">
            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Peringatan Stok Menipis</h3>
                        <p class="text-sm text-muted">Sisa kurang dari 5, paling sedikit di atas.</p>
                    </div>
                    ${moreLink('/inventory')}
                </div>
                <div class="simple-list">
                    ${lowStockItems.map(item => `
                    <div>
                        <span class="font-medium">${esc(item.name)}</span>
                        <span class="status-badge ${item.stock > 0 ? 'warning' : 'danger'}">${item.stock > 0 ? `Sisa ${item.stock}` : 'Habis'}</span>
                    </div>`).join('') || '<div class="text-muted">Stok aman.</div>'}
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Tagihan TOP Belum Lunas</h3>
                        <p class="text-sm text-muted">Pelanggan kasbon, tagihan terbesar di atas.</p>
                    </div>
                    ${moreLink('/top')}
                </div>
                <div class="simple-list">
                    ${topCustomers.map(c => `
                    <div>
                        <span class="font-medium">${esc(c.name)}</span>
                        <span class="text-semibold currency-text">${window.formatCurrency(c.debt)}</span>
                    </div>`).join('') || '<div class="text-muted">Tidak ada tagihan.</div>'}
                </div>
            </div>
        </div>
    `;

    return container;
}
