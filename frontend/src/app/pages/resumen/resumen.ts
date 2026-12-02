import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../../core/api.service';
import { PedidosService } from '../../core/pedidos.service';
import { TelasService } from '../../core/telas.service';
import { Pedido, Tela } from '../../core/modelos';

// Registra todos los tipos de gráfica de Chart.js (barras, dona, etc.)
Chart.register(...registerables);

@Component({
  imports: [CurrencyPipe],
  selector: 'app-resumen',
  styleUrl: './resumen.css',
  templateUrl: './resumen.html',
})
export class Resumen implements AfterViewInit {
  private telasService = inject(TelasService);
  private pedidosService = inject(PedidosService);
  private api = inject(ApiService);

  cargando = signal(true);
  error = signal('');

  // Los 3 números de arriba
  numeroPedidos = signal(0);
  totalVendido = signal(0);
  saldoPorCobrar = signal(0);

  // Se usa ngAfterViewInit porque aquí los <canvas> del HTML ya existen
  async ngAfterViewInit() {
    try {
      const telas = await this.telasService.listar();
      const pedidos = await this.pedidosService.listar();

      this.calcularNumeros(pedidos);
      this.graficaTelas(telas);
      this.graficaEstatus(pedidos);
      this.graficaEstados(pedidos);
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  calcularNumeros(pedidos: Pedido[]) {
    this.numeroPedidos.set(pedidos.length);
    this.totalVendido.set(pedidos.reduce((suma, p) => suma + p.total, 0));
    this.saldoPorCobrar.set(
      pedidos
        .filter((p) => p.estatus === 'APARTADO')
        .reduce((suma, p) => suma + p.saldo, 0)
    );
  }

  // Gráfica 1 (barras): rollos disponibles y apartados de cada tela
  graficaTelas(telas: Tela[]) {
    new Chart('graficaTelas', {
      type: 'bar',
      data: {
        labels: telas.map((t) => t.nombre),
        datasets: [
          { label: 'Disponibles', data: telas.map((t) => t.stock_disponible) },
          { label: 'Apartados', data: telas.map((t) => t.stock_apartado) },
        ],
      },
    });
  }

  // Gráfica 2 (dona): cuántos pedidos hay en cada estatus
  graficaEstatus(pedidos: Pedido[]) {
    const apartados = pedidos.filter((p) => p.estatus === 'APARTADO').length;
    const enTransito = pedidos.filter((p) => p.estatus === 'EN_TRANSITO').length;
    const entregados = pedidos.filter((p) => p.estatus === 'ENTREGADO').length;
    const expirados = pedidos.filter((p) => p.estatus === 'EXPIRADO').length;

    new Chart('graficaEstatus', {
      type: 'doughnut',
      data: {
        labels: ['Apartado', 'En tránsito', 'Entregado', 'Expirado'],
        datasets: [{ data: [apartados, enTransito, entregados, expirados] }],
      },
    });
  }

  // Gráfica 3 (barras): total vendido por estado de la República.
  // totales es un objeto donde la llave es el estado y el valor la suma: { 'Yucatán': 5300, ... }
  graficaEstados(pedidos: Pedido[]) {
    const totales: { [estado: string]: number } = {};
    for (const p of pedidos) {
      const estado = p.cliente.estado;
      if (!totales[estado]) {
        totales[estado] = 0;
      }
      totales[estado] += p.total;
    }

    new Chart('graficaEstados', {
      type: 'bar',
      data: {
        labels: Object.keys(totales),
        datasets: [{ label: 'Ventas', data: Object.values(totales) }],
      },
    });
  }
}
