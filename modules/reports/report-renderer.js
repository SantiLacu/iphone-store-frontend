import reportManager from './report-manager.js';

class ReportRenderer {
  constructor(container, router) {
    this.container = container;
    this.router = router;
    this.currentReport = 'net-profit';
    this.dateRange = { startDate: '', endDate: '' };
  }

  async render() {
    const access = reportManager.checkAccess(this.currentReport);
    if (!access.granted) {
      this._renderAccessDenied();
      return;
    }

    let data;
    switch (this.currentReport) {
      case 'net-profit':
        data = await reportManager.getNetProfit(this.dateRange.startDate, this.dateRange.endDate);
        break;
      case 'gross-profit':
        data = await reportManager.getGrossProfit(this.dateRange.startDate, this.dateRange.endDate);
        break;
      case 'daily-expenses':
        data = await reportManager.getDailyExpenses(this.dateRange.startDate, this.dateRange.endDate);
        break;
      default:
        data = await reportManager.getNetProfit(this.dateRange.startDate, this.dateRange.endDate);
    }

    this.container.innerHTML = `
      <div class="container">
        <div class="header">
          <h2>Reportes Financieros</h2>
          <span class="text-muted" style="font-size: var(--font-size-sm);">
            Última actualización: ${new Date().toLocaleTimeString()}
          </span>
        </div>

        <div class="nav spacer-top-sm">
          <div class="nav-item ${this.currentReport === 'net-profit' ? 'active' : ''}" data-report="net-profit">Utilidad Neta</div>
          <div class="nav-item ${this.currentReport === 'gross-profit' ? 'active' : ''}" data-report="gross-profit">Utilidad Bruta</div>
          <div class="nav-item ${this.currentReport === 'daily-expenses' ? 'active' : ''}" data-report="daily-expenses">Gastos Diarios</div>
        </div>

        <div class="card spacer-top-sm">
          <form id="date-range-form" class="input-group">
            <div style="display: flex; gap: var(--space-4); align-items: flex-end;">
              <div class="input-group">
                <label for="start-date">Fecha de Inicio</label>
                <input type="date" id="start-date" name="startDate" value="${this.dateRange.startDate}" />
              </div>
              <div class="input-group">
                <label for="end-date">Fecha de Fin</label>
                <input type="date" id="end-date" name="endDate" value="${this.dateRange.endDate}" />
              </div>
              <button type="submit" class="btn btn-primary">Aplicar</button>
              <button type="button" id="export-btn" class="btn btn-primary">Exportar CSV</button>
              <button type="button" id="export-history-btn" class="btn btn-secondary">Exportar Histórico Ventas</button>
            </div>
          </form>
        </div>

        <div class="card spacer-top-sm">
          ${this._renderReportContent(this.currentReport, data)}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderReportContent(reportType, data) {
    switch (reportType) {
      case 'net-profit':
        return this._renderNetProfit(data);
      case 'gross-profit':
        return this._renderGrossProfit(data);
      case 'daily-expenses':
        return this._renderDailyExpenses(data);
      default:
        return this._renderNetProfit(data);
    }
  }

  _renderNetProfit(data) {
    const role = data.role || 'manager';
    return `
      <div>
        <h3>Utilidad Neta ${role === 'cashier' ? '(Vista Cajero)' : '(Vista Gerente)'}</h3>
        ${data.note ? `<p class="text-muted">${data.note}</p>` : ''}
        <div class="grid grid-cols-3 spacer-top-sm">
          <div class="metric-card">
            <p class="metric-label">Ingresos</p>
            <p class="metric-value positive">$${Number(data.revenue || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
          <div class="metric-card">
            <p class="metric-label">Gastos</p>
            <p class="metric-value negative">$${Number(data.expenses || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
          <div class="metric-card">
            <p class="metric-label">Utilidad Neta</p>
            <p class="metric-value ${data.netProfit >= 0 ? 'positive' : 'negative'}">$${Number(data.netProfit || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
        </div>
        <table class="table spacer-top-sm">
          <thead>
            <tr>
              <th>Concepto</th>
              <th class="text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Conteo de Ventas</td>
              <td class="text-right">${data.salesCount}</td>
            </tr>
            <tr>
              <td>Conteo de Gastos</td>
              <td class="text-right">${data.expensesCount}</td>
            </tr>
            <tr>
              <td>Período</td>
              <td class="text-right">${data.period.startDate} a ${data.period.endDate}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  _renderGrossProfit(data) {
    const role = data.role || 'manager';
    return `
      <div>
        <h3>Utilidad Bruta ${role === 'cashier' ? '(Vista Cajero)' : '(Vista Gerente)'}</h3>
        ${data.note ? `<p class="text-muted">${data.note}</p>` : ''}
        <div class="grid grid-cols-3 spacer-top-sm">
          <div class="metric-card">
            <p class="metric-label">Ingresos</p>
            <p class="metric-value positive">$${Number(data.revenue || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
          <div class="metric-card">
            <p class="metric-label">Descuentos</p>
            <p class="metric-value negative">$${Number(data.discounts || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
          <div class="metric-card">
            <p class="metric-label">Utilidad Bruta</p>
            <p class="metric-value ${data.grossProfit >= 0 ? 'positive' : 'negative'}">$${Number(data.grossProfit || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
        </div>
        <table class="table spacer-top-sm">
          <thead>
            <tr>
              <th>Concepto</th>
              <th class="text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Conteo de Ventas</td>
              <td class="text-right">${data.salesCount}</td>
            </tr>
            <tr>
              <td>Conteo de Artículos</td>
              <td class="text-right">${data.itemsCount}</td>
            </tr>
            <tr>
              <td>Período</td>
              <td class="text-right">${data.period.startDate} a ${data.period.endDate}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  _renderDailyExpenses(data) {
    const dailyTotals = data.dailyTotals || [];
    return `
      <div>
        <h3>Gastos Diarios</h3>
        <div class="grid grid-cols-3 spacer-top-sm">
          <div class="metric-card">
            <p class="metric-label">Total de Gastos</p>
            <p class="metric-value negative">$${Number(data.totalExpenses || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</p>
          </div>
          <div class="metric-card">
            <p class="metric-label">Conteo de Gastos</p>
            <p class="metric-value">${data.totalCount}</p>
          </div>
          <div class="metric-card">
            <p class="metric-label">Período</p>
            <p>${data.period.startDate} a ${data.period.endDate}</p>
          </div>
        </div>

        <table class="table spacer-top-sm">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Descripción</th>
              <th class="text-right">Monto</th>
            </tr>
          </thead>
          <tbody>
            ${dailyTotals.map((day) => `
              ${day.expenses.map((expense) => `
                <tr>
                  <td>${day.date}</td>
                  <td>${expense.description}</td>
                  <td class="text-right">$${Number(expense.amount || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</td>
                </tr>
              `).join('')}
              <tr style="border-top: 1px solid var(--color-gray-300); font-weight: var(--font-weight-bold);">
                <td>Total Diario (${day.date})</td>
                <td></td>
                <td class="text-right">$${Number(day.total || 0).toLocaleString('es-AR', {minimumFractionDigits: 2})}</td>
              </tr>
            `).join('')}
            ${dailyTotals.length === 0 ? '<tr><td colspan="3" class="text-center text-muted">No hay datos para el período seleccionado</td></tr>' : ''}
          </tbody>
        </table>
      </div>
    `;
  }

  _renderAccessDenied() {
    this.container.innerHTML = `
      <div class="container">
        <div class="card">
          <h2 class="text-error">Acceso Denegado</h2>
          <p>Los reportes de <strong>${this.currentReport.replace(/-/g, ' ')}</strong> están restringidos a gerentes.</p>
          <p>Su rol actual no tiene permiso para ver este reporte.</p>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    const navItems = this.container.querySelectorAll('.nav-item[data-report]');
    const dateForm = this.container.querySelector('#date-range-form');
    const exportBtn = this.container.querySelector('#export-btn');
    const exportHistoryBtn = this.container.querySelector('#export-history-btn');

    navItems.forEach((item) => {
      item.addEventListener('click', () => {
        this.currentReport = item.dataset.report;
        this.render();
      });
    });

    if (dateForm) {
      dateForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const startDate = dateForm.querySelector('#start-date').value;
        const endDate = dateForm.querySelector('#end-date').value;
        this.dateRange = { startDate, endDate };
        this.render();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        reportManager.exportReport(
          this.currentReport,
          'csv',
          this.dateRange.startDate,
          this.dateRange.endDate
        );
      });
    }

    if (exportHistoryBtn) {
      exportHistoryBtn.addEventListener('click', async () => {
        try {
          exportHistoryBtn.disabled = true;
          exportHistoryBtn.textContent = 'Exportando...';
          await reportManager.exportSalesHistory();
          exportHistoryBtn.textContent = 'Exportar Histórico Ventas';
          exportHistoryBtn.disabled = false;
        } catch (error) {
          console.error('Error:', error);
          alert(error.message || 'Error al exportar historial de ventas');
          exportHistoryBtn.textContent = 'Exportar Histórico Ventas';
          exportHistoryBtn.disabled = false;
        }
      });
    }
  }
}

export default ReportRenderer;