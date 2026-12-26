window.renderTOP = function renderTOP() {
    const store = window.store;
    const topCustomers = store.data.topCustomers;
    
    const container = document.createElement('div');
    
    container.innerHTML = `
        <div class="alerts-grid mb-4">
            <div class="card stat-card">
                <div class="stat-icon warning">
                    <i data-lucide="clock"></i>
                </div>
                <div class="stat-details">
                    <h3>Total Piutang Belum Lunas</h3>
                    <div class="value">${window.formatCurrency(topCustomers.reduce((sum, c) => sum + c.debt, 0))}</div>
                </div>
            </div>
            <div class="card stat-card">
                <div class="stat-icon success">
                    <i data-lucide="check-circle"></i>
                </div>
                <div class="stat-details">
                    <h3>Pelanggan TOP Aktif</h3>
                    <div class="value">${topCustomers.length} Toko</div>
                </div>
            </div>
        </div>

        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Manajemen Pelanggan Khusus (TOP / Kasbon)</h3>
                <button class="btn btn-primary" id="btn-add-top">
                    <i data-lucide="user-plus"></i> Daftarkan Pelanggan
                </button>
            </div>
            
            <div class="mb-4">
                <div class="input-icon" style="max-width: 300px;">
                    <i data-lucide="search"></i>
                    <input type="text" class="form-control" placeholder="Cari nama toko..." id="search-top">
                </div>
            </div>

            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Nama Toko / Pelanggan</th>
                            <th>No HP</th>
                            <th>Tipe Siklus</th>
                            <th>Sisa Tagihan (Belum Lunas)</th>
                            <th>Batas Limit</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="top-tbody">
                        <!-- rows injected here -->
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Add TOP Customer Modal -->
        <div class="modal-overlay" id="add-top-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Daftarkan Pelanggan TOP</h3>
                    <button class="btn-close" id="btn-close-add-top"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label">Nama Toko / Pelanggan</label>
                        <input type="text" class="form-control" id="add-top-name" placeholder="Cth: Toko Makmur">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Nomor HP / WhatsApp</label>
                        <input type="text" class="form-control" id="add-top-phone" placeholder="Cth: 08123456789">
                    </div>
                    <div class="d-flex gap-4 mb-4">
                        <div class="form-group flex-1 mb-0">
                            <label class="form-label">Tipe Siklus Penagihan</label>
                            <select class="form-control" id="add-top-type">
                                <option value="Mingguan">Mingguan</option>
                                <option value="Bulanan">Bulanan</option>
                            </select>
                        </div>
                        <div class="form-group flex-1 mb-0">
                            <label class="form-label">Batas Limit (Rp)</label>
                            <input type="number" class="form-control" id="add-top-limit" placeholder="5000000">
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-top">Simpan Pelanggan</button>
                </div>
            </div>
        </div>

        <!-- Settlement Modal -->
        <div class="modal-overlay" id="settle-top-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Terima Pelunasan Kasbon</h3>
                    <button class="btn-close" id="btn-close-settle-top"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Pelunasan untuk <strong id="settle-top-name"></strong>.</p>
                    <input type="hidden" id="settle-top-id">
                    
                    <div class="form-group mb-4">
                        <label class="form-label">Total Tagihan (Belum Lunas)</label>
                        <div class="text-xl text-bold text-danger" id="settle-top-debt">Rp 0</div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Jumlah Pelunasan Diterima (Rp)</label>
                        <input type="text" inputmode="numeric" class="form-control form-control-lg" id="settle-top-amount" placeholder="0">
                        <div class="mt-2 text-right">
                            <button class="btn btn-secondary btn-sm" id="btn-settle-full">Lunas Penuh</button>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-confirm-settle">Proses Pelunasan</button>
                </div>
            </div>
        </div>

        <!-- Detail Unpaid Items Modal -->
        <div class="modal-overlay" id="detail-top-modal">
            <div class="modal" style="max-width: 600px;">
                <div class="modal-header">
                    <h3 class="modal-title">Detail Barang Belum Dibayar</h3>
                    <button class="btn-close" id="btn-close-detail-top"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Toko/Pelanggan: <strong id="detail-top-name"></strong></p>
                    
                    <div class="table-responsive" style="max-height: 400px; overflow-y: auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Tanggal</th>
                                    <th>Nama Barang</th>
                                    <th>Qty</th>
                                    <th>Harga Satuan</th>
                                    <th>Subtotal</th>
                                </tr>
                            </thead>
                            <tbody id="detail-top-tbody">
                                <!-- injected rows -->
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary w-100" id="btn-close-detail-top-2">Tutup</button>
                </div>
            </div>
        </div>
    `;

    const tbody = container.querySelector('#top-tbody');
    
    function renderRows(items) {
        tbody.innerHTML = items.map(item => `
            <tr>
                <td class="text-semibold">${esc(item.name)}</td>
                <td>${esc(item.phone)}</td>
                <td><span class="status-badge warning">${esc(item.type)}</span></td>
                <td class="currency-text text-danger text-semibold">${window.formatCurrency(item.debt)}</td>
                <td class="currency-text">${window.formatCurrency(item.limit)}</td>
                <td>
                    <div class="d-flex gap-2">
                        <button class="btn btn-primary btn-sm btn-settle" data-id="${item.id}" ${item.debt <= 0 ? 'disabled' : ''} title="Terima Pelunasan">Pelunasan</button>
                        <button class="btn btn-secondary btn-sm btn-detail" data-id="${item.id}" title="Riwayat Kasbon"><i data-lucide="file-text"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        if (window.lucide) window.lucide.createIcons({ root: tbody });

        // Attach settle events
        tbody.querySelectorAll('.btn-settle').forEach(btn => {
            btn.addEventListener('click', () => {
                openSettleModal(btn.getAttribute('data-id'));
            });
        });

        // Attach detail events
        tbody.querySelectorAll('.btn-detail').forEach(btn => {
            btn.addEventListener('click', () => {
                openDetailModal(btn.getAttribute('data-id'));
            });
        });
    }

    renderRows(topCustomers);

    container.querySelector('#search-top').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = topCustomers.filter(item => item.name.toLowerCase().includes(query));
        renderRows(filtered);
    });

    // Add TOP Customer Logic
    const addTopModal = container.querySelector('#add-top-modal');
    
    container.querySelector('#btn-add-top').addEventListener('click', () => {
        container.querySelector('#add-top-name').value = '';
        container.querySelector('#add-top-phone').value = '';
        container.querySelector('#add-top-type').value = 'Mingguan';
        container.querySelector('#add-top-limit').value = '';
        addTopModal.classList.add('active');
    });

    container.querySelector('#btn-close-add-top').addEventListener('click', () => {
        addTopModal.classList.remove('active');
    });

    container.querySelector('#btn-save-top').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const name = container.querySelector('#add-top-name').value;
        const phone = container.querySelector('#add-top-phone').value;
        const type = container.querySelector('#add-top-type').value;
        const limit = parseInt(container.querySelector('#add-top-limit').value) || 0;

        if(!name || limit <= 0) {
            alert('Mohon lengkapi nama toko dan batas limit yang valid.');
            return;
        }

        if (phone) {
            const isDuplicate = topCustomers.some(c => c.phone === phone);
            if (isDuplicate) {
                if(window.showToast) window.showToast('Nomor HP tersebut sudah terdaftar pada pelanggan TOP lain.', 'warning');
                else alert('Nomor HP sudah terdaftar!');
                return;
            }
        }

        await store.addTopCustomer({ name, phone, type, limit });
        if(window.showToast) window.showToast('Pelanggan TOP berhasil didaftarkan!', 'success');
        addTopModal.classList.remove('active');
        
        // Refresh data (handled by store.subscribe in app.js, so just replace this view)
        container.replaceWith(window.renderTOP());
    }));

    // Settle Debt Logic
    const settleModal = container.querySelector('#settle-top-modal');
    let currentSettleDebt = 0;

    function openSettleModal(id) {
        const customer = topCustomers.find(c => c.id === id);
        if(!customer) return;

        currentSettleDebt = customer.debt;
        container.querySelector('#settle-top-id').value = customer.id;
        container.querySelector('#settle-top-name').textContent = customer.name;
        container.querySelector('#settle-top-debt').textContent = window.formatCurrency(customer.debt);
        container.querySelector('#settle-top-amount').value = '';
        
        settleModal.classList.add('active');
    }

    const settleAmountInput = container.querySelector('#settle-top-amount');

    settleAmountInput.addEventListener('input', (e) => {
        let val = e.target.value.replace(/[^0-9]/g, '');
        if (val) {
            e.target.value = parseInt(val, 10).toLocaleString('id-ID');
        } else {
            e.target.value = '';
        }
    });

    container.querySelector('#btn-close-settle-top').addEventListener('click', () => {
        settleModal.classList.remove('active');
    });

    container.querySelector('#btn-settle-full').addEventListener('click', () => {
        settleAmountInput.value = currentSettleDebt.toLocaleString('id-ID');
    });

    container.querySelector('#btn-confirm-settle').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const id = container.querySelector('#settle-top-id').value;
        const amountStr = settleAmountInput.value.replace(/[^0-9]/g, '');
        const amount = parseInt(amountStr, 10) || 0;

        if (amount <= 0) {
            alert('Masukkan nominal pelunasan yang valid.');
            return;
        }
        
        if (amount > currentSettleDebt) {
            alert('Nominal pelunasan melebihi total tagihan!');
            return;
        }

        const success = await store.settleTopDebt(id, amount);
        if (success) {
            if(window.showToast) window.showToast('Pelunasan berhasil diproses!', 'success');
            settleModal.classList.remove('active');
            
            // Re-render whole view to update stats
            container.replaceWith(window.renderTOP());
        }
    }));

    // Detail Unpaid Items Logic
    const detailModal = container.querySelector('#detail-top-modal');
    
    function openDetailModal(id) {
        const customer = topCustomers.find(c => c.id === id);
        if(!customer) return;

        container.querySelector('#detail-top-name').textContent = customer.name;
        
        const detailTbody = container.querySelector('#detail-top-tbody');
        if (!customer.unpaidItems || customer.unpaidItems.length === 0) {
            detailTbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Tidak ada barang yang belum dibayar.</td></tr>';
        } else {
            detailTbody.innerHTML = customer.unpaidItems.map(item => `
                <tr>
                    <td class="text-xs text-muted">${new Date(item.date).toLocaleDateString()}</td>
                    <td class="text-semibold">${esc(item.name)}</td>
                    <td>${item.qty}</td>
                    <td class="currency-text">${window.formatCurrency(item.price)}</td>
                    <td class="currency-text text-primary-600">${window.formatCurrency(item.price * item.qty)}</td>
                </tr>
            `).join('');
        }

        detailModal.classList.add('active');
    }

    container.querySelector('#btn-close-detail-top').addEventListener('click', () => {
        detailModal.classList.remove('active');
    });

    container.querySelector('#btn-close-detail-top-2').addEventListener('click', () => {
        detailModal.classList.remove('active');
    });

    return container;
}
