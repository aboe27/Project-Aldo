// API-based Authentication Manager
// API_URL is already defined in store.js

class Auth {
    constructor() {
        this.loginContainer = document.getElementById('login-container');
        this.appContainer = document.getElementById('app-container');
        this.loginForm = document.getElementById('login-form');
        this.loginError = document.getElementById('login-error');
        this.logoutBtn = document.querySelector('.btn-logout');
        
        this.init();
    }

    init() {
        this.checkAuth();

        if (this.loginForm) {
            this.loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }

        if (this.logoutBtn) {
            this.logoutBtn.addEventListener('click', () => {
                this.handleLogout();
            });
        }
    }

    checkAuth() {
        const activeUserStr = sessionStorage.getItem('activeUser');
        if (activeUserStr && sessionStorage.getItem('authToken')) {
            const user = JSON.parse(activeUserStr);
            this.showApp(user);
        } else {
            this.showLogin();
        }
    }

    async handleLogin() {
        const usernameInput = document.getElementById('login-username').value.trim().toLowerCase();
        const passwordInput = document.getElementById('login-password').value;

        // Reset error
        this.loginError.style.display = 'none';

        const btnLogin = document.getElementById('btn-login');
        const originalText = btnLogin.innerHTML;
        btnLogin.innerHTML = 'Memproses...';
        btnLogin.disabled = true;

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: usernameInput, password: passwordInput })
            });

            if (!res.ok) {
                const err = await res.json();
                this.loginError.textContent = err.error || 'Username atau password salah!';
                this.loginError.style.display = 'block';
            } else {
                const user = await res.json();
                // Success
                sessionStorage.setItem('authToken', user.token);
                sessionStorage.setItem('activeUser', JSON.stringify({
                    id: user.id,
                    name: user.name,
                    username: user.username,
                    role: user.role
                }));
                
                document.getElementById('login-password').value = '';
                this.showApp(user);
            }
        } catch (error) {
            this.loginError.textContent = 'Gagal terhubung ke server Backend!';
            this.loginError.style.display = 'block';
        } finally {
            btnLogin.innerHTML = originalText;
            btnLogin.disabled = false;
        }
    }

    handleLogout() {
        sessionStorage.removeItem('activeUser');
        sessionStorage.removeItem('authToken');
        window.store.clear();
        this.showLogin();
        window.location.hash = '#/dashboard';
    }

    showApp(user) {
        this.loginContainer.style.display = 'none';
        this.appContainer.style.display = 'flex';
        
        const nameEl = document.querySelector('.user-info .name');
        const roleEl = document.querySelector('.user-info .role');
        
        if (nameEl && roleEl) {
            nameEl.textContent = user.name;
            roleEl.textContent = user.role ? user.role.name : '-';
        }

        if (window.lucide) {
            window.lucide.createIcons();
        }

        // Wait for store to fetch data before navigating
        if (window.store && typeof window.store.fetchAll === 'function') {
            window.store.fetchAll().then(() => window.app && window.app.handleRoute());
        }
    }

    showLogin() {
        this.loginContainer.style.display = 'flex';
        this.appContainer.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.auth = new Auth();
});
