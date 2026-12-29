// System Settings View
window.renderSettings = function() {
    const container = document.createElement('div');
    container.className = 'view-settings';

    container.innerHTML = `
        <div class="settings-page">
            <!-- WhatsApp Notification Section -->
            <div class="card mb-4">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <div class="d-flex align-items-center gap-3">
                        <div class="icon-wrapper icon-wrapper-success">
                            <i data-lucide="message-circle"></i>
                        </div>
                        <div>
                            <h3 class="card-title mb-0">Notifikasi WhatsApp</h3>
                            <p class="text-muted text-sm mb-0">Kirim peringatan otomatis saat stok barang menipis</p>
                        </div>
                    </div>
                    <label class="toggle-switch">
                        <input type="checkbox" id="wa-enabled-toggle">
                        <span class="toggle-slider"></span>
                    </label>
                </div>
                <div class="card-body" id="wa-settings-body">
                    <div class="settings-status mb-4" id="wa-status">
                        <i data-lucide="loader" class="spin"></i>
                        <span>Memuat pengaturan...</span>
                    </div>

                    <div class="settings-form" id="wa-form" style="display:none;">
                        <div class="settings-info-banner mb-4">
                            <i data-lucide="info"></i>
                            <div>
                                <strong>Cara mendapatkan API Key CallMeBot:</strong>
                                <ol class="mt-2 mb-0">
                                    <li>Simpan nomor <strong>+34 694 25 79 52</strong> di kontak HP Anda.</li>
                                    <li>Kirim pesan WhatsApp ke nomor tersebut: <code>I allow callmebot to send me messages</code></li>
                                    <li>Bot akan membalas dengan API Key Anda.</li>
                                </ol>
                            </div>
                        </div>

                        <div class="form-grid-2">
                            <div class="form-group">
                                <label class="form-label">Nomor WhatsApp</label>
                                <div class="input-icon">
                                    <i data-lucide="phone"></i>
                                    <input type="text" class="form-control" id="wa-phone" placeholder="+6281234567890">
                                </div>
                                <small class="text-muted">Format internasional, contoh: +6281234567890</small>
                            </div>
                            <div class="form-group">
                                <label class="form-label">API Key CallMeBot</label>
                                <div class="input-icon">
                                    <i data-lucide="key"></i>
                                    <input type="text" class="form-control" id="wa-api-key" placeholder="Masukkan API Key">
                                </div>
                            </div>
                        </div>

                        <div class="form-group mb-4">
                            <label class="form-label">Batas Stok Minimum (Threshold)</label>
                            <div class="d-flex align-items-center gap-3">
                                <input type="number" class="form-control" id="wa-threshold" placeholder="5" min="1" max="100" style="max-width: 120px;">
                                <span class="text-muted text-sm">Notifikasi dikirim jika stok turun di bawah angka ini.</span>
                            </div>
                        </div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-primary" id="btn-save-wa">
                                <i data-lucide="save"></i> Simpan Pengaturan
                            </button>
                            <button class="btn btn-secondary" id="btn-test-wa">
                                <i data-lucide="send"></i> Kirim Pesan Tes
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Telegram Notification Section -->
            <div class="card mb-4">
                <div class="card-header d-flex justify-content-between align-items-center">
                    <div class="d-flex align-items-center gap-3">
                        <div class="icon-wrapper icon-wrapper-info">
                            <i data-lucide="send"></i>
                        </div>
                        <div>
                            <h3 class="card-title mb-0">Notifikasi Telegram</h3>
                            <p class="text-muted text-sm mb-0">Kirim peringatan stok menipis via Telegram Bot</p>
                        </div>
                    </div>
                    <label class="toggle-switch">
                        <input type="checkbox" id="tg-enabled-toggle">
                        <span class="toggle-slider"></span>
                    </label>
                </div>
                <div class="card-body" id="tg-settings-body">
                    <div class="settings-status mb-4" id="tg-status">
                        <i data-lucide="loader" class="spin"></i>
                        <span>Memuat pengaturan...</span>
                    </div>

                    <div class="settings-form" id="tg-form" style="display:none;">
                        <div class="settings-info-banner mb-4">
                            <i data-lucide="info"></i>
                            <div>
                                <strong>Cara mendapatkan Token & Chat ID Telegram:</strong>
                                <ol class="mt-2 mb-0">
                                    <li>Cari <strong>@BotFather</strong> di Telegram, ketik <code>/newbot</code> untuk membuat Bot dan mendapatkan <strong>Bot Token</strong>.</li>
                                    <li>Cari <strong>@userinfobot</strong> di Telegram, ketik <code>/start</code> untuk mendapatkan <strong>Chat ID</strong> (berupa angka).</li>
                                </ol>
                            </div>
                        </div>

                        <div class="form-grid-2">
                            <div class="form-group">
                                <label class="form-label">Bot Token</label>
                                <div class="input-icon">
                                    <i data-lucide="key"></i>
                                    <input type="text" class="form-control" id="tg-token" placeholder="123456789:ABCdefGHIjklMNOpqrSTU">
                                </div>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Chat ID Tujuan</label>
                                <div class="input-icon">
                                    <i data-lucide="hash"></i>
                                    <input type="text" class="form-control" id="tg-chat-id" placeholder="987654321">
                                </div>
                            </div>
                        </div>

                        <div class="form-group mb-4">
                            <label class="form-label">Batas Stok Minimum (Threshold)</label>
                            <div class="d-flex align-items-center gap-3">
                                <input type="number" class="form-control" id="tg-threshold" placeholder="5" min="1" max="100" style="max-width: 120px;">
                                <span class="text-muted text-sm">Notifikasi dikirim jika stok turun di bawah angka ini.</span>
                            </div>
                        </div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-primary" id="btn-save-tg">
                                <i data-lucide="save"></i> Simpan Pengaturan
                            </button>
                            <button class="btn btn-secondary" id="btn-test-tg">
                                <i data-lucide="send"></i> Kirim Pesan Tes
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Backup Section -->
            <div class="card mb-4">
                <div class="card-header">
                    <div class="d-flex align-items-center gap-3">
                        <div class="icon-wrapper icon-wrapper-success">
                            <i data-lucide="database-backup"></i>
                        </div>
                        <div>
                            <h3 class="card-title mb-0">Backup Data</h3>
                            <p class="text-muted text-sm mb-0">Dibuat otomatis tiap 3 jam selama aplikasi menyala, disimpan 30 hari</p>
                        </div>
                    </div>
                    <button class="btn btn-primary" id="btn-backup-now"><i data-lucide="save"></i> Backup Sekarang</button>
                </div>
                <div class="card-body">
                    <div class="info-grid mb-4" id="backup-info"></div>
                    <div class="form-group">
                        <label class="form-label" for="backup-folder">Folder Kedua</label>
                        <input type="text" class="form-control" id="backup-folder" placeholder="Contoh: E:\\Backup Toko">
                        <small class="text-muted">Salinan tambahan di OneDrive atau flashdisk, untuk berjaga-jaga kalau laptopnya rusak.</small>
                    </div>
                    <div class="d-flex gap-2">
                        <button class="btn btn-secondary" id="btn-save-backup-folder">Simpan Folder</button>
                        <button class="btn btn-secondary" id="btn-off-backup-folder">Matikan Folder Kedua</button>
                    </div>
                </div>
            </div>

            <!-- App Info Section -->
            <div class="card">
                <div class="card-header">
                    <div class="d-flex align-items-center gap-3">
                        <div class="icon-wrapper icon-wrapper-info">
                            <i data-lucide="info"></i>
                        </div>
                        <div>
                            <h3 class="card-title mb-0">Informasi Aplikasi</h3>
                            <p class="text-muted text-sm mb-0">Detail tentang sistem ini</p>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div class="info-grid">
                        <div class="info-item">
                            <span class="info-label">Nama Aplikasi</span>
                            <span class="info-value">${window.STORE_NAME} - POS & Inventaris</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Versi</span>
                            <span class="info-value">1.0.0</span>
                        </div>
                        <div class="info-item">
                            <span class="info-label">Developer</span>
                            <span class="info-value">aboe27</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Load settings from API
    async function loadSettings() {
        try {
            const res = await apiFetch(`${API_URL}/settings`);
            const settings = await res.json();

            const toggle = container.querySelector('#wa-enabled-toggle');
            const phone = container.querySelector('#wa-phone');
            const apiKey = container.querySelector('#wa-api-key');
            const threshold = container.querySelector('#wa-threshold');
            const form = container.querySelector('#wa-form');
            const status = container.querySelector('#wa-status');

            toggle.checked = settings.wa_enabled === 'true';
            phone.value = settings.wa_phone || '';
            apiKey.value = settings.wa_api_key || '';
            threshold.value = settings.wa_threshold || '5';

            status.style.display = 'none';
            form.style.display = toggle.checked ? 'block' : 'none';
            
            // Telegram settings
            const tgToggle = container.querySelector('#tg-enabled-toggle');
            const tgToken = container.querySelector('#tg-token');
            const tgChatId = container.querySelector('#tg-chat-id');
            const tgThreshold = container.querySelector('#tg-threshold');
            const tgForm = container.querySelector('#tg-form');
            const tgStatus = container.querySelector('#tg-status');

            tgToggle.checked = settings.telegram_enabled === 'true';
            tgToken.value = settings.telegram_token || '';
            tgChatId.value = settings.telegram_chat_id || '';
            tgThreshold.value = settings.telegram_threshold || '5';

            tgStatus.style.display = 'none';
            tgForm.style.display = tgToggle.checked ? 'block' : 'none';

        } catch (e) {
            const status = container.querySelector('#wa-status');
            status.innerHTML = `<i data-lucide="alert-triangle"></i><span>Gagal memuat pengaturan. Pastikan server backend aktif.</span>`;
            status.className = 'settings-status settings-status-error mb-4';
            if (window.lucide) window.lucide.createIcons({ root: status });
            
            const tgStatus = container.querySelector('#tg-status');
            tgStatus.innerHTML = `<i data-lucide="alert-triangle"></i><span>Gagal memuat pengaturan. Pastikan server backend aktif.</span>`;
            tgStatus.className = 'settings-status settings-status-error mb-4';
            if (window.lucide) window.lucide.createIcons({ root: tgStatus });
        }
    }

    loadSettings();

    // Backup data
    const backupTime = date => date ? new Date(date).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }) : 'Belum ada';

    function showBackup(b) {
        const row = (label, value, bad) => `
            <div class="info-item">
                <span class="info-label">${label}</span>
                <span class="info-value ${bad ? 'text-danger' : ''}" style="overflow-wrap: anywhere;">${esc(value)}</span>
            </div>`;
        container.querySelector('#backup-info').innerHTML =
            row('Backup terakhir', b.error || backupTime(b.lastAt), b.error) +
            row('Disimpan di', `${b.folder} (${b.count} file)`) +
            row('Folder kedua', b.secondError || (b.second ? `Terakhir ${backupTime(b.secondLastAt)}` : 'Tidak dipakai'), b.secondError);
        container.querySelector('#backup-folder').value = b.second;
        container.querySelector('#btn-off-backup-folder').disabled = !b.second;
    }

    async function callBackup(method, body) {
        try {
            const res = await apiFetch(`${API_URL}/backup`, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: body && JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) return window.showToast(data.error || 'Gagal memproses backup.', 'error');
            showBackup(data);
            if (method === 'GET') return;
            window.store.data.backupWarning = data.error || data.secondError;
            window.app?.updateNotifications();
            if (data.error || data.secondError) window.showToast(data.error || data.secondError, 'error');
            else window.showToast('Backup berhasil dibuat.', 'success');
        } catch (e) {
            window.showToast('Gagal menghubungi server.', 'error');
        }
    }

    callBackup('GET');
    const onBackupClick = (id, action) => container.querySelector(id).addEventListener('click', e => window.runOnce(e.currentTarget, action));
    onBackupClick('#btn-backup-now', () => callBackup('POST'));
    onBackupClick('#btn-save-backup-folder', () => callBackup('PUT', { folder: container.querySelector('#backup-folder').value }));
    onBackupClick('#btn-off-backup-folder', () => callBackup('PUT', { folder: 'off' }));

    // Form (dan tombol Simpan) tersembunyi saat sakelar mati, jadi langsung simpan di sini
    async function turnOff(toggle, form, key, name) {
        try {
            const res = await apiFetch(`${API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ [key]: 'false' })
            });
            if (!res.ok) throw new Error();
            window.showToast(`Notifikasi ${name} dimatikan.`, 'success');
        } catch (e) {
            toggle.checked = true;
            form.style.display = 'block';
            window.showToast(`Gagal mematikan notifikasi ${name}.`, 'error');
        }
    }

    // Toggle WA enabled
    container.querySelector('#wa-enabled-toggle').addEventListener('change', (e) => {
        const form = container.querySelector('#wa-form');
        form.style.display = e.target.checked ? 'block' : 'none';
        if (!e.target.checked) turnOff(e.target, form, 'wa_enabled', 'WhatsApp');
    });

    // Save settings
    container.querySelector('#btn-save-wa').addEventListener('click', async () => {
        const btn = container.querySelector('#btn-save-wa');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader" class="spin"></i> Menyimpan...';
        btn.disabled = true;

        const payload = {
            wa_enabled: container.querySelector('#wa-enabled-toggle').checked ? 'true' : 'false',
            wa_phone: container.querySelector('#wa-phone').value.trim(),
            wa_api_key: container.querySelector('#wa-api-key').value.trim(),
            wa_threshold: container.querySelector('#wa-threshold').value || '5'
        };

        try {
            const res = await apiFetch(`${API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                window.showToast('Pengaturan berhasil disimpan!', 'success');
            } else {
                window.showToast('Gagal menyimpan pengaturan.', 'error');
            }
        } catch (e) {
            window.showToast('Gagal menghubungi server.', 'error');
        } finally {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            if (window.lucide) window.lucide.createIcons({ root: btn });
        }
    });

    // Test WA
    container.querySelector('#btn-test-wa').addEventListener('click', async () => {
        const btn = container.querySelector('#btn-test-wa');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader" class="spin"></i> Mengirim...';
        btn.disabled = true;

        // Save first, then test
        const payload = {
            wa_enabled: container.querySelector('#wa-enabled-toggle').checked ? 'true' : 'false',
            wa_phone: container.querySelector('#wa-phone').value.trim(),
            wa_api_key: container.querySelector('#wa-api-key').value.trim(),
            wa_threshold: container.querySelector('#wa-threshold').value || '5'
        };

        try {
            await apiFetch(`${API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const res = await apiFetch(`${API_URL}/settings/test-wa`, { method: 'POST' });
            const data = await res.json();

            if (res.ok) {
                window.showToast(data.message || 'Pesan tes berhasil dikirim! Cek WhatsApp Anda.', 'success');
            } else {
                window.showToast(data.error || 'Gagal mengirim pesan tes.', 'error');
            }
        } catch (e) {
            window.showToast('Gagal menghubungi server.', 'error');
        } finally {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            if (window.lucide) window.lucide.createIcons({ root: btn });
        }
    });

    // Toggle TG enabled
    container.querySelector('#tg-enabled-toggle').addEventListener('change', (e) => {
        const form = container.querySelector('#tg-form');
        form.style.display = e.target.checked ? 'block' : 'none';
        if (!e.target.checked) turnOff(e.target, form, 'telegram_enabled', 'Telegram');
    });

    // Save settings TG
    container.querySelector('#btn-save-tg').addEventListener('click', async () => {
        const btn = container.querySelector('#btn-save-tg');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader" class="spin"></i> Menyimpan...';
        btn.disabled = true;

        const payload = {
            telegram_enabled: container.querySelector('#tg-enabled-toggle').checked ? 'true' : 'false',
            telegram_token: container.querySelector('#tg-token').value.trim(),
            telegram_chat_id: container.querySelector('#tg-chat-id').value.trim(),
            telegram_threshold: container.querySelector('#tg-threshold').value || '5'
        };

        try {
            const res = await apiFetch(`${API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                window.showToast('Pengaturan Telegram berhasil disimpan!', 'success');
            } else {
                window.showToast('Gagal menyimpan pengaturan.', 'error');
            }
        } catch (e) {
            window.showToast('Gagal menghubungi server.', 'error');
        } finally {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            if (window.lucide) window.lucide.createIcons({ root: btn });
        }
    });

    // Test TG
    container.querySelector('#btn-test-tg').addEventListener('click', async () => {
        const btn = container.querySelector('#btn-test-tg');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader" class="spin"></i> Mengirim...';
        btn.disabled = true;

        // Save first, then test
        const payload = {
            telegram_enabled: container.querySelector('#tg-enabled-toggle').checked ? 'true' : 'false',
            telegram_token: container.querySelector('#tg-token').value.trim(),
            telegram_chat_id: container.querySelector('#tg-chat-id').value.trim(),
            telegram_threshold: container.querySelector('#tg-threshold').value || '5'
        };

        try {
            await apiFetch(`${API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const res = await apiFetch(`${API_URL}/settings/test-tg`, { method: 'POST' });
            const data = await res.json();

            if (res.ok) {
                window.showToast(data.message || 'Pesan tes berhasil dikirim! Cek Telegram Anda.', 'success');
            } else {
                window.showToast(data.error || 'Gagal mengirim pesan tes.', 'error');
            }
        } catch (e) {
            window.showToast('Gagal menghubungi server.', 'error');
        } finally {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            if (window.lucide) window.lucide.createIcons({ root: btn });
        }
    });

    return container;
};
