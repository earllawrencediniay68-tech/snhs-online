// ============================================================
//  Sulangon NHS Enrollment System — Main Scripts
// ============================================================

const API_BASE = '../backend';

// ── Toast Notification System ────────────────────────────
const Toast = {
  container: null,

  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', duration = 4000) {
    this.init();
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
    this.container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all .3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  success: (msg) => Toast.show(msg, 'success'),
  error:   (msg) => Toast.show(msg, 'error'),
  warning: (msg) => Toast.show(msg, 'warning'),
  info:    (msg) => Toast.show(msg, 'info'),
};

// ── API Helper ───────────────────────────────────────────
const API = {
  async request(url, options = {}) {
    try {
      const response = await fetch(url, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
      });
      const data = await response.json();
      if (!data.success && data.message) {
        Toast.error(data.message);
      }
      return data;
    } catch (err) {
      Toast.error('Network error. Please check your connection.');
      throw err;
    }
  },

  get:  (url) => API.request(url),
  post: (url, body) => API.request(url, { method: 'POST', body: JSON.stringify(body) }),
  postForm: (url, formData) => API.request(url, {
    method: 'POST',
    body: formData,
    headers: {}, // Let browser set content-type for FormData
  }),
};

// ── Dark Mode ────────────────────────────────────────────
const DarkMode = {
  init() {
    const stored = localStorage.getItem('darkMode');
    if (stored === 'true') {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    document.querySelectorAll('.dark-toggle').forEach(btn => {
      btn.addEventListener('click', () => this.toggle());
      this.updateIcon(btn);
    });
  },

  toggle() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('darkMode', 'false');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('darkMode', 'true');
    }
    document.querySelectorAll('.dark-toggle').forEach(btn => this.updateIcon(btn));
  },

  updateIcon(btn) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.textContent = isDark ? '☀️' : '🌙';
    btn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  },
};

// ── Form Validation ──────────────────────────────────────
const FormValidator = {
  rules: {
    required: (val) => val.trim() !== '' || 'This field is required.',
    email:    (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || 'Invalid email address.',
    minLength: (len) => (val) => val.length >= len || `Minimum ${len} characters required.`,
    maxLength: (len) => (val) => val.length <= len || `Maximum ${len} characters allowed.`,
    phone:    (val) => /^(09|\+639)\d{9}$/.test(val.replace(/\s/g,'')) || 'Invalid Philippine phone number.',
    password: (val) => {
      if (val.length < 8)             return 'Minimum 8 characters.';
      if (!/[A-Z]/.test(val))         return 'Must include an uppercase letter.';
      if (!/[0-9]/.test(val))         return 'Must include a number.';
      return true;
    },
  },

  validate(form) {
    let isValid = true;
    form.querySelectorAll('[data-validate]').forEach(field => {
      const rules = field.dataset.validate.split(',');
      const errorEl = form.querySelector(`#${field.id}-error`);
      let fieldValid = true;
      let errorMsg = '';

      for (const rule of rules) {
        const [ruleName, ruleArg] = rule.trim().split(':');
        const validator = this.rules[ruleName];
        if (!validator) continue;
        const fn = ruleArg ? validator(parseInt(ruleArg)) : validator;
        const result = fn(field.value);
        if (result !== true) {
          fieldValid = false;
          errorMsg = result;
          break;
        }
      }

      field.classList.toggle('is-invalid', !fieldValid);
      field.classList.toggle('is-valid', fieldValid);
      if (errorEl) errorEl.textContent = fieldValid ? '' : errorMsg;
      if (!fieldValid) isValid = false;
    });
    return isValid;
  },
};

// ── File Upload Handler ──────────────────────────────────
const FileUpload = {
  init(containerId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const input   = container.querySelector('input[type=file]');
    const preview = container.querySelector('.file-preview');
    const text    = container.querySelector('.file-upload-text');
    const defaultText = text?.textContent;

    // Drag & Drop
    container.addEventListener('dragover', (e) => {
      e.preventDefault();
      container.classList.add('drag-over');
    });
    container.addEventListener('dragleave', () => container.classList.remove('drag-over'));
    container.addEventListener('drop', (e) => {
      e.preventDefault();
      container.classList.remove('drag-over');
      if (e.dataTransfer.files[0]) {
        input.files = e.dataTransfer.files;
        this.handleFile(input.files[0], container, preview, text, options);
      }
    });

    container.addEventListener('click', (e) => {
      if (e.target !== input) input.click();
    });

    input.addEventListener('change', () => {
      if (input.files[0]) {
        this.handleFile(input.files[0], container, preview, text, options);
      }
    });
  },

  handleFile(file, container, preview, text, options) {
    const maxSize = options.maxSize || 5 * 1024 * 1024;
    const allowed = options.types || ['image/jpeg', 'image/png', 'application/pdf'];

    if (!allowed.includes(file.type)) {
      Toast.error('Invalid file type. Allowed: JPG, PNG, PDF');
      return;
    }
    if (file.size > maxSize) {
      Toast.error('File too large. Maximum size: 5MB');
      return;
    }

    container.classList.add('uploaded');
    if (text) text.textContent = `✓ ${file.name} (${(file.size/1024).toFixed(0)} KB)`;

    if (preview && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
      };
      reader.readAsDataURL(file);
    } else if (preview) {
      preview.innerHTML = `<div style="padding:12px;background:var(--bg);border-radius:8px;font-size:13px;color:var(--text-secondary)">📄 ${file.name}</div>`;
    }
  },
};

// ── Pagination Helper ────────────────────────────────────
function renderPagination(container, currentPage, totalPages, onPageChange) {
  if (!container) return;
  container.innerHTML = '';
  if (totalPages <= 1) return;

  const addBtn = (label, page, disabled = false) => {
    const btn = document.createElement('button');
    btn.className = `page-btn${page === currentPage ? ' active' : ''}`;
    btn.textContent = label;
    btn.disabled = disabled;
    if (!disabled) btn.addEventListener('click', () => onPageChange(page));
    container.appendChild(btn);
  };

  addBtn('‹', currentPage - 1, currentPage === 1);
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
      addBtn(i, i);
    } else if (Math.abs(i - currentPage) === 2) {
      const dots = document.createElement('span');
      dots.textContent = '…';
      dots.style.cssText = 'padding: 0 4px; color: var(--text-muted);';
      container.appendChild(dots);
    }
  }
  addBtn('›', currentPage + 1, currentPage === totalPages);
}

// ── Sidebar Mobile Toggle ────────────────────────────────
function initSidebar() {
  const sidebar  = document.querySelector('.sidebar');
  const toggle   = document.querySelector('.menu-toggle');
  const overlay  = document.querySelector('.sidebar-overlay') || createOverlay();

  function createOverlay() {
    const el = document.createElement('div');
    el.className = 'sidebar-overlay';
    document.body.appendChild(el);
    return el;
  }

  toggle?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    overlay.classList.toggle('active');
  });
  overlay.addEventListener('click', () => {
    sidebar?.classList.remove('open');
    overlay.classList.remove('active');
  });
}

// ── Relative time ────────────────────────────────────────
function timeAgo(dateStr) {
  const date = new Date(dateStr);
  const now  = new Date();
  const diff = Math.floor((now - date) / 1000);
  if (diff < 60)       return 'just now';
  if (diff < 3600)     return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400)    return `${Math.floor(diff/3600)}h ago`;
  if (diff < 604800)   return `${Math.floor(diff/86400)}d ago`;
  return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Status badge helper ──────────────────────────────────
function statusBadge(status) {
  const map = {
    pending:      '<span class="badge badge-pending">⏳ Pending</span>',
    approved:     '<span class="badge badge-approved">✅ Approved</span>',
    rejected:     '<span class="badge badge-rejected">❌ Rejected</span>',
    under_review: '<span class="badge badge-review">🔍 Under Review</span>',
    resubmit:     '<span class="badge badge-resubmit">📎 Resubmit Docs</span>',
  };
  return map[status] || `<span class="badge">${status}</span>`;
}

// ── QR Code Generator (via qrcode.js CDN) ────────────────
function generateQRCode(container, data, size = 128) {
  if (typeof QRCode !== 'undefined') {
    container.innerHTML = '';
    new QRCode(container, {
      text: data,
      width: size,
      height: size,
      colorDark: '#0f2244',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M,
    });
  }
}

// ── Logout ───────────────────────────────────────────────
async function logout() {
  try {
    await fetch(`${API_BASE}/logout.php`, { credentials: 'include' });
  } catch(e) {}
  window.location.href = '../frontend/login.html';
}

// ── Number formatter ─────────────────────────────────────
const fmt = (n) => Number(n || 0).toLocaleString();

// ── Init on DOM ready ────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  DarkMode.init();
  initSidebar();

  // Active nav link
  const currentPath = window.location.pathname;
  document.querySelectorAll('.sidebar-nav a, .navbar-nav a').forEach(a => {
    if (a.href && currentPath.endsWith(a.getAttribute('href'))) {
      a.classList.add('active');
    }
  });

  // Password toggle
  document.querySelectorAll('.input-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling || btn.parentElement.querySelector('input');
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
        btn.textContent = input.type === 'password' ? '👁️' : '🙈';
      }
    });
  });
});
