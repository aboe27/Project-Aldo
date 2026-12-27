window.renderMembers = function renderMembers() {
    const store = window.store;
    const members = store.getMembers();
    
    const container = document.createElement('div');
    
    container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Daftar Member & Loyalitas</h3>
                <button class="btn btn-primary" id="btn-add-member">
                    <i data-lucide="user-plus"></i> Tambah Member
                </button>
            </div>
            
            <div class="mb-4">
                <div class="input-icon" style="max-width: 300px;">
                    <i data-lucide="search"></i>
                    <input type="text" class="form-control" placeholder="Cari nomor HP atau nama..." id="search-member">
                </div>
            </div>

            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>No. Handphone</th>
                            <th>Nama Member</th>
                            <th>Total Poin</th>
                            <th>Status Poin</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="member-tbody">
                        <!-- rows injected here -->
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Add Member Modal -->
        <div class="modal-overlay" id="add-member-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Tambah Member Baru</h3>
                    <button class="btn-close" id="btn-close-add-member"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label">Nama Member</label>
                        <input type="text" class="form-control" id="add-member-name" placeholder="Nama Lengkap">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Nomor Handphone</label>
                        <input type="text" class="form-control" id="add-member-phone" placeholder="08...">
                        <small class="text-danger mt-1" id="add-member-phone-error" style="display: none;"></small>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Poin Awal (Opsional)</label>
                        <input type="number" class="form-control" id="add-member-points" value="0" min="0">
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-member">Simpan Member</button>
                </div>
            </div>
        </div>

        <!-- Edit Member Modal -->
        <div class="modal-overlay" id="edit-member-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Edit Data Member</h3>
                    <button class="btn-close" id="btn-close-edit-member"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <input type="hidden" id="edit-member-id">
                    <div class="form-group">
                        <label class="form-label">Nama Member</label>
                        <input type="text" class="form-control" id="edit-member-name">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Nomor Handphone</label>
                        <input type="text" class="form-control" id="edit-member-phone">
                        <small class="text-danger mt-1" id="edit-member-phone-error" style="display: none;"></small>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Total Poin</label>
                        <input type="number" class="form-control" id="edit-member-points" min="0">
                        <small class="text-muted">Edit poin secara manual jika ada penyesuaian khusus.</small>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-update-member">Perbarui Data</button>
                </div>
            </div>
        </div>

        <!-- Point History Modal -->
        <div class="modal-overlay" id="history-member-modal">
            <div class="modal" style="max-width: 600px;">
                <div class="modal-header">
                    <h3 class="modal-title">Riwayat Poin Member</h3>
                    <button class="btn-close" id="btn-close-history-member"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Member: <strong id="history-member-name"></strong></p>
                    <div class="table-responsive" style="max-height: 400px; overflow-y: auto;">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Tanggal & Waktu</th>
                                    <th>ID Transaksi</th>
                                    <th>Keterangan</th>
                                    <th>Poin</th>
                                </tr>
                            </thead>
                            <tbody id="history-member-tbody">
                                <!-- injected rows -->
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary w-100" id="btn-close-history-member-2">Tutup</button>
                </div>
            </div>
        </div>
    `;

    const tbody = container.querySelector('#member-tbody');
    
    function renderRows(items) {
        tbody.innerHTML = items.map(item => `
            <tr>
                <td class="text-semibold">${esc(item.phone)}</td>
                <td>${esc(item.name)}</td>
                <td class="text-semibold text-primary-600">${item.points.toLocaleString('id-ID')} Poin</td>
                <td>
                    <span class="status-badge ${item.points >= 10000 ? 'success' : 'info'}">
                        ${item.points >= 10000 ? 'Bisa Redeem' : 'Kumpulkan Lagi'}
                    </span>
                </td>
                <td>
                    <div class="d-flex gap-2">
                        <button class="btn btn-secondary btn-sm btn-edit" data-id="${item.id}" title="Edit Data"><i data-lucide="edit"></i></button>
                        <button class="btn btn-secondary btn-sm btn-history" data-id="${item.id}" title="Riwayat Poin"><i data-lucide="history"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        if (window.lucide) window.lucide.createIcons({ root: tbody });

        // Attach events
        tbody.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                openEditModal(btn.getAttribute('data-id'));
            });
        });

        tbody.querySelectorAll('.btn-history').forEach(btn => {
            btn.addEventListener('click', () => {
                openHistoryModal(btn.getAttribute('data-id'));
            });
        });
    }

    renderRows(members);

    container.querySelector('#search-member').addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = members.filter(item => 
            item.name.toLowerCase().includes(query) || 
            item.phone.includes(query)
        );
        renderRows(filtered);
    });

    // Add Member Logic
    const addModal = container.querySelector('#add-member-modal');
    container.querySelector('#btn-add-member').addEventListener('click', () => {
        container.querySelector('#add-member-name').value = '';
        container.querySelector('#add-member-phone').value = '';
        container.querySelector('#add-member-points').value = '0';
        addModal.classList.add('active');
    });

    container.querySelector('#btn-close-add-member').addEventListener('click', () => {
        addModal.classList.remove('active');
    });

    container.querySelector('#add-member-phone').addEventListener('input', (e) => {
        const errorEl = container.querySelector('#add-member-phone-error');
        errorEl.style.display = 'none';
        errorEl.textContent = '';
    });

    container.querySelector('#btn-save-member').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const name = container.querySelector('#add-member-name').value.trim();
        const phone = container.querySelector('#add-member-phone').value.trim();
        const points = parseInt(container.querySelector('#add-member-points').value) || 0;
        const errorEl = container.querySelector('#add-member-phone-error');

        if (!name || !phone) {
            alert('Mohon isi nama dan nomor HP member!');
            return;
        }

        const isDuplicate = members.some(m => m.phone === phone);
        if (isDuplicate) {
            errorEl.textContent = 'Nomor handphone sudah digunakan oleh member lain.';
            errorEl.style.display = 'block';
            return;
        }

        await store.addMember({ name, phone, points });
        if(window.showToast) window.showToast('Member berhasil ditambahkan!', 'success');
        addModal.classList.remove('active');
        container.replaceWith(window.renderMembers());
    }));

    // Edit Member Logic
    const editModal = container.querySelector('#edit-member-modal');
    function openEditModal(id) {
        const member = members.find(m => m.id === id);
        if (!member) return;
        
        container.querySelector('#edit-member-id').value = member.id;
        container.querySelector('#edit-member-name').value = member.name;
        container.querySelector('#edit-member-phone').value = member.phone;
        container.querySelector('#edit-member-points').value = member.points;
        
        editModal.classList.add('active');
    }

    container.querySelector('#btn-close-edit-member').addEventListener('click', () => {
        editModal.classList.remove('active');
    });

    container.querySelector('#edit-member-phone').addEventListener('input', (e) => {
        const errorEl = container.querySelector('#edit-member-phone-error');
        errorEl.style.display = 'none';
        errorEl.textContent = '';
    });

    container.querySelector('#btn-update-member').addEventListener('click', async () => {
        const id = container.querySelector('#edit-member-id').value;
        const name = container.querySelector('#edit-member-name').value.trim();
        const phone = container.querySelector('#edit-member-phone').value.trim();
        const points = parseInt(container.querySelector('#edit-member-points').value) || 0;
        const errorEl = container.querySelector('#edit-member-phone-error');

        if (!name || !phone) {
            alert('Mohon isi nama dan nomor HP member!');
            return;
        }

        const isDuplicate = members.some(m => m.phone === phone && m.id !== id);
        if (isDuplicate) {
            errorEl.textContent = 'Nomor handphone sudah digunakan oleh member lain.';
            errorEl.style.display = 'block';
            return;
        }

        await store.editMember(id, { name, phone, points });
        if(window.showToast) window.showToast('Data member berhasil diperbarui!', 'success');
        editModal.classList.remove('active');
        container.replaceWith(window.renderMembers());
    });

    // History Member Logic
    const historyModal = container.querySelector('#history-member-modal');
    function openHistoryModal(id) {
        const member = members.find(m => m.id === id);
        if (!member) return;

        container.querySelector('#history-member-name').textContent = member.name;
        const tbody = container.querySelector('#history-member-tbody');
        
        // Find transactions related to this member
        const transactions = store.getTransactions().filter(trx => trx.memberId === id && !trx.isTop);
        
        // Build history rows based on points used and points earned
        let historyEntries = [];
        transactions.forEach(trx => {
            const isReturn = trx.method === 'RETUR'; // poin retur tersimpan minus
            if (trx.pointsUsed) {
                historyEntries.push({
                    date: trx.date,
                    id: trx.reference,
                    desc: isReturn ? 'Retur: Poin Dikembalikan' : 'Tukar Poin / Pembayaran',
                    points: -trx.pointsUsed
                });
            }
            if (trx.pointsEarned) {
                historyEntries.push({
                    date: trx.date,
                    id: trx.reference,
                    desc: isReturn ? 'Retur: Reward Dibatalkan' : 'Reward Belanja',
                    points: trx.pointsEarned
                });
            }
        });

        // Sort by date descending
        historyEntries.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (historyEntries.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Belum ada riwayat poin.</td></tr>';
        } else {
            tbody.innerHTML = historyEntries.map(entry => `
                <tr>
                    <td class="text-xs">${new Date(entry.date).toLocaleString()}</td>
                    <td class="text-xs font-mono">${esc(entry.id)}</td>
                    <td>${entry.desc}</td>
                    <td class="text-semibold ${entry.points > 0 ? 'text-success' : 'text-danger'}">
                        ${entry.points > 0 ? '+' : ''}${entry.points}
                    </td>
                </tr>
            `).join('');
        }

        historyModal.classList.add('active');
    }

    container.querySelector('#btn-close-history-member').addEventListener('click', () => {
        historyModal.classList.remove('active');
    });

    container.querySelector('#btn-close-history-member-2').addEventListener('click', () => {
        historyModal.classList.remove('active');
    });

    return container;
}
