// Laporan Penjualan: dihitung saat barang terjual, jadi kasbon ikut dan pelunasannya tidak dihitung lagi
window.renderSalesReport = function renderSalesReport() {
    const store = window.store;
    const rp = window.formatCurrency;
    const num = (value, digits = 0) => value.toLocaleString('id-ID', { maximumFractionDigits: digits });
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const weekdays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const methods = { CASH: 'Tunai', QRIS: 'QRIS', KASBON: 'Kasbon', OPERASIONAL: 'Dipakai sendiri', RETUR: 'Retur' };
    const DAY = 24 * 60 * 60 * 1000;
    const RECENT_DAYS = 30; // Rentang untuk memperkirakan stok habis dan barang kurang laku

    const inventory = store.getInventory();
    const products = new Map(inventory.map(p => [p.id, p]));
    const sales = store.getTransactions()
        .filter(trx => trx.method !== 'PELUNASAN')
        .map(trx => ({ ...trx, date: new Date(trx.date) }));
    // Retur tersimpan sebagai transaksi minus: mengurangi omzet dan jumlah barang, tetapi bukan kunjungan pembeli
    const isSale = trx => trx.method !== 'RETUR';
    const methodById = new Map(sales.map(trx => [trx.id, trx.method]));

    const now = new Date();
    const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const firstSale = sales.reduce((first, trx) => trx.date < first ? trx.date : first, now);
    const between = (start, end) => sales.filter(trx => trx.date >= start && trx.date < end);
    const sum = (list, get) => list.reduce((total, item) => total + get(item), 0);

    // Penjualan per barang; diskon dan poin satu transaksi dibagi rata menurut harga barangnya
    function groupByProduct(list) {
        const groups = new Map();
        list.forEach(trx => {
            const subtotal = sum(trx.items, i => i.price * i.qty);
            trx.items.forEach(item => {
                const key = item.productId || item.name;
                const product = products.get(item.productId);
                const row = groups.get(key) || { name: product ? product.name : item.name, unit: product ? product.unit : '', qty: 0, revenue: 0, profit: 0 };
                const revenue = subtotal ? trx.total * item.price * item.qty / subtotal : 0;
                row.qty += item.qty;
                row.revenue += revenue;
                row.profit += revenue - (item.cost || 0) * item.qty;
                groups.set(key, row);
            });
        });
        return groups;
    }

    function summarize(list) {
        const revenue = sum(list, trx => trx.total);
        const count = list.filter(isSale).length;
        return {
            count,
            revenue,
            profit: revenue - sum(list, trx => sum(trx.items, i => (i.cost || 0) * i.qty)),
            average: count ? revenue / count : 0
        };
    }

    const container = document.createElement('div');
    container.innerHTML = `
        <div class="card mb-4">
            <div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-3">
                <h3 class="card-title m-0">Ringkasan Penjualan</h3>
                <select id="sales-month" class="form-select-modern" style="width: 180px;" aria-label="Pilih bulan"></select>
            </div>
            <div class="sales-kpis" id="sales-kpis"></div>
            <p class="text-sm text-muted mt-3" id="sales-compare-info"></p>
        </div>

        <div class="card mb-4">
            <div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-3">
                <h3 class="card-title m-0">Barang Terlaris</h3>
                <div class="segment-control" id="sales-sort">
                    <button class="btn filter-btn active" data-key="qty" aria-pressed="true">Jumlah</button>
                    <button class="btn filter-btn" data-key="revenue" aria-pressed="false">Omzet</button>
                    <button class="btn filter-btn" data-key="profit" aria-pressed="false">Laba</button>
                </div>
            </div>
            <div id="sales-top"></div>
        </div>

        <div class="card mb-4">
            <div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-3">
                <h3 class="card-title m-0">Omzet Harian</h3>
                <span class="text-semibold" id="sales-day-info" aria-live="polite"></span>
            </div>
            <div class="sales-plot" id="sales-days"></div>
            <div class="sales-plot-labels" id="sales-day-labels"></div>
        </div>

        <div class="sales-columns">
            <div class="card">
                <h3 class="card-title">Laris tapi Hampir Habis</h3>
                <p class="text-sm text-muted mb-2">Perkiraan stok habis, dari penjualan ${RECENT_DAYS} hari terakhir.</p>
                <div id="sales-low"></div>
            </div>
            <div class="card">
                <h3 class="card-title">Kurang Laku</h3>
                <p class="text-sm text-muted mb-2">Paling sedikit terjual ${RECENT_DAYS} hari terakhir, dan modal yang tertahan di stoknya.</p>
                <div id="sales-slow"></div>
            </div>
            <div class="card">
                <h3 class="card-title">Hari Paling Ramai</h3>
                <p class="text-sm text-muted mb-3">Rata-rata transaksi per hari di bulan yang dipilih.</p>
                <div id="sales-weekdays"></div>
            </div>
            <div class="card">
                <h3 class="card-title">Cara Bayar</h3>
                <p class="text-sm text-muted mb-3">Bagian dari omzet bulan yang dipilih.</p>
                <div id="sales-methods"></div>
            </div>
        </div>
    `;
    const $ = selector => container.querySelector(selector);

    const emptyText = text => `<p class="text-sm text-muted">${text}</p>`;
    const barRow = (label, value, percent) => `
        <div class="sales-bar-row">
            <div class="sales-bar-text"><span>${label}</span><span class="text-semibold">${value}</span></div>
            <div class="sales-bar"><div style="width: ${Math.max(percent, 0)}%;"></div></div>
        </div>`;
    const listRow = (name, detail, value) => `
        <div class="sales-list-row">
            <div><div class="text-semibold">${esc(name)}</div><div class="text-sm text-muted">${detail}</div></div>
            <div class="text-semibold">${value}</div>
        </div>`;

    // Pilihan bulan: bulan ini dan setiap bulan yang ada penjualannya
    const monthSelect = $('#sales-month');
    const monthKey = date => date.getFullYear() * 12 + date.getMonth();
    monthSelect.innerHTML = [...new Set([now, ...sales.map(trx => trx.date)].map(monthKey))].sort((a, b) => b - a)
        .map(key => `<option value="${key}">${months[key % 12]} ${Math.floor(key / 12)}</option>`).join('');

    let sortKey = 'qty';
    let current = new Map();
    let previous = new Map();

    function renderTop() {
        const rows = [...current].filter(([, row]) => row[sortKey] > 0).sort((a, b) => b[1][sortKey] - a[1][sortKey]).slice(0, 10);
        const max = rows.length ? rows[0][1][sortKey] : 0;
        $('#sales-top').innerHTML = rows.map(([key, row], index) => {
            const before = previous.has(key) ? previous.get(key).qty : 0;
            const value = sortKey === 'qty'
                ? `${num(row.qty)} ${esc(row.unit)}${previous.size ? ` <span class="sales-before">(bulan lalu ${num(before)})</span>` : ''}`
                : rp(Math.round(row[sortKey]));
            return barRow(`${index + 1}. ${esc(row.name)}`, value, max > 0 ? row[sortKey] / max * 100 : 0);
        }).join('') || emptyText('Belum ada penjualan di bulan ini.');
    }

    function renderDays(year, month, list, end) {
        const lastDay = new Date(year, month + 1, 0).getDate();
        const totals = Array(lastDay).fill(0);
        list.forEach(trx => { totals[trx.date.getDate() - 1] += trx.total; });
        const max = Math.max(...totals);
        const isFuture = day => new Date(year, month, day) >= end;
        $('#sales-days').innerHTML = totals.map((value, i) => isFuture(i + 1) ? '<span></span>' : `
            <button data-day="${i}" aria-pressed="false" aria-label="${i + 1} ${months[month]}: ${rp(value)}">
                <i style="height: ${max > 0 ? Math.max(value, 0) / max * 100 : 0}%;"></i>
            </button>`).join('');
        $('#sales-day-labels').innerHTML = totals.map((_, i) => `<span>${i === 0 || (i + 1) % 5 === 0 ? i + 1 : ''}</span>`).join('');

        const select = day => {
            $('#sales-days').querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed', Number(btn.dataset.day) === day));
            $('#sales-day-info').textContent = `${weekdays[new Date(year, month, day + 1).getDay()]}, ${day + 1} ${months[month]}: ${rp(totals[day])}`;
        };
        $('#sales-days').querySelectorAll('button').forEach(btn => {
            ['click', 'mouseenter', 'focus'].forEach(name => btn.addEventListener(name, () => select(Number(btn.dataset.day))));
        });
        if (max > 0) select(totals.indexOf(max));
        else $('#sales-day-info').textContent = '';
    }

    function renderWeekdays(list, start, end) {
        // Hari sebelum penjualan pertama toko tidak ikut dirata-rata
        const days = Array(7).fill(0);
        const from = start > firstSale ? start : startOfDay(firstSale);
        for (let day = new Date(from); day < end; day.setDate(day.getDate() + 1)) days[day.getDay()]++;
        const counts = Array(7).fill(0);
        list.filter(isSale).forEach(trx => { counts[trx.date.getDay()]++; });
        const averages = counts.map((count, i) => days[i] ? count / days[i] : 0);
        const max = Math.max(...averages);
        $('#sales-weekdays').innerHTML = !list.length ? emptyText('Belum ada penjualan di bulan ini.')
            : [1, 2, 3, 4, 5, 6, 0].map(i => barRow(weekdays[i], num(averages[i], 1), averages[i] / max * 100)).join('');
    }

    function renderMethods(list) {
        const total = sum(list, trx => trx.total);
        const groups = new Map();
        list.forEach(trx => {
            const method = isSale(trx) ? trx.method : methodById.get(trx.returnOfId) || 'RETUR';
            groups.set(method, (groups.get(method) || 0) + trx.total);
        });
        $('#sales-methods').innerHTML = [...groups].sort((a, b) => b[1] - a[1]).map(([method, value]) => {
            const percent = total ? value / total * 100 : 0;
            return barRow(`${esc(methods[method] || method)} (${num(percent, 1)}%)`, rp(value), percent);
        }).join('') || emptyText('Belum ada penjualan di bulan ini.');
    }

    function renderMonth() {
        const year = Math.floor(monthSelect.value / 12);
        const month = monthSelect.value % 12;
        const start = new Date(year, month, 1);
        const isCurrent = Number(monthSelect.value) === monthKey(now);
        const end = isCurrent ? tomorrow : new Date(year, month + 1, 1);

        // Bulan berjalan dibandingkan dengan tanggal yang sama bulan lalu, supaya adil
        const prevStart = new Date(year, month - 1, 1);
        const prevLastDay = new Date(year, month, 0).getDate();
        const prevDays = isCurrent ? Math.min(now.getDate(), prevLastDay) : prevLastDay;
        const prevEnd = new Date(year, month - 1, prevDays + 1);

        const list = between(start, end);
        const prevList = between(prevStart, prevEnd);
        current = groupByProduct(list);
        previous = groupByProduct(prevList);
        const total = summarize(list);
        const before = summarize(prevList);

        const change = key => {
            if (!(before[key] > 0)) return '<span class="text-muted">Belum ada pembanding</span>';
            const percent = (total[key] - before[key]) / before[key] * 100;
            if (Math.abs(percent) < 0.05) return '<span class="text-muted">Sama dengan bulan lalu</span>';
            return `<span class="${percent > 0 ? 'sales-up' : 'sales-down'}">${percent > 0 ? 'Naik' : 'Turun'} ${num(Math.abs(percent), 1)}%</span>`;
        };
        $('#sales-kpis').innerHTML = [
            ['Omzet Penjualan', rp(total.revenue), 'revenue'],
            ['Laba Kotor', rp(total.profit), 'profit'],
            ['Jumlah Transaksi', num(total.count), 'count'],
            ['Rata-rata Belanja', rp(Math.round(total.average)), 'average']
        ].map(([label, value, key]) => `
            <div class="sales-kpi">
                <div class="text-sm text-muted">${label}</div>
                <div class="value">${value}</div>
                <div class="text-sm">${change(key)}</div>
            </div>`).join('');
        $('#sales-compare-info').textContent = `Dibandingkan ${isCurrent ? `${prevDays > 1 ? `1-${prevDays}` : 1} ` : ''}${months[prevStart.getMonth()]} ${prevStart.getFullYear()}. `
            + 'Omzet dan laba sudah dikurangi retur. Kasbon dihitung saat barang terjual, jadi angkanya berbeda dengan Pemasukan di Keuangan. Laba kotor belum dikurangi gaji dan biaya operasional.';

        renderTop();
        renderDays(year, month, list, end);
        renderWeekdays(list, start, end);
        renderMethods(list);
    }

    // Saran stok selalu memakai keadaan sekarang, tidak mengikuti bulan yang dipilih
    function renderStock() {
        const recentStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - RECENT_DAYS + 1);
        const recent = groupByProduct(between(recentStart, tomorrow));
        const days = Math.min(RECENT_DAYS, Math.round((tomorrow - startOfDay(firstSale)) / DAY));
        const rows = inventory.map(p => {
            const sold = recent.has(p.id) ? Math.max(recent.get(p.id).qty, 0) : 0;
            const stock = Math.max(p.stock, 0);
            return { name: p.name, unit: esc(p.unit || ''), stock, sold, value: stock * p.cost, left: sold ? stock / (sold / days) : Infinity };
        });

        const low = rows.filter(row => row.left <= 7).sort((a, b) => a.left - b.left || b.sold - a.sold);
        const leftText = row => row.stock === 0 ? 'Habis' : row.left < 1 ? 'Kurang dari 1 hari' : `${num(Math.floor(row.left))} hari lagi`;
        $('#sales-low').innerHTML = low.slice(0, 8).map(row =>
            listRow(row.name, `Stok ${num(row.stock)} ${row.unit}, terjual ${num(row.sold)}`, `<span class="${row.left < 3 ? 'sales-down' : ''}">${leftText(row)}</span>`)).join('')
            + (low.length > 8 ? `<p class="text-sm text-muted mt-3">Dan ${low.length - 8} barang lain yang habis dalam 7 hari.</p>` : '')
            || emptyText('Tidak ada barang yang akan habis dalam 7 hari.');

        const slow = rows.filter(row => row.stock > 0).sort((a, b) => a.sold - b.sold || b.value - a.value);
        $('#sales-slow').innerHTML = slow.slice(0, 8).map(row =>
            listRow(row.name, `Terjual ${num(row.sold)}, stok ${num(row.stock)} ${row.unit}`, rp(row.value))).join('')
            || emptyText('Belum ada stok barang.');
    }

    monthSelect.addEventListener('change', renderMonth);
    $('#sales-sort').querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
        sortKey = btn.dataset.key;
        $('#sales-sort').querySelectorAll('button').forEach(other => {
            other.classList.toggle('active', other === btn);
            other.setAttribute('aria-pressed', other === btn);
        });
        renderTop();
    }));

    renderMonth();
    renderStock();
    return container;
}
