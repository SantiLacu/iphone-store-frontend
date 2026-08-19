import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';

class DashboardUI {
  constructor() {
    this.data = null;
    this._sales = [];
    this._products = [];
  }

  _syncFromState() {
    const salesState = stateManager.getState('sales');
    this._sales = Array.isArray(salesState) ? [...salesState] : [];

    const productsState = stateManager.getState('products');
    this._products = Array.isArray(productsState) ? [...productsState] : [];
  }

  _calcTotals() {
    this._syncFromState();

    const today = new Date().toISOString().split('T')[0];
    const todaySales = this._sales.filter((s) => {
      const saleDate = (s.created_at || s.date || '').split('T')[0];
      return saleDate === today;
    });

    let revenue = 0;
    let totalCost = 0;

    todaySales.forEach((sale) => {
      const totalAmount = Number(sale.total_amount || 0);
      revenue += totalAmount;

      if (sale.items && Array.isArray(sale.items)) {
        sale.items.forEach((item) => {
          const cost = Number(item.cost_price || item.unit_cost || 0);
          const qty = Number(item.quantity || 0);
          totalCost += cost * qty;
        });
      }
      if (sale.metrics && sale.metrics.total_cost) {
        totalCost += Number(sale.metrics.total_cost || 0);
      }
    });

    const grossProfit = revenue - totalCost;
    const salesCount = todaySales.length;
    const averageTicket = salesCount > 0 ? revenue / salesCount : 0;
    const lowStockCount = this._products.filter(
      (p) => Number(p.stock_quantity) <= (Number(p.reorder_point) || 0)
    ).length;

    return {
      date: today,
      revenue: parseFloat(revenue.toFixed(2)),
      grossProfit: parseFloat(grossProfit.toFixed(2)),
      salesCount,
      averageTicket: parseFloat(averageTicket.toFixed(2)),
      lowStockCount,
      totalCost: parseFloat(totalCost.toFixed(2)),
      todaySales,
    };
  }

  async loadDashboard() {
    try {
      const response = await apiClient.get('/dashboard/today');
      const apiData = response.data || {};

      const computed = this._calcTotals();
      const merged = {
        date: computed.date || apiData.date,
        revenue: computed.revenue > 0 ? computed.revenue : (apiData.revenue || 0),
        salesCount: computed.salesCount > 0 ? computed.salesCount : (apiData.salesCount || 0),
        averageTicket: computed.averageTicket > 0 ? computed.averageTicket : (apiData.averageTicket || 0),
        lowStockCount: computed.lowStockCount > 0 ? computed.lowStockCount : (apiData.lowStockCount || 0),
        grossProfit: computed.grossProfit,
        totalCost: computed.totalCost,
        todaySales: computed.todaySales,
      };

      this.data = merged;
      stateManager.setState('dashboard', merged);
      return this.data;
    } catch (error) {
      console.error('Error loading dashboard:', error);
      const fallback = this._calcTotals();
      this.data = fallback;
      stateManager.setState('dashboard', fallback);
      return this.data;
    }
  }

  render(data = this.data) {
    if (!data) {
      const computed = this._calcTotals();
      this.data = computed;
      data = computed;
    }

    const {
      revenue = 0,
      grossProfit = 0,
      salesCount = 0,
      averageTicket = 0,
      lowStockCount = 0,
      date,
    } = data;

    const revenueClass = revenue >= 0 ? 'positive' : 'negative';
    const profitClass = grossProfit >= 0 ? 'positive' : 'negative';

    return `
      <div class="dashboard-header">
        <h2>Dashboard - ${date || 'Hoy'}</h2>
        <p class="text-muted">Resumen de ventas de hoy</p>
      </div>

      <div class="grid grid-cols-4 spacer-top-lg">
        <div class="metric-card">
          <div class="metric-label">Ingresos Totales</div>
          <div class="metric-value ${revenueClass}">$${Number(revenue).toLocaleString('es-AR', {minimumFractionDigits: 2})}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Ganancia Bruta</div>
          <div class="metric-value ${profitClass}">$${Number(grossProfit).toLocaleString('es-AR', {minimumFractionDigits: 2})}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Ventas</div>
          <div class="metric-value">${salesCount}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Ticket Promedio</div>
          <div class="metric-value">$${Number(averageTicket).toLocaleString('es-AR', {minimumFractionDigits: 2})}</div>
        </div>
      </div>

      <div class="spacer-top-lg">
        <div class="metric-card">
          <div class="metric-label">Stock Bajo</div>
          <div class="metric-value ${lowStockCount > 0 ? 'negative' : ''}">${lowStockCount} productos</div>
        </div>
      </div>

      <div class="spacer-top-lg" id="sales-list-container">
        ${this._renderRecentSales(data.todaySales || [])}
      </div>
    `;
  }

  _renderRecentSales(sales) {
    if (!sales || sales.length === 0) {
      return `
        <div class="text-center spacer-top-md">
          <p class="text-muted">No hay ventas registradas para hoy.</p>
        </div>
      `;
    }

    const recent = sales.slice(0, 5);

    let rows = '';
    recent.forEach((sale) => {
      const total = Number(sale.total_amount || 0);
      const saleDate = sale.created_at
        ? new Date(sale.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
        : '—';
      const method = sale.payment_method || 'cash';
      const methodLabel = method === 'cash' || method === 'cash_ars' ? 'Efectivo' : method;

      rows += `
        <tr>
          <td><span class="text-muted">${sale.sale_number || `#${sale.id || '—'}`}</span></td>
          <td>${saleDate}</td>
          <td>${methodLabel}</td>
          <td class="text-right">$${total.toLocaleString('es-AR', {minimumFractionDigits: 2})}</td>
        </tr>
      `;
    });

    return `
      <div class="metric-card">
        <h3 class="metric-label">Ventas Recientes</h3>
        <table class="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Hora</th>
              <th>Método</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }
}

const dashboardUI = new DashboardUI();

export default dashboardUI;
