window.renderUsers = function renderUsers() {
    const store = window.store;
    const users = store.getUsers();
    const roles = store.getRoles() || [];
    
    const container = document.createElement('div');
    
    // Generate role options dynamically
    const roleOptions = roles.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
    
    container.innerHTML = `
        <div class="card mb-4 p-2">
            <div class="segment-control" style="max-width: 400px; margin: 0 auto;">
                <button class="segment-btn active" data-target="tab-users">Manajemen User</button>
                <button class="segment-btn" data-target="tab-roles">Manajemen Role & Akses</button>
            </div>
        </div>

        <!-- TAB USERS -->
        <div id="tab-users" class="tab-pane active">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Daftar Pengguna Sistem (User)</h3>
                    <button class="btn btn-primary" id="btn-add-user">
                        <i data-lucide="user-plus"></i> Tambah User
                    </button>
                </div>
                
                <div class="mb-4">
                    <div class="input-icon" style="max-width: 300px;">
                        <i data-lucide="search"></i>
                        <input type="search" class="form-control" placeholder="Cari username atau nama..." id="search-user" autocomplete="off">
                    </div>
                </div>

                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Nama Lengkap</th>
                                <th>Username</th>
                                <th>Hak Akses (Role)</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="user-tbody">
                            <!-- rows injected here -->
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- TAB ROLES -->
        <div id="tab-roles" class="tab-pane" style="display: none;">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Daftar Hak Akses (Role)</h3>
                    <button class="btn btn-primary" id="btn-add-role">
                        <i data-lucide="shield"></i> Tambah Role Baru
                    </button>
                </div>
                
                <div class="table-responsive mt-4">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Nama Role</th>
                                <th>Hak Akses Menu (Permissions)</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="role-tbody">
                            <!-- rows injected here -->
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- Add/Edit User Modal -->
        <div class="modal-overlay" id="user-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title" id="user-modal-title">Tambah User Baru</h3>
                    <button class="btn-close" id="btn-close-user"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <input type="hidden" id="user-id">
                    <div class="form-group">
                        <label class="form-label">Nama Lengkap</label>
                        <input type="text" class="form-control" id="user-name" placeholder="Contoh: Budi Santoso">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Username</label>
                        <input type="text" class="form-control" id="user-username" placeholder="Untuk login (tanpa spasi)" autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Password</label>
                        <input type="password" class="form-control" id="user-password" placeholder="Kosongkan jika tidak ingin diubah (saat edit)" autocomplete="new-password">
                        <small class="text-muted" id="user-password-hint">Minimal 6 karakter.</small>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Hak Akses (Role)</label>
                        <select class="form-control" id="user-role">
                            ${roleOptions}
                        </select>
                    </div>
                    <div class="form-group" id="user-status-group" style="display: none;">
                        <label class="form-label">Status Akun</label>
                        <select class="form-control" id="user-status">
                            <option value="Aktif">Aktif</option>
                            <option value="Nonaktif">Nonaktif</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary w-100" id="btn-save-user">Simpan Data User</button>
                </div>
            </div>
        </div>

        <!-- Add/Edit Role Modal -->
        <div class="modal-overlay" id="role-modal">
            <div class="modal" style="max-width: 500px;">
                <div class="modal-header">
                    <h3 class="modal-title" id="role-modal-title">Tambah Role Baru</h3>
                    <button class="btn-close" id="btn-close-role"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <input type="hidden" id="role-id">
                    <div class="form-group">
                        <label class="form-label">Nama Role</label>
                        <input type="text" class="form-control" id="role-name" placeholder="Contoh: Supervisor">
                    </div>
                    <div class="form-group mt-4">
                        <label class="form-label mb-2">Pilih Akses Menu yang Diizinkan:</label>
                        
                        <div class="d-flex flex-column gap-2" id="role-permissions-container">
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="dashboard" class="perm-checkbox"> Dashboard Eksekutif
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="pos" class="perm-checkbox"> Kasir (POS)
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="inventory" class="perm-checkbox"> Manajemen Inventaris
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="members" class="perm-checkbox"> Member & Loyalitas
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="top" class="perm-checkbox"> Pelanggan TOP
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="purchases" class="perm-checkbox"> Pembelian Supplier
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="returns" class="perm-checkbox"> Retur Barang
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="finance" class="perm-checkbox"> Keuangan & Laporan
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="employees" class="perm-checkbox"> Karyawan & Penggajian
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="users" class="perm-checkbox"> Administrasi User & Role
                            </label>
                            <label class="d-flex align-items-center gap-2">
                                <input type="checkbox" value="settings" class="perm-checkbox"> System Setting
                            </label>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary w-100" id="btn-save-role">Simpan Data Role</button>
                </div>
            </div>
        </div>
    `;

    // --- TAB LOGIC ---
    const segmentBtns = container.querySelectorAll('.segment-btn');
    segmentBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            segmentBtns.forEach(b => b.classList.remove('active'));
            container.querySelectorAll('.tab-pane').forEach(p => p.style.display = 'none');
            
            btn.classList.add('active');
            container.querySelector('#' + btn.getAttribute('data-target')).style.display = 'block';
        });
    });

    // --- USERS LOGIC ---
    const userTbody = container.querySelector('#user-tbody');
    
    function renderUserRows(items) {
        userTbody.innerHTML = items.map(item => {
            const role = roles.find(r => r.id === item.roleId);
            const roleName = role ? role.name : 'Unknown';
            return `
            <tr>
                <td class="text-semibold">${esc(item.name)}</td>
                <td><span class="text-muted">@</span>${esc(item.username)}</td>
                <td>
                    <span class="status-badge ${roleName === 'Superadmin' ? 'danger' : 'info'}">
                        ${esc(roleName)}
                    </span>
                </td>
                <td>
                    <span class="status-badge ${item.status === 'Aktif' ? 'success' : 'secondary'}">
                        ${esc(item.status || 'Aktif')}
                    </span>
                </td>
                <td>
                    <div class="d-flex gap-2">
                        <button class="btn btn-secondary btn-sm btn-edit-user" data-id="${item.id}" title="Edit Data"><i data-lucide="edit"></i></button>
                        ${item.username !== 'admin' ? 
                            `<button class="btn btn-secondary btn-sm text-danger btn-delete-user" data-id="${item.id}" title="Hapus User"><i data-lucide="trash-2"></i></button>` 
                            : ''
                        }
                    </div>
                </td>
            </tr>
        `}).join('');
        
        if (window.lucide) window.lucide.createIcons({root: userTbody});

        userTbody.querySelectorAll('.btn-edit-user').forEach(btn => {
            btn.addEventListener('click', () => openUserModal(btn.getAttribute('data-id')));
        });
        userTbody.querySelectorAll('.btn-delete-user').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                if (confirm('Yakin ingin menghapus pengguna ini?')) {
                    const success = await store.deleteUser(id);
                    if (success) {
                        window.showToast('User berhasil dihapus!', 'success');
                        refreshUserRows();
                    }
                }
            });
        });
    }

    // Tampilkan ulang daftar sesuai kata pencarian yang sedang aktif
    function refreshUserRows() {
        const query = container.querySelector('#search-user').value.toLowerCase();
        const filtered = users.filter(item => 
            item.name.toLowerCase().includes(query) || 
            item.username.toLowerCase().includes(query)
        );
        renderUserRows(filtered);
    }

    refreshUserRows();
    container.querySelector('#search-user').addEventListener('input', refreshUserRows);

    const userModal = container.querySelector('#user-modal');
    
    container.querySelector('#btn-add-user').addEventListener('click', () => {
        container.querySelector('#user-modal-title').textContent = 'Tambah User Baru';
        container.querySelector('#user-id').value = '';
        container.querySelector('#user-name').value = '';
        container.querySelector('#user-username').value = '';
        container.querySelector('#user-username').disabled = false;
        container.querySelector('#user-password').value = '';
        if(roles.length > 0) container.querySelector('#user-role').value = roles[0].id;
        container.querySelector('#user-role').disabled = false;
        container.querySelector('#user-status-group').style.display = 'none';
        userModal.classList.add('active');
    });

    function openUserModal(id) {
        const user = users.find(u => u.id === id);
        if (!user) return;
        
        container.querySelector('#user-modal-title').textContent = 'Edit Data User';
        container.querySelector('#user-id').value = user.id;
        container.querySelector('#user-name').value = user.name;
        container.querySelector('#user-username').value = user.username;
        
        if (user.username === 'admin') {
            container.querySelector('#user-username').disabled = true;
            container.querySelector('#user-role').disabled = true;
            container.querySelector('#user-status').disabled = true;
        } else {
            container.querySelector('#user-username').disabled = false;
            container.querySelector('#user-role').disabled = false;
            container.querySelector('#user-status').disabled = false;
        }
        
        container.querySelector('#user-password').value = '';
        container.querySelector('#user-role').value = user.roleId;
        container.querySelector('#user-status').value = user.status || 'Aktif';
        container.querySelector('#user-status-group').style.display = 'block';
        userModal.classList.add('active');
    }

    container.querySelector('#btn-close-user').addEventListener('click', () => userModal.classList.remove('active'));

    container.querySelector('#btn-save-user').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const id = container.querySelector('#user-id').value;
        const name = container.querySelector('#user-name').value.trim();
        const username = container.querySelector('#user-username').value.trim().toLowerCase();
        const password = container.querySelector('#user-password').value;
        const roleId = container.querySelector('#user-role').value;
        const status = container.querySelector('#user-status').value || 'Aktif';

        if (!name || !username || !roleId) {
            alert('Semua kolom (Nama, Username, Role) wajib diisi!');
            return;
        }
        if (username.includes(' ')) {
            alert('Username tidak boleh mengandung spasi!');
            return;
        }

        if (password && password.length < 6) {
            alert('Password minimal 6 karakter!');
            return;
        }

        if (id) {
            const updatePayload = { name, username, roleId, status };
            if (password) updatePayload.password = password;
            await store.updateUser(id, updatePayload);
            if(window.showToast) window.showToast('Data user diperbarui!', 'success');
        } else {
            if (users.find(u => u.username === username)) {
                alert('Username sudah digunakan oleh akun lain!');
                return;
            }
            if (!password) {
                alert('Password wajib diisi untuk user baru!');
                return;
            }
            await store.addUser({ name, username, password, roleId, status: 'Aktif' });
            if(window.showToast) window.showToast('User baru ditambahkan!', 'success');
        }
        userModal.classList.remove('active');
        refreshUserRows();
    }));

    // --- ROLES LOGIC ---
    const roleTbody = container.querySelector('#role-tbody');
    
    function renderRoleRows() {
        roleTbody.innerHTML = roles.map(r => {
            let perms = [];
            try { perms = JSON.parse(r.permissions); } catch(e) {}
            
            const badges = perms.map(p => `<span class="status-badge success" style="margin-right:4px; font-size:10px;">${esc(p.toUpperCase())}</span>`).join('');
            
            return `
            <tr>
                <td class="text-semibold">${esc(r.name)}</td>
                <td><div style="display:flex; flex-wrap:wrap; gap:4px;">${badges}</div></td>
                <td>
                    <div class="d-flex gap-2">
                        <button class="btn btn-secondary btn-sm btn-edit-role" data-id="${r.id}" title="Edit Role"><i data-lucide="edit"></i></button>
                        ${r.name !== 'Superadmin' ? 
                            `<button class="btn btn-secondary btn-sm text-danger btn-delete-role" data-id="${r.id}" title="Hapus Role"><i data-lucide="trash-2"></i></button>` 
                            : ''
                        }
                    </div>
                </td>
            </tr>
        `}).join('');
        
        if (window.lucide) window.lucide.createIcons({root: roleTbody});

        roleTbody.querySelectorAll('.btn-edit-role').forEach(btn => {
            btn.addEventListener('click', () => openRoleModal(btn.getAttribute('data-id')));
        });
        roleTbody.querySelectorAll('.btn-delete-role').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                if (confirm('Yakin ingin menghapus role ini? Pastikan tidak ada user yang sedang menggunakan role ini.')) {
                    const success = await store.deleteRole(id);
                    if (success) {
                        window.showToast('Role berhasil dihapus!', 'success');
                        refreshRoles();
                    }
                }
            });
        });
    }

    renderRoleRows();

    // Role berubah: perbarui daftar role, pilihan role, dan nama role di daftar user
    function refreshRoles() {
        renderRoleRows();
        container.querySelector('#user-role').innerHTML = roles.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
        refreshUserRows();
    }

    const roleModal = container.querySelector('#role-modal');
    
    container.querySelector('#btn-add-role').addEventListener('click', () => {
        container.querySelector('#role-modal-title').textContent = 'Tambah Role Baru';
        container.querySelector('#role-id').value = '';
        container.querySelector('#role-name').value = '';
        container.querySelector('#role-name').disabled = false;
        container.querySelectorAll('.perm-checkbox').forEach(cb => cb.checked = false);
        roleModal.classList.add('active');
    });

    function openRoleModal(id) {
        const role = roles.find(r => r.id === id);
        if (!role) return;
        
        container.querySelector('#role-modal-title').textContent = 'Edit Data Role';
        container.querySelector('#role-id').value = role.id;
        container.querySelector('#role-name').value = role.name;
        
        if (role.name === 'Superadmin') {
            container.querySelector('#role-name').disabled = true;
        } else {
            container.querySelector('#role-name').disabled = false;
        }
        
        let perms = [];
        try { perms = JSON.parse(role.permissions); } catch(e){}
        
        container.querySelectorAll('.perm-checkbox').forEach(cb => {
            cb.checked = perms.includes(cb.value);
        });
        
        roleModal.classList.add('active');
    }

    container.querySelector('#btn-close-role').addEventListener('click', () => roleModal.classList.remove('active'));

    container.querySelector('#btn-save-role').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        const id = container.querySelector('#role-id').value;
        const name = container.querySelector('#role-name').value.trim();
        
        const selectedPerms = [];
        container.querySelectorAll('.perm-checkbox:checked').forEach(cb => {
            selectedPerms.push(cb.value);
        });
        
        if (!name) {
            alert('Nama Role wajib diisi!');
            return;
        }

        const permissions = JSON.stringify(selectedPerms);

        if (id) {
            await store.updateRole(id, { name, permissions });
            if(window.showToast) window.showToast('Data role diperbarui!', 'success');
        } else {
            if (roles.find(r => r.name.toLowerCase() === name.toLowerCase())) {
                alert('Nama Role sudah ada!');
                return;
            }
            await store.addRole({ name, permissions });
            if(window.showToast) window.showToast('Role baru ditambahkan!', 'success');
        }
        roleModal.classList.remove('active');
        refreshRoles();
    }));

    if (window.lucide) window.lucide.createIcons({root: container});
    return container;
}
