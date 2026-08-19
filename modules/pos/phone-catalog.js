// phone-catalog.js[cite: 4]
import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import checkoutManager from './checkout-manager.js';

const CONDITION_TABS = {
  new: { label: 'Nuevos', condition: 'nuevo' },
  used: { label: 'Usados', condition: 'usado' },
};

class PhoneCatalog {
  constructor() {
    this.products = [];
    this.filteredProducts = [];
    this.currentCategory = 'all';
    this.currentCondition = 'all';
    this.searchQuery = '';
    this.onProductsLoaded = null;
    this._mountedContainer = null;
    this._boundLoadProducts = this.loadProducts.bind(this);
    stateManager.subscribe('products_refresh', this._boundLoadProducts);

    checkoutManager.on('cart_updated', () => {
      if (this._mountedContainer && document.body.contains(this._mountedContainer)) {
        this._mountedContainer.innerHTML = this.render();
        this.attachEventHandlers(this._mountedContainer);
      } else {
        this._mountedContainer = null;
      }
    });
  }

  async loadProducts() {
    try {
      const response = await apiClient.get('/products');
      this.products = response.data || [];
      this._applyFilters();
      stateManager.setState('products', this.products);
      if (this.onProductsLoaded) this.onProductsLoaded(this.products.length);
      return this.products;
    } catch (error) {
      console.error('Error loading products:', error);
      this.products = [];
      this.filteredProducts = [];
      if (this.onProductsLoaded) this.onProductsLoaded(0);
      return [];
    }
  }

  _applyFilters() {
    let filtered = this.products;
    if (this.currentCategory === 'phones') {
      filtered = this.products.filter(p => p.category === 'phone_new' || p.category === 'phone_used');
    } else if (this.currentCategory === 'accessories') {
      filtered = this.products.filter(p => p.category === 'accessory');
    }
    if (this.currentCondition && this.currentCondition !== 'all') {
      const tab = CONDITION_TABS[this.currentCondition];
      const conditionValue = tab ? tab.condition : this.currentCondition;
      filtered = filtered.filter(p => (p.condition || 'nuevo') === conditionValue);
    }
    if (this.searchQuery) {
      filtered = filtered.filter(p => p.name.toLowerCase().includes(this.searchQuery.toLowerCase()));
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

  _getCartQuantity(productId) {
    const item = checkoutManager.getCart().find((i) => String(i.product_id) === String(productId));
    return item ? item.quantity : 0;
  }

  _getProductById(productId) {
    return this.products.find(p => String(p.id) === String(productId));
  }

  _renderCategoryMeta(product) {
    if (product.category === 'phone_used' || product.condition === 'usado') {
      return `
        <div class="phone-meta" style="margin-top: 8px;">
          <span class="battery">🔋 Batería: ${product.battery_percentage || 85}%</span>
          <span class="age">🕒 Uso: ${parseInt(product.usage_time) || 18} meses</span>
        </div>
      `;
    }
    return '';
  }

  _renderProductCard(product) {
    const stock = Number(product.stock_quantity) || 0;
    const qtyInCart = this._getCartQuantity(product.id);
    const isUsed = product.category === 'phone_used' || product.condition === 'usado';
    const conditionBadge = isUsed ? '<span class="condition-badge used">Usado</span>' : '<span class="condition-badge new">Nuevo</span>';

    return `
      <div class="product-card stock-card ${qtyInCart > 0 ? 'in-cart' : ''}" data-id="${product.id}">
        <div class="product-card-header">
          ${conditionBadge}
        </div>
        
        <div class="product-info-wrapper" style="padding: 12px;">
          <div class="product-name" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
            <span>${product.name}</span>
            <span class="stock-badge ${stock <= 0 ? 'low' : ''}" style="white-space: nowrap; font-size: 0.75rem; padding: 2px 6px; border-radius: 12px; background: ${stock <= 0 ? '#fee2e2' : '#f1f5f9'}; color: ${stock <= 0 ? '#ef4444' : '#475569'};">${stock} Stock</span>
          </div>
          <div class="product-price" style="margin-top: 8px; font-weight: bold; font-size: 1.1rem;">
            $${Number(product.price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          ${this._renderCategoryMeta(product)}
        </div>

        <div class="product-card-footer">
          ${qtyInCart > 0 ? `
            <div class="qty-stepper" data-id="${product.id}">
              <button type="button" class="qty-btn minus" aria-label="Quitar uno">−</button>
              <span class="qty-value">${qtyInCart}</span>
              <button type="button" class="qty-btn plus" aria-label="Agregar uno" ${qtyInCart >= stock ? 'disabled' : ''}>+</button>
            </div>
          ` : `
            <button type="button" class="btn btn-primary add-to-cart-btn" ${stock <= 0 ? 'disabled' : ''} style="width: 100%;">
              ${stock <= 0 ? 'Sin Stock' : 'Agregar al carrito'}
            </button>
          `}
        </div>
      </div>
    `;
  }

  render() {
    const gridHtml = this.filteredProducts.map(p => this._renderProductCard(p)).join('');
    const grid = this.filteredProducts.length === 0
      ? `<div class="empty-state">No se encontraron productos</div>`
      : `<div class="product-grid">${gridHtml}</div>`;

    const conditionTabs = `
      <div class="condition-tabs" id="condition-tabs">
        ${Object.entries(CONDITION_TABS).map(([key, tab]) => `
          <button class="condition-tab ${this.currentCondition === key ? 'active' : ''}" data-condition="${key}">
            ${tab.label}
          </button>
        `).join('')}
      </div>
    `;

    const showConditionTabs = this.currentCategory === 'phones';

    return `
      <div class="catalog-header">
        <div class="catalog-header-left">
          <div class="category-carousel">
            <button class="category-btn ${this.currentCategory === 'all' ? 'active' : ''}" data-category="all">Todos</button>
            <button class="category-btn ${this.currentCategory === 'phones' ? 'active' : ''}" data-category="phones">Celulares</button>
            <button class="category-btn ${this.currentCategory === 'accessories' ? 'active' : ''}" data-category="accessories">Accesorios</button>
          </div>
          ${showConditionTabs ? conditionTabs : ''}
        </div>
      </div>
      <div class="product-grid-container">
        ${grid}
      </div>
    `;
  }

  attachAllHandlers(container) {
    this.attachEventHandlers(container);
  }

  attachEventHandlers(container) {
    if (!container) return;
    this._mountedContainer = container;

    container.querySelectorAll('.category-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setCategory(btn.dataset.category);
        container.innerHTML = this.render();
        this.attachEventHandlers(container);
      });
    });

    container.querySelectorAll('.condition-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setCondition(btn.dataset.condition);
        container.innerHTML = this.render();
        this.attachEventHandlers(container);
      });
    });

    container.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const card = e.currentTarget.closest('.product-card');
        const productId = card.dataset.id;
        const product = this._getProductById(productId);
        if (product) {
          checkoutManager.addToCart(product, 1);
        }
      });
    });

    container.querySelectorAll('.qty-stepper').forEach((stepper) => {
      const productId = stepper.dataset.id;
      const minusBtn = stepper.querySelector('.qty-btn.minus');
      const plusBtn = stepper.querySelector('.qty-btn.plus');

      minusBtn.addEventListener('click', () => {
        const currentQty = this._getCartQuantity(productId);
        if (currentQty <= 1) {
          checkoutManager.removeFromCart(productId);
        } else {
          checkoutManager.updateQuantity(productId, currentQty - 1);
        }
      });

      plusBtn.addEventListener('click', () => {
        const currentQty = this._getCartQuantity(productId);
        const product = this._getProductById(productId);
        const stock = product ? Number(product.stock_quantity) : 0;
        
        if (currentQty < stock) {
          checkoutManager.updateQuantity(productId, currentQty + 1);
        }
      });
    });
  }
}

const phoneCatalog = new PhoneCatalog();
export default phoneCatalog;