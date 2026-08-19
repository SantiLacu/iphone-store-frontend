import checkoutManager from './checkout-manager.js';

const ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';

class CartUI {
  constructor() {
    this.cartElement = null;
    this.onCheckout = null;
    this._boundRefresh = this.refresh.bind(this);
    checkoutManager.on('cart_updated', this._boundRefresh);
  }

  async loadFromBackend() {
    try {
      const response = await fetch('/api/cart', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        this.emit('cartLoaded', data.items || []);
      }
    } catch (error) {
      console.error('Error loading cart from backend:', error);
    }
  }

  addItem(productId, quantity = 1, productInfo = null) {
    const product = productInfo || { id: productId, name: `Producto ${productId}`, variant: '', price: 0 };
    checkoutManager.addToCart(product, quantity);
    this.emit('itemAdded', { productId, quantity });
  }

  removeItem(productId) {
    checkoutManager.removeFromCart(productId);
    this.emit('itemRemoved', { productId });
  }

  clearCart() {
    checkoutManager.clearCart();
    this.emit('cartCleared');
  }

  getSubtotal() {
    const cart = checkoutManager.getCart();
    return cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  }

  getTotalWithIVA() {
    const subtotal = this.getSubtotal();
    return subtotal;
  }

  getTaxAmount() {
    return 0;
  }

  getTotal() {
    return this.getSubtotal();
  }

  render() {
    const cart = checkoutManager.getCart();

    let itemsHtml;
    if (cart.length === 0) {
      itemsHtml = `<div class="cart-empty">El pedido está vacío</div>`;
    } else {
      itemsHtml = cart.map((item) => `
        <div class="cart-item" data-id="${item.product_id}">
          <div class="cart-item-details">
            <div class="item-name">${item.name}</div>
            <div class="item-price">$${Number(item.unit_price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} c/u</div>
          </div>
          <div class="cart-item-controls">
            <div class="qty-stepper" data-id="${item.product_id}">
              <button type="button" class="qty-btn minus" aria-label="Quitar uno">−</button>
              <span class="qty-value">${item.quantity}</span>
              <button type="button" class="qty-btn plus" aria-label="Agregar uno" ${item.stock_quantity && item.quantity >= item.stock_quantity ? 'disabled' : ''}>+</button>
            </div>
            <button type="button" class="remove-btn" title="Quitar del pedido" aria-label="Quitar del pedido">${ICON_TRASH}</button>
          </div>
        </div>
      `).join('');
    }

    const subtotal = this.getSubtotal();
    const total = this.getTotal();

    return `
      <div class="pos-cart" id="pos-cart">
        <div class="cart-header">
          <h3>Detalles del pedido</h3>
        </div>
        <div class="cart-items" id="cart-items">
          ${itemsHtml}
        </div>
        <div class="cart-summary">
          <div class="summary-row">
            <span>Subtotal</span>
            <span>$${subtotal.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div class="summary-row total">
            <span>Total</span>
            <span>$${total.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>
        <div class="cart-actions">
          <button type="button" class="btn btn-secondary" id="clear-cart-btn">Limpiar</button>
          <button type="button" class="btn btn-primary" id="checkout-btn" ${cart.length === 0 ? 'disabled' : ''}>Continuar</button>
        </div>
      </div>
    `;
  }

  attachCheckoutCallback(callback) {
    this.onCheckout = callback;
    if (this.cartElement) {
      this._attachCheckoutHandler(this.cartElement);
    }
  }

  attachEventHandlers(container) {
    if (!container) return;

    this._attachCheckoutHandler(container);
    this._attachClearHandler(container);
    this._attachRemoveHandlers(container);
    this._attachStepperHandlers(container);
  }

  _attachCheckoutHandler(container) {
    const checkoutBtn = container.querySelector('#checkout-btn');
    if (checkoutBtn && this.onCheckout) {
      checkoutBtn.onclick = null;
      checkoutBtn.onclick = () => this.onCheckout();
    }
  }

  _attachClearHandler(container) {
    const clearBtn = container.querySelector('#clear-cart-btn');
    if (clearBtn) {
      clearBtn.onclick = null;
      clearBtn.onclick = () => {
        checkoutManager.clearCart();
      };
    }
  }

  _attachRemoveHandlers(container) {
    const removeButtons = container.querySelectorAll('.remove-btn');
    removeButtons.forEach((btn) => {
      btn.onclick = null;
      btn.onclick = (e) => {
        e.stopPropagation();
        const itemEl = btn.closest('.cart-item');
        const productId = itemEl.dataset.id;
        checkoutManager.removeFromCart(productId);
      };
    });
  }

  _attachStepperHandlers(container) {
    const steppers = container.querySelectorAll('.cart-item .qty-stepper');
    steppers.forEach((stepper) => {
      const productId = stepper.dataset.id;
      const minusBtn = stepper.querySelector('.qty-btn.minus');
      const plusBtn = stepper.querySelector('.qty-btn.plus');
      const currentQty = parseInt(stepper.querySelector('.qty-value').textContent, 10);

      minusBtn.onclick = null;
      minusBtn.onclick = () => {
        if (currentQty <= 1) {
          checkoutManager.removeFromCart(productId);
        } else {
          checkoutManager.updateQuantity(productId, currentQty - 1);
        }
      };

      plusBtn.onclick = null;
      plusBtn.onclick = () => {
        checkoutManager.updateQuantity(productId, currentQty + 1);
      };
    });
  }

  refresh() {
    if (!this.cartElement) return;

    const parent = this.cartElement.parentNode;
    if (!parent) {
      this.cartElement = null;
      return;
    }

    const temp = document.createElement('div');
    temp.innerHTML = this.render().trim();
    const newElement = temp.firstElementChild;

    parent.replaceChild(newElement, this.cartElement);
    this.cartElement = newElement;
    this._attachCheckoutHandler(this.cartElement);
    this.attachEventHandlers(this.cartElement);
  }
}

// Mix in EventEmitter functionality
Object.assign(CartUI.prototype, {
  on(eventName, callback) {
    if (!this._events) this._events = new Map();
    if (!this._events.has(eventName)) {
      this._events.set(eventName, []);
    }
    this._events.get(eventName).push(callback);
    return () => {
      const handlers = this._events.get(eventName);
      if (handlers) {
        this._events.set(eventName, handlers.filter(h => h !== callback));
      }
    };
  },

  emit(eventName, data) {
    if (!this._events || !this._events.has(eventName)) return;
    this._events.get(eventName).forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event handler for '${eventName}':`, error);
      }
    });
  }
});

const cartUI = new CartUI();
export default cartUI;
