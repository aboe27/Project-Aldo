// Perapian tampilan yang berlaku untuk semua halaman
(function () {
    const TITLE = /^(Nama|Supplier|Pelanggan|No\. Referensi|Transaksi|Dari$|Jenis$|Karyawan)/;
    const WIDE = /^(Barang$|Item|Keterangan|Alasan|Hak Akses Menu)/;

    // Di layar sempit baris tabel menjadi kartu (lihat .table di components.css), jadi tiap sel perlu nama kolomnya
    function labelTables(root) {
        root.querySelectorAll('table.table').forEach(table => {
            const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
            if (heads.length > 8) table.classList.add('table-dense');
            const title = heads.findIndex(text => TITLE.test(text));
            table.querySelectorAll('tbody > tr').forEach(row => {
                if (row.dataset.labeled) return;
                row.dataset.labeled = '1';
                [...row.cells].forEach((cell, i) => {
                    if (cell.colSpan > 1) cell.classList.add('cell-wide');
                    else if (heads[i] === 'Aksi') cell.classList.add('cell-actions');
                    else if (heads[i]) {
                        cell.dataset.label = heads[i];
                        if (i === title) cell.classList.add('cell-title');
                        else if (WIDE.test(heads[i])) cell.classList.add('cell-wide');
                    }
                });
            });
        });
    }

    // Tombol yang hanya berisi ikon tetap punya nama untuk pembaca layar
    function nameControls(root) {
        root.querySelectorAll('.btn-close:not([aria-label])').forEach(btn => btn.setAttribute('aria-label', 'Tutup'));
        root.querySelectorAll('button[title]:not([aria-label])').forEach(btn => btn.setAttribute('aria-label', btn.title));
        root.querySelectorAll('.modal:not([role])').forEach(modal => {
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            const title = modal.querySelector('.modal-title');
            if (title && title.textContent.trim()) modal.setAttribute('aria-label', title.textContent.trim());
        });
        // Label formulir dihubungkan ke kolom di bawahnya, supaya menekan label ikut memilih kolomnya
        root.querySelectorAll('.form-group > label.form-label:not([for])').forEach(label => {
            const input = label.parentElement.querySelector('input[id], select[id], textarea[id]');
            if (input && !label.contains(input)) label.htmlFor = input.id;
        });
    }

    const view = document.getElementById('view-container');
    const tidy = () => { labelTables(view); nameControls(view); };
    new MutationObserver(tidy).observe(view, { childList: true, subtree: true });
    tidy();

    // Tab yang dipilih digeser ke tengah kalau barisnya lebih lebar dari layar
    view.addEventListener('click', e => {
        const tab = e.target.closest('.page-tabs .segment-btn');
        if (tab) tab.scrollIntoView({ inline: 'center', block: 'nearest' });
    });

    // Esc menutup lapisan paling atas: jendela, keranjang, lalu menu
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const modal = [...document.querySelectorAll('.modal-overlay.active')].pop();
        if (modal) return modal.querySelector('.btn-close')?.click();
        const cart = document.querySelector('.cart-open');
        if (cart) return cart.classList.remove('cart-open');
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('notification-dropdown').classList.add('hidden');
    });
})();
