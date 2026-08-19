import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';

class TradeInModal {
  constructor() {
    this.onComplete = null;
    this.onCancel = null;
    this._boundHandleKey = this._handleKeydown.bind(this);
  }

  show(total) {
    this.total = total;
    this.remaining = total;

    const overlay = document.createElement('div');
    overlay.className = 'trade-in-overlay active';
    overlay.innerHTML = `
      <div class="trade-in-modal centered">
        <div class="trade-in-header">
          <h3>📱 Ingresar Trade-In</h3>
          <button class="trade-in-close" data-action="close">×</button>
        </div>
        <div class="trade-in-body">
          <p class="trade-in-total">Total a pagar: <strong>$${total.toFixed(2)}</strong></p>
          <div class="trade-in-preview">
            <div>Descuento Trade-In: <span id="ti-discount">$0.00</span></div>
            <div>Restante: <span id="ti-remaining">$${total.toFixed(2)}</span></div>
          </div>

          <div class="form-group">
            <label>Modelo del dispositivo *</label>
            <input type="text" id="ti-model" class="input-field" placeholder="Ej: iPhone 13 Pro Max" required />
          </div>

          <div class="form-group">
            <label>Nombre del cliente *</label>
            <input type="text" id="ti-customer-name" class="input-field" placeholder="Ej: María González" required />
          </div>

          <div class="form-group">
            <label>Teléfono del cliente *</label>
            <input type="tel" id="ti-customer-phone" class="input-field" placeholder="Ej: +54 9 11 1234-5678" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Batería (%)</label>
              <input type="number" id="ti-battery" class="input-field" min="0" max="100" placeholder="80" />
            </div>
            <div class="form-group">
            <label>Tiempo de uso (años y meses)</label>
            <input type="text" id="ti-age" class="input-field" placeholder="Ej: 1a, 6m, 1a 6m, o solo meses" />
          </div>
          </div>

          <div class="form-group">
            <label>Precio del usado (costo) *</label>
            <div class="price-input-row">
              <span class="currency">$</span>
              <input type="number" id="ti-price" class="input-field" min="0" step="0.01" placeholder="400" required />
            </div>
          </div>
        </div>
        <div class="trade-in-footer">
          <button class="btn btn-secondary" data-action="close">Cancelar</button>
          <button class="btn btn-primary" data-action="confirm">Aplicar Trade-In</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    this.overlay = overlay;
    window.tradeInModal = this;
    document.addEventListener('keydown', this._boundHandleKey);

    this._bindEvents(overlay);
  }

  _bindEvents(overlay) {
    overlay.querySelectorAll('#ti-battery, #ti-age, #ti-price').forEach(input => {
      input.addEventListener('input', () => this._updatePreview(overlay));
    });

    overlay.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this._hide();
          if (this.onCancel) this.onCancel();
        } else if (action === 'confirm') {
          this._confirm(overlay);
        }
      });
    });
  }

  _updatePreview(overlay) {
    const price = parseFloat(overlay.querySelector('#ti-price')?.value || 0);
    const remaining = Math.max(0, this.total - price);
    this.remaining = remaining;

    const discountEl = overlay.querySelector('#ti-discount');
    const remainingEl = overlay.querySelector('#ti-remaining');
    if (discountEl) discountEl.textContent = `$${price.toFixed(2)}`;
    if (remainingEl) remainingEl.textContent = `$${remaining.toFixed(2)}`;
  }

  _parseAge(str) {
    if (!str) return 0;
    const trimmed = str.trim();
    // Formatos: "1a 6m", "1a", "6m", "1", "1 año 6 meses", "12 meses"
    const yearMatch = trimmed.match(/(\d+)\s*[aA]\s*/);
    const monthMatch = trimmed.match(/(\d+)\s*[mM]\s*$/);
    const standaloneNumber = parseInt(trimmed, 10);

    let years = 0;
    let months = 0;

    // Si tiene ambos marcadores "a" y "m" (ej: "1a 6m")
    if (yearMatch && monthMatch) {
      years = parseInt(yearMatch[1]) || 0;
      months = parseInt(monthMatch[1]) || 0;
    }
    // Si solo tiene "m" (ej: "6m", "12m") - el número es meses
    else if (monthMatch && !yearMatch) {
      months = parseInt(monthMatch[1]) || 0;
    }
    // Si solo tiene "a" (ej: "1a", "2a") - el número es años
    else if (yearMatch && !monthMatch) {
      years = parseInt(yearMatch[1]) || 0;
    }
    // Si es un número solitario sin sufijo (ej: "1", "12")
    // Si el número es >= 12, tratamos como años; si < 12, tratamos como meses
    else if (!isNaN(standaloneNumber)) {
      if (standaloneNumber >= 12) {
        years = parseInt(trimmed, 10);
      } else {
        months = standaloneNumber;
      }
    }

    const result = years * 12 + months;
    console.log('[trade-in] _parseAge input:', JSON.stringify(str), '-> years:', years, 'months:', months, 'total:', result);
    return result;
  }

  _confirm(overlay) {
    const model = overlay.querySelector('#ti-model')?.value?.trim();
    const battery = parseInt(overlay.querySelector('#ti-battery')?.value || 0);
    const ageStr = overlay.querySelector('#ti-age')?.value?.trim() || '';
    const price = parseFloat(overlay.querySelector('#ti-price')?.value || 0);
    const customerName = overlay.querySelector('#ti-customer-name')?.value?.trim() || '';
    const customerPhone = overlay.querySelector('#ti-customer-phone')?.value?.trim() || '';

    if (!model) {
      alert('Ingresá el modelo del dispositivo');
      return;
    }
    if (!customerName) {
      alert('Ingresá el nombre del cliente');
      return;
    }
    if (!customerPhone) {
      alert('Ingresá el teléfono del cliente');
      return;
    }
    if (battery <= 0 || battery > 100) {
      alert('Ingresá un porcentaje de batería válido (1-100)');
      return;
    }
    if (price <= 0) {
      alert('Ingresá un precio válido para el usado');
      return;
    }

    const deviceAgeMonths = this._parseAge(ageStr);
    const tradeInData = {
      model,
      battery_health: battery,
      device_age_months: deviceAgeMonths,
      discount_price: price,
      trade_customer_name: customerName,
      trade_customer_phone: customerPhone,
    };
    console.log('[trade-in] _confirm data:', JSON.stringify(tradeInData));

    this._hide();

    if (this.onComplete) {
      this.onComplete(tradeInData);
    }
  }

  _handleKeydown(e) {
    if (e.key === 'Escape') {
      this._hide();
      if (this.onCancel) this.onCancel();
    }
  }

  _hide() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
    document.removeEventListener('keydown', this._boundHandleKey);
    window.tradeInModal = null;
  }
}

const tradeInModal = new TradeInModal();
export default tradeInModal;