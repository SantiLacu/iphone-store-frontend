import phoneManager from './phone-manager.js';
import stateManager from '../services/state-store.js';

class PhoneUI {
  constructor(container, router) {
    this.container = container;
    this.router = router;
    this.editingPhone = null;
    this.showingUsed = false;
  }

  async render() {
    const phones = this.showingUsed ? await phoneManager.getUsedPhones() : await phoneManager.getPhones();

    this.container.innerHTML = `
      <div class="container">
        <div class="header">
          <div class="nav">
            <div class="nav-item ${!this.showingUsed ? 'active' : ''}" data-view="new">Teléfonos Nuevos</div>
            <div class="nav-item ${this.showingUsed ? 'active' : ''}" data-view="used">Teléfonos Usados</div>
          </div>
          <button id="add-phone-btn" class="btn btn-primary">Agregar Teléfono</button>
        </div>

        ${this._renderPhoneGrid(phones)}
      </div>

      <div id="form-modal" class="form-modal inactive">
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title" id="form-title">Agregar Teléfono</h3>
            <button class="modal-close" id="close-modal">&times;</button>
          </div>
          <form id="phone-form">
            <div class="input-group">
              <label for="name">Nombre</label>
              <input type="text" id="name" name="name" required />
            </div>
            <div class="input-group">
              <label for="sku">SKU</label>
              <input type="text" id="sku" name="sku" required />
            </div>
            <div class="input-group">
              <label for="price">Precio</label>
              <input type="number" id="price" name="price" step="0.01" required />
            </div>
            <div class="input-group">
              <label for="stock_quantity">Cantidad en Stock</label>
              <input type="number" id="stock_quantity" name="stock_quantity" required />
            </div>
            <div class="input-group">
              <label for="reorder_point">Punto de Reorden</label>
              <input type="number" id="reorder_point" name="reorder_point" value="1" />
            </div>
            ${!this.showingUsed ? '' : `
              <div class="input-group">
                <label for="trade_in_value">Valor de Intercambio</label>
                <input type="number" id="trade_in_value" name="trade_in_value" step="0.01" />
              </div>
            `}
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="cancel-btn">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderPhoneGrid(phones) {
    if (!phones || phones.length === 0) {
      return `<div class="card spacer-top-sm"><p>No se encontraron teléfonos.</p></div>`;
    }

    return `
      <div class="grid grid-cols-3 spacer-top-sm">
        ${phones.map((phone) => `
          <div class="card" data-id="${phone.id}">
            <h3>${phone.name}</h3>
            <p>SKU: ${phone.sku}</p>
            <p>Precio: $${phone.price}</p>
            <p>Stock: ${phone.stock_quantity}</p>
            ${phone.category === 'phone_used' && phone.trade_in_value
              ? `<p>Valor de intercambio: $${phone.trade_in_value}</p>`
              : ''}
            <div class="spacer-top-sm" style="display: flex; gap: var(--space-2);">
              <button class="btn btn-secondary btn-sm" data-action="edit">Editar</button>
              <button class="btn btn-secondary btn-sm" data-action="stock">Stock</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  _bindEvents() {
    const phoneForm = this.container.querySelector('#phone-form');
    const formModal = this.container.querySelector('#form-modal');
    const addBtn = this.container.querySelector('#add-phone-btn');
    const closeModalBtn = this.container.querySelector('#close-modal');
    const cancelBtn = this.container.querySelector('#cancel-btn');
    const navItems = this.container.querySelectorAll('.nav-item[data-view]');

    navItems.forEach((item) => {
      item.addEventListener('click', () => {
        this.showingUsed = item.dataset.view === 'used';
        this.render();
      });
    });

    addBtn.addEventListener('click', () => {
      this.editingPhone = null;
      this._openForm('Agregar Teléfono', {});
    });

    closeModalBtn.addEventListener('click', () => this._closeForm());
    cancelBtn.addEventListener('click', () => this._closeForm());

    this.container.addEventListener('click', (event) => {
      const card = event.target.closest('[data-action]');
      if (!card) return;

      const action = card.dataset.action;
      const phoneCard = card.closest('[data-id]');
      const phoneId = phoneCard ? phoneCard.dataset.id : null;

      if (action === 'edit' && phoneId) {
        this._editPhone(phoneId);
      } else if (action === 'stock' && phoneId) {
        this._adjustStock(phoneId);
      }
    });

    phoneForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const formData = new FormData(phoneForm);
      const data = Object.fromEntries(formData.entries());

      try {
        if (this.editingPhone) {
          await phoneManager.updatePhone(this.editingPhone.id, data);
        } else {
          if (this.showingUsed) {
            await phoneManager.addUsedPhone(data);
          } else {
            await phoneManager.addPhone(data);
          }
        }
        this._closeForm();
        this.render();
      } catch (error) {
        console.error('Error al guardar teléfono:', error);
      }
    });
  }

  _openForm(title, phone) {
    this.editingPhone = phone;
    const formModal = this.container.querySelector('#form-modal');
    const formTitle = this.container.querySelector('#form-title');
    const form = this.container.querySelector('#phone-form');

    if (formTitle) formTitle.textContent = title;
    if (phone && phone.id) {
      form.name.value = phone.name || '';
      form.sku.value = phone.sku || '';
      form.price.value = phone.price || '';
      form.stock_quantity.value = phone.stock_quantity || '';
      form.reorder_point.value = phone.reorder_point || 1;
      if (phone.trade_in_value !== undefined) {
        form.trade_in_value.value = phone.trade_in_value || '';
      }
    } else {
      form.reset();
    }

    if (formModal) formModal.className = 'form-modal active';
  }

  _closeForm() {
    const formModal = this.container.querySelector('#form-modal');
    if (formModal) formModal.className = 'form-modal inactive';
    this.editingPhone = null;
  }

  async _editPhone(id) {
    try {
      const phone = await phoneManager.getPhoneById(id);
      this._openForm('Editar Teléfono', phone);
    } catch (error) {
      console.error('Error al cargar teléfono:', error);
    }
  }

  async _adjustStock(id) {
    const quantity = prompt('Ingrese el ajuste de stock (use - para decremento):');
    if (quantity === null) return;

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty === 0) return;

    try {
      await phoneManager.updateStock(id, qty);
      this.render();
    } catch (error) {
      console.error('Error al actualizar stock:', error);
    }
  }
}

export default PhoneUI;
