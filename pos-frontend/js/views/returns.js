// Retur Barang: dari pelanggan (batal penjualan) dan ke supplier (batal pembelian)
window.renderReturns = function renderReturns() {
    const store = window.store;
    const rp = window.formatCurrency;
    const MAX_ROWS = 10;
    const sum = (list, get) => list.reduce((total, item) => total + get(item), 0);
    const time = date => new Date(date).toLocaleString('id-ID');
    const itemList = items => items.map(i => `${esc(i.name)} (${Math.abs(i.qty)})`).join(', ');
    const topName = id => (store.getTopCustomers().find(c => c.id === id) || {}).name;

    // Perbedaan kedua jenis retur; source = penjualan atau pembelian asalnya
    const kinds = {
        sales: {
            tab: 'Dari Pelanggan', title: 'Pilih Penjualan', search: 'Cari referensi atau barang...',
            hint: 'Uang kembali ke pelanggan dan stok bertambah lagi.',
            sources: () => store.getTransactions().filter(t => ['CASH', 'QRIS', 'KASBON'].includes(t.method)),
            name: t => t.reference,
            detail: t => [t.method, t.isTop ? topName(t.memberId) : (store.getMembers().find(m => m.id === t.memberId) || {}).name].filter(Boolean).join(' - '),
            total: t => t.total,
            price: i => i.price,
            // Sama dengan hitungan di server: diskon dan poin dibagi rata menurut harga barang
            refund(sale, picked) {
                const subtotal = sum(sale.items, i => i.price * i.qty);
                const returned = sum(sale.items, i => i.price * (i.returnedQty + (picked.get(i.id) || 0)));
                const before = sum(store.getTransactions().filter(t => t.returnOfId === sale.id), t => -t.total);
                return subtotal ? Math.max(Math.round(sale.total * returned / subtotal) - before, 0) : 0;
            },
            debt: sale => sale.method === 'KASBON' ? (store.getTopCustomers().find(c => c.id === sale.memberId) || { debt: 0 }).debt : 0,
            labels: ['Uang kembali ke pelanggan', 'Potong utang kasbon'],
            payload: (sale, items, note) => ({ transactionId: sale.id, items, note }),
            history: () => store.getTransactions().filter(t => t.method === 'RETUR').map(t => {
                const sale = store.getTransactions().find(s => s.id === t.returnOfId);
                return { id: t.id, date: t.date, from: sale ? sale.reference : '-', items: t.items, note: t.note, cash: -t.total - t.debtCut, debtCut: t.debtCut };
            }),
            cancelText: 'Stok akan dikurangi lagi dan uangnya dihitung masuk lagi.'
        },
        suppliers: {
            tab: 'Ke Supplier', title: 'Pilih Pembelian', search: 'Cari supplier atau barang...',
            hint: 'Dana pembelian kembali dan stok berkurang.',
            sources: () => store.getPurchases(),
            name: p => p.supplierName,
            detail: p => p.method === 'HUTANG' ? `Hutang, sisa ${rp(store.getPurchaseDebt(p))}` : 'Cash',
            total: p => p.totalAmount,
            price: i => i.cost,
            refund: (purchase, picked) => sum(purchase.items, i => i.cost * (picked.get(i.id) || 0)),
            debt: purchase => store.getPurchaseDebt(purchase),
            labels: ['Uang kembali dari supplier', 'Potong hutang supplier'],
            payload: (purchase, items, note) => ({ purchaseId: purchase.id, items, note }),
            history: () => store.getPurchases().flatMap(p => p.returns.map(r =>
                ({ id: r.id, date: r.date, from: p.supplierName, items: r.items, note: r.note, cash: r.refund, debtCut: r.debtCut }))),
            cancelText: 'Stok akan ditambah lagi dan uangnya dihitung keluar lagi.'
        }
    };

    const container = document.createElement('div');
    container.innerHTML = `
        <div class="card mb-4">
            <div class="segment-control" id="return-tabs" style="max-width: 420px;">
                ${Object.entries(kinds).map(([key, k]) => `<button class="btn segment-btn" data-kind="${key}">${k.tab}</button>`).join('')}
            </div>
        </div>
        <div class="card mb-4">
            <div class="card-header gap-3" style="flex-wrap: wrap;">
                <div style="flex: 1 1 220px;">
                    <h3 class="card-title" id="return-title"></h3>
                    <div class="text-sm text-muted" id="return-hint"></div>
                </div>
                <div class="input-icon" style="flex: 1 1 240px; max-width: 340px;">
                    <i data-lucide="search"></i>
                    <input type="text" class="form-control" id="return-search" autocomplete="off">
                </div>
            </div>
            <div class="table-responsive">
                <table class="table">
                    <thead><tr><th>Waktu</th><th>Transaksi</th><th>Barang</th><th>Total</th><th>Aksi</th></tr></thead>
                    <tbody id="return-sources"></tbody>
                </table>
            </div>
            <p class="text-sm text-muted mt-3" id="return-count"></p>
        </div>
        <div class="card">
            <div class="card-header gap-3" style="flex-wrap: wrap;">
                <h3 class="card-title">Riwayat Retur</h3>
                <div class="text-sm">Total uang kembali: <strong id="return-total"></strong></div>
            </div>
            <div class="table-responsive">
                <table class="table">
                    <thead><tr><th>Waktu Retur</th><th>Dari</th><th>Barang</th><th>Alasan</th><th>Uang Kembali</th><th>Potong Utang</th><th>Aksi</th></tr></thead>
                    <tbody id="return-history"></tbody>
                </table>
            </div>
        </div>

        <div class="modal-overlay" id="return-modal">
            <div class="modal" style="max-width: 560px; max-height: 100vh; display: flex; flex-direction: column;">
                <div class="modal-header">
                    <h3 class="modal-title" id="return-modal-title"></h3>
                    <button class="btn-close" id="btn-close-return" aria-label="Tutup"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body" style="overflow-y: auto;">
                    <div class="d-flex justify-content-between align-items-center gap-3 mb-3">
                        <div class="text-sm text-muted" id="return-modal-info"></div>
                        <button class="btn btn-secondary btn-sm" id="btn-return-all" style="flex: none;">Retur Semua</button>
                    </div>
                    <div id="return-items"></div>
                    <div class="form-group mt-4">
                        <label class="form-label" for="return-note">Alasan (boleh kosong)</label>
                        <input type="text" class="form-control" id="return-note" maxlength="200" placeholder="Contoh: Salah ukuran, barang bocor">
                    </div>
                    <div id="return-summary"></div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-return">Simpan Retur</button>
                </div>
            </div>
        </div>
    `;
    const $ = selector => container.querySelector(selector);
    let kindKey = 'sales';
    let source = null; // transaksi yang sedang diretur
    const left = item => item.qty - item.returnedQty;

    function renderSources() {
        const kind = kinds[kindKey];
        const keyword = $('#return-search').value.trim().toLowerCase();
        const found = kind.sources().filter(s => s.items.some(i => left(i) > 0)
            && [kind.name(s), kind.detail(s), ...s.items.map(i => i.name)].join(' ').toLowerCase().includes(keyword))
            .sort((a, b) => new Date(b.date) - new Date(a.date));
        $('#return-sources').innerHTML = found.slice(0, MAX_ROWS).map(s => `
            <tr>
                <td class="text-muted text-sm">${time(s.date)}</td>
                <td><div class="text-semibold" style="white-space: nowrap;">${esc(kind.name(s))}</div><div class="text-sm text-muted">${esc(kind.detail(s))}</div></td>
                <td class="text-sm">${itemList(s.items)}</td>
                <td class="text-semibold">${rp(kind.total(s))}</td>
                <td><button class="btn btn-primary btn-sm btn-return" data-id="${s.id}">Retur</button></td>
            </tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted p-4">Transaksi tidak ditemukan.</td></tr>';
        $('#return-count').textContent = found.length > MAX_ROWS
            ? `Menampilkan ${MAX_ROWS} terbaru dari ${found.length.toLocaleString('id-ID')}. Pakai pencarian untuk menemukan yang lama.` : '';
        $('#return-sources').querySelectorAll('.btn-return').forEach(btn =>
            btn.addEventListener('click', () => openModal(found.find(s => s.id === btn.dataset.id))));
    }

    function renderHistory() {
        const kind = kinds[kindKey];
        const rows = kind.history().sort((a, b) => new Date(b.date) - new Date(a.date));
        $('#return-total').textContent = rp(sum(rows, r => r.cash));
        const tbody = $('#return-history');
        tbody.innerHTML = rows.map(r => `
            <tr>
                <td class="text-muted text-sm">${time(r.date)}</td>
                <td class="text-semibold">${esc(r.from)}</td>
                <td class="text-sm">${itemList(r.items)}</td>
                <td class="text-sm">${esc(r.note || '-')}</td>
                <td class="text-semibold">${rp(r.cash)}</td>
                <td>${rp(r.debtCut)}</td>
                <td><button class="btn btn-secondary btn-sm text-danger btn-cancel-return" data-id="${r.id}" title="Batalkan retur" aria-label="Batalkan retur"><i data-lucide="trash-2"></i></button></td>
            </tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted p-4">Belum ada retur.</td></tr>';
        tbody.querySelectorAll('.btn-cancel-return').forEach(btn => btn.addEventListener('click', () => window.runOnce(btn, async () => {
            if (!confirm(`Batalkan retur ini? ${kind.cancelText}`)) return;
            await store.cancelReturn(kindKey, btn.dataset.id);
            render();
            window.showToast('Retur dibatalkan!', 'success');
        })));
    }

    function render() {
        const kind = kinds[kindKey];
        container.querySelectorAll('#return-tabs button').forEach(btn => btn.classList.toggle('active', btn.dataset.kind === kindKey));
        $('#return-title').textContent = kind.title;
        $('#return-hint').textContent = kind.hint;
        $('#return-search').placeholder = kind.search;
        renderSources();
        renderHistory();
        if (window.lucide) window.lucide.createIcons({ root: container });
    }

    const qtyInputs = () => [...$('#return-items').querySelectorAll('input')];
    const pickedItems = () => qtyInputs().map(input => ({ id: input.dataset.id, qty: Number(input.value), max: Number(input.max) })).filter(i => i.qty !== 0);

    function openModal(selected) {
        const kind = kinds[kindKey];
        source = selected;
        $('#return-modal-title').textContent = `Retur ${kind.tab}`;
        $('#return-modal-info').textContent = `${kind.name(source)}, ${time(source.date)}`;
        $('#return-note').value = '';
        $('#return-items').innerHTML = source.items.map(i => {
            // Barang ke supplier hanya bisa diretur sebanyak stok yang masih ada
            const product = store.getInventory().find(p => p.id === i.productId);
            const stock = product ? Math.max(product.stock, 0) : 0;
            const max = kindKey === 'suppliers' ? Math.min(left(i), stock) : left(i);
            const info = [`${rp(kind.price(i))} x ${i.qty}`, i.returnedQty ? `sudah diretur ${i.returnedQty}` : '',
                kindKey === 'suppliers' ? `stok ${stock}` : ''].filter(Boolean).join(', ');
            return `
                <div class="d-flex justify-content-between align-items-center gap-3 border-bottom" style="padding: 10px 0;">
                    <div><div class="text-semibold">${esc(i.name)}</div><div class="text-sm text-muted">${info}</div></div>
                    <div style="flex: none; text-align: right;">
                        <input type="number" inputmode="numeric" class="form-control" style="width: 90px;" min="0" max="${max}" step="1" value="0"
                            data-id="${i.id}" aria-label="Jumlah retur ${esc(i.name)}" ${max === 0 ? 'disabled' : ''}>
                        <div class="text-sm text-muted">maks. ${max}</div>
                    </div>
                </div>`;
        }).join('');
        qtyInputs().forEach(input => input.addEventListener('input', renderSummary));
        renderSummary();
        $('#return-modal').classList.add('active');
    }

    function renderSummary() {
        const kind = kinds[kindKey];
        const total = kind.refund(source, new Map(pickedItems().map(i => [i.id, i.qty])));
        const debtCut = Math.min(total, kind.debt(source));
        const row = (label, value) => `<div class="d-flex justify-content-between gap-3"><span>${label}</span><strong>${rp(value)}</strong></div>`;
        $('#return-summary').innerHTML = (debtCut ? row(kind.labels[1], debtCut) : '') + row(kind.labels[0], total - debtCut);
    }

    $('#btn-return-all').addEventListener('click', () => {
        qtyInputs().forEach(input => { input.value = input.max; });
        renderSummary();
    });
    $('#btn-close-return').addEventListener('click', () => $('#return-modal').classList.remove('active'));
    $('#return-search').addEventListener('input', renderSources);
    container.querySelectorAll('#return-tabs button').forEach(btn => btn.addEventListener('click', () => {
        kindKey = btn.dataset.kind;
        $('#return-search').value = '';
        render();
    }));

    $('#btn-save-return').addEventListener('click', e => window.runOnce(e.currentTarget, async () => {
        const items = pickedItems();
        if (!items.length) return window.showToast('Isi jumlah barang yang diretur!', 'warning');
        if (items.some(i => !Number.isInteger(i.qty) || i.qty < 0 || i.qty > i.max)) {
            return window.showToast('Jumlah retur melebihi batas atau tidak valid!', 'warning');
        }
        await store.addReturn(kindKey, kinds[kindKey].payload(source, items.map(({ id, qty }) => ({ id, qty })), $('#return-note').value));
        $('#return-modal').classList.remove('active');
        render();
        window.showToast('Retur berhasil disimpan!', 'success');
    }));

    render();
    return container;
};
