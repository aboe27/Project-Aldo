window.renderPurchases = function renderPurchases() {
    const store = window.store;
    const inventory = store.getInventory();
    
    let cart = []; // Array of { id, name, cost, qty, currentStock }
    
    const container = document.createElement('div');
    
    container.innerHTML = `
        <div class="card mb-4 p-2">
            <div class="segment-control" style="max-width: 600px; margin: 0 auto;">
                <button class="segment-btn active" data-target="tab-purchase">Transaksi Pembelian</button>
                <button class="segment-btn" data-target="tab-history">Riwayat Pembelian</button>
                <button class="segment-btn" data-target="tab-debt">Hutang Supplier</button>
            </div>
        </div>

        <!-- TAB TRANSAKSI PEMBELIAN -->
        <div id="tab-purchase" class="tab-pane active">
            <div style="display: flex; height: calc(100vh - 180px); gap: 20px;">
                <!-- Left Side: Product Selection -->
                <div style="flex: 2; display: flex; flex-direction: column; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden;">
                    <div class="p-4 border-bottom">
                        <h3 class="mb-3" style="font-size: 1.1rem; font-weight: 600;">Pilih Barang dari Inventaris</h3>
                        <div class="input-icon">
                            <i data-lucide="search"></i>
                            <input type="text" class="form-control" id="search-product" placeholder="Cari nama barang atau kode...">
                        </div>
                    </div>
                    <div class="p-4" style="flex: 1; overflow-y: auto;">
                        <div class="product-grid" id="product-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px;">
                            <!-- Products injected here -->
                        </div>
                    </div>
                </div>

                <!-- Right Side: Purchase Cart -->
                <div style="flex: 1.2; display: flex; flex-direction: column; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden;">
                    <div class="p-4 border-bottom bg-slate-50">
                        <h3 style="font-size: 1.1rem; font-weight: 600; margin: 0;">Keranjang Pembelian Supplier</h3>
                    </div>
                    
                    <div style="flex: 1; overflow-y: auto; padding: 16px; background-color: var(--color-slate-50);" id="cart-items-container">
                        <div class="text-center text-muted p-4 mt-4">Belum ada barang yang dipilih.</div>
                    </div>

                    <div class="p-4 border-top" style="background: white;">
                        <div class="form-group mb-3">
                            <label class="form-label font-medium">Nama / Pilih Supplier</label>
                            <div class="d-flex gap-2">
                                <div style="flex: 1; position: relative;">
                                    <input type="text" class="form-control" id="input-supplier-name" list="supplier-options" autocomplete="off" placeholder="Ketik atau pilih supplier...">
                                    <datalist id="supplier-options">
                                        <!-- Options injected here -->
                                    </datalist>
                                </div>
                                <button class="btn btn-secondary" id="btn-add-supplier" title="Tambah Profil Supplier Lengkap">
                                    <i data-lucide="plus"></i>
                                </button>
                            </div>
                        </div>
                        
                        <div class="form-group mb-3">
                            <label class="form-label font-medium">Pembayaran</label>
                            <div class="segment-control" id="payment-method">
                                <button type="button" class="segment-btn active" data-method="CASH">Cash</button>
                                <button type="button" class="segment-btn" data-method="HUTANG">Hutang</button>
                            </div>
                        </div>

                        <div class="d-flex justify-content-between align-items-center mb-4">
                            <div class="text-muted">Total Pembelian</div>
                            <div class="text-xl font-bold text-primary-600" id="cart-total">Rp 0</div>
                        </div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-secondary flex-1" id="btn-clear-cart">Reset</button>
                            <button class="btn btn-primary flex-2" id="btn-confirm-purchase" disabled>Proses Pembelian</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- TAB RIWAYAT PEMBELIAN -->
        <div id="tab-history" class="tab-pane" style="display: none;">
            <div class="card">
                <div class="card-header border-bottom pb-4 d-flex justify-content-between align-items-center">
                    <h3 class="card-title m-0">Riwayat Pembelian Supplier</h3>
                    <div class="input-icon" style="width: 250px;">
                        <i data-lucide="search"></i>
                        <input type="text" class="form-control" id="search-history" placeholder="Cari nama supplier...">
                    </div>
                </div>
                <div class="table-responsive mt-3">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Waktu Transaksi</th>
                                <th>Nama Supplier</th>
                                <th>Total Pembelian</th>
                                <th>Pembayaran</th>
                                <th>Item Dibeli</th>
                            </tr>
                        </thead>
                        <tbody id="history-tbody">
                            <!-- Injected via js -->
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- TAB HUTANG SUPPLIER -->
        <div id="tab-debt" class="tab-pane" style="display: none;">
            <div class="card">
                <div class="card-header border-bottom pb-4 d-flex justify-content-between align-items-center">
                    <h3 class="card-title m-0">Hutang Belum Lunas</h3>
                    <div>Total: <strong class="text-danger" id="debt-total">Rp 0</strong></div>
                </div>
                <div class="table-responsive mt-3">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Tanggal Pembelian</th>
                                <th>Nama Supplier</th>
                                <th>Total Pembelian</th>
                                <th>Sudah Dibayar</th>
                                <th>Sisa Hutang</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="debt-tbody">
                            <!-- Injected via js -->
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- Pay Debt Modal -->
        <div class="modal-overlay" id="pay-debt-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Bayar Hutang Supplier</h3>
                    <button class="btn-close" id="btn-close-pay-debt"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Pembayaran ke <strong id="pay-debt-name"></strong>.</p>
                    <div class="form-group">
                        <label class="form-label">Sisa Hutang</label>
                        <div class="text-xl text-bold text-danger" id="pay-debt-remaining">Rp 0</div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Nominal Dibayar (Rp)</label>
                        <input type="text" inputmode="numeric" class="form-control form-control-lg" id="pay-debt-amount" placeholder="0">
                        <div class="mt-2">
                            <button class="btn btn-secondary btn-sm" id="btn-pay-debt-full">Lunas Penuh</button>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-confirm-pay-debt">Simpan Pembayaran</button>
                </div>
            </div>
        </div>

        <!-- Purchase Confirmation Modal -->
        <div class="modal-overlay" id="purchase-confirm-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Konfirmasi Pembelian</h3>
                    <button class="btn-close" id="btn-close-purchase-confirm"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="mb-3">Silakan periksa kembali detail barang yang akan dibeli dari <strong><span id="confirm-supplier-name"></span></strong>:</p>
                    <div style="max-height: 250px; overflow-y: auto; border: 1px solid var(--border-color); border-radius: var(--radius-md);" class="mb-3">
                        <table class="table" style="margin: 0;">
                            <thead style="position: sticky; top: 0; background: white; z-index: 1;">
                                <tr>
                                    <th>Nama Barang</th>
                                    <th class="text-right">Qty</th>
                                    <th class="text-right">HPP Baru</th>
                                    <th class="text-right">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody id="confirm-items-list">
                                <!-- Items injected here -->
                            </tbody>
                        </table>
                    </div>
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="font-medium">Pembayaran:</span>
                        <span id="confirm-method"></span>
                    </div>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="font-medium">Total Pembelian:</span>
                        <span class="text-xl font-bold text-danger" id="confirm-total-amount">Rp 0</span>
                    </div>
                </div>
                <div class="modal-footer d-flex gap-2">
                    <button class="btn btn-secondary flex-1" id="btn-cancel-purchase-confirm">Batal</button>
                    <button class="btn btn-primary flex-1" id="btn-final-confirm-purchase">Konfirmasi & Proses</button>
                </div>
            </div>
        </div>

        <!-- Add Supplier Modal -->
        <div class="modal-overlay" id="supplier-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Tambah Supplier Baru</h3>
                    <button class="btn-close" id="btn-close-supplier"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label">Nama Supplier</label>
                        <input type="text" class="form-control" id="supplier-name" placeholder="Cth: PT. ABC Plastik">
                    </div>
                    <div class="form-group">
                        <label class="form-label">No. Telepon (Opsional)</label>
                        <input type="text" class="form-control" id="supplier-phone" placeholder="08...">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Alamat (Opsional)</label>
                        <textarea class="form-control" id="supplier-address" rows="3" placeholder="Alamat lengkap..."></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-supplier">Simpan Supplier</button>
                </div>
            </div>
        </div>
    `;

    function renderSuppliers() {
        const datalist = container.querySelector('#supplier-options');
        const suppliers = store.getSuppliers();
        datalist.innerHTML = suppliers.map(s => `<option value="${esc(s.name)}">`).join('');
    }
    renderSuppliers();
    
    // Listen for store changes to re-render suppliers if someone else added one
    const unsubscribe = store.subscribe(() => {
        if (!container.isConnected) return unsubscribe(); // halaman sudah ditinggalkan
        renderSuppliers();
        const searchInput = container.querySelector('#search-history');
        if (searchInput) {
            renderHistory(searchInput.value);
        }
        renderDebts();
    });

    // Metode pembayaran: CASH atau HUTANG
    let paymentMethod = 'CASH';
    const methodBtns = container.querySelectorAll('#payment-method .segment-btn');
    function setPaymentMethod(method) {
        paymentMethod = method;
        methodBtns.forEach(b => b.classList.toggle('active', b.dataset.method === method));
    }
    methodBtns.forEach(b => b.addEventListener('click', () => setPaymentMethod(b.dataset.method)));

    // Supplier Modal Logic
    const supplierModal = container.querySelector('#supplier-modal');
    container.querySelector('#btn-add-supplier').addEventListener('click', () => {
        container.querySelector('#supplier-name').value = '';
        container.querySelector('#supplier-phone').value = '';
        container.querySelector('#supplier-address').value = '';
        supplierModal.classList.add('active');
        setTimeout(() => container.querySelector('#supplier-name').focus(), 100);
    });

    container.querySelector('#btn-close-supplier').addEventListener('click', () => {
        supplierModal.classList.remove('active');
    });

    container.querySelector('#btn-save-supplier').addEventListener('click', async () => {
        const name = container.querySelector('#supplier-name').value.trim();
        const phone = container.querySelector('#supplier-phone').value.trim();
        const address = container.querySelector('#supplier-address').value.trim();
        
        if (!name) {
            window.showToast('Nama supplier wajib diisi!', 'warning');
            return;
        }

        const btn = container.querySelector('#btn-save-supplier');
        btn.disabled = true;
        btn.textContent = 'Menyimpan...';

        const saved = await store.addSupplier({ name, phone, address });
        btn.disabled = false;
        btn.textContent = 'Simpan Supplier';

        if (saved && !saved.error) {
            window.showToast('Supplier berhasil ditambahkan!', 'success');
            supplierModal.classList.remove('active');
            container.querySelector('#input-supplier-name').value = saved.name;
        } else {
            window.showToast('Gagal menambahkan supplier.', 'error');
        }
    });

    // Render Products
    const grid = container.querySelector('#product-grid');
    function renderProducts(items) {
        grid.innerHTML = items.map(item => `
            <div class="product-card" data-id="${item.id}" style="cursor:pointer; background:white; padding:12px; border:1px solid #e2e8f0; border-radius:8px; display:flex; flex-direction:column; align-items:center; text-align:center; transition:all 0.2s;">
                <div class="d-flex justify-content-between w-100 mb-2">
                    <span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'} px-2 py-1" style="font-size: 0.65rem;">${esc(item.unit || '-')}</span>
                    <div class="stock" style="font-size:0.75rem; color:#64748b;">Stok: ${item.stock}</div>
                </div>
                <div class="name" title="${esc(item.name)}" style="font-weight:600; font-size:0.9rem; margin-bottom:8px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${esc(item.name)}</div>
                <div class="price" style="color:var(--color-primary-600); font-weight:700;">HPP: ${window.formatCurrency(item.cost)}</div>
            </div>
        `).join('');

        grid.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.getAttribute('data-id');
                // Always get the freshest item from store when clicking
                const product = store.getInventory().find(p => p.id === id);
                addToCart(product);
            });
        });
    }

    renderProducts(inventory);

    // Search logic
    const searchInput = container.querySelector('#search-product');
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = store.getInventory().filter(item => 
            item.name.toLowerCase().includes(query) || 
            (item.code && item.code.toLowerCase().includes(query))
        );
        renderProducts(filtered);
    });

    // Cart Logic
    function addToCart(product) {
        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            existing.qty += 1;
        } else {
            cart.push({
                id: product.id,
                name: product.name,
                currentStock: product.stock,
                unit: product.unit,
                cost: product.cost,
                qty: 1
            });
        }
        updateCartUI();
    }

    function calculateTotal() {
        const total = cart.reduce((sum, item) => sum + (item.cost * item.qty), 0);
        container.querySelector('#cart-total').textContent = window.formatCurrency(total);
        return total;
    }

    function updateCartUI() {
        const cartContainer = container.querySelector('#cart-items-container');
        const btnConfirm = container.querySelector('#btn-confirm-purchase');
        
        if (cart.length === 0) {
            cartContainer.innerHTML = '<div class="text-center text-muted p-4 mt-4">Belum ada barang yang dipilih.</div>';
            btnConfirm.disabled = true;
        } else {
            cartContainer.innerHTML = cart.map((item, index) => `
                <div class="purchase-item" style="display: block; padding: 16px; margin-bottom: 12px; background: white; border: 1px solid var(--border-color); border-radius: var(--radius-md); box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                    <div class="d-flex justify-content-between align-items-start mb-3" style="display: flex; justify-content: space-between;">
                        <div>
                            <div class="font-medium text-slate-800" style="font-size: 0.95rem; margin-bottom: 4px;">${esc(item.name)}</div>
                            <div class="d-flex align-items-center gap-2 text-xs text-muted">
                                <span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'} px-2 py-0" style="font-size: 0.65rem;">${esc(item.unit || '-')}</span>
                                <span>•</span>
                                <span>Stok: ${item.currentStock}</span>
                            </div>
                        </div>
                        <button class="btn-remove hover:bg-danger-100" data-index="${index}" style="background: #fee2e2; border: none; color: var(--color-danger); cursor: pointer; padding: 6px; border-radius: 6px; transition: all 0.2s;" title="Hapus"><i data-lucide="trash" style="width: 14px; height: 14px;"></i></button>
                    </div>
                    
                    <div class="d-flex gap-3 align-items-center mb-3" style="display: flex; gap: 12px; align-items: center;">
                        <div style="flex: 1;">
                            <label class="text-xs text-slate-500 mb-1 d-block font-medium">Harga Modal (Rp)</label>
                            <input type="text" class="form-control form-control-sm input-cost" data-index="${index}" value="${item.cost.toLocaleString('id-ID')}" style="font-weight: 500; font-size: 0.9rem;">
                        </div>
                        <div style="width: 110px;">
                            <label class="text-xs text-slate-500 mb-1 d-block font-medium text-center">Qty</label>
                            <div class="d-flex align-items-center justify-content-between" style="border: 1px solid var(--border-color); border-radius: 6px; overflow: hidden; background: white;">
                                <button class="qty-btn btn-minus hover:bg-slate-200" data-index="${index}" style="border: none; background: #f1f5f9; padding: 6px 10px; cursor: pointer; transition: background 0.2s;"><i data-lucide="minus" style="width: 12px; height: 12px;"></i></button>
                                <input type="text" class="qty-input" value="${item.qty}" style="width: 100%; border: none; text-align: center; padding: 4px 0; font-size: 13px; font-weight: 600;" readonly>
                                <button class="qty-btn btn-plus hover:bg-slate-200" data-index="${index}" style="border: none; background: #f1f5f9; padding: 6px 10px; cursor: pointer; transition: background 0.2s;"><i data-lucide="plus" style="width: 12px; height: 12px;"></i></button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="d-flex justify-content-between align-items-center pt-2" style="display: flex; justify-content: space-between; border-top: 1px dashed #cbd5e1;">
                        <span class="text-xs text-slate-500 font-medium">Subtotal</span>
                        <span class="text-sm font-bold text-primary-600 subtotal-text">${window.formatCurrency(item.cost * item.qty)}</span>
                    </div>
                </div>
            `).join('');
            
            btnConfirm.disabled = false;
        }

        // Attach events
        cartContainer.querySelectorAll('.btn-minus').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = btn.getAttribute('data-index');
                if (cart[idx].qty > 1) {
                    cart[idx].qty -= 1;
                } else {
                    cart.splice(idx, 1);
                }
                updateCartUI();
            });
        });

        cartContainer.querySelectorAll('.btn-plus').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = btn.getAttribute('data-index');
                cart[idx].qty += 1;
                updateCartUI();
            });
        });

        cartContainer.querySelectorAll('.btn-remove').forEach(btn => {
            btn.addEventListener('click', () => {
                cart.splice(btn.getAttribute('data-index'), 1);
                updateCartUI();
            });
        });

        cartContainer.querySelectorAll('.input-cost').forEach(input => {
            input.addEventListener('input', (e) => {
                let val = e.target.value.replace(/[^0-9]/g, '');
                if (val) {
                    e.target.value = parseInt(val, 10).toLocaleString('id-ID');
                } else {
                    e.target.value = '';
                }
                const idx = input.getAttribute('data-index');
                cart[idx].cost = parseInt(val) || 0;
                calculateTotal();
                // update Subtotal text without full re-render
                const parent = input.closest('.purchase-item');
                parent.querySelector('.subtotal-text').textContent = window.formatCurrency(cart[idx].cost * cart[idx].qty);
            });
            input.addEventListener('blur', () => {
                updateCartUI(); // Full re-render on blur to ensure consistency
            });
        });

        if (window.lucide) window.lucide.createIcons({ root: cartContainer });
        calculateTotal();
    }

    container.querySelector('#btn-clear-cart').addEventListener('click', () => {
        cart = [];
        container.querySelector('#input-supplier-name').value = '';
        setPaymentMethod('CASH');
        updateCartUI();
    });

    // Purchase Confirmation Logic
    const confirmModal = container.querySelector('#purchase-confirm-modal');
    
    container.querySelector('#btn-confirm-purchase').addEventListener('click', () => {
        const supplierName = container.querySelector('#input-supplier-name').value.trim();
        if (!supplierName) {
            window.showToast('Masukkan nama supplier!', 'warning');
            return;
        }

        const noCost = cart.find(item => item.cost <= 0);
        if (noCost) {
            window.showToast(`Isi harga modal ${noCost.name} dulu!`, 'warning');
            return;
        }

        const totalAmount = calculateTotal();
        
        // Populate modal data
        container.querySelector('#confirm-supplier-name').textContent = supplierName;
        container.querySelector('#confirm-total-amount').textContent = window.formatCurrency(totalAmount);
        container.querySelector('#confirm-method').innerHTML = paymentMethod === 'HUTANG'
            ? '<span class="status-badge warning">Hutang (belum dibayar)</span>'
            : '<span class="status-badge success">Cash</span>';
        
        const tbody = container.querySelector('#confirm-items-list');
        tbody.innerHTML = cart.map((item, index) => {
            const cost = parseFloat(container.querySelector(`.input-cost[data-index="${index}"]`).value.replace(/\./g, ''));
            const unitBadge = `<span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'}" style="font-size: 0.65rem; margin-left: 6px; padding: 2px 6px;">${esc(item.unit || '-')}</span>`;
            return `
                <tr>
                    <td>
                        <div class="d-flex align-items-center">
                            <span>${esc(item.name)}</span>
                            ${unitBadge}
                        </div>
                    </td>
                    <td class="text-right">${item.qty}</td>
                    <td class="text-right">${window.formatCurrency(cost)}</td>
                    <td class="text-right">${window.formatCurrency(cost * item.qty)}</td>
                </tr>
            `;
        }).join('');

        confirmModal.classList.add('active');
    });

    // Close Confirmation Modal
    container.querySelector('#btn-close-purchase-confirm').addEventListener('click', () => confirmModal.classList.remove('active'));
    container.querySelector('#btn-cancel-purchase-confirm').addEventListener('click', () => confirmModal.classList.remove('active'));

    // Final Process Purchase
    container.querySelector('#btn-final-confirm-purchase').addEventListener('click', async () => {
        const supplierName = container.querySelector('#input-supplier-name').value.trim();
        const btn = container.querySelector('#btn-final-confirm-purchase');
        btn.disabled = true;
        btn.textContent = 'Memproses...';

        const totalAmount = calculateTotal();
        const payload = {
            supplierName,
            totalAmount,
            method: paymentMethod,
            items: cart.map(item => ({
                id: item.id,
                name: item.name,
                qty: item.qty,
                cost: parseFloat(container.querySelector(`.input-cost[data-index="${cart.indexOf(item)}"]`).value.replace(/\./g, ''))
            }))
        };

        try {
            const result = await store.addPurchase(payload);
            if (result && !result.error) {
                confirmModal.classList.remove('active');
                
                // Show success animation
                const overlay = document.createElement('div');
                overlay.className = 'success-animation-overlay';
                overlay.innerHTML = `
                    <div class="success-animation-content">
                        <i data-lucide="check-circle" class="success-icon"></i>
                        <h2>Pembelian Berhasil!</h2>
                    </div>
                `;
                document.body.appendChild(overlay);
                if(window.lucide) window.lucide.createIcons({root: overlay});
                
                setTimeout(() => overlay.classList.add('active'), 10);
                
                setTimeout(() => {
                    overlay.classList.remove('active');
                    setTimeout(() => {
                        overlay.remove();
                    }, 300);
                }, 1500);

                cart = [];
                container.querySelector('#input-supplier-name').value = '';
                setPaymentMethod('CASH');
                updateCartUI();
                renderProducts(store.getInventory()); // Refresh left side with updated inventory
            } else {
                window.showToast('Gagal memproses pembelian: ' + (result.error || 'Unknown error'), 'error');
            }
        } catch (error) {
            window.showToast('Terjadi kesalahan jaringan', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Konfirmasi & Proses';
        }
    });

    // TAB LOGIC
    const segmentBtns = container.querySelectorAll('.segment-btn[data-target]');
    const tabPanes = container.querySelectorAll('.tab-pane');
    
    segmentBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetId = e.target.getAttribute('data-target');
            
            segmentBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            tabPanes.forEach(pane => {
                if(pane.id === targetId) {
                    pane.style.display = 'block';
                    pane.classList.add('active');
                } else {
                    pane.style.display = 'none';
                    pane.classList.remove('active');
                }
            });

            if (targetId === 'tab-history') {
                renderHistory();
            }
            if (targetId === 'tab-debt') renderDebts();
        });
    });

    // HUTANG LOGIC
    function renderDebts() {
        const unpaid = store.getPurchases()
            .map(purchase => ({ purchase, remaining: store.getPurchaseDebt(purchase) }))
            .filter(d => d.remaining > 0)
            .sort((a, b) => new Date(a.purchase.date) - new Date(b.purchase.date)); // terlama di atas

        container.querySelector('#debt-total').textContent =
            window.formatCurrency(unpaid.reduce((sum, d) => sum + d.remaining, 0));

        const tbody = container.querySelector('#debt-tbody');
        if (unpaid.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted p-4">Tidak ada hutang ke supplier.</td></tr>';
            return;
        }

        tbody.innerHTML = unpaid.map(({ purchase, remaining }) => `
            <tr>
                <td class="text-muted text-sm">${new Date(purchase.date).toLocaleString('id-ID')}</td>
                <td class="font-medium">${esc(purchase.supplierName)}</td>
                <td>${window.formatCurrency(purchase.totalAmount)}</td>
                <td>${window.formatCurrency(purchase.payments.reduce((sum, p) => sum + p.amount, 0))}${purchase.returns.map(returnLine).join('')}</td>
                <td class="text-danger font-bold">${window.formatCurrency(remaining)}</td>
                <td><button class="btn btn-primary btn-sm btn-pay-debt" data-id="${purchase.id}">Bayar</button></td>
            </tr>
        `).join('');

        tbody.querySelectorAll('.btn-pay-debt').forEach(btn => {
            btn.addEventListener('click', () => openPayModal(unpaid.find(d => d.purchase.id === btn.dataset.id)));
        });
    }

    const payModal = container.querySelector('#pay-debt-modal');
    const payAmountInput = container.querySelector('#pay-debt-amount');
    let payTarget = null; // { purchase, remaining }

    function openPayModal(debt) {
        payTarget = debt;
        container.querySelector('#pay-debt-name').textContent = debt.purchase.supplierName;
        container.querySelector('#pay-debt-remaining').textContent = window.formatCurrency(debt.remaining);
        payAmountInput.value = '';
        payModal.classList.add('active');
    }

    payAmountInput.addEventListener('input', () => {
        const val = payAmountInput.value.replace(/[^0-9]/g, '');
        payAmountInput.value = val ? parseInt(val, 10).toLocaleString('id-ID') : '';
    });

    container.querySelector('#btn-pay-debt-full').addEventListener('click', () => {
        payAmountInput.value = payTarget.remaining.toLocaleString('id-ID');
    });

    container.querySelector('#btn-close-pay-debt').addEventListener('click', () => payModal.classList.remove('active'));

    container.querySelector('#btn-confirm-pay-debt').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const amount = parseInt(payAmountInput.value.replace(/[^0-9]/g, ''), 10) || 0;
        if (amount <= 0) return window.showToast('Masukkan nominal pembayaran!', 'warning');
        if (amount > payTarget.remaining) return window.showToast('Nominal melebihi sisa hutang!', 'warning');

        await store.payPurchase(payTarget.purchase.id, amount);
        payModal.classList.remove('active');
        window.showToast('Pembayaran hutang berhasil disimpan!', 'success');
    }));

    // Keterangan retur di bawah pembayaran
    const returnLine = r =>
        `<div class="text-xs text-muted">${new Date(r.date).toLocaleDateString('id-ID')}: retur ${window.formatCurrency(r.total)}</div>`;

    // Status pembayaran + riwayat cicilan untuk tabel riwayat
    function paymentStatus(purchase) {
        const returnLines = purchase.returns.map(returnLine).join('');
        if (purchase.method !== 'HUTANG') return '<span class="status-badge success">Cash</span>' + returnLines;
        const remaining = store.getPurchaseDebt(purchase);
        const badge = remaining > 0
            ? `<span class="status-badge warning">Hutang, sisa ${window.formatCurrency(remaining)}</span>`
            : '<span class="status-badge success">Hutang, lunas</span>';
        return badge + purchase.payments.map(p =>
            `<div class="text-xs text-muted">${new Date(p.date).toLocaleDateString('id-ID')}: ${window.formatCurrency(p.amount)}</div>`
        ).join('') + returnLines;
    }

    // HISTORY LOGIC
    function renderHistory(searchQuery = '') {
        const tbody = container.querySelector('#history-tbody');
        if (!tbody) return;
        
        let purchases = [];
        try {
            purchases = [...store.getPurchases()].sort((a,b) => new Date(b.date) - new Date(a.date));
        } catch (e) {
            console.error("Error getting purchases", e);
        }
        
        const filtered = purchases.filter(p => (p.supplierName || '').toLowerCase().includes(searchQuery.toLowerCase()));

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted p-4">Belum ada riwayat pembelian / data tidak ditemukan.</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(pur => `
            <tr>
                <td class="text-muted text-sm">${new Date(pur.date).toLocaleString('id-ID')}</td>
                <td class="font-medium">${esc(pur.supplierName || '-')}</td>
                <td class="text-danger font-bold">${window.formatCurrency(pur.totalAmount || 0)}</td>
                <td>${paymentStatus(pur)}</td>
                <td class="text-xs text-muted">
                    ${(pur.items || []).map(i => `<span style="display:inline-block; margin-right:8px; margin-bottom:4px; padding:2px 6px; background:#f1f5f9; border-radius:4px;">${esc(i.name)} (${i.qty})</span>`).join('')}
                </td>
            </tr>
        `).join('');
    }

    container.querySelector('#search-history').addEventListener('input', (e) => {
        renderHistory(e.target.value);
    });

    return container;
};
