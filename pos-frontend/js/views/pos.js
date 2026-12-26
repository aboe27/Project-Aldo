let cart = [];
let selectedMember = null;
let discountPercent = 0;
let pointsUsed = 0;

function playSuccessSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        
        const ctx = new AudioContext();
        
        // Play first note (E5)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
        
        gain1.gain.setValueAtTime(0, ctx.currentTime);
        gain1.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.02);
        gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        
        // Play second note (A5) slightly later
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1);
        
        gain2.gain.setValueAtTime(0, ctx.currentTime + 0.1);
        gain2.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.12);
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        
        osc1.start(ctx.currentTime);
        osc1.stop(ctx.currentTime + 0.2);
        
        osc2.start(ctx.currentTime + 0.1);
        osc2.stop(ctx.currentTime + 0.4);
    } catch (e) {
        console.warn('Audio play failed:', e);
    }
}

window.renderPOS = function renderPOS() {
    const store = window.store;
    // Reset state on render
    cart = [];
    selectedMember = null;
    discountPercent = 0;
    pointsUsed = 0;

    const inventory = store.getInventory();

    const container = document.createElement('div');
    container.className = 'pos-layout';

    container.innerHTML = `
        <div class="pos-catalog">
            <div class="catalog-search">
                <div class="input-icon">
                    <i data-lucide="search"></i>
                    <input type="text" class="form-control" id="search-product" placeholder="Cari nama barang atau scan barcode..." autofocus>
                </div>
            </div>
            
            <div class="catalog-grid" id="product-grid">
                <!-- Products injected here -->
            </div>
        </div>

        <div class="pos-cart">
            <div class="cart-header">
                <h3 class="card-title">Keranjang Kasir</h3>
                <button class="btn btn-secondary btn-sm" id="btn-clear-cart">
                    <i data-lucide="trash-2"></i> Kosongkan
                </button>
            </div>
            
            <div class="cart-items" id="cart-items-container">
                <!-- Cart items injected here -->
                <div class="text-center text-muted p-4 mt-4">
                    Keranjang masih kosong.<br>Pilih barang dari daftar.
                </div>
            </div>

            <div class="cart-summary">
                <div class="summary-row subtotal">
                    <span>Subtotal</span>
                    <span id="cart-subtotal">Rp 0</span>
                </div>

                <!-- Action Group: Pelanggan & Diskon -->
                <div class="cart-action-group mt-2">
                    <div class="cart-action-row mb-3">
                        <div>
                            <span class="text-xs text-muted d-block">Pelanggan / Member</span>
                            <span id="member-name" class="text-semibold text-sm text-main">Umum (Bukan Member)</span>
                        </div>
                        <button class="btn btn-secondary btn-sm" id="btn-set-member" style="font-size: 12px; padding: 4px 8px;">Ganti</button>
                    </div>

                    <div class="cart-action-row">
                        <span class="text-sm text-muted">Diskon (%)</span>
                        <div class="d-flex align-items-center gap-2">
                            <span id="cart-discount-nominal" class="text-danger text-xs text-semibold">-Rp 0</span>
                            <input type="number" id="input-discount" class="form-control text-center" style="width: 50px; padding: 2px; height: 26px; font-size: 12px;" min="0" max="100" step="any" value="0">
                        </div>
                    </div>
                </div>

                <!-- Tukar Poin -->
                <div id="point-redemption-container" class="cart-action-group hidden" style="border-color: var(--color-primary-300); background: var(--color-primary-50);">
                    <div class="cart-action-header mb-1 text-primary-700" style="font-size: 10px;">
                        <span>Tukar Poin (Maks: <span id="member-points-available">0</span>)</span>
                        <span class="text-danger" id="cart-point-discount">-Rp 0</span>
                    </div>
                    <div id="point-input-section" class="d-flex gap-2">
                        <input type="number" id="input-points-used" class="form-control" style="height: 32px; padding: 2px 6px; font-size: 14px;" value="0" min="0">
                        <button class="btn btn-primary btn-sm" id="btn-use-max-points">Max</button>
                        <button class="btn btn-secondary btn-sm" id="btn-use-zero-points">0</button>
                    </div>
                    <div id="point-warning-section" class="hidden text-xs text-danger mt-2 text-semibold text-center">
                        Minimal belanja Rp 100.000 untuk menggunakan poin.
                    </div>
                </div>

                <div class="summary-total">
                    <span class="label">Total Tagihan</span>
                    <span class="amount" id="cart-total">Rp 0</span>
                </div>
            </div>

            <div class="cart-actions">
                <button class="btn btn-primary btn-pay" id="btn-pay" disabled>
                    <i data-lucide="credit-card"></i> Bayar Sekarang
                </button>
            </div>
        </div>
        
        <!-- Payment Modal -->
        <div class="modal-overlay" id="payment-modal">
            <div class="modal" style="display: flex; flex-direction: column; max-height: 100vh;">
                <div class="modal-header">
                    <h3 class="modal-title">Pembayaran</h3>
                    <button class="btn-close" id="btn-close-payment" aria-label="Tutup"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body" style="overflow-y: auto;">
                    <div class="text-center mb-4">
                        <p class="text-muted mb-1">Total Tagihan</p>
                        <h2 class="text-4xl text-bold text-primary-600" id="payment-total-display">Rp 0</h2>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Metode Pembayaran</label>
                        <div class="d-flex gap-2 mb-3">
                            <button class="btn btn-primary flex-1 p-3" id="btn-method-cash">Tunai (Cash)</button>
                            <button class="btn btn-secondary flex-1 p-3" id="btn-method-qris">QRIS</button>
                            <button class="btn btn-secondary flex-1 p-3" id="btn-method-top">Kasbon (TOP)</button>
                        </div>
                    </div>
                    
                    <div id="payment-cash-section">
                        <div class="form-group">
                            <label class="form-label d-flex justify-content-between align-items-center">
                                <span>Uang Diterima</span>
                                <button class="btn btn-secondary btn-sm" id="btn-exact-cash" style="font-size: 11px; padding: 2px 8px; height: auto;">Uang Pas</button>
                            </label>
                            <div class="input-group">
                                <span class="btn btn-secondary" style="pointer-events: none;">Rp</span>
                                <input type="text" inputmode="numeric" class="form-control form-control-lg text-right text-lg text-bold" id="input-cash-amount" placeholder="0">
                            </div>
                        </div>
                        
                        <div class="d-flex justify-content-between p-3 mb-4" style="background: var(--color-slate-100); border-radius: var(--radius-md);">
                            <span class="text-semibold">Kembalian:</span>
                            <span class="text-bold text-lg text-success" id="payment-change">Rp 0</span>
                        </div>
                    </div>
                    
                    <div id="payment-qris-section" class="hidden">
                        <div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: center; text-align: center;">
                            <img src="./img/qris.svg" alt="Kode QRIS Toko Plastik Dunsanak" width="240" height="240" style="border: 1px solid var(--border-color); border-radius: 8px;">
                            <div style="flex: 1 1 160px;">
                                <p class="text-sm text-semibold mb-1">TOKO PLASTIK DUNSANAK</p>
                                <p class="text-xs text-muted mb-3">NMID: ID1025416862866</p>
                                <p class="text-sm text-muted mb-3">Scan kode ini, lalu ketik nominal sesuai total tagihan.</p>
                                <p class="text-sm" style="color: #b45309;">Pastikan uang sudah masuk sebelum menekan Konfirmasi.</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary btn-lg w-100" id="btn-confirm-payment" disabled>Konfirmasi</button>
                </div>
            </div>
        </div>

        <!-- Member Selection Modal -->
        <div class="modal-overlay" id="member-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Pilih Pelanggan / Member</h3>
                    <button class="btn-close" id="btn-close-member" aria-label="Tutup"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="input-icon mb-4">
                        <i data-lucide="search"></i>
                        <input type="text" class="form-control" id="search-member-input" placeholder="Cari nama atau nomor HP...">
                    </div>
                    
                    <div style="max-height: 300px; overflow-y: auto;" id="member-list-container">
                        <!-- member list injected here -->
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary w-100" id="btn-reset-member">Reset (Bukan Member)</button>
                </div>
            </div>
        </div>
        
        <!-- Receipt Modal -->
        <div class="modal-overlay" id="receipt-modal">
            <div class="modal" style="max-width: 400px;">
                <div class="modal-header">
                    <h3 class="modal-title">Struk Pembayaran</h3>
                    <button class="btn-close" id="btn-close-receipt" aria-label="Tutup"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body bg-slate-50">
                    <div id="receipt-content" style="background: white; padding: 16px; border: 1px solid var(--border-color); border-radius: var(--radius-md); font-family: monospace; color: #000;">
                        <!-- Receipt injected here -->
                    </div>
                </div>
                <div class="modal-footer d-flex gap-2">
                    <button class="btn btn-secondary flex-1" id="btn-cancel-receipt">Tutup</button>
                    <button class="btn btn-primary flex-1" id="btn-print-receipt"><i data-lucide="printer"></i> Cetak Struk</button>
                </div>
            </div>
        </div>
    `;

    // Render Products
    const grid = container.querySelector('#product-grid');
    function renderProducts(items) {
        grid.innerHTML = items.map(item => `
            <div class="product-card ${item.stock <= 0 ? 'out-of-stock' : ''}" data-id="${item.id}">
                <div class="d-flex justify-content-between w-100 mb-2">
                    <span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'} px-2 py-1" style="font-size: 0.65rem;">${esc(item.unit || '-')}</span>
                    <div class="stock" style="font-size:0.75rem; ${item.stock <= 0 ? 'color: var(--color-danger-600); font-weight: bold;' : 'color:#64748b;'}">Stok: ${item.stock}</div>
                </div>
                <div class="name" title="${esc(item.name)}">${esc(item.name)}</div>
                <div class="price">${window.formatCurrency(item.price)}</div>
            </div>
        `).join('');

        grid.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.getAttribute('data-id');
                const product = inventory.find(p => p.id === id);
                addToCart(product);
            });
        });
    }

    renderProducts(inventory);

    // Search logic
    const searchInput = container.querySelector('#search-product');
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = inventory.filter(item => 
            item.name.toLowerCase().includes(query) || 
            (item.code && item.code.toLowerCase().includes(query))
        );
        renderProducts(filtered);
    });

    // Cart Logic
    function addToCart(product) {
        if(product.stock <= 0) {
            window.showToast('Stok habis!', 'warning');
            return;
        }
        
        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            if (existing.qty >= product.stock) {
                window.showToast('Melebihi stok tersedia', 'warning');
                return;
            }
            existing.qty += 1;
        } else {
            cart.push({ ...product, qty: 1, customPrice: null, customTotal: null });
        }
        updateCartUI();
    }

    // Tolak harga di bawah batas minimal jual, lalu isikan batasnya supaya tinggal ditekan OK
    function rejectBelow(input, value, lowest) {
        if (value >= lowest) return false;
        window.showToast(`Paling rendah ${window.formatCurrency(lowest)}`, 'warning');
        input.value = lowest.toLocaleString('id-ID');
        input.focus();
        input.select();
        return true;
    }

    const getLineTotal = (item) => {
        if (item.customTotal !== null) return item.customTotal;
        return (item.customPrice !== null ? item.customPrice : item.price) * item.qty;
    };

    // Diskon berlaku rata ke semua barang, jadi dibatasi barang yang paling dekat ke batas minimalnya
    function limitDiscount() {
        let max = 100;
        let limiter = null;
        cart.forEach(item => {
            const line = getLineTotal(item);
            if (line <= 0) return;
            const room = Math.max(0, Math.floor((line - window.minSellPrice(item) * item.qty) / line * 1000) / 10);
            if (room < max) { max = room; limiter = item; }
        });
        if (discountPercent <= max) return;
        discountPercent = max;
        container.querySelector('#input-discount').value = max;
        window.showToast(`Diskon paling besar ${max.toLocaleString('id-ID')}%, dibatasi ${limiter.name}`, 'warning');
    }

    function updateCartUI() {
        const cartContainer = container.querySelector('#cart-items-container');
        
        if (cart.length === 0) {
            cartContainer.innerHTML = '<div class="text-center text-muted p-4 mt-4">Keranjang masih kosong.</div>';
            container.querySelector('#btn-pay').disabled = true;
        } else {
            const activePrice = (item) => item.customPrice !== null ? item.customPrice : item.price;

            cartContainer.innerHTML = cart.map((item, index) => {
                const usedPrice = activePrice(item);
                const hasCustom = item.customPrice !== null && item.customPrice !== item.price;
                const lineTotal = usedPrice * item.qty;
                const hasCustomTotal = item.customTotal !== null && item.customTotal !== lineTotal;
                const displayTotal = item.customTotal !== null ? item.customTotal : lineTotal;
                return `
                <div class="cart-item">
                    <div class="cart-item-details">
                        <div class="d-flex align-items-center gap-2 mb-1">
                            <div class="cart-item-name m-0">${esc(item.name)}</div>
                            <span class="status-badge ${item.unit === 'Dus' ? 'warning' : 'info'} px-2 py-1" style="font-size: 0.65rem;">${esc(item.unit || '-')}</span>
                        </div>
                        <div class="cart-item-price d-flex align-items-center gap-2">
                            <span class="price-display" data-index="${index}">
                                ${hasCustom ? `<span style="text-decoration:line-through;color:var(--color-slate-400);font-size:0.7rem;">${window.formatCurrency(item.price)}</span> ` : ''}
                                <span style="${hasCustom ? 'color:var(--color-primary-600);font-weight:600;' : ''}">${window.formatCurrency(usedPrice)}</span>
                                / ${esc(item.unit || 'unit')}
                            </span>
                            <button class="btn-edit-price" data-index="${index}" title="Edit harga satuan" style="background:none;border:none;cursor:pointer;padding:2px;color:var(--color-primary-500);display:flex;align-items:center;">
                                <i data-lucide="pencil" style="width:13px;height:13px"></i>
                            </button>
                        </div>
                        <div class="price-edit-row hidden" data-edit-index="${index}" style="margin-top:4px;">
                            <div class="d-flex align-items-center gap-2">
                                <input type="text" inputmode="numeric" class="form-control input-edit-price" data-index="${index}" value="${usedPrice.toLocaleString('id-ID')}" style="width:100px;height:26px;padding:2px 6px;font-size:12px;">
                                <button class="btn btn-primary btn-sm btn-confirm-price" data-index="${index}" style="font-size:11px;padding:2px 8px;height:26px;">OK</button>
                                <button class="btn btn-secondary btn-sm btn-reset-price" data-index="${index}" style="font-size:11px;padding:2px 8px;height:26px;">Reset</button>
                            </div>
                            <small class="text-muted" style="font-size:11px;">Paling rendah ${window.formatCurrency(window.minSellPrice(item))}</small>
                        </div>
                        <div class="cart-item-qty">
                            <button class="qty-btn btn-minus" data-index="${index}"><i data-lucide="minus" style="width:14px;height:14px"></i></button>
                            <input type="text" class="qty-input" value="${item.qty}" readonly>
                            <button class="qty-btn btn-plus" data-index="${index}"><i data-lucide="plus" style="width:14px;height:14px"></i></button>
                        </div>
                    </div>
                    <div class="cart-item-total">
                        <div class="d-flex align-items-center gap-1">
                            <div>
                                ${hasCustomTotal ? `<span style="text-decoration:line-through;color:var(--color-slate-400);font-size:0.7rem;display:block;">${window.formatCurrency(lineTotal)}</span>` : ''}
                                <span style="${hasCustomTotal ? 'color:var(--color-primary-600);font-weight:600;' : ''}">${window.formatCurrency(displayTotal)}</span>
                            </div>
                            <button class="btn-edit-total" data-index="${index}" title="Edit total item" style="background:none;border:none;cursor:pointer;padding:2px;color:var(--color-primary-500);display:flex;align-items:center;">
                                <i data-lucide="pencil" style="width:12px;height:12px"></i>
                            </button>
                        </div>
                        <div class="total-edit-row hidden" data-total-edit-index="${index}" style="margin-top:4px;">
                            <div class="d-flex align-items-center gap-1">
                                <input type="text" inputmode="numeric" class="form-control input-edit-total" data-index="${index}" value="${displayTotal.toLocaleString('id-ID')}" style="width:90px;height:24px;padding:2px 4px;font-size:11px;">
                                <button class="btn btn-primary btn-sm btn-confirm-total" data-index="${index}" style="font-size:10px;padding:1px 6px;height:24px;">OK</button>
                                <button class="btn btn-secondary btn-sm btn-reset-total" data-index="${index}" style="font-size:10px;padding:1px 6px;height:24px;">X</button>
                            </div>
                            <small class="text-muted" style="font-size:11px;">Paling rendah ${window.formatCurrency(window.minSellPrice(item) * item.qty)}</small>
                        </div>
                        <button class="btn-remove" data-index="${index}"><i data-lucide="trash"></i></button>
                    </div>
                </div>
            `;
            }).join('');
            
            container.querySelector('#btn-pay').disabled = false;
        }

        // Attach events
        cartContainer.querySelectorAll('.btn-minus').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = btn.getAttribute('data-index');
                if (cart[idx].qty > 1) {
                    cart[idx].qty -= 1;
                    cart[idx].customTotal = null; // reset custom total when qty changes
                } else {
                    cart.splice(idx, 1);
                }
                updateCartUI();
            });
        });

        cartContainer.querySelectorAll('.btn-plus').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = btn.getAttribute('data-index');
                const product = inventory.find(p => p.id === cart[idx].id);
                if (cart[idx].qty < product.stock) {
                    cart[idx].qty += 1;
                    cart[idx].customTotal = null; // reset custom total when qty changes
                    updateCartUI();
                } else {
                    window.showToast('Melebihi stok tersedia', 'warning');
                }
            });
        });

        cartContainer.querySelectorAll('.btn-remove').forEach(btn => {
            btn.addEventListener('click', () => {
                cart.splice(btn.getAttribute('data-index'), 1);
                updateCartUI();
            });
        });

        // Price edit toggle
        cartContainer.querySelectorAll('.btn-edit-price').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = btn.getAttribute('data-index');
                const editRow = cartContainer.querySelector(`.price-edit-row[data-edit-index="${idx}"]`);
                editRow.classList.toggle('hidden');
                if (!editRow.classList.contains('hidden')) {
                    const input = editRow.querySelector('.input-edit-price');
                    input.focus();
                    input.select();
                }
            });
        });

        // Price confirm
        cartContainer.querySelectorAll('.btn-confirm-price').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-index'));
                const input = cartContainer.querySelector(`.input-edit-price[data-index="${idx}"]`);
                const newPrice = parseInt(input.value.replace(/[^0-9]/g, '')) || 0;
                if (newPrice <= 0) {
                    window.showToast('Harga harus lebih dari 0', 'warning');
                    return;
                }
                if (rejectBelow(input, newPrice, window.minSellPrice(cart[idx]))) return;
                cart[idx].customPrice = newPrice;
                window.showToast(`Harga ${cart[idx].name} diubah menjadi ${window.formatCurrency(newPrice)}`, 'success');
                updateCartUI();
            });
        });

        // Price reset
        cartContainer.querySelectorAll('.btn-reset-price').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-index'));
                cart[idx].customPrice = null;
                window.showToast(`Harga ${cart[idx].name} dikembalikan ke harga normal`, 'success');
                updateCartUI();
            });
        });

        // Enter key on price input
        cartContainer.querySelectorAll('.input-edit-price').forEach(input => {
            // Add live formatting for thousands separator
            input.addEventListener('input', (e) => {
                let val = e.target.value.replace(/[^0-9]/g, '');
                if (val) {
                    e.target.value = parseInt(val, 10).toLocaleString('id-ID');
                } else {
                    e.target.value = '';
                }
            });
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const idx = input.getAttribute('data-index');
                    cartContainer.querySelector(`.btn-confirm-price[data-index="${idx}"]`).click();
                }
            });
        });

        // Total edit toggle
        cartContainer.querySelectorAll('.btn-edit-total').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = btn.getAttribute('data-index');
                const editRow = cartContainer.querySelector(`.total-edit-row[data-total-edit-index="${idx}"]`);
                editRow.classList.toggle('hidden');
                if (!editRow.classList.contains('hidden')) {
                    const input = editRow.querySelector('.input-edit-total');
                    input.focus();
                    input.select();
                }
            });
        });

        // Total confirm
        cartContainer.querySelectorAll('.btn-confirm-total').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-index'));
                const input = cartContainer.querySelector(`.input-edit-total[data-index="${idx}"]`);
                const newTotal = parseInt(input.value.replace(/[^0-9]/g, '')) || 0;
                if (newTotal <= 0) {
                    window.showToast('Total harus lebih dari 0', 'warning');
                    return;
                }
                if (rejectBelow(input, newTotal, window.minSellPrice(cart[idx]) * cart[idx].qty)) return;
                cart[idx].customTotal = newTotal;
                cart[idx].customPrice = null; // reset per-unit custom price since total overrides
                window.showToast(`Total ${cart[idx].name} diubah menjadi ${window.formatCurrency(newTotal)}`, 'success');
                updateCartUI();
            });
        });

        // Total reset
        cartContainer.querySelectorAll('.btn-reset-total').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-index'));
                cart[idx].customTotal = null;
                window.showToast(`Total ${cart[idx].name} dikembalikan ke harga normal`, 'success');
                updateCartUI();
            });
        });

        // Enter key on total input
        cartContainer.querySelectorAll('.input-edit-total').forEach(input => {
            // Add live formatting for thousands separator
            input.addEventListener('input', (e) => {
                let val = e.target.value.replace(/[^0-9]/g, '');
                if (val) {
                    e.target.value = parseInt(val, 10).toLocaleString('id-ID');
                } else {
                    e.target.value = '';
                }
            });
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const idx = input.getAttribute('data-index');
                    cartContainer.querySelector(`.btn-confirm-total[data-index="${idx}"]`).click();
                }
            });
        });

        // Re-render icons inside cart
        if (window.lucide) window.lucide.createIcons({ root: cartContainer });
        
        calculateTotal();
    }

    function calculateTotal() {
        limitDiscount();
        const subtotal = cart.reduce((sum, item) => sum + getLineTotal(item), 0);
        const discountAmount = Math.round(subtotal * (discountPercent / 100));
        let currentTotal = subtotal - discountAmount;

        const pointContainer = container.querySelector('#point-redemption-container');
        const pointInputSection = container.querySelector('#point-input-section');
        const pointWarningSection = container.querySelector('#point-warning-section');

        if (selectedMember && !selectedMember.isTop && selectedMember.points > 0) {
            pointContainer.classList.remove('hidden');
            container.querySelector('#member-points-available').textContent = window.formatCurrency(selectedMember.points).replace('Rp ', '');
            
            if (subtotal >= 100000) {
                // Eligible for points
                pointInputSection.classList.remove('hidden');
                pointWarningSection.classList.add('hidden');
                
                const maxUsable = Math.min(selectedMember.points, currentTotal);
                
                // Constrain typed points and enforce multiple of 100
                if (pointsUsed > maxUsable) pointsUsed = maxUsable;
                if (pointsUsed < 0) pointsUsed = 0;
                
                // Enforce multiple of 100 in state
                pointsUsed = Math.floor(pointsUsed / 100) * 100;
                
                // Only rewrite input if not actively typing
                const pointsInput = container.querySelector('#input-points-used');
                if (document.activeElement !== pointsInput) {
                    pointsInput.value = pointsUsed;
                }
                
                container.querySelector('#cart-point-discount').textContent = `-${window.formatCurrency(pointsUsed)}`;
                currentTotal -= pointsUsed;
            } else {
                // Not eligible
                pointInputSection.classList.add('hidden');
                pointWarningSection.classList.remove('hidden');
                pointsUsed = 0;
                container.querySelector('#input-points-used').value = 0;
            }
        } else {
            pointContainer.classList.add('hidden');
            pointsUsed = 0;
            container.querySelector('#input-points-used').value = 0;
        }

        container.querySelector('#cart-subtotal').textContent = window.formatCurrency(subtotal);
        container.querySelector('#cart-discount-nominal').textContent = `-${window.formatCurrency(discountAmount)}`;
        container.querySelector('#cart-total').textContent = window.formatCurrency(currentTotal);
        container.querySelector('#member-name').textContent = selectedMember ? selectedMember.name : 'Umum (Bukan Member)';
        
        // Update payment modal if open
        container.querySelector('#payment-total-display').textContent = window.formatCurrency(currentTotal);
        
        return currentTotal;
    }

    container.querySelector('#btn-clear-cart').addEventListener('click', () => {
        cart = [];
        updateCartUI();
    });

    container.querySelector('#input-discount').addEventListener('input', (e) => {
        // Prevent leading zeros (e.g. "04" -> "4")
        if (e.target.value.length > 1 && e.target.value.startsWith('0') && !e.target.value.startsWith('0.')) {
            e.target.value = e.target.value.replace(/^0+/, '');
        }
        let val = parseFloat(e.target.value) || 0;
        if(val > 100) { val = 100; e.target.value = 100; }
        if(val < 0) { val = 0; e.target.value = 0; }
        discountPercent = val;
        calculateTotal();
    });

    const pointsInput = container.querySelector('#input-points-used');
    pointsInput.addEventListener('input', (e) => {
        // Prevent leading zeros
        if (e.target.value.length > 1 && e.target.value.startsWith('0')) {
            e.target.value = e.target.value.replace(/^0+/, '');
        }
        pointsUsed = parseInt(e.target.value) || 0;
        calculateTotal();
    });

    pointsInput.addEventListener('blur', (e) => {
        pointsUsed = Math.floor((parseInt(e.target.value) || 0) / 100) * 100;
        e.target.value = pointsUsed;
        calculateTotal();
    });

    container.querySelector('#btn-use-max-points').addEventListener('click', () => {
        const getLineTot = (i) => {
            if (i.customTotal !== null) return i.customTotal;
            const up = i.customPrice !== null ? i.customPrice : i.price;
            return up * i.qty;
        };
        const subtotal = cart.reduce((sum, item) => sum + getLineTot(item), 0);
        const discountAmount = Math.round(subtotal * (discountPercent / 100));
        const totalBeforePoints = subtotal - discountAmount;
        if (selectedMember) {
            let maxUsable = Math.min(selectedMember.points, totalBeforePoints);
            pointsUsed = Math.floor(maxUsable / 100) * 100;
            calculateTotal();
        }
    });

    container.querySelector('#btn-use-zero-points').addEventListener('click', () => {
        pointsUsed = 0;
        calculateTotal();
    });

    // Member Selection Logic
    const memberModal = container.querySelector('#member-modal');
    const memberListContainer = container.querySelector('#member-list-container');
    
    function renderMemberList(query = '') {
        const members = store.getMembers();
        const topCustomers = store.data.topCustomers;
        
        let allCustomers = [
            ...members.map(m => ({ ...m, typeLabel: 'Member', isTop: false })),
            ...topCustomers.map(t => ({ ...t, typeLabel: 'Pelanggan TOP', isTop: true }))
        ];

        if (query) {
            query = query.toLowerCase();
            allCustomers = allCustomers.filter(c => c.name.toLowerCase().includes(query) || c.phone.includes(query));
        }

        if (allCustomers.length === 0) {
            memberListContainer.innerHTML = '<div class="text-center text-muted p-4">Pelanggan tidak ditemukan.</div>';
            return;
        }

        memberListContainer.innerHTML = allCustomers.map(c => `
            <div class="d-flex justify-content-between align-items-center p-3 mb-2" style="border: 1px solid var(--border-color); border-radius: var(--radius-md);">
                <div>
                    <div class="text-semibold">${esc(c.name)} <span class="status-badge ${c.isTop ? 'warning' : 'info'} text-xs ml-2">${esc(c.typeLabel)}</span></div>
                    <div class="text-xs text-muted">${esc(c.phone)}</div>
                </div>
                <button class="btn btn-primary btn-sm btn-select-member" data-id="${c.id}" data-type="${c.isTop ? 'top' : 'member'}">Pilih</button>
            </div>
        `).join('');

        memberListContainer.querySelectorAll('.btn-select-member').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const isTop = btn.getAttribute('data-type') === 'top';
                
                if (isTop) {
                    selectedMember = store.data.topCustomers.find(t => t.id === id);
                    selectedMember.isTop = true;
                    pointsUsed = 0;
                } else {
                    selectedMember = store.getMembers().find(m => m.id === id);
                    selectedMember.isTop = false;
                    // Default points used to 0. User must manually input or click "Max"
                    pointsUsed = 0;
                }
                
                calculateTotal();
                memberModal.classList.remove('active');
            });
        });
    }

    container.querySelector('#btn-set-member').addEventListener('click', () => {
        container.querySelector('#search-member-input').value = '';
        renderMemberList();
        memberModal.classList.add('active');
        setTimeout(() => container.querySelector('#search-member-input').focus(), 100);
    });

    container.querySelector('#btn-close-member').addEventListener('click', () => {
        memberModal.classList.remove('active');
    });

    container.querySelector('#btn-reset-member').addEventListener('click', () => {
        selectedMember = null;
        calculateTotal();
        memberModal.classList.remove('active');
    });

    container.querySelector('#search-member-input').addEventListener('input', (e) => {
        renderMemberList(e.target.value);
    });

    // Payment Logic
    const paymentModal = container.querySelector('#payment-modal');
    const cashInput = container.querySelector('#input-cash-amount');
    const btnConfirmPayment = container.querySelector('#btn-confirm-payment');
    let selectedPaymentMethod = 'CASH';

    container.querySelector('#btn-method-cash').addEventListener('click', (e) => {
        selectedPaymentMethod = 'CASH';
        container.querySelector('#btn-method-cash').classList.replace('btn-secondary', 'btn-primary');
        container.querySelector('#btn-method-qris').classList.replace('btn-primary', 'btn-secondary');
        container.querySelector('#btn-method-top').classList.replace('btn-primary', 'btn-secondary');
        container.querySelector('#payment-cash-section').classList.remove('hidden');
        container.querySelector('#payment-qris-section').classList.add('hidden');
        cashInput.focus();
        
        const cash = parseFloat(cashInput.value.replace(/[^0-9]/g, '')) || 0;
        if (cash >= calculateTotal()) btnConfirmPayment.disabled = false;
        else btnConfirmPayment.disabled = true;
    });
    
    container.querySelector('#btn-method-qris').addEventListener('click', (e) => {
        selectedPaymentMethod = 'QRIS';
        container.querySelector('#btn-method-qris').classList.replace('btn-secondary', 'btn-primary');
        container.querySelector('#btn-method-cash').classList.replace('btn-primary', 'btn-secondary');
        container.querySelector('#btn-method-top').classList.replace('btn-primary', 'btn-secondary');
        container.querySelector('#payment-cash-section').classList.add('hidden');
        container.querySelector('#payment-qris-section').classList.remove('hidden');
        btnConfirmPayment.disabled = false;
    });

    container.querySelector('#btn-method-top').addEventListener('click', (e) => {
        selectedPaymentMethod = 'KASBON';
        container.querySelector('#btn-method-top').classList.replace('btn-secondary', 'btn-primary');
        container.querySelector('#btn-method-cash').classList.replace('btn-primary', 'btn-secondary');
        container.querySelector('#btn-method-qris').classList.replace('btn-primary', 'btn-secondary');
        container.querySelector('#payment-cash-section').classList.add('hidden');
        container.querySelector('#payment-qris-section').classList.add('hidden');
        btnConfirmPayment.disabled = false;
    });

    container.querySelector('#btn-pay').addEventListener('click', () => {
        const total = calculateTotal();
        if(total > 0) {
            paymentModal.classList.add('active');
            cashInput.value = '';
            container.querySelector('#payment-change').textContent = 'Rp 0';
            container.querySelector('#btn-method-cash').click(); // Default to cash
            btnConfirmPayment.disabled = true;
            
            // Handle TOP Button visibility
            const btnTop = container.querySelector('#btn-method-top');
            if (selectedMember && selectedMember.isTop) {
                btnTop.classList.remove('hidden');
                btnTop.disabled = false;
            } else {
                btnTop.classList.add('hidden');
            }
            
            setTimeout(() => cashInput.focus(), 100);
        }
    });

    container.querySelector('#btn-close-payment').addEventListener('click', () => {
        paymentModal.classList.remove('active');
    });

    cashInput.addEventListener('input', (e) => {
        let val = e.target.value.replace(/[^0-9]/g, '');
        if (val) {
            e.target.value = parseInt(val, 10).toLocaleString('id-ID');
        } else {
            e.target.value = '';
        }

        const cash = parseFloat(val) || 0;
        const total = calculateTotal();
        const change = cash - total;
        
        if (change >= 0) {
            container.querySelector('#payment-change').textContent = window.formatCurrency(change);
            btnConfirmPayment.disabled = false;
        } else {
            container.querySelector('#payment-change').textContent = 'Rp 0';
            btnConfirmPayment.disabled = true;
        }
    });

    container.querySelector('#btn-exact-cash').addEventListener('click', () => {
        const total = calculateTotal();
        cashInput.value = total.toLocaleString('id-ID');
        cashInput.dispatchEvent(new Event('input'));
    });

    let isSaving = false; // cegah klik ganda mencatat transaksi dua kali
    btnConfirmPayment.addEventListener('click', async () => {
        if (isSaving) return;
        isSaving = true;
        btnConfirmPayment.disabled = true;
        const total = calculateTotal();
        const getLineTot = (i) => {
            if (i.customTotal !== null) return i.customTotal;
            const up = i.customPrice !== null ? i.customPrice : i.price;
            return up * i.qty;
        };
        const subtotal = cart.reduce((s, i) => s + getLineTot(i), 0);
        const discountAmount = Math.round(subtotal * (discountPercent / 100));
        
        // Calculate earned points (0.5% of total, if total >= 100000, for regular members only)
        let earned = 0;
        if (selectedMember && !selectedMember.isTop && total >= 100000) {
            earned = Math.floor(total * 0.005);
        }

        // Prepare Transaction - compute effective price per item
        const txItems = cart.map(item => {
            let effectivePrice = item.customPrice !== null ? item.customPrice : item.price;
            // If customTotal is set, derive an effective unit price for the backend
            if (item.customTotal !== null) {
                effectivePrice = Math.round(item.customTotal / item.qty);
            }
            return { ...item, originalPrice: item.price, price: effectivePrice, customTotal: item.customTotal !== undefined ? item.customTotal : null };
        });
        const tx = {
            items: txItems,
            total: total,
            discount: discountAmount,
            pointsUsed: pointsUsed,
            pointsEarned: earned,
            memberId: selectedMember ? selectedMember.id : null,
            isTop: selectedMember ? selectedMember.isTop : false,
            method: selectedPaymentMethod
        };

        const cashValue = parseFloat(cashInput.value.replace(/[^0-9]/g, '')) || 0;
        const changeValue = Math.max(0, cashValue - total);

        // Save Transaction FIRST to get reference
        let savedTx;
        try {
            savedTx = await store.addTransaction(tx);
            if (!savedTx) throw new Error("Gagal menyimpan transaksi (Response kosong)");
            if (savedTx.error) throw new Error(savedTx.error);
        } catch(e) {
            isSaving = false;
            btnConfirmPayment.disabled = false;
            window.showToast('Transaksi gagal: ' + e.message, 'error');
            return;
        }

        // Generate Receipt HTML
        const date = new Date(savedTx.date).toLocaleString('id-ID');
        let receiptHTML = `
            ${window.receiptHeader(savedTx.reference, date, savedTx.cashier)}
            <table style="width: 100%; font-size: 12px; margin-bottom: 16px;">
        `;
        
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
        
        const receiptSubtotal = tx.items.reduce((s, i) => s + (i.price * i.qty), 0);
        receiptHTML += `
            </table>
            <div style="border-top: 1px dashed #ccc; margin: 8px 0;"></div>
            <table style="width: 100%; font-size: 12px;">
                <tr><td>Subtotal</td><td style="text-align: right;">${window.formatCurrency(receiptSubtotal)}</td></tr>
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
        `;
        
        if (tx.method === 'CASH') {
            receiptHTML += `
                <tr><td>Tunai</td><td style="text-align: right;">${window.formatCurrency(cashValue)}</td></tr>
                <tr><td>Kembali</td><td style="text-align: right;">${window.formatCurrency(changeValue)}</td></tr>
            `;
        }

        receiptHTML += `
            </table>
            <div style="border-top: 1px dashed #ccc; margin: 8px 0; padding-top: 8px; text-align: center; font-size: 12px;">
                <p style="margin:0;">Terima Kasih</p>
                <p style="margin:0;">Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</p>
            </div>
        `;
        
        const modalToMove = container.querySelector('#receipt-modal');
        modalToMove.querySelector('#receipt-content').innerHTML = receiptHTML;
        paymentModal.classList.remove('active');
        
        // Show success animation first
        const overlay = document.createElement('div');
        overlay.className = 'success-animation-overlay';
        overlay.innerHTML = `
            <div class="success-animation-content">
                <i data-lucide="check-circle" class="success-icon"></i>
                <h2>Transaksi Berhasil!</h2>
            </div>
        `;
        document.body.appendChild(overlay);
        if(window.lucide) window.lucide.createIcons({root: overlay});
        
        // Play success sound
        playSuccessSound();
        
        setTimeout(() => overlay.classList.add('active'), 10);
        
        // After 1 second, hide animation and show receipt
        setTimeout(() => {
            overlay.classList.remove('active');
            setTimeout(() => {
                overlay.remove();
                
                // Show receipt modal (append to body so it survives route re-renders)
                document.body.appendChild(modalToMove);
                modalToMove.classList.add('active');
            }, 300); // Wait for fade out
        }, 1000); // Show for 1 second
    });

    // Receipt Modal Actions
    const receiptModal = container.querySelector('#receipt-modal');
    
    receiptModal.querySelector('#btn-print-receipt').addEventListener('click', () => {
        const printWindow = window.open('', '', 'height=600,width=400');
        printWindow.document.write('<html><head><title>Cetak Struk</title>');
        printWindow.document.write('<style>body { font-family: monospace; color: #000; margin: 0; padding: 20px; }</style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(receiptModal.querySelector('#receipt-content').innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
            receiptModal.classList.remove('active');
            receiptModal.remove(); // Cleanup from body
            if (document.getElementById('view-container')) {
                document.getElementById('view-container').innerHTML = '';
                document.getElementById('view-container').appendChild(window.renderPOS());
            }
        }, 250);
    });

    receiptModal.querySelector('#btn-close-receipt').addEventListener('click', () => {
        receiptModal.classList.remove('active');
        receiptModal.remove(); // Cleanup from body
        if (document.getElementById('view-container')) {
            document.getElementById('view-container').innerHTML = '';
            document.getElementById('view-container').appendChild(window.renderPOS());
        }
    });

    receiptModal.querySelector('#btn-cancel-receipt').addEventListener('click', () => {
        receiptModal.classList.remove('active');
        receiptModal.remove(); // Cleanup from body
        if (document.getElementById('view-container')) {
            document.getElementById('view-container').innerHTML = '';
            document.getElementById('view-container').appendChild(window.renderPOS());
        }
    });

    // Halaman ini juga digambar ulang setelah transaksi, jadi ikonnya (termasuk tombol silang) digambar di sini
    if (window.lucide) window.lucide.createIcons({ root: container });

    return container;
}
