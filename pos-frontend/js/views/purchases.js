window.renderPurchases = function renderPurchases() {
    const store = window.store;
    const inventory = store.getInventory();
    
    let cart = []; // Array of { id, name, cost, qty, currentStock }
    
    const container = document.createElement('div');
    
    container.innerHTML = `
        <div class="segment-control page-tabs">
                <button class="segment-btn active" data-target="tab-purchase">Transaksi Pembelian</button>
                <button class="segment-btn" data-target="tab-history">Riwayat Pembelian</button>
                <button class="segment-btn" data-target="tab-debt">Hutang Supplier</button>
        </div>

        <!-- TAB TRANSAKSI PEMBELIAN -->
        <div id="tab-purchase" class="tab-pane active">
            <div class="pos-layout has-tabs">
                <div class="pos-catalog">
                    <div class="input-icon">
                        <i data-lucide="search"></i>
                        <input type="text" class="form-control" id="search-product" placeholder="Cari nama barang atau kode..." aria-label="Cari barang" autocomplete="off">
                    </div>
                    <div class="catalog-grid" id="product-grid">
                        <!-- Products injected here -->
                    </div>
                    <button type="button" class="cart-bar" id="btn-open-cart">
                <span><i data-lucide="shopping-cart"></i> <span id="cart-bar-count">Keranjang kosong</span></span>
                <span id="cart-bar-total">Rp 0</span>
            </button>
                </div>


                <div class="pos-cart">
                    <div class="cart-header">
                        <button type="button" class="btn-cart-back" id="btn-close-cart" aria-label="Kembali ke daftar barang"><i data-lucide="arrow-left"></i></button>
                <h3 class="card-title">Keranjang Pembelian</h3>
                        <button class="btn btn-secondary btn-sm" id="btn-clear-cart"><i data-lucide="trash-2"></i> Kosongkan</button>
                    </div>

                    <div class="cart-items" id="cart-items-container"></div>

                    <div class="cart-summary">
                        <div class="form-group">
                            <label class="form-label" for="input-supplier-name">Supplier</label>
                            <div class="d-flex gap-2">
                                <input type="text" class="form-control" id="input-supplier-name" list="supplier-options" autocomplete="off" placeholder="Ketik atau pilih supplier...">
                                <datalist id="supplier-options">
                                    <!-- Options injected here -->
                                </datalist>
                                <button class="btn btn-secondary" id="btn-add-supplier" title="Tambah Profil Supplier Lengkap">
                                    <i data-lucide="plus"></i>
                                </button>
                            </div>
                        </div>

                        <div class="form-group">
                            <div class="form-label">Pembayaran</div>
                            <div class="segment-control w-100" id="payment-method">
                                <button type="button" class="segment-btn active" data-method="CASH">Cash</button>
                                <button type="button" class="segment-btn" data-method="HUTANG">Hutang</button>
                            </div>
                        </div>

                        <div class="summary-total">
                            <span>Total Pembelian</span>
                            <span class="amount" id="cart-total">Rp 0</span>
                        </div>
                        <button class="btn btn-primary btn-pay" id="btn-confirm-purchase" disabled>Proses Pembelian</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- TAB RIWAYAT PEMBELIAN -->
        <div id="tab-history" class="tab-pane" style="display: none;">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title m-0">Riwayat Pembelian Supplier</h3>
                    <div class="input-icon" style="flex: 1 1 240px; max-width: 420px;">
                        <i data-lucide="search"></i>
                        <input type="text" class="form-control" id="search-history" placeholder="Cari nama supplier...">
                    </div>
                </div>
                <div class="table-responsive">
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
                <div class="card-header">
                    <h3 class="card-title m-0">Hutang Belum Lunas</h3>
                    <div>Total: <strong class="text-danger" id="debt-total">Rp 0</strong></div>
                </div>
                <div class="table-responsive">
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
                    <div style="max-height: 250px; overflow-y: auto; border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0 12px;" class="table-responsive mb-3">
                        <table class="table">
                            <thead>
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

    const purchaseLayout = container.querySelector('.pos-layout');
    // HP: keranjang dibuka sebagai layar sendiri
    container.querySelector('#btn-open-cart').addEventListener('click', () => purchaseLayout.classList.add('cart-open'));
    container.querySelector('#btn-close-cart').addEventListener('click', () => purchaseLayout.classList.remove('cart-open'));

    // Render Products
    const grid = container.querySelector('#product-grid');
    function renderProducts(items) {
        grid.innerHTML = items.map(item => `
            <button type="button" class="product-card" data-id="${item.id}">
                <span class="product-top">
                    <span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'}">${esc(item.unit || '-')}</span>
                    <span class="stock">Stok: ${item.stock}</span>
                </span>
                <span class="name" title="${esc(item.name)}">${esc(item.name)}</span>
                <span class="price">${window.formatCurrency(item.cost)}</span>
            </button>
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
                qty: 1,
                expiryDate: ''
            });
        }
        updateCartUI();
    }

    function calculateTotal() {
        const total = cart.reduce((sum, item) => sum + (item.cost * item.qty), 0);
        container.querySelector('#cart-total').textContent = window.formatCurrency(total);
        container.querySelector('#cart-bar-total').textContent = window.formatCurrency(total);
        const count = cart.reduce((sum, item) => sum + item.qty, 0);
        container.querySelector('#cart-bar-count').textContent = count ? `${count} barang, lihat keranjang` : 'Keranjang kosong';
        return total;
    }

    function updateCartUI() {
        const cartContainer = container.querySelector('#cart-items-container');
        const btnConfirm = container.querySelector('#btn-confirm-purchase');
        
        if (cart.length === 0) {
            cartContainer.innerHTML = `<div class="cart-empty"><i data-lucide="shopping-cart"></i>Belum ada barang yang dipilih.<br>Pilih barang dari daftar.</div>`;
            btnConfirm.disabled = true;
            purchaseLayout.classList.remove('cart-open');
        } else {
            cartContainer.innerHTML = cart.map((item, index) => `
                <div class="purchase-item">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                            <div class="cart-item-name">${esc(item.name)}</div>
                            <div class="d-flex align-items-center gap-2 text-xs text-muted mt-1">
                                <span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'}">${esc(item.unit || '-')}</span>
                                Stok: ${item.currentStock}
                            </div>
                        </div>
                        <button class="btn-remove" data-index="${index}" title="Hapus"><i data-lucide="trash"></i></button>
                    </div>
                    <div class="d-flex gap-3 align-items-center">
                        <label class="flex-1 text-xs text-muted">Harga Modal (Rp)
                            <input type="text" inputmode="numeric" class="form-control input-cost" data-index="${index}" value="${item.cost.toLocaleString('id-ID')}">
                        </label>
                        <div>
                            <div class="text-xs text-muted text-center">Jumlah</div>
                            <div class="d-flex align-items-center gap-1">
                                <button class="qty-btn btn-minus" data-index="${index}" aria-label="Kurangi"><i data-lucide="minus" style="width: 16px; height: 16px;"></i></button>
                                <input type="text" class="qty-input" value="${item.qty}" aria-label="Jumlah" readonly>
                                <button class="qty-btn btn-plus" data-index="${index}" aria-label="Tambah"><i data-lucide="plus" style="width: 16px; height: 16px;"></i></button>
                            </div>
                        </div>
                    </div>
                    <label class="d-block text-xs text-muted mt-2">Tanggal Expired (boleh kosong)
                        <input type="date" class="form-control input-expiry" data-index="${index}" value="${item.expiryDate}">
                    </label>
                    <div class="summary-row mt-2">
                        <span>Subtotal</span>
                        <span class="text-semibold text-main currency-text subtotal-text">${window.formatCurrency(item.cost * item.qty)}</span>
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
        });

        cartContainer.querySelectorAll('.input-expiry').forEach(input => {
            input.addEventListener('change', () => { cart[input.dataset.index].expiryDate = input.value; });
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
            const unitBadge = `<span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'}" style="margin-left: 6px;">${esc(item.unit || '-')}</span>`;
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
                expiryDate: item.expiryDate,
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
