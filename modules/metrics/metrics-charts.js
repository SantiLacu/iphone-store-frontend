import Chart from 'chart.js/auto';
import { EventEmitter } from '../services/state-store';

export class MetricsCharts extends EventEmitter {
  constructor() {
    super();
    this.initializeCharts();
  }

  initializeCharts() {
    // Set up event listener for metric updates
    this.on('metricUpdated', this.handleMetricUpdate.bind(this));

    // Initialize empty charts
    this.createLineChart('revenueTrend');
    this.createBarChart('topModels');
    this.createDonutChart('paymentDistribution');
  }

  handleMetricUpdate(data) {
    // Update charts with real-time data from SSE
    if (data.revenueTrend) {
      this.updateRevenueData(data.revenueTrend);
    }
    if (data.topModels) {
      this.updateTopModelsData(data.topModels);
    }
    if (data.paymentDistribution) {
      this.updatePaymentDistribution(data.paymentDistribution);
    }
  }

  createLineChart(containerId) {
    const ctx = document.getElementById(containerId);
    if (!ctx) return;

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Hora 1', 'Hora 2', 'Hora 3', 'Hora 4', 'Hora 5', 'Hora 6'],
        datasets: [{
          label: 'Facturación (ARS)',
          data: [0, 0, 0, 0, 0, 0],
          borderColor: '#0284c7',
          backgroundColor: 'rgba(40, 132, 199, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  createBarChart(containerId) {
    const ctx = document.getElementById(containerId);
    if (!ctx) return;

    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['iPhone 14 Pro', 'MacBook Air', 'AirPods Pro', 'Samsung Galaxy', 'Echo Buds'],
        datasets: [{
          label: 'Unidades Vendidas',
          data: [0, 0, 0, 0, 0],
          backgroundColor: '#0284c7',
          borderColor: '#0284c7',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  createDonutChart(containerId) {
    const ctx = document.getElementById(containerId);
    if (!ctx) return;

    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Tarjeta Crédito', 'Tarjeta Débito', 'Billetera Digital'],
        datasets: [{
          data: [30, 40, 30],
          backgroundColor: ['#0284c7', '#e63946', '#f4a261'],
          borderColor: 'white',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }

  updateRevenueData(revenueData) {
    const chart = new Chart(document.getElementById('revenueTrend'), {
      type: 'line',
      data: {
        labels: ['Hora 1', 'Hora 2', 'Hora 3', 'Hora 4', 'Hora 5', 'Hora 6'],
        datasets: [{
          label: 'Facturación (ARS)',
          data: revenueData,
          borderColor: '#0284c7',
          backgroundColor: 'rgba(40, 132, 199, 0.1)',
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  updateTopModelsData(modelData) {
    const chart = new Chart(document.getElementById('topModels'), {
      type: 'bar',
      data: {
        labels: modelData.map(m => m.name),
        datasets: [{
          label: 'Unidades Vendidas',
          data: modelData.map(m => m.unitsSold),
          backgroundColor: '#0284c7',
          borderColor: '#0284c7',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  updatePaymentDistribution(data) {
    const chart = new Chart(document.getElementById('paymentDistribution'), {
      type: 'doughnut',
      data: {
        labels: ['Tarjeta Crédito', 'Tarjeta Débito', 'Billetera Digital'],
        datasets: [{
          data: [data.creditCard, data.debitCard, data.wallet],
          backgroundColor: ['#0284c7', '#e63946', '#f4a261'],
          borderColor: 'white',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }
}