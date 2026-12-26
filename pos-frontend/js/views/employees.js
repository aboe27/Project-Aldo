window.renderEmployees = function renderEmployees() {
    const store = window.store;
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const container = document.createElement('div');

    container.innerHTML = `
        <div class="card mb-4 p-2">
            <div class="segment-control" style="max-width: 400px; margin: 0 auto;">
                <button class="segment-btn active" data-target="tab-employees">Daftar Karyawan</button>
                <button class="segment-btn" data-target="tab-salaries">Penggajian</button>
            </div>
        </div>

        <!-- TAB DAFTAR KARYAWAN -->
        <div id="tab-employees" class="tab-pane">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Daftar Karyawan</h3>
                    <button class="btn btn-primary" id="btn-add-employee">
                        <i data-lucide="user-plus"></i> Tambah Karyawan
                    </button>
                </div>
                <div class="mb-4">
                    <div class="input-icon" style="max-width: 300px;">
                        <i data-lucide="search"></i>
                        <input type="search" class="form-control" placeholder="Cari nama atau jabatan..." id="search-employee" autocomplete="off">
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Nama</th>
                                <th>Jabatan</th>
                                <th>No. Telepon</th>
                                <th>Mulai Kerja</th>
                                <th>Gaji Pokok</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="employee-tbody"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- TAB PENGGAJIAN -->
        <div id="tab-salaries" class="tab-pane" style="display: none;">
            <div class="card">
                <div class="card-header flex-wrap gap-3">
                    <div>
                        <h3 class="card-title">Penggajian Karyawan</h3>
                        <div class="text-sm text-muted" id="salary-summary"></div>
                    </div>
                    <input type="month" class="form-control" id="salary-period" value="${thisMonth}" style="width: 200px;" aria-label="Bulan gaji">
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Nama</th>
                                <th>Gaji Pokok</th>
                                <th>Bonus</th>
                                <th>Potongan</th>
                                <th>Total Diterima</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="salary-tbody"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- Tambah/Edit Karyawan -->
        <div class="modal-overlay" id="employee-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title" id="employee-modal-title">Tambah Karyawan</h3>
                    <button class="btn-close" id="btn-close-employee"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label" for="employee-name">Nama Lengkap</label>
                        <input type="text" class="form-control" id="employee-name">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="employee-position">Jabatan</label>
                        <input type="text" class="form-control" id="employee-position" placeholder="Contoh: Kasir">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="employee-phone">No. Telepon (Opsional)</label>
                        <input type="text" class="form-control" id="employee-phone" placeholder="08...">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="employee-join">Mulai Kerja</label>
                        <input type="date" class="form-control" id="employee-join">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="employee-salary">Gaji Pokok per Bulan (Rp)</label>
                        <input type="text" inputmode="numeric" class="form-control input-rupiah" id="employee-salary" placeholder="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="employee-status">Status</label>
                        <select class="form-control" id="employee-status">
                            <option value="Aktif">Aktif</option>
                            <option value="Nonaktif">Nonaktif</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-employee">Simpan Karyawan</button>
                </div>
            </div>
        </div>

        <!-- Bayar Gaji -->
        <div class="modal-overlay" id="salary-modal">
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">Bayar Gaji</h3>
                    <button class="btn-close" id="btn-close-salary"><i data-lucide="x"></i></button>
                </div>
                <div class="modal-body">
                    <p class="text-sm text-muted mb-4">Gaji <strong id="salary-name"></strong> untuk <strong id="salary-month"></strong>.</p>
                    <div class="form-group">
                        <label class="form-label">Gaji Pokok</label>
                        <div class="text-semibold" id="salary-base"></div>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="salary-bonus">Bonus / Lembur (Rp)</label>
                        <input type="text" inputmode="numeric" class="form-control input-rupiah" id="salary-bonus" placeholder="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="salary-deduction">Potongan (Rp)</label>
                        <input type="text" inputmode="numeric" class="form-control input-rupiah" id="salary-deduction" placeholder="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="salary-note">Catatan (Opsional)</label>
                        <input type="text" class="form-control" id="salary-note">
                    </div>
                    <div class="d-flex justify-content-between align-items-center">
                        <span>Total Diterima:</span>
                        <span class="text-xl text-bold" id="salary-total">Rp 0</span>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" id="btn-save-salary">Bayar Gaji</button>
                </div>
            </div>
        </div>
    `;

    const $ = selector => container.querySelector(selector);
    const readRupiah = input => parseInt(input.value.replace(/[^0-9]/g, ''), 10) || 0;
    const monthName = period => {
        const [year, month] = period.split('-').map(Number);
        return new Date(year, month - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    };

    container.querySelectorAll('.input-rupiah').forEach(input => input.addEventListener('input', () => {
        const value = readRupiah(input);
        input.value = value ? value.toLocaleString('id-ID') : '';
    }));

    // --- TAB ---
    const segmentBtns = container.querySelectorAll('.segment-btn');
    segmentBtns.forEach(btn => btn.addEventListener('click', () => {
        segmentBtns.forEach(b => {
            b.classList.toggle('active', b === btn);
            $('#' + b.dataset.target).style.display = b === btn ? 'block' : 'none';
        });
    }));

    // --- DAFTAR KARYAWAN ---
    function renderEmployeeRows() {
        const query = $('#search-employee').value.toLowerCase();
        const items = store.getEmployees().filter(e =>
            e.name.toLowerCase().includes(query) || e.position.toLowerCase().includes(query));
        const tbody = $('#employee-tbody');

        tbody.innerHTML = items.map(e => `
            <tr>
                <td class="text-semibold">${esc(e.name)}</td>
                <td>${esc(e.position)}</td>
                <td>${esc(e.phone || '-')}</td>
                <td>${esc(e.joinDate.split('-').reverse().join('/'))}</td>
                <td>${window.formatCurrency(e.baseSalary)}</td>
                <td><span class="status-badge ${e.status === 'Aktif' ? 'success' : 'danger'}">${esc(e.status)}</span></td>
                <td>
                    <div class="d-flex gap-2">
                        <button class="btn btn-secondary btn-sm btn-edit" data-id="${e.id}" title="Edit"><i data-lucide="edit"></i></button>
                        <button class="btn btn-secondary btn-sm text-danger btn-delete" data-id="${e.id}" title="Hapus"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="7" class="text-center text-muted p-4">Belum ada karyawan / data tidak ditemukan.</td></tr>';

        const find = btn => items.find(e => e.id === btn.dataset.id);
        tbody.querySelectorAll('.btn-edit').forEach(btn => btn.addEventListener('click', () => openEmployeeModal(find(btn))));
        tbody.querySelectorAll('.btn-delete').forEach(btn => btn.addEventListener('click', () => window.runOnce(btn, async () => {
            if (!confirm(`Hapus karyawan ${find(btn).name}?`)) return;
            await store.deleteEmployee(btn.dataset.id);
            window.showToast('Karyawan dihapus!', 'success');
        })));
        if (window.lucide) window.lucide.createIcons({ root: tbody });
    }
    $('#search-employee').addEventListener('input', renderEmployeeRows);

    const employeeModal = $('#employee-modal');
    let editingId = null;

    function openEmployeeModal(employee) {
        editingId = employee ? employee.id : null;
        $('#employee-modal-title').textContent = employee ? 'Edit Karyawan' : 'Tambah Karyawan';
        $('#employee-name').value = employee ? employee.name : '';
        $('#employee-position').value = employee ? employee.position : '';
        $('#employee-phone').value = employee ? employee.phone : '';
        $('#employee-join').value = employee ? employee.joinDate : `${thisMonth}-${String(now.getDate()).padStart(2, '0')}`;
        $('#employee-salary').value = employee ? employee.baseSalary.toLocaleString('id-ID') : '';
        $('#employee-status').value = employee ? employee.status : 'Aktif';
        employeeModal.classList.add('active');
    }

    $('#btn-add-employee').addEventListener('click', () => openEmployeeModal(null));
    $('#btn-close-employee').addEventListener('click', () => employeeModal.classList.remove('active'));
    $('#btn-save-employee').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        await store.saveEmployee(editingId, {
            name: $('#employee-name').value,
            position: $('#employee-position').value,
            phone: $('#employee-phone').value,
            joinDate: $('#employee-join').value,
            baseSalary: readRupiah($('#employee-salary')),
            status: $('#employee-status').value
        });
        employeeModal.classList.remove('active');
        window.showToast('Data karyawan disimpan!', 'success');
    }));

    // --- PENGGAJIAN ---
    function renderSalaryRows() {
        const period = $('#salary-period').value;
        const salaries = store.getSalaries().filter(s => s.period === period);
        // Karyawan yang sudah digaji bulan itu, ditambah karyawan aktif yang sudah mulai bekerja
        const rows = store.getEmployees()
            .map(employee => ({ employee, salary: salaries.find(s => s.employeeId === employee.id) }))
            .filter(({ employee, salary }) => salary ||
                (period && employee.status === 'Aktif' && employee.joinDate.slice(0, 7) <= period));

        const paid = salaries.reduce((sum, s) => sum + s.total, 0);
        const unpaid = rows.filter(r => !r.salary).length;
        $('#salary-summary').textContent = `Sudah dibayar ${window.formatCurrency(paid)}, ${unpaid} karyawan belum digaji.`;

        const tbody = $('#salary-tbody');
        tbody.innerHTML = rows.map(({ employee, salary }) => `
            <tr>
                <td>
                    <div class="text-semibold">${esc(employee.name)}</div>
                    <div class="text-xs text-muted">${esc(employee.position)}</div>
                </td>
                <td>${window.formatCurrency(salary ? salary.baseSalary : employee.baseSalary)}</td>
                <td>${salary ? window.formatCurrency(salary.bonus) : '-'}</td>
                <td>${salary ? window.formatCurrency(salary.deduction) : '-'}</td>
                <td class="text-semibold">${salary ? window.formatCurrency(salary.total) : '-'}</td>
                <td>
                    ${salary
                        ? `<span class="status-badge success">Dibayar ${new Date(salary.date).toLocaleDateString('id-ID')}</span>
                           ${salary.note ? `<div class="text-xs text-muted">${esc(salary.note)}</div>` : ''}`
                        : '<span class="status-badge warning">Belum dibayar</span>'}
                </td>
                <td>
                    ${salary
                        ? `<button class="btn btn-secondary btn-sm btn-cancel-salary" data-id="${salary.id}">Batalkan</button>`
                        : `<button class="btn btn-primary btn-sm btn-pay-salary" data-id="${employee.id}">Bayar</button>`}
                </td>
            </tr>
        `).join('') || '<tr><td colspan="7" class="text-center text-muted p-4">Tidak ada karyawan untuk bulan ini.</td></tr>';

        tbody.querySelectorAll('.btn-pay-salary').forEach(btn => btn.addEventListener('click', () =>
            openSalaryModal(rows.find(r => r.employee.id === btn.dataset.id).employee, period)));
        tbody.querySelectorAll('.btn-cancel-salary').forEach(btn => btn.addEventListener('click', () => window.runOnce(btn, async () => {
            const { employee, salary } = rows.find(r => r.salary && r.salary.id === btn.dataset.id);
            if (!confirm(`Batalkan gaji ${employee.name} sebesar ${window.formatCurrency(salary.total)}? Catatan pengeluarannya ikut dihapus.`)) return;
            await store.cancelSalary(salary.id);
            window.showToast('Pembayaran gaji dibatalkan!', 'success');
        })));
    }
    $('#salary-period').addEventListener('change', renderSalaryRows);

    const salaryModal = $('#salary-modal');
    let payTarget = null; // { employee, period }
    const salaryTotal = () => payTarget.employee.baseSalary + readRupiah($('#salary-bonus')) - readRupiah($('#salary-deduction'));
    const showSalaryTotal = () => { $('#salary-total').textContent = window.formatCurrency(salaryTotal()); };

    function openSalaryModal(employee, period) {
        payTarget = { employee, period };
        $('#salary-name').textContent = employee.name;
        $('#salary-month').textContent = monthName(period);
        $('#salary-base').textContent = window.formatCurrency(employee.baseSalary);
        ['#salary-bonus', '#salary-deduction', '#salary-note'].forEach(id => { $(id).value = ''; });
        showSalaryTotal();
        salaryModal.classList.add('active');
    }

    $('#salary-bonus').addEventListener('input', showSalaryTotal);
    $('#salary-deduction').addEventListener('input', showSalaryTotal);
    $('#btn-close-salary').addEventListener('click', () => salaryModal.classList.remove('active'));
    $('#btn-save-salary').addEventListener('click', (e) => window.runOnce(e.currentTarget, async () => {
        if (salaryTotal() <= 0) return window.showToast('Potongan melebihi gaji!', 'warning');
        await store.paySalary({
            employeeId: payTarget.employee.id,
            period: payTarget.period,
            bonus: readRupiah($('#salary-bonus')),
            deduction: readRupiah($('#salary-deduction')),
            note: $('#salary-note').value
        });
        salaryModal.classList.remove('active');
        window.showToast('Gaji berhasil dibayar!', 'success');
    }));

    function renderAll() {
        renderEmployeeRows();
        renderSalaryRows();
    }
    renderAll();

    const unsubscribe = store.subscribe(() => {
        if (!container.isConnected) return unsubscribe(); // halaman sudah ditinggalkan
        renderAll();
    });

    if (window.lucide) window.lucide.createIcons({ root: container });
    return container;
};
