// 同源部署时使用相对地址，兼容本地前后端分离部署
const API_BASE = (function () {
  if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) {
    const port = window.location.port;
    if (port === '3001' || port === '443' || port === '80' || port === '') {
      return window.location.origin + '/api';
    }
  }
  return 'http://localhost:3001/api';
})();

let currentUser = null;
let token = localStorage.getItem('token');

async function checkAuth() {
  if (token) {
    try {
      const res = await fetch(`${API_BASE}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        currentUser = await res.json();
        updateUserUI();
        document.dispatchEvent(new CustomEvent('gujian:auth-ready', { detail: { user: currentUser } }));
      } else {
        token = null;
        localStorage.removeItem('token');
      }
    } catch {
      token = null;
      localStorage.removeItem('token');
    }
  }
}

async function login(username, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (res.ok) {
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    updateUserUI();
    closeLoginModal();
    return { success: true };
  }
  return { success: false, error: data.error };
}

async function register(username, password, email) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, email })
  });
  const data = await res.json();
  if (res.ok) {
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    updateUserUI();
    closeLoginModal();
    return { success: true };
  }
  return { success: false, error: data.error };
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('token');
  updateUserUI();
}

// 全局 Auth 对象：兼容收藏等模块使用
window.Auth = {
  getCurrentUser: () => currentUser,
  isLoggedIn: () => !!currentUser,
  login,
  register,
  logout
};

function updateUserUI() {
  const userLinks = document.querySelectorAll('.user-link');
  const loginButtons = document.querySelectorAll('.login-btn');
  const logoutButtons = document.querySelectorAll('.logout-btn');
  const usernameElements = document.querySelectorAll('.username');
  
  if (currentUser) {
    userLinks.forEach(el => el.style.display = 'none');
    loginButtons.forEach(el => el.style.display = 'none');
    logoutButtons.forEach(el => el.style.display = 'inline-block');
    usernameElements.forEach(el => el.textContent = currentUser.username);
    showFavoritesPanel();
  } else {
    userLinks.forEach(el => el.style.display = 'inline-block');
    loginButtons.forEach(el => el.style.display = 'inline-block');
    logoutButtons.forEach(el => el.style.display = 'none');
    usernameElements.forEach(el => el.textContent = '');
    hideFavoritesPanel();
  }
}

function openLoginModal(mode = 'login') {
  const modal = document.createElement('div');
  modal.className = 'login-modal-overlay';
  modal.innerHTML = `
    <div class="login-modal">
      <div class="login-modal-header">
        <h2>${mode === 'login' ? '登录' : '注册'}</h2>
        <button class="login-modal-close" onclick="closeLoginModal()">&times;</button>
      </div>
      <div class="login-modal-body">
        <div class="login-error" id="loginError"></div>
        <div class="form-group">
          <label>用户名</label>
          <input type="text" id="loginUsername" placeholder="请输入用户名" />
        </div>
        <div class="form-group">
          <label>密码</label>
          <input type="password" id="loginPassword" placeholder="请输入密码" />
        </div>
        ${mode === 'register' ? `
        <div class="form-group">
          <label>邮箱</label>
          <input type="email" id="loginEmail" placeholder="请输入邮箱（可选）" />
        </div>
        ` : ''}
      </div>
      <div class="login-modal-footer">
        <button class="btn btn-secondary" onclick="toggleLoginMode()">
          ${mode === 'login' ? '注册新账号' : '已有账号，登录'}
        </button>
        <button class="btn btn-primary" onclick="submitAuth('${mode}')">
          ${mode === 'login' ? '登录' : '注册'}
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  document.body.style.overflow = 'hidden';
}

function closeLoginModal() {
  const overlay = document.querySelector('.login-modal-overlay');
  if (overlay) {
    overlay.remove();
    document.body.style.overflow = '';
  }
}

function toggleLoginMode() {
  const mode = document.querySelector('.login-modal h2').textContent === '登录' ? 'register' : 'login';
  closeLoginModal();
  openLoginModal(mode);
}

async function submitAuth(mode) {
  const username = document.getElementById('loginUsername').value;
  const password = document.getElementById('loginPassword').value;
  const email = mode === 'register' ? document.getElementById('loginEmail').value : '';
  
  if (!username || !password) {
    document.getElementById('loginError').textContent = '请填写用户名和密码';
    return;
  }
  
  const result = mode === 'login' 
    ? await login(username, password)
    : await register(username, password, email);
  
  if (!result.success) {
    document.getElementById('loginError').textContent = result.error;
  }
}

async function addFavorite(buildingId) {
  if (!token) {
    openLoginModal();
    return { success: false, error: '请先登录' };
  }
  
  const res = await fetch(`${API_BASE}/favorites/add/${buildingId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  return res.ok ? { success: true, added: data.added } : { success: false, error: data.error };
}

async function removeFavorite(buildingId) {
  if (!token) return { success: false, error: '请先登录' };
  
  const res = await fetch(`${API_BASE}/favorites/remove/${buildingId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  return res.ok ? { success: true } : { success: false, error: data.error };
}

async function checkFavorite(buildingId) {
  if (!token) return { isFavorite: false };
  
  const res = await fetch(`${API_BASE}/favorites/check/${buildingId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (res.ok) {
    const data = await res.json();
    return { isFavorite: data.isFavorite };
  }
  return { isFavorite: false };
}

async function getFavorites() {
  if (!token) return [];
  
  const res = await fetch(`${API_BASE}/favorites`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.ok ? await res.json() : [];
}

function showFavoritesPanel() {
  const panel = document.getElementById('favoritesPanel');
  if (panel) panel.style.display = 'block';
}

function hideFavoritesPanel() {
  const panel = document.getElementById('favoritesPanel');
  if (panel) panel.style.display = 'none';
}

async function loadFavorites() {
  const favorites = await getFavorites();
  const container = document.getElementById('favoritesList');
  if (container) {
    if (favorites.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: #888;">暂无收藏</p>';
    } else {
      container.innerHTML = favorites.map(f => `
        <div class="favorite-item">
          <span>${escapeHtml(f.name)}</span>
          <button onclick="removeFavorite(${f.id}); loadFavorites();">取消收藏</button>
        </div>
      `).join('');
    }
  }
}

function escapeHtml(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[m]);
}

document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
});

const authStyles = `
.login-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
}

.login-modal {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 400px;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
}

.login-modal-header {
  background: linear-gradient(135deg, #2d5f54 0%, #1f4a41 100%);
  color: white;
  padding: 1rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.login-modal-header h2 {
  margin: 0;
  font-family: 'Ma Shan Zheng', cursive;
}

.login-modal-close {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  padding: 0;
  line-height: 1;
}

.login-modal-body {
  padding: 1.5rem;
}

.login-error {
  color: #c25450;
  text-align: center;
  margin-bottom: 1rem;
}

.login-modal-body .form-group {
  margin-bottom: 1rem;
}

.login-modal-body label {
  display: block;
  margin-bottom: 0.5rem;
  color: #4a3728;
}

.login-modal-body input {
  width: 100%;
  padding: 0.8rem;
  border: 1px solid #d4c4a8;
  border-radius: 8px;
  font-family: 'Noto Serif SC', serif;
}

.login-modal-footer {
  padding: 1rem 1.5rem;
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  border-top: 1px solid #eee;
}

.login-modal-footer .btn {
  padding: 0.6rem 1.2rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-family: 'Noto Serif SC', serif;
  transition: all 0.3s;
}

.login-modal-footer .btn-primary {
  background: #2d5f54;
  color: white;
}

.login-modal-footer .btn-primary:hover {
  background: #1f4a41;
}

.login-modal-footer .btn-secondary {
  background: #e8dfd4;
  color: #2c1a0c;
}

.login-modal-footer .btn-secondary:hover {
  background: #d4c4a8;
}

.favorites-panel {
  background: #faf8f5;
  border-radius: 8px;
  padding: 1rem;
  margin-top: 1rem;
}

.favorites-panel h3 {
  margin: 0 0 1rem 0;
  color: #2c1a0c;
  font-size: 1rem;
}

.favorite-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem;
  border-bottom: 1px solid #e8dfd4;
}

.favorite-item:last-child {
  border-bottom: none;
}

.favorite-item button {
  background: none;
  border: none;
  color: #c25450;
  font-size: 0.8rem;
  cursor: pointer;
}

.favorite-item button:hover {
  text-decoration: underline;
}
`;

const styleSheet = document.createElement('style');
styleSheet.textContent = authStyles;
document.head.appendChild(styleSheet);
