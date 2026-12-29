window.renderFinance = function renderFinance() {
    const store = window.store;
    let transactions = store.getTransactions();
    const finance = store.getFinance(); // Gets today's stats from our mock store
    const topCustomers = store.data.topCustomers || [];
    const totalDebt = topCustomers.reduce((sum, c) => sum + c.debt, 0);
    const purchases = store.getPurchases();
    const supplierDebt = purchases.reduce((sum, p) => sum + store.getPurchaseDebt(p), 0);
    
    // Nilai stok saat ini; stok minus dihitung 0
    const stockValue = key => store.getInventory().reduce((sum, p) => sum + Math.max(p.stock, 0) * p[key], 0);
    const currentDate = new Date();
    let currentFilterType = 'month';
    let selectedMonth = currentDate.getMonth();
    let selectedYear = currentDate.getFullYear();
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    
    let currentPage = 1;
    const itemsPerPage = 20;
    let filteredTransactions = [];

    const costCategories = { LISTRIK: 'Listrik', AIR: 'Air', WIFI: 'WiFi', BARANG: 'Barang Dipakai Sendiri', REJECT: 'Barang Reject', EXPIRED: 'Barang Expired', LAINNYA: 'Lainnya' };
    // Keterangan di bawah metode, untuk transaksi yang bukan penjualan biasa
    const trxRemark = trx => {
        if (trx.method === 'OPERASIONAL') return 'Dipakai untuk operational';
        if (trx.method !== 'RETUR') return '';
        const sale = transactions.find(t => t.id === trx.returnOfId);
        return ['Retur dari ' + (sale ? sale.reference : '-'), trx.debtCut ? `potong kasbon ${window.formatCurrency(trx.debtCut)}` : '', trx.note].filter(Boolean).join(', ');
    };
    // Biaya yang mengambil barang dari stok: dipakai sendiri memakai harga jual, reject dan expired memakai modal
    const goodsPrice = {
        BARANG: { key: 'price', label: 'Harga jual', date: 'Tanggal Dipakai', example: 'Contoh: Untuk bungkus pesanan' },
        REJECT: { key: 'cost', label: 'Harga modal', date: 'Tanggal Reject', example: 'Contoh: Robek, bocor, atau penyok' },
        EXPIRED: { key: 'cost', label: 'Harga modal', date: 'Tanggal Dibuang', example: 'Contoh: Lewat tanggal 20 Desember' }
    };
    const costCard = (id, title, icon, color) => `
                <div class="stat-tile">
                    <div class="stat-icon ${color}">
                        <i data-lucide="${icon}"></i>
                    </div>
                    <div class="stat-details">
                        <h3>${title}</h3>
                        <div class="value" id="${id}">Rp 0</div>
                    </div>
                </div>`;

    const container = document.createElement('div');
    
    container.innerHTML = `
        <div class="finance-bar">
            <div class="segment-control page-tabs" id="finance-tabs">
                <button class="segment-btn active" data-target="fin-summary">Ringkasan</button>
                <button class="segment-btn" data-target="fin-costs">Biaya</button>
                <button class="segment-btn" data-target="fin-suppliers">Supplier</button>
                <button class="segment-btn" data-target="fin-assets">Aset</button>
                <button class="segment-btn" data-target="fin-history">Transaksi</button>
            </div>
            <div class="period-filter" id="finance-period">
<div class="segment-control">
                        <button class="btn filter-btn active" data-type="today">Hari Ini</button>
                        <button class="btn filter-btn" data-type="week">Minggu Ini</button>
                        <button class="btn filter-btn" data-type="month">Bulanan</button>
                        <button class="btn filter-btn" data-type="year">Tahunan</button>
                    </div>
                    
                    <div class="d-flex gap-2" id="filter-dropdowns">
                        <select id="filter-month" class="form-select-modern" style="width: 140px; display: none;">
                            ${months.map((m, i) => `<option value="${i}" ${i === selectedMonth ? 'selected' : ''}>${m}</option>`).join('')}
                        </select>
                        
                        <select id="filter-year" class="form-select-modern" style="width: 110px; display: none;">
                            <!-- populated below -->
                        </select>
                    </div>
            </div>
        </div>

        <div id="fin-summary" class="tab-pane">
        <div class="card mb-4">
            <div class="card-header">
                <h3 class="card-title">Laporan Keuangan</h3>
            </div>
            <div class="dashboard-grid finance-kpis">
                <div class="stat-tile">
                    <div class="stat-icon primary">
                        <i data-lucide="arrow-down-left"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Total Pemasukan (Kotor)</h3>
                        <div class="value text-primary-600" id="stat-income">Rp 0</div>
                    </div>
                </div>
                
                <div class="stat-tile">
                    <div class="stat-icon danger">
                        <i data-lucide="arrow-up-right"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Uang Keluar ke Supplier</h3>
                        <div class="value text-danger" id="stat-expense">Rp 0</div>
                    </div>
                </div>

                <div class="stat-tile">
                    <div class="stat-icon success">
                        <i data-lucide="pie-chart"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Margin Laba Bersih</h3>
                        <div class="value text-success" id="stat-profit">Rp 0</div>
                    </div>
                </div>

                <div class="stat-tile">
                    <div class="stat-icon warning">
                        <i data-lucide="clock"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Total Piutang (TOP)</h3>
                        <div class="value text-warning" id="stat-debt">${window.formatCurrency(totalDebt)}</div>
                    </div>
                </div>

                <div class="stat-tile">
                    <div class="stat-icon danger">
                        <i data-lucide="truck"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Total Hutang Supplier</h3>
                        <div class="value text-danger" id="stat-supplier-debt">${window.formatCurrency(supplierDebt)}</div>
                    </div>
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-header flex-wrap gap-3">
                <div>
                    <h3 class="card-title">Margin Bersih vs Biaya Operasional</h3>
                    <div class="text-sm text-muted" id="compare-info"></div>
                </div>
                <select id="compare-month" class="form-select-modern" style="width: 190px;" aria-label="Pilih bulan grafik">
                    <!-- populated below -->
                </select>
            </div>
            <div id="compare-chart">
                <!-- grafik injected here -->
            </div>
        </div>
        </div>

        <div id="fin-costs" class="tab-pane" style="display: none;">
        <div class="card">
            <div class="card-header flex-wrap gap-3">
                <div>
                    <h3 class="card-title">Biaya Operasional</h3>
                    <div class="text-sm text-muted">Mengikuti periode di atas, berdasarkan tanggal dibayar.</div>
                </div>
                <button class="btn btn-primary" id="btn-add-cost">
                    <i data-lucide="plus"></i> Tambah Biaya
                </button>
            </div>
            <div class="dashboard-grid cost-kpis">
                ${costCard('stat-cost-total', 'Total Biaya Operasional', 'receipt-text', 'danger')}
                ${costCard('stat-salary', 'Gaji Karyawan', 'wallet', 'neutral')}
                ${costCard('stat-cost-LISTRIK', 'Listrik', 'zap', 'neutral')}
                ${costCard('stat-cost-AIR', 'Air', 'droplets', 'neutral')}
                ${costCard('stat-cost-WIFI', 'WiFi', 'wifi', 'neutral')}
                ${costCard('stat-cost-BARANG', 'Barang Dipakai Sendiri', 'package-open', 'neutral')}
                ${costCard('stat-cost-REJECT', 'Barang Reject', 'package-x', 'neutral')}
                ${costCard('stat-cost-EXPIRED', 'Barang Expired', 'calendar-x', 'neutral')}
                ${costCard('stat-cost-LAINNYA', 'Lainnya', 'ellipsis', 'neutral')}
            </div>
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Tanggal Bayar</th>
                            <th>Jenis</th>
                            <th>Keterangan</th>
                            <th>Nominal</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="cost-tbody">
                        <!-- rows injected here -->
                    </tbody>
                </table>
            </div>
        </div>
        </div>

        <div id="fin-suppliers" class="tab-pane" style="display: none;">
        <div class="card">
            <div class="card-header">
                <div>
                    <h3 class="card-title">Laporan Pembelian & Hutang Supplier</h3>
                    <div class="text-sm text-muted">Mengikuti periode di atas. Sisa hutang adalah posisi saat ini, dari semua periode.</div>
                </div>
            </div>
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Supplier</th>
                            <th>Beli Cash</th>
                            <th>Beli Hutang</th>
                            <th>Bayar Hutang</th>
                            <th>Uang Kembali (Retur)</th>
                            <th>Uang Keluar</th>
                            <th>Sisa Hutang</th>
                        </tr>
                    </thead>
                    <tbody id="supplier-tbody">
                        <!-- rows injected here -->
                    </tbody>
                </table>
            </div>
        </div>
        </div>

        <div id="fin-assets" class="tab-pane" style="display: none;">
        <div class="card">
            <div class="card-header">
                <div>
                    <h3 class="card-title">Nilai Aset Barang</h3>
                    <div class="text-sm text-muted">Dihitung dari seluruh stok saat ini.</div>
                </div>
            </div>
            <div class="dashboard-grid mt-4">
                <div class="stat-tile">
                    <div class="stat-icon primary">
                        <i data-lucide="boxes"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Total Aset (Harga Modal)</h3>
                        <div class="value" id="stat-asset">Rp 0</div>
                    </div>
                </div>

                <div class="stat-tile">
                    <div class="stat-icon success">
                        <i data-lucide="tag"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Total Jika Semua Terjual (Harga Jual)</h3>
                        <div class="value" id="stat-asset-sale">Rp 0</div>
                    </div>
                </div>

                <div class="stat-tile">
                    <div class="stat-icon warning">
                        <i data-lucide="trending-up"></i>
                    </div>
                    <div class="stat-details">
                        <h3>Total Margin Jika Semua Terjual</h3>
                        <div class="value" id="stat-asset-margin">Rp 0</div>
                    </div>
                </div>
            </div>
        </div>
        </div>

        <div id="fin-history" class="tab-pane" style="display: none;">
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Riwayat Transaksi Terakhir</h3>
            </div>
            
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Waktu Transaksi</th>
                            <th>No. Referensi</th>
                            <th>Metode</th>
                            <th>Diskon</th>
                            <th>Total Penjualan</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="finance-tbody">
                        <!-- rows injected here -->
                    </tbody>
                </table>
            </div>
            <div id="finance-pagination" class="pager">
                <!-- pagination injected here -->
            </div>
        </div>
        </div>

        <!-- Tambah Biaya Operasional -->
        <div class="modal-overlay" id="cost-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Tambah Biaya Operasional</h3>
                    <button class="btn-close" id="btn-close-cost"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label" for="cost-category">Jenis Biaya</label>
                        <select class="form-control" id="cost-category">
                            ${Object.entries(costCategories).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}
                        </select>
                        <small class="text-muted">Gaji karyawan dicatat lewat menu Karyawan & Gaji.</small>
                    </div>
                    <div id="cost-goods" style="display: none;">
                        <div class="form-group">
                            <label class="form-label" for="cost-search">Barang dari Inventaris</label>
                            <input type="text" class="form-control mb-2" id="cost-search" placeholder="Cari nama atau kode barang..." autocomplete="off">
                            <select class="form-control" id="cost-product" aria-label="Pilih barang"></select>
                            <small class="text-muted" id="cost-product-info"></small>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="cost-qty">Jumlah</label>
                            <input type="number" inputmode="numeric" min="1" step="1" class="form-control" id="cost-qty">
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="cost-amount">Nominal (Rp)</label>
                        <input type="text" inputmode="numeric" class="form-control form-control-lg" id="cost-amount" placeholder="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="cost-date" id="cost-date-label">Tanggal Bayar</label>
                        <input type="date" class="form-control" id="cost-date">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="cost-note" id="cost-note-label">Keterangan</label>
                        <input type="text" class="form-control" id="cost-note" placeholder="Contoh: Sewa toko, tagihan bulan Desember">
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-cost">Simpan Biaya</button>
                </div>
            </div>
        </div>

        <!-- Receipt Modal -->
        <div class="modal-overlay" id="finance-receipt-modal">
            <div class="modal" style="max-width: 400px;">
                <div class="modal-header">
                    <h3 class="modal-title">Struk Pembayaran</h3>
                    <button class="btn-close" id="btn-close-finance-receipt"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body bg-slate-50">
                    <div id="finance-receipt-content" class="receipt-paper">
                        <!-- Receipt injected here -->
                    </div>
                </div>
                <div class="modal-footer d-flex gap-2">
                    <button class="btn btn-secondary flex-1" id="btn-cancel-finance-receipt">Tutup</button>
                    <button class="btn btn-primary flex-1" id="btn-print-finance-receipt"><i data-lucide="printer"></i> Cetak Struk</button>
                </div>
            </div>
        </div>
    `;

    const tbody = container.querySelector('#finance-tbody');
    const paginationContainer = container.querySelector('#finance-pagination');
    
    function renderRows(items) {
        if(items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted p-4">Belum ada data transaksi.</td></tr>';
            paginationContainer.innerHTML = '';
            return;
        }

        // Sort descending by date
        const sorted = [...items].sort((a, b) => new Date(b.date) - new Date(a.date));
        
        // Paginate
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const paginated = sorted.slice(start, end);

        tbody.innerHTML = paginated.map(item => `
            <tr>
                <td class="text-muted">${new Date(item.date).toLocaleString('id-ID')}</td>
                <td class="text-semibold text-sm">${esc(item.reference || item.id)}</td>
                <td><span class="status-badge ${item.method === 'CASH' ? 'success' : item.method === 'RETUR' ? 'danger' : 'info'}">${esc(item.method)}</span>${trxRemark(item) ? `<div class="text-sm text-muted">${esc(trxRemark(item))}</div>` : ''}</td>
                <td class="text-danger">-${window.formatCurrency(item.discount || 0)}</td>
                <td class="currency-text text-semibold">${window.formatCurrency(item.total)}</td>
                <td>
                    <button class="btn btn-secondary btn-sm btn-struk" data-id="${item.id}" title="Lihat Struk"><i data-lucide="receipt"></i></button>
                </td>
            </tr>
        `).join('');
        if (window.lucide) window.lucide.createIcons();
        
        // Attach receipt click events
        tbody.querySelectorAll('.btn-struk').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const tx = transactions.find(t => t.id === id);
                if(tx) {
                    showReceipt(tx);
                }
            });
        });
        
        renderPaginationControls(items.length);
    }
    
    function renderPaginationControls(totalItems) {
        if (totalItems <= itemsPerPage) {
            paginationContainer.innerHTML = '';
            return;
        }
        
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        
        let html = `
            <div class="text-sm text-muted">
                Menampilkan ${(currentPage - 1) * itemsPerPage + 1} - ${Math.min(currentPage * itemsPerPage, totalItems)} dari ${totalItems} data
            </div>
            <div class="d-flex gap-1">
                <button class="btn btn-secondary btn-sm" id="btn-prev-page" ${currentPage === 1 ? 'disabled' : ''}>
                    <i data-lucide="chevron-left" style="width: 14px; height: 14px;"></i> Sebelumnya
                </button>
                <div class="d-flex align-items-center px-2 text-sm text-semibold">
                    Hal ${currentPage} dari ${totalPages}
                </div>
                <button class="btn btn-secondary btn-sm" id="btn-next-page" ${currentPage === totalPages ? 'disabled' : ''}>
                    Berikutnya <i data-lucide="chevron-right" style="width: 14px; height: 14px;"></i>
                </button>
            </div>
        `;
        paginationContainer.innerHTML = html;
        if (window.lucide) window.lucide.createIcons({ root: paginationContainer });
        
        const btnPrev = paginationContainer.querySelector('#btn-prev-page');
        const btnNext = paginationContainer.querySelector('#btn-next-page');
        
        if (btnPrev) {
            btnPrev.addEventListener('click', () => {
                if (currentPage > 1) {
                    currentPage--;
                    renderRows(filteredTransactions);
                }
            });
        }
        
        if (btnNext) {
            btnNext.addEventListener('click', () => {
                if (currentPage < totalPages) {
                    currentPage++;
                    renderRows(filteredTransactions);
                }
            });
        }
    }
    
    function showReceipt(tx) {
        const date = new Date(tx.date).toLocaleString('id-ID');
        let receiptHTML = `
            ${window.receiptHeader(tx.reference || tx.id, date, tx.cashier)}
            <table style="width: 100%; font-size: 12px; margin-bottom: 16px;">
        `;
        
        if (tx.items && Array.isArray(tx.items)) {
            tx.items.forEach(item => {
                const hasCustomPrice = item.customTotal == null && item.originalPrice && item.originalPrice !== item.price;
                const hasCustomTotal = item.customTotal != null;
                
                const displayOriginalPrice = window.formatCurrency(item.originalPrice || item.price);
                const displayEffectivePrice = window.formatCurrency(item.price);
                
                const displayOriginalTotal = window.formatCurrency(item.qty * (item.originalPrice || item.price));
                const displayEffectiveTotal = window.formatCurrency(item.customTotal != null ? item.customTotal : (item.qty * item.price));

                receiptHTML += `
                    <tr><td colspan="2" style="padding-bottom: 4px;">${esc(item.name)}</td></tr>
                    <tr>
                        <td style="color: #666;">
                            ${item.qty} x 
                            ${hasCustomPrice ? `<span style="text-decoration:line-through; font-size:10px;">${displayOriginalPrice}</span> ` : ''}
                            ${hasCustomPrice ? displayEffectivePrice : displayOriginalPrice}
                        </td>
                        <td style="text-align: right;">
                            ${hasCustomTotal ? `<span style="text-decoration:line-through; font-size:10px;">${displayOriginalTotal}</span><br>` : ''}
                            ${displayEffectiveTotal}
                        </td>
                    </tr>
                `;
            });
        }
        
        const subtotal = (tx.items && Array.isArray(tx.items)) ? tx.items.reduce((s, i) => s + (i.price * i.qty), 0) : tx.total;
        receiptHTML += `
            </table>
            <div style="border-top: 1px dashed #ccc; margin: 8px 0;"></div>
            <table style="width: 100%; font-size: 12px;">
                <tr><td>Subtotal</td><td style="text-align: right;">${window.formatCurrency(subtotal)}</td></tr>
        `;
        
        if (tx.discount > 0) {
            receiptHTML += `<tr><td>Diskon</td><td style="text-align: right;">-${window.formatCurrency(tx.discount)}</td></tr>`;
        }
        if (tx.pointsUsed > 0) {
            receiptHTML += `<tr><td>Tukar Poin</td><td style="text-align: right;">-${window.formatCurrency(tx.pointsUsed)}</td></tr>`;
        }
        
        receiptHTML += `
                <tr>
                    <td style="font-weight: bold; font-size: 14px; padding-top: 8px;">Total</td>
                    <td style="font-weight: bold; font-size: 14px; text-align: right; padding-top: 8px;">${window.formatCurrency(tx.total)}</td>
                </tr>
                <tr><td style="padding-top: 8px;">Metode: ${esc(tx.method)}</td><td></td></tr>
                ${trxRemark(tx) ? `<tr><td colspan="2">Remark: ${esc(trxRemark(tx))}</td></tr>` : ''}
            </table>
            <div style="border-top: 1px dashed #ccc; margin: 8px 0; padding-top: 8px; text-align: center; font-size: 12px;">
                <p style="margin:0;">Terima Kasih</p>
                <p style="margin:0;">Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</p>
            </div>
        `;
        
        const modal = container.querySelector('#finance-receipt-modal');
        modal.querySelector('#finance-receipt-content').innerHTML = receiptHTML;
        modal.classList.add('active');
    }

    // Receipt Modal Actions
    const receiptModal = container.querySelector('#finance-receipt-modal');
    receiptModal.querySelector('#btn-print-finance-receipt').addEventListener('click', () => {
        const printWindow = window.open('', '', 'height=600,width=400');
        printWindow.document.write('<html><head><title>Cetak Struk</title>');
        printWindow.document.write('<style>body { font-family: monospace; color: #000; margin: 0; padding: 20px; }</style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(receiptModal.querySelector('#finance-receipt-content').innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
            receiptModal.classList.remove('active');
        }, 250);
    });

    receiptModal.querySelector('#btn-close-finance-receipt').addEventListener('click', () => {
        receiptModal.classList.remove('active');
    });

    receiptModal.querySelector('#btn-cancel-finance-receipt').addEventListener('click', () => {
        receiptModal.classList.remove('active');
    });

    // Populate dynamic years
    const yearSelect = container.querySelector('#filter-year');
    const startYear = 2024;
    for(let y = currentDate.getFullYear(); y >= startYear; y--) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        if(y === selectedYear) opt.selected = true;
        yearSelect.appendChild(opt);
    }

    const monthSelect = container.querySelector('#filter-month');
    const filterBtns = container.querySelectorAll('.filter-btn');

    // Apakah tanggal ini masuk periode yang sedang dipilih
    function inPeriod(date) {
        const now = new Date();
        const txDate = new Date(date);
        if (currentFilterType === 'today') {
            return txDate.toDateString() === now.toDateString();
        } else if (currentFilterType === 'week') {
            // last 7 days including today
            const diffDays = (now.getTime() - txDate.getTime()) / (1000 * 60 * 60 * 24);
            return diffDays >= 0 && diffDays <= 7;
        } else if (currentFilterType === 'month') {
            return txDate.getMonth() === selectedMonth && txDate.getFullYear() === selectedYear;
        }
        return txDate.getFullYear() === selectedYear;
    }

    // Tampilkan laporan per supplier, kembalikan total uang yang keluar pada periode ini
    function renderSupplierReport() {
        const rows = new Map();
        const total = { name: 'Total', cash: 0, credit: 0, paid: 0, refund: 0, debt: 0 };

        purchases.forEach(pur => {
            const name = (pur.supplierName || '-').trim();
            const key = name.toLowerCase();
            if (!rows.has(key)) rows.set(key, { name, cash: 0, credit: 0, paid: 0, refund: 0, debt: 0 });
            const add = (column, amount) => {
                rows.get(key)[column] += amount;
                total[column] += amount;
            };

            if (inPeriod(pur.date)) add(pur.method === 'HUTANG' ? 'credit' : 'cash', pur.totalAmount);
            pur.payments.filter(p => inPeriod(p.date)).forEach(p => add('paid', p.amount));
            pur.returns.filter(r => inPeriod(r.date)).forEach(r => add('refund', r.refund));
            add('debt', store.getPurchaseDebt(pur));
        });

        const visible = [...rows.values()]
            .filter(r => r.cash || r.credit || r.paid || r.refund || r.debt)
            .sort((a, b) => b.debt - a.debt || a.name.localeCompare(b.name));

        const row = (r, bold) => `
            <tr${bold ? ' style="font-weight: 700; background: var(--color-slate-50);"' : ''}>
                <td class="font-medium">${esc(r.name)}</td>
                <td>${window.formatCurrency(r.cash)}</td>
                <td>${window.formatCurrency(r.credit)}</td>
                <td>${window.formatCurrency(r.paid)}</td>
                <td>${window.formatCurrency(r.refund)}</td>
                <td>${window.formatCurrency(r.cash + r.paid - r.refund)}</td>
                <td class="${r.debt > 0 ? 'text-danger font-bold' : ''}">${window.formatCurrency(r.debt)}</td>
            </tr>`;

        container.querySelector('#supplier-tbody').innerHTML = visible.length
            ? visible.map(r => row(r)).join('') + row(total, true)
            : '<tr><td colspan="7" class="text-center text-muted p-4">Belum ada pembelian pada periode ini.</td></tr>';

        return total.cash + total.paid - total.refund;
    }

    // Biaya operasional pada periode ini: gaji karyawan + listrik, air, WiFi, dan lainnya
    function renderCosts() {
        const costs = store.getCosts().filter(c => inPeriod(c.date));
        const salary = store.getSalaries().filter(s => inPeriod(s.date)).reduce((sum, s) => sum + s.total, 0);
        const show = (id, amount) => { container.querySelector('#' + id).textContent = window.formatCurrency(amount); };

        show('stat-salary', salary);
        show('stat-cost-total', salary + costs.reduce((sum, c) => sum + c.amount, 0));
        Object.keys(costCategories).forEach(key =>
            show('stat-cost-' + key, costs.filter(c => c.category === key).reduce((sum, c) => sum + c.amount, 0)));

        const costTbody = container.querySelector('#cost-tbody');
        costTbody.innerHTML = costs.map(c => `
            <tr>
                <td class="text-muted">${new Date(c.date).toLocaleDateString('id-ID')}</td>
                <td>${costCategories[c.category]}</td>
                <td>${esc(c.note || '-')}</td>
                <td class="text-semibold">${window.formatCurrency(c.amount)}</td>
                <td><button class="btn btn-secondary btn-sm text-danger btn-delete-cost" data-id="${c.id}" title="Hapus"><i data-lucide="trash-2"></i></button></td>
            </tr>
        `).join('') || '<tr><td colspan="5" class="text-center text-muted p-4">Belum ada biaya selain gaji pada periode ini.</td></tr>';

        costTbody.querySelectorAll('.btn-delete-cost').forEach(btn => btn.addEventListener('click', () => window.runOnce(btn, async () => {
            const cost = costs.find(c => c.id === btn.dataset.id);
            const extra = cost.category === 'BARANG' ? ' Penjualannya ikut dihapus dan stok barang dikembalikan.'
                : goodsPrice[cost.category] ? ' Stok barang dikembalikan.' : '';
            if (!confirm(`Hapus biaya ${costCategories[cost.category]} sebesar ${window.formatCurrency(cost.amount)}?${extra}`)) return;
            await store.deleteCost(cost.id);
            refreshReport();
            window.showToast('Biaya dihapus!', 'success');
        })));
        if (window.lucide) window.lucide.createIcons({ root: costTbody });
    }

    // Laba satu transaksi; total sudah dipotong diskon & poin. Kasbon baru dihitung saat dilunasi.
    function trxMargin(trx) {
        const margin = trx.total - trx.items.reduce((sum, item) => sum + (item.cost || 0) * item.qty, 0);
        return Math.round(margin * window.cashShare(trx));
    }

    // Pilihan bulan grafik: 6 bulan terakhir, bulan ini, dan setiap bulan yang ada datanya
    const compareSelect = container.querySelector('#compare-month');
    function fillCompareMonths() {
        const selected = compareSelect.value;
        const keys = new Set([new Date(), ...[...transactions, ...store.getSalaries(), ...store.getCosts()].map(item => new Date(item.date))]
            .map(date => date.getFullYear() * 12 + date.getMonth()));
        compareSelect.innerHTML = '<option value="">6 Bulan Terakhir</option>' + [...keys].sort((a, b) => b - a)
            .map(key => `<option value="${key}">${months[key % 12]} ${Math.floor(key / 12)}</option>`).join('');
        compareSelect.value = keys.has(Number(selected)) ? selected : '';
    }
    compareSelect.addEventListener('change', renderCompareChart);

    // Grafik batang margin bersih dan biaya operasional: per bulan, atau per minggu kalau satu bulan dipilih
    function renderCompareChart() {
        fillCompareMonths();
        const now = new Date();
        const isMonth = compareSelect.value !== '';
        const year = Math.floor(compareSelect.value / 12);
        const month = compareSelect.value % 12;
        const shortMonth = index => months[index].slice(0, 3);

        // Rentang tiap batang: dari start sampai sebelum end
        let ranges;
        if (isMonth) {
            const lastDay = new Date(year, month + 1, 0).getDate();
            ranges = [1, 8, 15, 22, 29].filter(day => day <= lastDay).map(day => {
                const until = Math.min(day + 6, lastDay);
                return {
                    label: `${day === until ? day : `${day}-${until}`} ${shortMonth(month)}`,
                    start: new Date(year, month, day), end: new Date(year, month, until + 1)
                };
            });
        } else {
            ranges = Array.from({ length: 6 }, (_, i) => {
                const start = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
                return {
                    label: `${shortMonth(start.getMonth())} ${start.getFullYear()}`,
                    start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1)
                };
            });
        }
        container.querySelector('#compare-info').textContent = isMonth
            ? `Per minggu selama ${months[month]} ${year}. Biaya masuk di minggu dibayarnya.`
            : '6 bulan terakhir, tidak mengikuti periode di atas.';

        const rows = ranges.map(({ label, start, end }) => {
            const inRange = item => {
                const date = new Date(item.date);
                return date >= start && date < end;
            };
            const margin = transactions.filter(inRange).reduce((sum, trx) => sum + trxMargin(trx), 0);
            const cost = store.getSalaries().filter(inRange).reduce((sum, s) => sum + s.total, 0)
                + store.getCosts().filter(inRange).reduce((sum, c) => sum + c.amount, 0);
            return { label, margin, cost, rest: margin - cost };
        });
        const total = key => rows.reduce((sum, row) => sum + row[key], 0);
        const rp = window.formatCurrency;
        const restColor = value => value < 0 ? 'var(--color-danger)' : 'inherit';

        // Skala bulat (1, 2, atau 5 x 10^n) dengan sekitar 5 garis; margin bisa minus kalau dijual rugi
        const max = Math.max(...rows.flatMap(r => [r.margin, r.cost]), 0);
        const min = Math.min(...rows.map(r => r.margin), 0);
        const rough = Math.max(max - min, 5) / 5;
        const power = 10 ** Math.floor(Math.log10(rough));
        const step = [1, 2, 5, 10].find(n => n * power >= rough) * power;
        const top = Math.max(Math.ceil(max / step), 1) * step;
        const bottom = Math.floor(min / step) * step;
        const percent = value => (value - bottom) / (top - bottom) * 100;
        const ticks = [];
        for (let value = bottom; value <= top; value += step) ticks.push(value);
        const shortRp = value => Math.abs(value) >= 1e6 ? `${(value / 1e6).toLocaleString('id-ID')} jt`
            : Math.abs(value) >= 1e3 ? `${(value / 1e3).toLocaleString('id-ID')} rb` : String(value);

        const bar = (value, color) => value === 0 ? '<div class="compare-slot"></div>' : `
            <div class="compare-slot"><div class="compare-bar ${color} ${value < 0 ? 'negative' : ''}"
                style="bottom: ${percent(Math.min(value, 0))}%; height: ${percent(Math.max(value, 0)) - percent(Math.min(value, 0))}%;"></div></div>`;

        container.querySelector('#compare-chart').innerHTML = `
            <div class="dashboard-grid mt-4">
                ${costCard('compare-margin', 'Total Margin Bersih', 'pie-chart', 'success')}
                ${costCard('compare-cost', 'Total Biaya Operasional', 'receipt-text', 'danger')}
                ${costCard('compare-rest', 'Sisa Setelah Biaya', 'scale', 'primary')}
            </div>
            <div class="compare-legend">
                <span><i class="compare-key margin"></i>Margin bersih (kiri)</span>
                <span><i class="compare-key cost"></i>Biaya operasional (kanan)</span>
            </div>
            <div class="compare-plot">
                ${ticks.map(value => `
                    <div class="compare-line ${value === 0 ? 'zero' : ''}" style="bottom: ${percent(value)}%;"><span>${shortRp(value)}</span></div>`).join('')}
                <div class="compare-months">
                    ${rows.map(r => `
                        <div class="compare-month" tabindex="0" aria-label="${r.label}: margin ${rp(r.margin)}, biaya ${rp(r.cost)}, sisa ${rp(r.rest)}">
                            ${bar(r.margin, 'margin')}${bar(r.cost, 'cost')}
                            <div class="compare-tip"><strong>${r.label}</strong><br>Margin: ${rp(r.margin)}<br>Biaya: ${rp(r.cost)}<br>Sisa: ${rp(r.rest)}</div>
                        </div>`).join('')}
                </div>
            </div>
            <div class="compare-labels">${rows.map(r => `<div>${r.label}</div>`).join('')}</div>
            <details class="mt-4">
                <summary class="text-sm text-semibold">Lihat rincian angka</summary>
                <div class="table-responsive mt-2">
                <table class="table table-keep">
                    <thead><tr><th>${isMonth ? 'Tanggal' : 'Bulan'}</th><th>Margin Bersih</th><th>Biaya Operasional</th><th>Sisa</th></tr></thead>
                    <tbody>
                        ${rows.map(r => `
                            <tr>
                                <td>${r.label}</td>
                                <td>${rp(r.margin)}</td>
                                <td>${rp(r.cost)}</td>
                                <td class="text-semibold" style="color: ${restColor(r.rest)};">${rp(r.rest)}</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
                </div>
            </details>`;

        const show = (id, value) => { container.querySelector('#' + id).textContent = rp(value); };
        show('compare-margin', total('margin'));
        show('compare-cost', total('cost'));
        show('compare-rest', total('rest'));
        if (total('rest') < 0) container.querySelector('#compare-rest').style.color = 'var(--color-danger)';
        if (window.lucide) window.lucide.createIcons({ root: container.querySelector('#compare-chart') });
    }

    const costModal = container.querySelector('#cost-modal');
    const costAmount = container.querySelector('#cost-amount');
    const readCostAmount = () => parseInt(costAmount.value.replace(/[^0-9]/g, ''), 10) || 0;
    costAmount.addEventListener('input', () => {
        costAmount.value = readCostAmount() ? readCostAmount().toLocaleString('id-ID') : '';
    });

    // Biaya berupa barang: pilih barang dan jumlahnya, nominal dihitung dari harga jual atau modal
    const costCategory = container.querySelector('#cost-category');
    const costSearch = container.querySelector('#cost-search');
    const costProduct = container.querySelector('#cost-product');
    const costQty = container.querySelector('#cost-qty');
    const goodsType = () => goodsPrice[costCategory.value];
    const pickedProduct = () => store.getInventory().find(p => p.id === costProduct.value);

    function fillCostProducts() {
        const keyword = costSearch.value.trim().toLowerCase();
        const items = store.getInventory()
            .filter(p => p.stock > 0 && `${p.name} ${p.code}`.toLowerCase().includes(keyword))
            .sort((a, b) => a.name.localeCompare(b.name));
        const selected = costProduct.value;
        costProduct.innerHTML = `<option value="">${items.length ? `Pilih barang (${items.length})` : 'Barang tidak ditemukan atau stok habis'}</option>`
            + items.map(p => `<option value="${p.id}">${esc(p.name)} - stok ${p.stock} ${esc(p.unit)}</option>`).join('');
        costProduct.value = items.some(p => p.id === selected) ? selected : (keyword && items.length === 1 ? items[0].id : '');
        updateGoodsAmount();
    }

    function updateGoodsAmount() {
        const type = goodsType();
        if (!type) return;
        const product = pickedProduct();
        const qty = Number(costQty.value);
        container.querySelector('#cost-product-info').textContent = product
            ? `${type.label} ${window.formatCurrency(product[type.key])} per ${product.unit}, stok ${product.stock} ${product.unit}` : '';
        costAmount.value = product && Number.isInteger(qty) && qty > 0 ? (product[type.key] * qty).toLocaleString('id-ID') : '';
    }

    function showCostFields() {
        const type = goodsType();
        container.querySelector('#cost-goods').style.display = type ? '' : 'none';
        container.querySelector('#cost-date-label').textContent = type ? type.date : 'Tanggal Bayar';
        container.querySelector('#cost-note-label').textContent = costCategory.value === 'LAINNYA' ? 'Keterangan (wajib)' : 'Keterangan (boleh kosong)';
        container.querySelector('#cost-note').placeholder = type ? type.example : 'Contoh: Sewa toko, tagihan bulan Desember';
        costAmount.readOnly = !!type;
        costAmount.value = '';
        updateGoodsAmount();
    }
    costCategory.addEventListener('change', showCostFields);
    costSearch.addEventListener('input', fillCostProducts);
    costProduct.addEventListener('change', updateGoodsAmount);
    costQty.addEventListener('input', updateGoodsAmount);

    container.querySelector('#btn-add-cost').addEventListener('click', () => {
        const now = new Date();
        const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
        costCategory.value = 'LISTRIK';
        costSearch.value = '';
        costQty.value = 1;
        fillCostProducts();
        costAmount.value = '';
        showCostFields();
        container.querySelector('#cost-note').value = '';
        container.querySelector('#cost-date').value = today;
        container.querySelector('#cost-date').max = today;
        costModal.classList.add('active');
    });
    container.querySelector('#btn-close-cost').addEventListener('click', () => costModal.classList.remove('active'));
    container.querySelector('#btn-save-cost').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const goods = {};
        if (goodsType()) {
            const product = pickedProduct();
            const qty = Number(costQty.value);
            if (!product) return window.showToast('Pilih barangnya!', 'warning');
            if (!Number.isInteger(qty) || qty <= 0) return window.showToast('Jumlah barang tidak valid!', 'warning');
            if (qty > product.stock) return window.showToast(`Stok ${product.name} hanya ${product.stock} ${product.unit}!`, 'warning');
            Object.assign(goods, { productId: product.id, qty });
        } else if (!readCostAmount()) return window.showToast('Masukkan nominal biaya!', 'warning');
        await store.addCost({
            ...goods,
            category: costCategory.value,
            amount: readCostAmount(),
            date: container.querySelector('#cost-date').value,
            note: container.querySelector('#cost-note').value
        });
        costModal.classList.remove('active');
        refreshReport();
        window.showToast('Biaya operasional disimpan!', 'success');
    }));

    function applyFilter() {
        
        // Setup UI visibility
        const dropdownsContainer = container.querySelector('#filter-dropdowns');
        if (currentFilterType === 'month' || currentFilterType === 'year') {
            dropdownsContainer.style.display = '';
            
            monthSelect.style.display = (currentFilterType === 'month') ? 'block' : 'none';
            yearSelect.style.display = 'block';
        } else {
            dropdownsContainer.style.display = 'none';
        }
        
        // Update buttons state
        filterBtns.forEach(btn => {
            if(btn.dataset.type === currentFilterType) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Filter transactions
        const filtered = transactions.filter(trx => inPeriod(trx.date));

        // Calculate stats
        let income = 0;
        let profit = 0;

        filtered.forEach(trx => {
            income += Math.round(trx.total * window.cashShare(trx));
            profit += trxMargin(trx);
        });

        // Uang keluar = pembelian cash + pembayaran hutang - uang kembali dari retur (hutang yang belum dibayar tidak dihitung)
        const expense = renderSupplierReport();

        // Update UI stats
        container.querySelector('#stat-income').textContent = window.formatCurrency(income);
        container.querySelector('#stat-profit').textContent = window.formatCurrency(profit);
        container.querySelector('#stat-expense').textContent = window.formatCurrency(expense);
        renderCosts();

        filteredTransactions = filtered;
        currentPage = 1;
        renderRows(filteredTransactions);
    }

    function renderAssets() {
        const cost = stockValue('cost');
        const sale = stockValue('price');
        const show = (id, amount) => { container.querySelector('#' + id).textContent = window.formatCurrency(amount); };
        show('stat-asset', cost);
        show('stat-asset-sale', sale);
        show('stat-asset-margin', sale - cost);
    }

    // Setelah biaya berubah: barang yang dipakai sendiri juga mengubah penjualan dan stok
    function refreshReport() {
        transactions = store.getTransactions();
        applyFilter();
        renderCompareChart();
        renderAssets();
    }

    // Tab halaman; Aset memakai stok saat ini, jadi pilihan periode disembunyikan
    const financeTabs = container.querySelectorAll('#finance-tabs .segment-btn');
    financeTabs.forEach(btn => btn.addEventListener('click', () => {
        financeTabs.forEach(b => b.classList.toggle('active', b === btn));
        container.querySelectorAll('.tab-pane').forEach(pane => { pane.style.display = pane.id === btn.dataset.target ? '' : 'none'; });
        container.querySelector('#finance-period').style.display = btn.dataset.target === 'fin-assets' ? 'none' : '';
    }));

    // Event listeners for filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            currentFilterType = e.target.dataset.type;
            applyFilter();
        });
    });

    monthSelect.addEventListener('change', (e) => {
        selectedMonth = parseInt(e.target.value);
        applyFilter();
    });

    yearSelect.addEventListener('change', (e) => {
        selectedYear = parseInt(e.target.value);
        applyFilter();
    });

    // Initial render
    refreshReport();

    return container;
}
