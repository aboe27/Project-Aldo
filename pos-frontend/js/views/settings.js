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
                            <span class="info-value">ALDO PLASTIK - POS & Inventaris</span>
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
            const res = await fetch(`${API_URL}/settings`);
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
        } catch (e) {
            const status = container.querySelector('#wa-status');
            status.innerHTML = `<i data-lucide="alert-triangle"></i><span>Gagal memuat pengaturan. Pastikan server backend aktif.</span>`;
            status.className = 'settings-status settings-status-error mb-4';
            if (window.lucide) window.lucide.createIcons({ root: status });
        }
    }

    loadSettings();

    // Toggle WA enabled
    container.querySelector('#wa-enabled-toggle').addEventListener('change', (e) => {
        const form = container.querySelector('#wa-form');
        form.style.display = e.target.checked ? 'block' : 'none';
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
            const res = await fetch(`${API_URL}/settings`, {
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
            await fetch(`${API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const res = await fetch(`${API_URL}/settings/test-wa`, { method: 'POST' });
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

    return container;
};
