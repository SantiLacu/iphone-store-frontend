import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';

const ICON_PLUS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;
const ICON_EDIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`;
const ICON_TRASH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;

const CATEGORIES = {
  all: { label: 'Todo' },
  phones: { label: 'Celulares' },
  accessories: { label: 'Accesorios' },
};

const CONDITION_TABS = {
  new: { label: 'Nuevos', condition: 'nuevo' },
  used: { label: 'Usados', condition: 'usado' },
};

class StockCatalog {
  constructor() {
    this.products = [];
    this.filteredProducts = [];
    this.currentCategory = 'all';
    this.currentCondition = 'all';
    this.searchQuery = '';
    this.onProductSelect = null;
    this.onProductsLoaded = null;
    this._mountedContainer = null;
    this.selectedProduct = null;
    this._boundLoadProducts = this.loadProducts.bind(this);
    stateManager.subscribe('products_refresh', this._boundLoadProducts);
  }

  async loadProducts() {
    try {
      const response = await apiClient.get('/products');
      this.products = response.data || [];
      this._applyFilters();
      stateManager.setState('products', this.products);
      console.log('📦 Stock products loaded:', this.products.length);
      if (this.onProductsLoaded) this.onProductsLoaded(this.products.length);
      return this.products;
    } catch (error) {
      console.error('Error loading stock products:', error);
      this.products = [];
      this.filteredProducts = [];
      stateManager.setState('products', []);
      if (this.onProductsLoaded) this.onProductsLoaded(0);
      return [];
    }
  }

  async refresh() {
    await this.loadProducts();
    this._applyFilters();
    return this.products;
  }

  _emitRefresh() {
    stateManager.setState('products_refresh', { ts: Date.now() });
  }

  _applyFilters() {
    let filtered = this.products;

    if (this.currentCategory === 'phones') {
      filtered = this.products.filter(p =>
        p.category === 'phone_new' || p.category === 'phone_used'
      );
    } else if (this.currentCategory === 'accessories') {
      filtered = this.products.filter(p => p.category === 'accessory');
    }

    if (this.currentCondition && this.currentCondition !== 'all') {
      const tab = CONDITION_TABS[this.currentCondition];
      const conditionValue = tab ? tab.condition : this.currentCondition;
      filtered = filtered.filter(p => (p.condition || 'nuevo') === conditionValue);
    }

    if (this.searchQuery) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(this.searchQuery.toLowerCase())
      );
    }

    this.filteredProducts = filtered;
  }

  setCategory(category) {
    this.currentCategory = category;
    this.currentCondition = 'all';
    this._applyFilters();
    if (this.onProductsLoaded) this.onProductsLoaded(this.filteredProducts.length);
  }

  setCondition(condition) {
    this.currentCondition = condition;
    this._applyFilters();
    if (this.onProductsLoaded) this.onProductsLoaded(this.filteredProducts.length);
  }

  setSearch(query) {
    this.searchQuery = query;
    this._applyFilters();
    if (this.onProductsLoaded) this.onProductsLoaded(this.filteredProducts.length);
  }

  render() {
    const conditionTabs = `
      <div class="condition-tabs" id="condition-tabs">
        ${Object.entries(CONDITION_TABS).map(([key, tab]) => `
          <button class="condition-tab ${this.currentCondition === key ? 'active' : ''}" data-condition="${key}">
            ${tab.label}
          </button>
        `).join('')}
      </div>
    `;

    const tabs = `
      <div class="category-carousel" id="category-carousel">
        ${Object.entries(CATEGORIES).map(([key, cat]) => `
          <button class="category-btn ${this.currentCategory === key ? 'active' : ''}" data-category="${key}">
            ${cat.label}
          </button>
        `).join('')}
      </div>
    `;

    let grid;
    if (this.filteredProducts.length === 0) {
      grid = `<div class="pos-loading">${this.searchQuery ? 'No se encontraron productos' : 'Cargando catálogo...'}</div>`;
    } else {
      grid = `
        <div class="product-grid stock-grid">
          ${this.filteredProducts.map((product) => this._renderCard(product)).join('')}
        </div>
      `;
    }

    const showConditionTabs = this.currentCategory === 'phones';

    return `
      <div class="catalog-header">
        <div class="catalog-header-left">
          ${tabs}
          ${showConditionTabs ? conditionTabs : ''}
        </div>
        <div class="catalog-header-right">
          <button type="button" id="add-item-btn" class="btn btn-primary">
            ${ICON_PLUS} Nuevo Producto
          </button>
        </div>
      </div>
      <div class="stock-inner-layout">
        <div class="product-grid-container">
          ${grid}
        </div>
        ${this._renderCustomerPanel()}
      </div>
    `;
  }

  selectProduct(product) {
    this.selectedProduct = product;
    if (this._mountedContainer) {
      this._mountedContainer.innerHTML = this.render();
      this.attachEventHandlers(this._mountedContainer);
    }
  }

  _renderCustomerPanel() {
    const product = this.selectedProduct;
    if (!product || (product.condition || 'nuevo') !== 'usado') return '';

    const battery = product.battery_percentage || 85;
    const ageMonths = parseInt(product.usage_time) || 18;
    const price = Number(product.price) || 0;

    return `
      <aside class="customer-detail-panel">
        <div class="customer-panel-header">
          <h3>Datos del Cliente</h3>
          <span class="condition-badge used">Usado</span>
        </div>
        <div class="customer-panel-body">
          <div class="customer-info-row">
            <span class="customer-info-label">Producto:</span>
            <span class="customer-info-value">${product.name}</span>
          </div>
          <div class="customer-info-row">
            <span class="customer-info-label">Cliente:</span>
            <span class="customer-info-value">${product.trade_customer_name || 'Sin datos'}</span>
          </div>
          <div class="customer-info-row">
            <span class="customer-info-label">Teléfono:</span>
            <span class="customer-info-value">${product.trade_customer_phone || 'Sin datos'}</span>
          </div>
          <div class="customer-info-row">
            <span class="customer-info-label">Salud batería:</span>
            <span class="customer-info-value">${battery}%</span>
          </div>
          <div class="customer-info-row">
            <span class="customer-info-label">Tiempo de uso:</span>
            <span class="customer-info-value">${ageMonths} meses</span>
          </div>
          <div class="customer-info-row">
            <span class="customer-info-label">Precio:</span>
            <span class="customer-info-value">$${price.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
      </aside>
    `;
  }

  _renderCard(product) {
    const stock = Number(product.stock_quantity) || 0;
    const lowStock = stock <= (product.reorder_point || 0);
    const isUsed = product.category === 'phone_used' || product.condition === 'usado';
    const conditionBadge = isUsed
      ? '<span class="condition-badge used">Usado</span>'
      : '<span class="condition-badge new">Nuevo</span>';
    const usedDataAttrs = isUsed
      ? ` data-trade-customer-name="${product.trade_customer_name || ''}" data-trade-customer-phone="${product.trade_customer_phone || ''}" data-battery-percentage="${product.battery_percentage || 85}" data-usage-time="${product.usage_time || '18 meses'}"`
      : '';

    return `
      <div class="product-card stock-card" data-id="${product.id}" data-name="${product.name}" data-price="${product.price}" data-stock="${stock}" data-category="${product.category}" data-condition="${product.condition || 'nuevo'}" data-cost="${product.cost || 0}" data-created-at="${product.created_at || ''}"${usedDataAttrs}>
        <div class="product-card-header">
          ${conditionBadge}
          <div class="product-card-actions">
            <button type="button" class="btn edit-btn" title="Editar producto" aria-label="Editar producto">
              ${ICON_EDIT}
            </button>
            <button type="button" class="btn delete-btn" title="Eliminar producto" aria-label="Eliminar producto">
              ${ICON_TRASH}
            </button>
          </div>
        </div>
        <div class="product-name-row">
          <span class="product-name">${product.name}</span>
          <span class="stock-badge inline ${lowStock ? 'low' : ''}">${stock} Stock</span>
        </div>
        <div class="product-price">$${Number(product.price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        ${this._renderCategoryMeta(product)}
        <div class="product-card-footer">
          <button type="button" class="btn-ver-producto" aria-label="Ver detalles del producto">
            👁️ Ver producto
          </button>
        </div>
      </div>
    `;
  }

  _renderCategoryMeta(product) {
    if (product.category === 'phone_used') {
      return `
        <div class="phone-meta">
          <span class="battery">🔋 Salud batería: ${product.battery_percentage || 85}%</span>
          <span class="age">🕒 Edad: ${parseInt(product.usage_time) || 18} meses</span>
        </div>
      `;
    }
    if (product.category === 'phone_new') {
      return '<span class="new-tag">Nuevo</span>';
    }
    if (product.category === 'accessory') {
      return '<span class="new-tag">Accesorio</span>';
    }
    return '';
  }

  attachEventHandlers(container) {
    if (!container) return;
    this._mountedContainer = container;

    container.querySelectorAll('.category-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.category;
        this.setCategory(category);
        container.innerHTML = this.render();
        this.attachEventHandlers(container);
      });
    });

    container.querySelectorAll('.condition-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const condition = btn.dataset.condition;
        this.setCondition(condition);
        container.innerHTML = this.render();
        this.attachEventHandlers(container);
      });
    });

    container.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.product-card');
        const id = card.dataset.id;
        const name = card.dataset.name;
        const price = parseFloat(card.dataset.price);
        const stock = parseInt(card.dataset.stock, 10);
        const category = card.dataset.category;
        const condition = card.dataset.condition;
        const cost = parseFloat(card.dataset.cost) || 0;
        this.openEditProductModal(id, name, price, stock, category, condition, cost);
      });
    });

    container.querySelectorAll('.product-card.stock-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.edit-btn') || e.target.closest('.delete-btn') || e.target.closest('.qty-stepper') || e.target.closest('.qty-btn')) return;
        const product = this._getProductDataFromCard(card);
        this.openViewProductModal(product);
      });
    });

    container.querySelectorAll('.btn-ver-producto').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.product-card');
        const product = this._getProductDataFromCard(card);
        this.openViewProductModal(product);
      });
    });

    container.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.product-card');
        const name = card.dataset.name;
        if (confirm(`¿Estás seguro de que querés eliminar el producto "${name}" del stock?`)) {
          this.deleteProduct(card.dataset.id);
        }
      });
    });

    const addBtn = container.querySelector('#add-item-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.openAddItemModal());
    }

  }

  attachAllHandlers(container) {
    this.attachEventHandlers(container);
  }

  _getProductDataFromCard(card) {
    const isUsed = card.dataset.category === 'phone_used' || card.dataset.condition === 'usado';
    return {
      id: card.dataset.id,
      name: card.dataset.name,
      price: parseFloat(card.dataset.price),
      stock_quantity: parseInt(card.dataset.stock, 10),
      category: card.dataset.category,
      condition: card.dataset.condition,
      cost: parseFloat(card.dataset.cost) || 0,
      trade_customer_name: isUsed && card.dataset.tradeCustomerName || '',
      trade_customer_phone: isUsed && card.dataset.tradeCustomerPhone || '',
      battery_percentage: isUsed ? parseInt(card.dataset.batteryPercentage || 85) : null,
      usage_time: isUsed && card.dataset.usageTime || '',
      created_at: card.dataset.createdAt || '',
    };
  }

  openAddItemModal() {
    const formHtml = this._renderAddItemForm();
    const modalContainer = document.createElement('div');
    modalContainer.className = 'modal-overlay';
    modalContainer.innerHTML = formHtml;
    document.body.appendChild(modalContainer);
    this._attachModalEventHandlers(modalContainer);
  }

  _renderAddItemForm() {
    return `
      <div class="modal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Agregar Nuevo Item</h3>
            <button class="btn btn-outline modal-close">×</button>
          </div>
          <div class="modal-body">
            <form id="add-item-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Nombre del producto</label>
                  <input type="text" name="name" class="input-field" required />
                </div>
                <div class="form-group">
                  <label>Categoría</label>
                  <select name="category" class="input-field" onchange="this.form.used_fields.style.display=this.value==='phone_used'?'block':'none'">
                    <option value="phone_new">📱 Teléfono Nuevo</option>
                    <option value="phone_used">📱 Teléfono Usado</option>
                    <option value="accessory">🎧 Accesorio</option>
                  </select>
                </div>
              </div>
              <div class="form-row" id="used_fields" style="display:none">
                <div class="form-group">
                  <label>Salud batería (%)</label>
                  <input type="number" name="battery_health" class="input-field" min="0" max="100" />
                </div>
                <div class="form-group">
                  <label>Edad del dispositivo (meses)</label>
                  <input type="number" name="device_age_months" class="input-field" min="0" />
                </div>
                <div class="form-group">
                  <label>Nombre cliente intercambio</label>
                  <input type="text" name="trade_customer_name" class="input-field" />
                </div>
                <div class="form-group">
                  <label>Teléfono cliente intercambio</label>
                  <input type="text" name="trade_customer_phone" class="input-field" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Precio</label>
                  <input type="number" name="price" class="input-field" required />
                </div>
                <div class="form-group">
                  <label>Costo</label>
                  <input type="number" name="cost" class="input-field" required min="0" />
                </div>
                <div class="form-group">
                  <label>Stock inicial</label>
                  <input type="number" name="stock_quantity" class="input-field" required min="0" />
                </div>
                <div class="form-group">
                  <label>Punto de reorden</label>
                  <input type="number" name="reorder_point" class="input-field" required min="0" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>SKU</label>
                  <input type="text" name="sku" class="input-field" required />
                </div>
                <div class="form-group">
                  <label>Descripción</label>
                  <textarea name="description" class="input-field" rows="3"></textarea>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary">Cancelar</button>
            <button type="submit" form="add-item-form" class="btn btn-primary">Guardar Item</button>
          </div>
        </div>
      </div>
    `;
  }

  _attachModalEventHandlers(modalContainer) {
    const form = modalContainer.querySelector('#add-item-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this._handleAddItemSubmit(form, modalContainer);
      });
    }

    const closeBtn = modalContainer.querySelector('.modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        modalContainer.remove();
      });
    }

    const cancelBtn = modalContainer.querySelector('.modal-footer .btn-secondary');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        modalContainer.remove();
      });
    }

    modalContainer.addEventListener('click', (e) => {
      if (e.target === modalContainer) {
        modalContainer.remove();
      }
    });
  }

  async _handleAddItemSubmit(form, modalContainer) {
    const formData = new FormData(form);
    const category = formData.get('category');

    const productData = {
      name: formData.get('name'),
      category: category,
      price: parseFloat(formData.get('price')),
      cost: parseFloat(formData.get('cost')) || 0,
      stock_quantity: parseInt(formData.get('stock_quantity'), 10),
      reorder_point: parseInt(formData.get('reorder_point'), 10),
      sku: formData.get('sku'),
      description: formData.get('description'),
    };

    if (category === 'phone_used') {
      productData.battery_percentage = parseInt(formData.get('battery_health'), 10) || 85;
      productData.usage_time = `${parseInt(formData.get('device_age_months'), 10) || 18} meses`;
      productData.trade_customer_name = formData.get('trade_customer_name') || '';
      productData.trade_customer_phone = formData.get('trade_customer_phone') || '';
      productData.condition = 'usado';
    } else {
      productData.condition = 'nuevo';
    }

    this._addProduct(productData, modalContainer);
  }

  async _addProduct(productData, modalContainer) {
    try {
      const response = await apiClient.post('/products', productData);
      const newProduct = response.data;
      this.products.push(newProduct);
      this._applyFilters();
      stateManager.setState('products', this.products);
      modalContainer.remove();
      if (this._mountedContainer) {
        this._mountedContainer.innerHTML = this.render();
        this.attachEventHandlers(this._mountedContainer);
      }
    } catch (error) {
      console.error('Error adding product:', error);
      alert('Error al agregar el producto: ' + error.message);
    }
  }

  openEditProductModal(id, name, price, stock, category, condition, cost) {
    const product = { id, name, price, stock_quantity: stock, category, condition, cost };
    const formHtml = this._renderEditForm(product);
    const modalContainer = document.createElement('div');
    modalContainer.className = 'modal-overlay';
    modalContainer.innerHTML = formHtml;
    document.body.appendChild(modalContainer);
    this._attachEditModalEventHandlers(modalContainer);
  }

  openViewProductModal(product) {
    const fullProduct = this.products.find((p) => String(p.id) === String(product.id)) || product;
    const modalHtml = this._renderViewProductModal(fullProduct);
    const modalContainer = document.createElement('div');
    modalContainer.className = 'modal-overlay';
    modalContainer.innerHTML = modalHtml;
    document.body.appendChild(modalContainer);
    this._attachViewProductModalEventHandlers(modalContainer, fullProduct);
  }

  _renderViewProductModal(product) {
    const isUsed = product.category === 'phone_used' || product.condition === 'usado';
    const battery = product.battery_percentage || 85;
    const ageMonths = parseInt(product.usage_time) || 18;
    const price = Number(product.price) || 0;
    const stock = Number(product.stock_quantity) || 0;
    const cost = Number(product.cost) || 0;

    let dateText = 'Sin datos';
    if (product.created_at) {
      const date = new Date(product.created_at);
      if (!isNaN(date.getTime())) {
        dateText = date.toLocaleDateString('es-AR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    }

    return `
      <div class="modal-overlay">
        <div class="modal product-view-modal">
          <div class="modal-content">
            <div class="modal-header">
              <h3>Detalle del Producto</h3>
              <button class="btn btn-outline modal-close" title="Cerrar">×</button>
            </div>
            <div class="modal-body">
              <div class="product-view-layout no-media">
                <!-- Información principal -->
                <div class="product-view-info">
                  <div class="product-view-summary">
                    <div class="product-view-name">${product.name}</div>
                    <div class="product-view-price">$${price.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    ${cost > 0 ? `<div class="product-view-cost">Costo: $${cost.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>` : ''}
                    <div class="product-view-condition">
                      ${isUsed ? '<span class="condition-badge used">Usado</span>' : '<span class="condition-badge new">Nuevo</span>'}
                      ${product.sku ? `<span class="sku-tag">SKU: ${product.sku}</span>` : ''}
                    </div>
                    <div class="product-view-stock">
                      <span class="stock-label">Stock:</span>
                      <span class="stock-value ${stock <= (product.reorder_point || 0) ? 'low' : ''}">${stock} unidades</span>
                    </div>
                  </div>

                  <!-- Información específica por categoría -->
                  ${isUsed ? `
                    <div class="detail-section">
                      <h4>Información del Dispositivo Usado</h4>
                      <div class="detail-row">
                        <span class="detail-label">🔋 Salud de batería:</span>
                        <span class="detail-value">${battery}%</span>
                      </div>
                      <div class="detail-row">
                        <span class="detail-label">🕒 Tiempo de uso:</span>
                        <span class="detail-value">${ageMonths} meses</span>
                      </div>
                      <div class="detail-row">
                        <span class="detail-label">📅 Fecha de ingreso:</span>
                        <span class="detail-value">${dateText}</span>
                      </div>
                    </div>

                    <!-- Datos del cliente de trade-in -->
                    <div class="detail-section trade-in-section">
                      <h4>👤 Datos del Cliente (Trade-In)</h4>
                      <div class="detail-row">
                        <span class="detail-label">Nombre:</span>
                        <span class="detail-value">${product.trade_customer_name || 'Sin datos'}</span>
                      </div>
                      <div class="detail-row">
                        <span class="detail-label">Teléfono:</span>
                        <span class="detail-value">${product.trade_customer_phone || 'Sin datos'}</span>
                      </div>
                    </div>
                  ` : `
                    <div class="detail-section">
                      <h4>Información del Producto</h4>
                      <div class="detail-row">
                        <span class="detail-label">Categoría:</span>
                        <span class="detail-value">${product.category === 'phone_new' ? 'Teléfono Nuevo' : product.category === 'accessory' ? 'Accesorio' : product.category}</span>
                      </div>
                      <div class="detail-row">
                        <span class="detail-label">Condición:</span>
                        <span class="detail-value">Nuevo</span>
                      </div>
                      <div class="detail-row">
                        <span class="detail-label">📅 Fecha de ingreso:</span>
                        <span class="detail-value">${dateText}</span>
                      </div>
                    </div>
                  `}

                  ${product.description ? `
                    <div class="detail-section">
                      <h4>Descripción</h4>
                      <p class="product-description">${product.description}</p>
                    </div>
                  ` : ''}
                </div>
              </div>
            </div>
            <div class="modal-footer product-view-footer">
              <div class="footer-actions-left">
                <button type="button" class="btn btn-secondary modal-close-btn">Cerrar</button>
              </div>
              <div class="footer-actions-right">
              <button type="button" class="btn btn-outline view-edit-btn" title="Editar producto">
                ${ICON_EDIT} Editar
              </button>
              <button type="button" class="btn btn-danger view-delete-btn" title="Eliminar producto">
                ${ICON_TRASH} Eliminar
              </button>
            </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _attachViewProductModalEventHandlers(modalContainer, product) {
    const close = () => {
      modalContainer.remove();
    };

    const closeBtn = modalContainer.querySelector('.modal-close');
    if (closeBtn) closeBtn.addEventListener('click', close);

    const closeBtn2 = modalContainer.querySelector('.modal-close-btn');
    if (closeBtn2) closeBtn2.addEventListener('click', close);

    modalContainer.addEventListener('click', (e) => {
      if (e.target === modalContainer) close();
    });

    const editBtn = modalContainer.querySelector('.view-edit-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        close();
        this.openEditProductModal(
          product.id,
          product.name,
          Number(product.price),
          Number(product.stock_quantity),
          product.category,
          product.condition || 'nuevo',
          Number(product.cost) || 0
        );
      });
    }

    const deleteBtn = modalContainer.querySelector('.view-delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (confirm(`¿Estás seguro de que querés eliminar el producto "${product.name}" del stock?`)) {
          close();
          this.deleteProduct(product.id);
        }
      });
    }
  }

  _renderEditForm(product) {
    const isUsed = product.category === 'phone_used' || product.condition === 'usado';
    return `
      <div class="modal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Editar Producto</h3>
            <button class="btn btn-outline modal-close">×</button>
          </div>
          <div class="modal-body">
            <form id="edit-item-form">
              <input type="hidden" name="product_id" value="${product.id}" />
              <div class="form-row">
                <div class="form-group">
                  <label>Nombre del producto</label>
                  <input type="text" name="name" class="input-field" value="${product.name}" required />
                </div>
                <div class="form-group">
                  <label>Categoría</label>
                  <select name="category" class="input-field" onchange="this.form.used_fields_edit.style.display=this.value==='phone_used'?'block':'none'">
                    <option value="phone_new" ${product.category === 'phone_new' ? 'selected' : ''}>📱 Teléfono Nuevo</option>
                    <option value="phone_used" ${product.category === 'phone_used' ? 'selected' : ''}>📱 Teléfono Usado</option>
                    <option value="accessory" ${product.category === 'accessory' ? 'selected' : ''}>🎧 Accesorio</option>
                  </select>
                </div>
              </div>
              <div class="form-row" id="used_fields_edit" style="display:${isUsed ? 'block' : 'none'}">
                <div class="form-group">
                  <label>Salud batería (%)</label>
                  <input type="number" name="battery_health" class="input-field" min="0" max="100" value="${product.battery_percentage || 85}" />
                </div>
                <div class="form-group">
                  <label>Edad del dispositivo (meses)</label>
                  <input type="number" name="device_age_months" class="input-field" min="0" value="${parseInt(product.usage_time) || 18}" />
                </div>
                <div class="form-group">
                  <label>Nombre cliente intercambio</label>
                  <input type="text" name="trade_customer_name" class="input-field" value="${product.trade_customer_name || ''}" />
                </div>
                <div class="form-group">
                  <label>Teléfono cliente intercambio</label>
                  <input type="text" name="trade_customer_phone" class="input-field" value="${product.trade_customer_phone || ''}" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Precio</label>
                  <input type="number" name="price" class="input-field" value="${product.price}" required />
                </div>
                <div class="form-group">
                  <label>Costo</label>
                  <input type="number" name="cost" class="input-field" value="${product.cost || 0}" required min="0" />
                </div>
                <div class="form-group">
                  <label>Stock</label>
                  <input type="number" name="stock_quantity" class="input-field" value="${product.stock_quantity}" required min="0" />
                </div>
                <div class="form-group">
                  <label>Punto de reorden</label>
                  <input type="number" name="reorder_point" class="input-field" value="${product.reorder_point || 0}" required min="0" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>SKU</label>
                  <input type="text" name="sku" class="input-field" value="${product.sku || ''}" required />
                </div>
                <div class="form-group">
                  <label>Descripción</label>
                  <textarea name="description" class="input-field" rows="3">${product.description || ''}</textarea>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary">Cancelar</button>
            <button type="submit" form="edit-item-form" class="btn btn-primary">Guardar Cambios</button>
          </div>
        </div>
      </div>
    `;
  }

  _attachEditModalEventHandlers(modalContainer) {
    const form = modalContainer.querySelector('#edit-item-form');
    const productId = form.querySelector('input[name="product_id"]').value;
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this._handleEditItemSubmit(form, modalContainer, productId);
      });
    }

    const closeBtn = modalContainer.querySelector('.modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        modalContainer.remove();
      });
    }

    const cancelBtn = modalContainer.querySelector('.modal-footer .btn-secondary');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        modalContainer.remove();
      });
    }

    modalContainer.addEventListener('click', (e) => {
      if (e.target === modalContainer) {
        modalContainer.remove();
      }
    });
  }

  async _handleEditItemSubmit(form, modalContainer, productId) {
    const formData = new FormData(form);
    const category = formData.get('category');

    const productData = {
      name: formData.get('name'),
      category: category,
      price: parseFloat(formData.get('price')),
      cost: parseFloat(formData.get('cost')) || 0,
      stock_quantity: parseInt(formData.get('stock_quantity'), 10),
      reorder_point: parseInt(formData.get('reorder_point'), 10),
      sku: formData.get('sku'),
      description: formData.get('description'),
    };

    if (category === 'phone_used') {
      productData.battery_percentage = parseInt(formData.get('battery_health'), 10) || 85;
      productData.usage_time = `${parseInt(formData.get('device_age_months'), 10) || 18} meses`;
      productData.trade_customer_name = formData.get('trade_customer_name') || '';
      productData.trade_customer_phone = formData.get('trade_customer_phone') || '';
      productData.condition = 'usado';
    } else {
      productData.condition = 'nuevo';
    }

    this._updateProduct(productId, productData, modalContainer);
  }

  async _updateProduct(productId, productData, modalContainer) {
    try {
      const response = await apiClient.put(`/products/${productId}`, productData);
      const updatedProduct = response.data;
      const index = this.products.findIndex((p) => p.id == productId);
      if (index !== -1) {
        this.products[index] = updatedProduct;
      }
      this._applyFilters();
      stateManager.setState('products', this.products);
      modalContainer.remove();
      if (this._mountedContainer) {
        this._mountedContainer.innerHTML = this.render();
        this.attachEventHandlers(this._mountedContainer);
      }
    } catch (error) {
      console.error('Error actualizando producto:', error);
      alert('Error al actualizar el producto: ' + error.message);
    }
  }

  async deleteProduct(productId) {
    try {
      await apiClient.delete(`/products/${productId}`);
      this.products = this.products.filter((p) => p.id != productId);
      this._applyFilters();
      stateManager.setState('products', this.products);
      if (this._mountedContainer) {
        this._mountedContainer.innerHTML = this.render();
        this.attachEventHandlers(this._mountedContainer);
      }
    } catch (error) {
      console.error('Error eliminando producto:', error);
      alert('Error al eliminar el producto: ' + error.message);
    }
  }
}

const stockCatalog = new StockCatalog();
export default stockCatalog;
