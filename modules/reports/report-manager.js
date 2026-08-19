import apiClient from '../services/api-client.js';
import stateManager from '../services/state-store.js';
import EventEmitter from '../services/events.js';

class ReportManager extends EventEmitter {
  constructor() {
    super();
    this._sales = [];
    this._products = [];
    this._currentUser = null;

    stateManager.subscribe('sales', (sales) => {
      if (Array.isArray(sales)) {
        this._sales = sales;
        this.emit('sales_updated', this._sales);
      }
    });

    stateManager.subscribe('products', (products) => {
      if (Array.isArray(products)) {
        this._products = products;
      }
    });

    stateManager.subscribe('currentUser', (user) => {
      this._currentUser = user;
    });
  }

  _syncFromState() {
    const salesState = stateManager.getState('sales');
    this._sales = Array.isArray(salesState) ? [...salesState] : [];

    const productsState = stateManager.getState('products');
    this._products = Array.isArray(productsState) ? [...productsState] : [];

    this._currentUser = stateManager.getState('currentUser');
  }

  checkAccess(reportType) {
    const user = this._currentUser || stateManager.getState('currentUser');
    const role = user ? user.role : null;

    if (reportType === 'net-profit' && role !== 'admin') {
      return { granted: false, role };
    }
    if (reportType === 'gross-profit' && role === 'cashier') {
      return { granted: false, role };
    }

    return { granted: true, role };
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

  _filterByDateRange(sales, startDate, endDate) {
    if (!startDate && !endDate) return sales;

    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
    if (end) end.setHours(23, 59, 59, 999);

    return sales.filter((sale) => {
      const saleDate = new Date(sale.created_at || sale.date);
      if (isNaN(saleDate.getTime())) return false;
      if (start && saleDate < start) return false;
      if (end && saleDate > end) return false;
      return true;
    });
  }

  _groupSalesByDate(sales, days) {
    const today = new Date();
    const groups = {};

    // If no days specified (or undefined), show all available dates
    const dayLimit = days !== undefined ? days : null;

    if (dayLimit) {
      for (let i = dayLimit - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        groups[key] = {
          date: d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }),
          revenue: 0,
          salesCount: 0,
          profit: 0,
        };
      }
      // Add sales to the appropriate day groups
      sales.forEach((sale) => {
        const key = (sale.created_at || sale.date || '').split('T')[0];
        if (groups[key]) {
          groups[key].revenue += Number(sale.total_amount || 0);
          groups[key].salesCount += 1;
          if (sale.metrics && typeof sale.metrics.profit === 'number') {
            groups[key].profit += sale.metrics.profit;
          } else {
            groups[key].profit += (Number(sale.total_amount || 0) - (sale.total_cost || 0));
          }
        }
      });
    } else {
      // When no limit, group all sales by their date
      sales.forEach((sale) => {
        const key = (sale.created_at || sale.date || '').split('T')[0];
        if (!groups[key]) {
          groups[key] = {
            date: key,
            revenue: 0,
            salesCount: 0,
            profit: 0,
          };
        }
        groups[key].revenue += Number(sale.total_amount || 0);
        groups[key].salesCount += 1;
        if (sale.metrics && typeof sale.metrics.profit === 'number') {
          groups[key].profit += sale.metrics.profit;
        } else {
          groups[key].profit += (Number(sale.total_amount || 0) - (sale.total_cost || 0));
        }
      });
    }

    return Object.values(groups).reverse();
  }

  _computeMetrics(sales) {
    let revenue = 0;
    let totalCost = 0;
    let hasCostData = false;

    sales.forEach((sale) => {
      const totalAmount = Number(sale.total_amount || 0);
      revenue += totalAmount;

      // Check if sale has cost data from backend metrics
      if (sale.metrics && sale.metrics.hasCostData !== undefined) {
        hasCostData = sale.metrics.hasCostData;
        if (sale.metrics.totalCost !== undefined && typeof sale.metrics.totalCost === 'number') {
          totalCost += sale.metrics.totalCost;
        }
      } else if (sale.items && Array.isArray(sale.items)) {
        sale.items.forEach((item) => {
          // Use cost snapshot from sale item if available
          const cost = item.cost !== undefined && item.cost !== null ? Number(item.cost) : null;
          const qty = Number(item.quantity || 0);
          if (cost !== null) {
            totalCost += cost * qty;
            hasCostData = true;
          }
        });
      }
    });

    // Calcular gross profit - si no hay datos de costo, retornamos null en lugar de asumir 0
    let grossProfit;
    if (hasCostData) {
      grossProfit = revenue - totalCost;
    } else {
      // No hay datos de costo suficientes - grossProfit es null
      grossProfit = null;
    }

    return {
      revenue: parseFloat(revenue.toFixed(2)),
      grossProfit,  // Puede ser null si no hay datos de costo
      totalCost: parseFloat(totalCost.toFixed(2)),
      netProfit: grossProfit !== null ? parseFloat(grossProfit.toFixed(2)) : null,
      salesCount: sales.length,
      averageTicket: sales.length > 0
        ? parseFloat((revenue / sales.length).toFixed(2))
        : 0,
      hasCostData,
    };
  }

  async getNetProfit(startDate, endDate) {
    this._syncFromState();
    let filtered = this._filterByDateRange(this._sales, startDate, endDate);
    const metrics = this._computeMetrics(filtered);

    const user = this._currentUser || stateManager.getState('currentUser');
    const role = user ? user.role : 'manager';
    const period = {
      startDate: startDate || '—',
      endDate: endDate || new Date().toISOString().split('T')[0],
    };

    return {
      revenue: metrics.revenue,
      expenses: metrics.totalCost,
      netProfit: metrics.netProfit,
      salesCount: metrics.salesCount,
      expensesCount: 0,
      period,
      role,
      note: role === 'cashier'
        ? 'Los cajeros pueden ver ingresos, pero los costos son referencia del gerente.'
        : '',
    };
  }

  async getGrossProfit(startDate, endDate) {
    this._syncFromState();
    let filtered = this._filterByDateRange(this._sales, startDate, endDate);
    const metrics = this._computeMetrics(filtered);

    const user = this._currentUser || stateManager.getState('currentUser');
    const role = user ? user.role : 'manager';
    const period = {
      startDate: startDate || '—',
      endDate: endDate || new Date().toISOString().split('T')[0],
    };

    const itemsCount = filtered.reduce((sum, s) => sum + (s.items ? s.items.length : 0), 0);

    return {
      totalRevenue: metrics.revenue,
      totalCOGS: metrics.totalCost,
      revenue: metrics.revenue,
      discounts: 0,
      grossProfit: metrics.grossProfit,  // Puede ser null si no hay datos de costo
      salesCount: metrics.salesCount,
      itemsCount,
      period,
      hasCostData: metrics.hasCostData,  // Flag para UI mostrar "sin datos"
      cashSales: filtered
        .filter((s) => s.payment_method === 'cash' || s.payment_method === 'cash_ars')
        .reduce((sum, s) => sum + Number(s.total_amount || 0), 0),
      role,
      note: metrics.grossProfit !== null
        ? ''
        : role === 'cashier'
          ? 'Algunas ventas no tienen costo registrado. La ganancia bruta muestra "Sin datos" para evitar distorsionar la estadística.'
          : 'Algunas ventas no tienen costo registrado. Contacte al gerente para completar datos de costo.',
    };
  }

  async getDailyExpenses(startDate, endDate) {
    this._syncFromState();
    let filtered = this._filterByDateRange(this._sales, startDate, endDate);
    const metrics = this._computeMetrics(filtered);

    const dailyTotals = this._groupSalesByDate(filtered, 7).map((day) => ({
      date: day.date,
      total: day.revenue,
      expenses: [{
        description: 'Ventas del día',
        amount: day.revenue.toFixed(2),
      }],
    }));

    const period = {
      startDate: startDate || '—',
      endDate: endDate || new Date().toISOString().split('T')[0],
    };

    return {
      totalExpenses: metrics.totalCost,
      totalCount: filtered.length,
      period,
      dailyTotals,
    };
  }

  async generateSalesReport(startDate = null, endDate = null) {
    this._syncFromState();

    let sales = [...this._sales];

    if (startDate || endDate) {
      sales = this._filterByDateRange(sales, startDate, endDate);
    }

    // Ensure sales data is properly registered for metrics
    if (sales.length === 0 && stateManager.getState('lastSale')) {
      sales = [stateManager.getState('lastSale')];
    }

    try {
      const response = await apiClient.get('/sales', { params: { start: startDate, end: endDate } });
      if (response.data && Array.isArray(response.data)) {
        const apiSales = response.data.map((s) => ({
          ...s,
          items: s.items || [],
          metrics: s.metrics || this._computeSaleMetrics(s),
        }));
        sales = this._mergeSales(sales, apiSales);
      }
    } catch (error) {
      console.warn('No se pudieron obtener ventas del API, usando datos locales:', error.message);
    }

    const metrics = this._computeMetrics(sales);
    const dailyData = this._groupSalesByDate(sales, endDate ? undefined : 7);

    return {
      type: 'sales',
      period: { start: startDate, end: endDate },
      summary: metrics,
      dailyData,
      sales,
    };
  }

  _mergeSales(localSales, apiSales) {
    const merged = [...localSales];
    const existingIds = new Set(localSales.map((s) => s.id));

    apiSales.forEach((apiSale) => {
      if (!existingIds.has(apiSale.id)) {
        merged.push(apiSale);
      }
    });

    return merged;
  }

  async generateInventoryReport() {
    this._syncFromState();

    try {
      const response = await apiClient.get('/products');
      if (response.data && Array.isArray(response.data)) {
        this._products = response.data;
        stateManager.setState('products', response.data);
      }
    } catch (error) {
      console.warn('No se pudieron obtener productos del API:', error.message);
    }

    const lowStock = this._products.filter(
      (p) => Number(p.stock_quantity) <= (Number(p.reorder_point) || 0)
    );

    const totalProducts = this._products.length;
    const totalStockValue = this._products.reduce(
      (sum, p) => sum + Number(p.price || 0) * Number(p.stock_quantity || 0), 0
    );

    return {
      type: 'inventory',
      summary: {
        totalProducts,
        lowStockCount: lowStock.length,
        totalStockValue: parseFloat(totalStockValue.toFixed(2)),
      },
      lowStock,
      products: this._products,
    };
  }

  async getReportData(type, options = {}) {
    switch (type) {
      case 'sales':
        return this.generateSalesReport(options.startDate, options.endDate);
      case 'inventory':
        return this.generateInventoryReport();
      default:
        throw new Error(`Tipo de reporte desconocido: ${type}`);
    }
  }

  async exportReport(reportType, format = 'csv', startDate, endDate) {
    let data;

    switch (reportType) {
      case 'net-profit':
        data = await this.getNetProfit(startDate, endDate);
        break;
      case 'gross-profit':
        data = await this.getGrossProfit(startDate, endDate);
        break;
      case 'daily-expenses':
        data = await this.getDailyExpenses(startDate, endDate);
        break;
      default:
        data = await this.getGrossProfit(startDate, endDate);
    }

    let csv = '';
    if (format === 'csv') {
      csv = this._toCsv(data, reportType);
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportType}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return { filename: link.download };
  }

  _toCsv(data, reportType) {
    let csv = '';

    if (reportType === 'gross-profit') {
      csv = 'Concepto,Valor\n';
      csv += `Ingresos Totales,${data.totalRevenue || 0}\n`;
      csv += `Costo de Productos,${data.totalCOGS || 0}\n`;
      csv += `Ganancia Bruta,${data.grossProfit || 0}\n`;
      csv += `Ventas en Efectivo,${data.cashSales || 0}\n`;
      csv += `Conteo de Ventas,${data.salesCount || 0}\n`;
    } else if (reportType === 'net-profit') {
      csv = 'Concepto,Valor\n';
      csv += `Ingresos,${data.revenue || 0}\n`;
      csv += `Gastos,${data.expenses || 0}\n`;
      csv += `Utilidad Neta,${data.netProfit || 0}\n`;
      csv += `Conteo de Ventas,${data.salesCount || 0}\n`;
    } else if (reportType === 'daily-expenses') {
      csv = 'Fecha,Descripción,Monto\n';
      if (data.dailyTotals) {
        data.dailyTotals.forEach((day) => {
          day.expenses.forEach((exp) => {
            csv += `${day.date},${exp.description},${exp.amount}\n`;
          });
          csv += `,Total Diario,${day.total}\n`;
        });
      }
    }

    return csv;
  }

  // Export complete sales history from backend (includes all historical sales with cost snapshot)
  async exportSalesHistory() {
    try {
      const blob = await apiClient.get('/reports/export-sales-history', {
        responseType: 'blob'
      });

      const csvBlob = new Blob([blob], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(csvBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `historico_ventas_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      return { filename: link.download };
    } catch (error) {
      console.error('Error exporting sales history:', error);
      throw new Error('No se pudo exportar el historial de ventas. Asegúrate de tener permisos de administrador.');
    }
  }
}

const reportManager = new ReportManager();

export default reportManager;