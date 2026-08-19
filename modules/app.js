import stateManager from './services/state-store.js';
import apiClient from './services/api-client.js';
import checkoutManager from './pos/checkout-manager.js';
import paymentModal from './pos/payment-modal.js';
import receiptModal from './pos/receipt-modal.js';
import dashboardUI from './dashboard/dashboard-ui.js';
import reportManager from './reports/report-manager.js';
import phoneCatalog from './pos/phone-catalog.js';
import stockCatalog from './stock/stock-catalog.js';
import cartUI from './pos/cart-ui.js';

import authManager from './auth/auth-manager.js';

import '../styles/layouts.css';

const ICON_PHONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"></rect><line x1="11" y1="18" x2="13" y2="18"></line></svg>`;
const ICON_CART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>`;
const ICON_ARCHIVE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="5" rx="1"></rect><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"></path><line x1="10" y1="12" x2="14" y2="12"></line></svg>`;
const ICON_GRID = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect></svg>`;
const ICON_HOME = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"></path></svg>`;
const ICON_CHART = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="20" x2="4" y2="12"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="20" y1="20" x2="20" y2="15"></line><line x1="2" y1="20" x2="22" y2="20"></line></svg>`;
const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`;
const ICON_BELL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>`;
const ICON_SETTINGS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;
const ICON_CHEVRON_DOWN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
const ICON_LOGOUT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>`;

const ROLE_LABELS = {
  admin: 'Administrador',
  manager: 'Gerente',
  cashier: 'Cajero/a',
};

class App {
  constructor(options = {}) {
    this.root = document.getElementById('root');
    this.state = stateManager;
    this.router = options.router || null;
    this.auth = authManager;
    window.app = this;

    checkoutManager.on('sale_completed', (data) => {
      this._refreshProducts();
      this._refreshSales();
      stateManager.setState('lastSale', data.sale);
      const dashboardContainer = this.root.querySelector('.container');
      if (dashboardContainer && window.location.pathname.includes('dashboard')) {
        this.showDashboard();
      }
      const reportsContainer = this.root.querySelector('.container');
      if (reportsContainer && window.location.pathname.includes('reports')) {
        this.showReports();
      }
    });

    checkoutManager.on('sale_error', (error) => {
      this._showError(error.message || 'Error al completar la venta');
    });

    stateManager.subscribe('sales', (sales) => {
      console.log(`Ventas actualizadas: ${sales ? sales.length : 0} registros`);
    });
  }

  _render(content) {
    if (this.root) {
      this.root.innerHTML = content;
      this._attachShellHandlers();
    }
  }

  _attachShellHandlers() {
    const logoutBtn = this.root.querySelector('#logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => this._logout());

    const userChip = this.root.querySelector('#user-chip-logout');
    if (userChip) userChip.addEventListener('click', () => this._logout());
  }

  _logout() {
    this.auth.logout();
    this.router.navigate('/login', { replace: true });
  }

  _showSaleConfirmation(sale, paymentData) {
    if (sale && sale.id) {
      receiptModal.show(sale.id, paymentData);
    } else {
      receiptModal.show(null, paymentData);
    }
  }

  _showError(message) {
    const existing = this.root.querySelector('.error-banner');
    if (existing) existing.remove();

    const banner = document.createElement('div');
    banner.className = 'error-banner';
    banner.style.cssText = 'background:#fee; color:#c00; padding:12px; border-radius:6px; margin-bottom:16px; text-align:center;';
    banner.textContent = message;
    this.root.prepend(banner);

    setTimeout(() => banner.remove(), 5000);
  }

  async _refreshSales() {
    try {
      const response = await apiClient.get('/sales');
      if (response.data && Array.isArray(response.data)) {
        const enriched = response.data.map((s) => ({
          ...s,
          items: s.items || [],
          metrics: s.metrics || this._computeSaleMetrics(s),
        }));
        stateManager.setState('sales', enriched);
        console.log(`Ventas sincronizadas: ${enriched.length} registros`);
      }
    } catch (err) {
      console.error('Error al refrescar ventas:', err);
    }
  }

  _computeSaleMetrics(sale) {
    let totalCost = 0;
    if (sale.items && Array.isArray(sale.items)) {
      sale.items.forEach((item) => {
        const cost = Number(item.cost_price || item.unit_cost || 0);
        const qty = Number(item.quantity || 0);
        totalCost += cost * qty;
      });
    }

    const revenue = Number(sale.total_amount || 0);
    const profit = revenue - totalCost;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

    return {
      revenue,
      total_cost: totalCost,
      profit,
      profit_margin: parseFloat(margin.toFixed(2)),
    };
  }

  _getCurrentPage() {
    const path = window.location.pathname;
    if (path === '/stock') return 'stock_catalog';
    if (path.startsWith('/pos')) return 'sales';
    if (path.startsWith('/dashboard')) return 'dashboard';
    if (path.startsWith('/reports')) return 'metrics';
    return 'sales';
  }

  _renderSidebar() {
    const current = this._getCurrentPage();
    const items = [
      { page: 'sales', href: '/pos', label: 'Ventas', icon: ICON_CART },
      { page: 'stock_catalog', href: '/stock', label: 'Catálogo de Stock', icon: ICON_GRID },
      { page: 'dashboard', href: '/dashboard', label: 'Dashboard', icon: ICON_HOME },
      { page: 'metrics', href: '/reports', label: 'Métricas', icon: ICON_CHART },
    ];

    return `
      <div class="sidebar">
        <div class="sidebar-header" title="Tienda iPhone">${ICON_PHONE}</div>
        <nav>
          ${items.map((item) => `
            <a href="${item.href}" class="${item.page === current ? 'active' : ''}" title="${item.label}" aria-label="${item.label}">
              ${item.icon}
            </a>
          `).join('')}
        </nav>
        <div class="sidebar-footer">
          <button type="button" class="icon-btn" id="logout-btn" title="Cerrar sesión" aria-label="Cerrar sesión">${ICON_LOGOUT}</button>
        </div>
      </div>
    `;
  }

  _renderTopbar(options = {}) {
    const { search = false, title = '', placeholder = 'Buscar producto...' } = options;
    const user = this.auth.getCurrentUser() || {};
    const displayName = user.email ? user.email.split('@')[0] : 'Usuario';
    const initial = displayName.charAt(0).toUpperCase();
    const roleLabel = ROLE_LABELS[user.role] || user.role || '';

    const left = search
      ? `<div class="topbar-search">${ICON_SEARCH}<input type="text" id="topbar-search-input" placeholder="${placeholder}" /></div>`
      : `<h1 class="topbar-title">${title}</h1>`;

    return `
      <header class="topbar">
        ${left}
        <div class="topbar-actions">
          <button type="button" class="icon-btn" title="Notificaciones" aria-label="Notificaciones">${ICON_BELL}</button>
          <button type="button" class="icon-btn" title="Configuración" aria-label="Configuración">${ICON_SETTINGS}</button>
          <span class="divider"></span>
          <div class="user-chip" id="user-chip-logout" title="Cerrar sesión">
            <div class="avatar">${initial}</div>
            <div class="user-meta">
              <span class="user-name">${displayName}</span>
              <span class="user-role">${roleLabel}</span>
            </div>
            ${ICON_CHEVRON_DOWN}
          </div>
        </div>
      </header>
    `;
  }

  async _refreshProducts() {
    try {
      const response = await apiClient.get('/products');
      stateManager.setState('products', response.data);
    } catch (err) {
      console.error('Error al refrescar productos:', err);
    }
  }

  showLogin(params) {
    this._render(`
      <div class="auth-page">
        <div class="login-layout">
          <div class="login-card">
            <h2>Iniciar Sesión</h2>
            <form id="login-form">
              <div class="form-group">
                <label for="username">Usuario</label>
                <input type="text" id="username" class="input-field" required />
              </div>
              <div class="form-group">
                <label for="password">Contraseña</label>
                <input type="password" id="password" class="input-field" required />
              </div>
              <button type="submit" class="btn-primary">Ingresar</button>
              <div class="text-center spacer-top-md">
                <a href="#" onclick="window.router.navigate('/register')" class="text-muted">¿No tenés cuenta? Crear cuenta</a>
              </div>
            </form>
          </div>
        </div>
      </div>
    `);

    const form = this.root.querySelector('#login-form');
    if (form) {
      form.addEventListener('submit', (e) => this._handleLoginSubmit(e));
    }
  }

  _handleLoginSubmit(e) {
    e.preventDefault();
    const username = this.root.querySelector('#username').value.trim();
    const password = this.root.querySelector('#password').value;

    if (!username || !password) {
      return;
    }

    this._login(username, password);
  }

  async _login(email, password) {
    const submitBtn = this.root.querySelector('#login-form button[type="submit"]');
    submitBtn.textContent = 'Ingresando...';
    submitBtn.disabled = true;

    try {
      await this.auth.login(email, password);
      this.router.navigate('/pos', { replace: true });
    } catch (error) {
      this._showError(error.message || 'Error al iniciar sesión');
      submitBtn.textContent = 'Ingresar';
      submitBtn.disabled = false;
    }
  }

  showRegister(params) {
    this._render(`
      <div class="auth-page">
        <div class="register-layout">
          <div class="register-card">
            <h2>Crear Cuenta</h2>
            <form id="register-form">
              <div class="form-group">
                <label for="email">Email</label>
                <input type="email" id="email" class="input-field" required />
              </div>
              <div class="form-group">
                <label for="password">Contraseña</label>
                <input type="password" id="password" class="input-field" required />
              </div>
              <div class="form-group">
                <label for="role">Rol</label>
                <select id="role" class="input-field">
                  <option value="cashier">Cashier</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button type="submit" class="btn-primary">Crear Cuenta</button>
              <div class="text-center spacer-top-md">
                <a href="#" onclick="window.router.navigate('/login')" class="text-muted">← Volver al login</a>
              </div>
            </form>
          </div>
        </div>
      </div>
    `);

    const form = this.root.querySelector('#register-form');
    if (form) {
      form.addEventListener('submit', (e) => this._handleRegisterSubmit(e));
    }
  }

  async _handleRegisterSubmit(e) {
    e.preventDefault();
    const email = this.root.querySelector('#email').value.trim();
    const password = this.root.querySelector('#password').value;
    const role = this.root.querySelector('#role').value;

    if (!email || !password) {
      return;
    }

    const submitBtn = this.root.querySelector('#register-form button[type="submit"]');
    submitBtn.textContent = 'Creando...';
    submitBtn.disabled = true;

    try {
      await this.auth.register(email, password, role);
      await this.auth.login(email, password);
      this.router.navigate('/pos', { replace: true });
    } catch (error) {
      this._showError(error.message || 'Error al registrar');
      submitBtn.textContent = 'Crear Cuenta';
      submitBtn.disabled = false;
    }
  }

  async showPOS(params) {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate('/login', { replace: true });
      return;
    }

    this._render(`
      ${this._renderSidebar()}
      <div class="content">
        ${this._renderTopbar({ search: true, placeholder: 'Buscar producto...' })}
        <div class="pos-layout">
          <div class="pos-catalog">
            <div id="catalog-container"></div>
          </div>
          <div id="cart-container"></div>
        </div>
      </div>
    `);

    const catalogEl = this.root.querySelector('#catalog-container');
    const cartEl = this.root.querySelector('#cart-container');

    this._setupCartCallbacks();

    await this._loadPOSCatalog(catalogEl);

    cartEl.innerHTML = cartUI.render();
    cartUI.cartElement = cartEl.querySelector('#pos-cart');
    cartUI.attachEventHandlers(cartEl);

    this._attachCatalogSearch(phoneCatalog, catalogEl);
  }

  _attachCatalogSearch(catalog, catalogEl) {
    const input = this.root.querySelector('#topbar-search-input');
    if (!input) return;
    input.addEventListener('input', (e) => {
      catalog.setSearch(e.target.value);
      catalogEl.innerHTML = catalog.render();
      catalog.attachAllHandlers(catalogEl);
    });
  }

  _setupCartCallbacks() {
    cartUI.onCheckout = () => {
      const cart = checkoutManager.getCart();
      if (!cart || cart.length === 0) return;

      checkoutManager.clearTradeIn();
      const total = checkoutManager.calculateTotal();
      paymentModal.show(total);
      paymentModal.onComplete = async (paymentData) => {
        try {
          const result = await checkoutManager.completeSale();
          await this._refreshProducts();
          await this._refreshSales();

          const catalogEl = this.root.querySelector('#catalog-container');
          if (catalogEl) {
            catalogEl.innerHTML = phoneCatalog.render();
            phoneCatalog.attachAllHandlers(catalogEl);
          }

          const cartEl = this.root.querySelector('#cart-container');
          if (cartEl) {
            cartEl.innerHTML = cartUI.render();
            cartUI.cartElement = cartEl.querySelector('#pos-cart');
            cartUI.attachEventHandlers(cartEl);
          }

          this._showSaleConfirmation(result.sale, paymentData);
        } catch (error) {
          this._showError(error.message || 'Error al completar la venta');
        }
      };
    };
  }

  async _loadPOSCatalog(catalogEl) {
    await phoneCatalog.loadProducts();
    catalogEl.innerHTML = phoneCatalog.render();
    phoneCatalog.attachAllHandlers(catalogEl);
  }

  async showStock(params) {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate('/login', { replace: true });
      return;
    }

    this._render(`
      ${this._renderSidebar()}
      <div class="content">
        ${this._renderTopbar({ search: true, placeholder: 'Buscar en el catálogo...' })}
        <div class="catalog-layout">
          <div class="pos-catalog">
            <div id="catalog-container"></div>
          </div>
        </div>
      </div>
    `);

    const catalogEl = this.root.querySelector('#catalog-container');

    stockCatalog.onProductSelect = null;
    stockCatalog.onProductsLoaded = (count) => {
      console.log(`Catálogo de stock cargado: ${count} items`);
    };

    await this._loadStockCatalog(catalogEl);
    this._attachCatalogSearch(stockCatalog, catalogEl);
  }

  async _loadStockCatalog(catalogEl) {
    await stockCatalog.loadProducts();
    catalogEl.innerHTML = stockCatalog.render();
    stockCatalog.attachAllHandlers(catalogEl);
  }

  async _syncFromBackend() {
    try {
      const [productsRes, salesRes] = await Promise.all([
        apiClient.get('/products'),
        apiClient.get('/sales'),
      ]);

      if (productsRes.data && Array.isArray(productsRes.data)) {
        stateManager.setState('products', productsRes.data);
      }

      if (salesRes.data && Array.isArray(salesRes.data)) {
        const enriched = salesRes.data.map((s) => ({
          ...s,
          items: s.items || [],
          metrics: s.metrics || this._computeSaleMetrics(s),
        }));
        stateManager.setState('sales', enriched);
      }
    } catch (error) {
      console.warn('Error al sincronizar con backend:', error.message);
    }
  }

  async showDashboard(params) {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate('/login', { replace: true });
      return;
    }

    this._render(`
      ${this._renderSidebar()}
      <div class="content">
        ${this._renderTopbar({ title: 'Dashboard' })}
        <div class="container spacer-top-sm"><p class="text-muted">Cargando dashboard...</p></div>
      </div>
    `);

    await this._syncFromBackend();

    try {
      const data = await dashboardUI.loadDashboard();
      this._render(`
        ${this._renderSidebar()}
        <div class="content">
          ${this._renderTopbar({ title: 'Dashboard' })}
          <div class="container spacer-top-sm">${dashboardUI.render(data)}</div>
        </div>
      `);
    } catch (error) {
      this._showError('Error al cargar el dashboard: ' + error.message);
    }
  }

  async showReports(params) {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate('/login', { replace: true });
      return;
    }

    this._render(`
      ${this._renderSidebar()}
      <div class="content">
        ${this._renderTopbar({ title: 'Reportes Financieros' })}
        <div class="container spacer-top-sm"><p class="text-muted">Cargando reportes...</p></div>
      </div>
    `);

    await this._syncFromBackend();

    try {
      const salesReport = await reportManager.generateSalesReport();
      const inventoryReport = await reportManager.generateInventoryReport();

      const { summary } = salesReport;
      const { summary: invSummary } = inventoryReport;

      this._render(`
        ${this._renderSidebar()}
        <div class="content">
          ${this._renderTopbar({ title: 'Reportes Financieros' })}
          <div class="container spacer-top-sm">
            <div class="dashboard-header">
              <p class="text-muted">Análisis detallado de ventas e inventario</p>
            </div>

            <div class="grid grid-cols-4 spacer-top-lg">
              <div class="metric-card">
                <div class="metric-label">Ingresos Totales</div>
                <div class="metric-value positive">$${Number(summary.revenue || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
              </div>
              <div class="metric-card">
                <div class="metric-label">Ganancia Bruta</div>
                <div class="metric-value ${(summary.grossProfit || 0) >= 0 ? 'positive' : 'negative'}">$${Number(summary.grossProfit || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
              </div>
              <div class="metric-card">
                <div class="metric-label">Total Ventas</div>
                <div class="metric-value">${summary.salesCount || 0}</div>
              </div>
              <div class="metric-card">
                <div class="metric-label">Ticket Promedio</div>
                <div class="metric-value">$${Number(summary.averageTicket || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
              </div>
            </div>

            <div class="spacer-top-lg">
              <div class="metric-card">
                <h3 class="metric-label">Datos del Inventario</h3>
                <div class="grid grid-cols-3">
                  <div>
                    <p class="metric-label">Total Productos Registrados</p>
                    <p class="metric-value">${invSummary && invSummary.totalProducts || 0}</p>
                  </div>
                  <div>
                    <p class="metric-label">Valor Total del Stock</p>
                    <p class="metric-value">$${Number(invSummary && invSummary.totalStockValue || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p class="metric-label">Productos con Stock Bajo</p>
                    <p class="metric-value ${(invSummary && invSummary.lowStockCount > 0) ? 'negative' : ''}">${invSummary && invSummary.lowStockCount || 0}</p>
                  </div>
                </div>
              </div>
            </div>

            <div class="spacer-top-lg">
              <div class="metric-card">
                <h3 class="metric-label">Tendencia de Ventas (Últimos Días)</h3>
                <div style="overflow-x: auto;">
                  <table class="table" style="min-width: 500px;">
                    <thead>
                      <tr>
                        <th>Día</th>
                        <th class="text-right">Ingresos</th>
                        <th class="text-right">Ventas</th>
                        <th class="text-right">Ganancia</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${salesReport.dailyData.map((day) => `
                        <tr>
                          <td>${day.date}</td>
                          <td class="text-right">$${Number(day.revenue || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                          <td class="text-right">${day.salesCount || 0}</td>
                          <td class="text-right ${(day.profit || 0) >= 0 ? 'text-success' : 'text-error'}">$${Number(day.profit || 0).toLocaleString('es-AR', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div class="text-center spacer-top-lg">
              <button class="btn btn-primary" onclick="window.app._exportCsv()">
                Exportar Reporte CSV
              </button>
            </div>

            <div id="export-status"></div>
          </div>
        </div>
      `);
    } catch (error) {
      this._showError('Error al cargar los reportes: ' + error.message);
    }
  }

  async _exportCsv() {
    const statusEl = this.root.querySelector('#export-status');
    if (statusEl) {
      statusEl.innerHTML = '<p class="text-muted">Generando reporte CSV...</p>';
    }

    try {
      const result = await reportManager.exportReport('gross-profit');
      if (statusEl) {
        statusEl.innerHTML = '<p class="text-muted">✅ CSV descargado: ' + result.filename + '</p>';
        setTimeout(() => {
          if (statusEl) statusEl.innerHTML = '';
        }, 3000);
      }
    } catch (error) {
      if (statusEl) {
        statusEl.innerHTML = '<p class="text-muted">❌ Error al exportar: ' + error.message + '</p>';
      }
    }
  }
}

export default App;
