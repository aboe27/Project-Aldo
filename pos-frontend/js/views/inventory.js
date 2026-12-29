window.renderInventory = function renderInventory() {
    const store = window.store;
    const inventory = store.getInventory();
    
    const container = document.createElement('div');
    const isSuperadmin = JSON.parse(sessionStorage.getItem('activeUser') || '{}').role?.name === 'Superadmin';
    
    container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h3 class="card-title">Daftar Barang</h3>
                    <p class="text-sm text-muted"><span id="total-jenis-barang">${inventory.length}</span> jenis barang</p>
                </div>
                <div class="toolbar">
                    <div class="input-icon">
                        <i data-lucide="search"></i>
                        <input type="text" class="form-control" placeholder="Cari nama atau kode barang..." id="search-inventory">
                    </div>
                    ${isSuperadmin ? `<button class="btn btn-secondary text-danger" id="btn-delete-all" ${inventory.length ? '' : 'disabled'}>
                        <i data-lucide="trash-2"></i> Hapus Semua
                    </button>` : ''}
                    <button class="btn btn-primary" id="btn-add-item">
                        <i data-lucide="plus"></i> Tambah Barang
                    </button>
                </div>
            </div>

            <div class="segment-control mb-4" id="expiry-filter">
                <button class="segment-btn active" data-status="">Semua</button>
                <button class="segment-btn" data-status="near" title="Expired dalam 30 hari ke depan">Mendekati Expired (<span>0</span>)</button>
                <button class="segment-btn" data-status="expired">Sudah Expired (<span>0</span>)</button>
            </div>

            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Kode</th>
                            <th style="min-width: 140px">Nama Barang</th>
                            <th>Satuan</th>
                            <th>Stok</th>
                            <th>Harga Modal</th>
                            <th>Harga Jual</th>
                            <th title="(Harga jual - harga modal) / harga jual">Margin</th>
                            <th>Batas Min. Jual</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="inventory-tbody">
                        <!-- rows injected here -->
                    </tbody>
                </table>
            </div>
            <!-- Pagination Container -->
            <div id="pagination-container" class="pager"></div>
        </div>

        <!-- Split Modal -->
        <div class="modal-overlay" id="split-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Pemecahan Satuan (1 Dus -> Pcs)</h3>
                    <button class="btn-close" id="btn-close-split"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Anda akan memecah 1 Dus dari <strong id="split-source-name"></strong> menjadi satuan Pcs.</p>
                    <input type="hidden" id="split-source-id">
                    
                    <div class="form-group">
                        <label class="form-label">Nama Barang (Satuan Pcs)</label>
                        <input type="text" class="form-control" id="split-target-name" placeholder="Cth: Plastik PP 1kg">
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Jumlah Pcs dalam 1 Dus</label>
                        <input type="number" class="form-control" id="split-conversion-rate" placeholder="Cth: 10">
                    </div>
                    
                    <div class="d-flex gap-4">
                        <div class="form-group flex-1">
                            <label class="form-label">Harga Modal (Per Pcs)</label>
                            <input type="text" inputmode="numeric" class="form-control" id="split-target-cost">
                        </div>
                        <div class="form-group flex-1">
                            <label class="form-label">Harga Jual (Per Pcs)</label>
                            <input type="text" inputmode="numeric" class="form-control" id="split-target-price">
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-confirm-split">Proses Pemecahan</button>
                </div>
            </div>
        </div>

        <!-- Restock Modal -->
        <div class="modal-overlay" id="restock-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Restock Barang</h3>
                    <button class="btn-close" id="btn-close-restock"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Barang: <strong id="restock-item-name"></strong></p>
                    <input type="hidden" id="restock-item-id">
                    <input type="hidden" id="restock-item-current-stock">
                    
                    <div class="form-group">
                        <label class="form-label">Stok Saat Ini</label>
                        <input type="text" class="form-control" id="restock-current-display" disabled>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Jumlah Tambahan Restock</label>
                        <input type="number" class="form-control" id="restock-amount" placeholder="0" min="1">
                        <small class="text-muted">Hanya masukkan jumlah barang yang baru datang (bukan total akhir).</small>
                    </div>

                    <div class="form-group">
                        <label class="form-label">Tanggal Expired Barang Baru</label>
                        <input type="date" class="form-control" id="restock-expiry">
                        <small class="text-muted" id="restock-expiry-hint"></small>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-confirm-restock">Simpan Restock</button>
                </div>
            </div>
        </div>

        <!-- Delete All Modal -->
        <div class="modal-overlay" id="delete-all-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Hapus Semua Barang</h3>
                    <button class="btn-close" id="btn-close-delete-all"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="mb-4"><strong><span id="delete-all-count"></span> barang</strong> beserta stok dan harganya akan dihapus, termasuk yang tidak tampil karena pencarian atau filter.</p>
                    <p class="text-sm text-muted mb-4">Transaksi dan laporan lama tetap ada. Data dibackup dulu sebelum dihapus.</p>
                    <div class="form-group">
                        <label class="form-label" for="delete-all-confirm">Ketik HAPUS untuk melanjutkan</label>
                        <input type="text" class="form-control" id="delete-all-confirm" autocomplete="off">
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-danger" id="btn-confirm-delete-all" disabled>Hapus Semua Barang</button>
                </div>
            </div>
        </div>

        <!-- Add/Edit Item Modal -->
        <div class="modal-overlay" id="item-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title" id="item-modal-title">Tambah Barang</h3>
                    <button class="btn-close" id="btn-close-item"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <input type="hidden" id="item-id">
                    
                    <div class="form-group">
                        <label class="form-label">Nama Barang</label>
                        <input type="text" class="form-control" id="item-name" placeholder="Cth: Plastik HD 15">
                    </div>
                    
                    <div class="d-flex gap-4 mb-4">
                        <div class="form-group flex-1 mb-0">
                            <label class="form-label">Satuan</label>
                            <select class="form-control" id="item-unit">
                                <option value="Pcs">Pcs</option>
                                <option value="Dus">Dus</option>
                                <option value="Pak">Pak</option>
                                <option value="Ikat">Ikat</option>
                            </select>
                        </div>
                        <div class="form-group flex-1 mb-0">
                            <label class="form-label">Stok Awal</label>
                            <input type="number" class="form-control" id="item-stock" placeholder="0">
                        </div>
                    </div>
                    
                    <div class="d-flex gap-4">
                        <div class="form-group flex-1">
                            <label class="form-label">Harga Modal</label>
                            <input type="text" inputmode="numeric" class="form-control" id="item-cost" placeholder="0">
                        </div>
                        <div class="form-group flex-1">
                            <label class="form-label">Harga Jual</label>
                            <input type="text" inputmode="numeric" class="form-control" id="item-price" placeholder="0">
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="item-min-price">Batas Minimal Jual</label>
                        <input type="text" inputmode="numeric" class="form-control" id="item-min-price" placeholder="Sama dengan harga modal">
                        <small class="text-muted">Kasir tidak bisa menjual di bawah harga ini. Kalau kosong, batasnya harga modal.</small>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="item-expiry">Tanggal Expired</label>
                        <input type="date" class="form-control" id="item-expiry">
                        <small class="text-muted">Kosongkan kalau barangnya tidak punya tanggal expired.</small>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-item">Simpan Barang</button>
                </div>
            </div>
        </div>
    `;

    const tbody = container.querySelector('#inventory-tbody');
    
    function formatInputCurrency(e) {
        let val = e.target.value.replace(/[^0-9]/g, '');
        if (val) {
            e.target.value = parseInt(val, 10).toLocaleString('id-ID');
        } else {
            e.target.value = '';
        }
    }

    container.querySelector('#item-cost').addEventListener('input', formatInputCurrency);
    container.querySelector('#item-price').addEventListener('input', formatInputCurrency);
    container.querySelector('#item-min-price').addEventListener('input', formatInputCurrency);
    container.querySelector('#split-target-cost').addEventListener('input', formatInputCurrency);
    container.querySelector('#split-target-price').addEventListener('input', formatInputCurrency);
    
    let currentPage = 1;
    const itemsPerPage = 20;
    let currentFilteredItems = [];
    const paginationContainer = container.querySelector('#pagination-container');

    function renderPagination() {
        const totalPages = Math.ceil(currentFilteredItems.length / itemsPerPage) || 1;
        
        let html = `
            <div class="text-sm text-muted">
                Menampilkan ${currentFilteredItems.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} - ${Math.min(currentPage * itemsPerPage, currentFilteredItems.length)} dari ${currentFilteredItems.length} data
            </div>
            <div class="d-flex gap-2 align-items-center">
                <button class="btn btn-secondary btn-sm" id="btn-prev-page" aria-label="Halaman sebelumnya" ${currentPage === 1 ? 'disabled' : ''}>
                    <i data-lucide="chevron-left"></i>
                </button>
                <div class="text-sm font-medium px-2">
                    Hal ${currentPage} dari ${totalPages}
                </div>
                <button class="btn btn-secondary btn-sm" id="btn-next-page" aria-label="Halaman berikutnya" ${currentPage === totalPages ? 'disabled' : ''}>
                    <i data-lucide="chevron-right"></i>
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
                    renderCurrentPage();
                }
            });
        }
        if (btnNext) {
            btnNext.addEventListener('click', () => {
                if (currentPage < totalPages) {
                    currentPage++;
                    renderCurrentPage();
                }
            });
        }
    }

    // Margin = bagian laba dari harga jual; merah kalau dijual sama dengan atau di bawah modal
    function marginBadge(item) {
        if (!item.price) return '-';
        const margin = (item.price - (item.cost || 0)) / item.price * 100;
        const text = margin.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        return `<span class="status-badge ${margin > 0 ? 'success' : 'danger'}">${text}%</span>`;
    }

    // Merah kalau batasnya masih di bawah harga modal; abu-abu kalau belum diisi
    function minPriceCell(item) {
        if (!item.minPrice) return `<span style="color: var(--text-muted);" title="Belum diisi, kasir dibatasi harga modal">${window.formatCurrency(window.minSellPrice(item))}</span>`;
        const rugi = item.minPrice < item.cost;
        return `<span ${rugi ? 'style="color: var(--color-danger);" title="Di bawah harga modal"' : ''}>${window.formatCurrency(item.minPrice)}</span>`;
    }

    // Tanggal expired di bawah nama barang, supaya tabel tidak bertambah lebar
    function expiryLine(item) {
        const info = window.expiryInfo(item);
        if (!info) return '';
        if (!info.status) return `<div class="expiry-line">Exp ${info.date}</div>`;
        const text = info.days < 0 ? `lewat ${-info.days} hari` : info.days === 0 ? 'hari ini' : `${info.days} hari lagi`;
        return `<div class="expiry-line"><span class="status-badge ${info.status === 'expired' ? 'danger' : 'warning'}">Exp ${info.date}, ${text}</span></div>`;
    }

    function renderCurrentPage() {
        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const pageItems = currentFilteredItems.slice(start, end);

        try {
            if (pageItems.length === 0) {
                tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Tidak ada data barang.</td></tr>';
            } else {
                tbody.innerHTML = pageItems.map(item => `
                    <tr>
                        <td class="text-muted text-sm text-semibold" style="white-space: nowrap;">${esc(item.code || '')}</td>
                        <td class="text-semibold">${esc(item.name || '')}${expiryLine(item)}</td>
                        <td><span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'}">${esc(item.unit || '-')}</span></td>
                        <td>
                            <span class="status-badge ${(item.stock || 0) < 5 ? 'danger' : 'success'}">${item.stock || 0}</span>
                        </td>
                        <td class="currency-text">${window.formatCurrency(item.cost || 0)}</td>
                        <td class="currency-text text-primary-600">${window.formatCurrency(item.price || 0)}</td>
                        <td>${marginBadge(item)}</td>
                        <td class="currency-text">${minPriceCell(item)}</td>
                        <td>
                            <div class="d-flex gap-2">
                                <button class="btn btn-secondary btn-sm btn-restock" data-id="${item.id}" title="Restock"><i data-lucide="package-plus"></i></button>
                                <button class="btn btn-secondary btn-sm btn-edit" data-id="${item.id}" title="Edit"><i data-lucide="edit"></i></button>
                                ${item.unit === 'Dus' ? `<button class="btn btn-secondary btn-sm btn-split" data-id="${item.id}" title="Pecah Dus"><i data-lucide="split-square-horizontal"></i></button>` : ''}
                            </div>
                        </td>
                    </tr>
                `).join('');
                if (window.lucide) window.lucide.createIcons({ root: tbody });
            }
        } catch (e) {
            console.error('Error rendering rows:', e);
            tbody.innerHTML = `<tr><td colspan="9" class="text-danger">Error memuat data: ${esc(e.message)}</td></tr>`;
        }

        // Attach Split Events
        tbody.querySelectorAll('.btn-split').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                openSplitModal(id);
            });
        });
        
        // Attach Edit Events
        tbody.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                openItemModal(btn.getAttribute('data-id'));
            });
        });

        // Attach Restock Events
        tbody.querySelectorAll('.btn-restock').forEach(btn => {
            btn.addEventListener('click', () => {
                openRestockModal(btn.getAttribute('data-id'));
            });
        });
        
        renderPagination();
    }

    function renderRows(items, resetPage = true) {
        currentFilteredItems = items || [];
        if (resetPage) currentPage = 1;
        
        const totalJenisEl = container.querySelector('#total-jenis-barang');
        if (totalJenisEl) {
            totalJenisEl.textContent = store.getInventory().length;
        }

        renderCurrentPage();
    }

    // Pencarian dan filter expired berlaku bersama; filter expired diurutkan dari tanggal terdekat
    const searchInput = container.querySelector('#search-inventory');
    const expiryButtons = container.querySelectorAll('#expiry-filter .segment-btn');
    let expiryStatus = '';

    function applyFilters() {
        const items = store.getInventory();
        const statusOf = item => window.expiryInfo(item)?.status;
        expiryButtons.forEach(btn => {
            const status = btn.dataset.status;
            btn.classList.toggle('active', status === expiryStatus);
            if (status) btn.querySelector('span').textContent = items.filter(i => statusOf(i) === status).length;
        });

        const query = searchInput.value.toLowerCase();
        const filtered = items.filter(item =>
            (!expiryStatus || statusOf(item) === expiryStatus) &&
            (item.name.toLowerCase().includes(query) || (item.code && item.code.toLowerCase().includes(query)))
        );
        if (expiryStatus) filtered.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
        renderRows(filtered);
    }

    searchInput.addEventListener('input', applyFilters);
    expiryButtons.forEach(btn => btn.addEventListener('click', () => {
        expiryStatus = btn.dataset.status;
        applyFilters();
    }));

    // Hapus semua barang
    const deleteAllModal = container.querySelector('#delete-all-modal');
    const deleteAllInput = container.querySelector('#delete-all-confirm');
    const deleteAllConfirm = container.querySelector('#btn-confirm-delete-all');
    const deleteAllWord = () => deleteAllInput.value.trim().toUpperCase();

    container.querySelector('#btn-delete-all')?.addEventListener('click', () => {
        container.querySelector('#delete-all-count').textContent = store.getInventory().length;
        deleteAllInput.value = '';
        deleteAllConfirm.disabled = true;
        deleteAllModal.classList.add('active');
        deleteAllInput.focus();
    });
    container.querySelector('#btn-close-delete-all').addEventListener('click', () => deleteAllModal.classList.remove('active'));
    deleteAllInput.addEventListener('input', () => { deleteAllConfirm.disabled = deleteAllWord() !== 'HAPUS'; });

    deleteAllConfirm.addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        try {
            const count = await store.deleteAllInventory(deleteAllWord());
            deleteAllModal.classList.remove('active');
            window.showToast(`${count} barang dihapus.`, 'success');
            window.app?.updateNotifications();
            window.app?.handleRoute();
        } catch (error) {
            window.showToast(error.message, 'error');
        }
    }));

    // Split Modal Logic
    const splitModal = container.querySelector('#split-modal');
    
    function openSplitModal(id) {
        const item = store.getInventory().find(i => i.id === id);
        if(!item) return;

        if(item.stock < 1) {
            window.showToast('Stok Dus kosong, tidak bisa memecah.', 'error');
            return;
        }

        container.querySelector('#split-source-id').value = item.id;
        container.querySelector('#split-source-name').textContent = item.name;
        
        // Suggest target name (remove "(Dus)" if exists)
        let suggestName = item.name.replace(/\(dus\)/i, '').trim();
        container.querySelector('#split-target-name').value = suggestName;
        
        container.querySelector('#split-conversion-rate').value = '';
        container.querySelector('#split-target-cost').value = '';
        container.querySelector('#split-target-price').value = '';

        splitModal.classList.add('active');
    }

    container.querySelector('#btn-close-split').addEventListener('click', () => {
        splitModal.classList.remove('active');
    });

    // Auto calculate cost per pcs when conversion rate is typed
    container.querySelector('#split-conversion-rate').addEventListener('input', (e) => {
        const sourceId = container.querySelector('#split-source-id').value;
        const sourceItem = store.getInventory().find(i => i.id === sourceId);
        const rate = parseInt(e.target.value);
        if(sourceItem && rate > 0) {
            const costPerPcs = Math.floor(sourceItem.cost / rate);
            container.querySelector('#split-target-cost').value = costPerPcs.toLocaleString('id-ID');
        }
    });

    container.querySelector('#btn-confirm-split').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const sourceId = container.querySelector('#split-source-id').value;
        const targetName = container.querySelector('#split-target-name').value;
        const rate = parseInt(container.querySelector('#split-conversion-rate').value);
        const cost = parseInt(container.querySelector('#split-target-cost').value.replace(/[^0-9]/g, '')) || 0;
        const price = parseInt(container.querySelector('#split-target-price').value.replace(/[^0-9]/g, '')) || 0;

        if(!targetName || !rate || !cost || !price) {
            window.showToast('Mohon isi semua data pemecahan!', 'warning');
            return;
        }

        await store.splitUnit(sourceId, targetName, cost, price, rate);
        window.showToast('Pemecahan 1 Dus berhasil! Stok telah diperbarui.', 'success');
        splitModal.classList.remove('active');
        applyFilters();
    }));

    // Add/Edit Item Logic
    const itemModal = container.querySelector('#item-modal');
    
    function openItemModal(id = null) {
        if (id) {
            const item = store.getInventory().find(i => i.id === id);
            if (!item) return;
            container.querySelector('#item-modal-title').textContent = 'Edit Barang';
            container.querySelector('#item-id').value = item.id;
            container.querySelector('#item-name').value = item.name;
            container.querySelector('#item-unit').value = item.unit || 'Pcs';
            container.querySelector('#item-stock').value = item.stock;
            container.querySelector('#item-stock').disabled = true; // Disable editing stock directly
            container.querySelector('#item-cost').value = item.cost ? item.cost.toLocaleString('id-ID') : '';
            container.querySelector('#item-price').value = item.price ? item.price.toLocaleString('id-ID') : '';
            container.querySelector('#item-min-price').value = item.minPrice ? item.minPrice.toLocaleString('id-ID') : '';
            container.querySelector('#item-expiry').value = item.expiryDate;
        } else {
            container.querySelector('#item-modal-title').textContent = 'Tambah Barang Baru';
            container.querySelector('#item-id').value = '';
            container.querySelector('#item-name').value = '';
            container.querySelector('#item-unit').value = 'Pcs';
            container.querySelector('#item-stock').value = '';
            container.querySelector('#item-stock').disabled = false; // Enable adding stock for new items
            container.querySelector('#item-cost').value = '';
            container.querySelector('#item-price').value = '';
            container.querySelector('#item-min-price').value = '';
            container.querySelector('#item-expiry').value = '';
        }
        itemModal.classList.add('active');
    }

    container.querySelector('#btn-add-item').addEventListener('click', () => {
        openItemModal();
    });

    container.querySelector('#btn-close-item').addEventListener('click', () => {
        itemModal.classList.remove('active');
    });

    container.querySelector('#btn-save-item').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const id = container.querySelector('#item-id').value;
        const name = container.querySelector('#item-name').value;
        const unit = container.querySelector('#item-unit').value;
        const stock = parseInt(container.querySelector('#item-stock').value) || 0;
        const cost = parseInt(container.querySelector('#item-cost').value.replace(/[^0-9]/g, '')) || 0;
        const price = parseInt(container.querySelector('#item-price').value.replace(/[^0-9]/g, '')) || 0;

        if (!name || cost <= 0 || price <= 0) {
            window.showToast('Mohon lengkapi nama barang, harga modal, dan harga jual yang valid.', 'warning');
            return;
        }

        const minPrice = parseInt(container.querySelector('#item-min-price').value.replace(/[^0-9]/g, '')) || 0;
        if (minPrice > price) {
            window.showToast('Batas minimal jual tidak boleh melebihi harga jual.', 'warning');
            return;
        }

        const expiryDate = container.querySelector('#item-expiry').value;
        const data = { name, unit, stock, cost, price, minPrice, expiryDate };

        try {
            if (id) {
                await store.editInventory(id, data);
                window.showToast('Barang berhasil diperbarui!', 'success');
            } else {
                await store.addInventory(data);
                window.showToast('Barang baru berhasil ditambahkan!', 'success');
            }
            
            itemModal.classList.remove('active');
            applyFilters();
        } catch (error) {
            console.error(error);
            window.showToast('Terjadi kesalahan saat menyimpan barang.', 'error');
        }
    }));

    // Initial attach
    applyFilters();

    // Restock Modal Logic
    const restockModal = container.querySelector('#restock-modal');
    
    function openRestockModal(id) {
        const item = store.getInventory().find(i => i.id === id);
        if(!item) return;
        
        container.querySelector('#restock-item-id').value = item.id;
        container.querySelector('#restock-item-name').textContent = item.name;
        container.querySelector('#restock-item-current-stock').value = item.stock;
        container.querySelector('#restock-current-display').value = item.stock;
        container.querySelector('#restock-amount').value = '';
        container.querySelector('#restock-expiry').value = '';
        const info = window.expiryInfo(item);
        container.querySelector('#restock-expiry-hint').textContent = info && item.stock > 0
            ? `Stok lama expired ${info.date}. Tanggal yang paling dekat yang dipakai.`
            : 'Kosongkan kalau barangnya tidak punya tanggal expired.';
        
        restockModal.classList.add('active');
        setTimeout(() => container.querySelector('#restock-amount').focus(), 100);
    }
    
    container.querySelector('#btn-close-restock').addEventListener('click', () => {
        restockModal.classList.remove('active');
    });

    container.querySelector('#btn-confirm-restock').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const id = container.querySelector('#restock-item-id').value;
        const currentStock = parseInt(container.querySelector('#restock-item-current-stock').value) || 0;
        const addAmount = parseInt(container.querySelector('#restock-amount').value);
        
        if (!addAmount || addAmount <= 0) {
            window.showToast('Masukkan jumlah restock yang valid (minimal 1)', 'warning');
            return;
        }

        const item = store.getInventory().find(i => i.id === id);
        if(!item) return;

        const newStock = currentStock + addAmount;
        
        try {
            await store.editInventory(id, { stock: newStock, newExpiry: container.querySelector('#restock-expiry').value });
            window.showToast(`Berhasil menambah ${addAmount} stok barang!`, 'success');
            restockModal.classList.remove('active');
            applyFilters();
        } catch (error) {
            console.error(error);
            window.showToast('Gagal memproses restock.', 'error');
        }
    }));

    return container;
}
