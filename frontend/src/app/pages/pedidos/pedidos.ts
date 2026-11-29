import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { PedidosService } from '../../core/pedidos.service';
import { EstatusPedido, MetodoEnvio, MetodoPago, Pedido } from '../../core/modelos';

@Component({
  imports: [CurrencyPipe],
  selector: 'app-pedidos',
  styleUrl: './pedidos.css',
  templateUrl: './pedidos.html',
})
export class Pedidos implements OnInit {
  private pedidosService = inject(PedidosService);
  private api = inject(ApiService);

  pedidos = signal<Pedido[]>([]);
  cargando = signal(true);
  error = signal('');
  busqueda = signal('');
  procesandoId = signal<number | null>(null);

  // Indicadores: se recalculan solos cuando cambia pedidos()
  liquidados = computed(() =>
    this.pedidos().filter((p) => p.estatus === 'EN_TRANSITO' || p.estatus === 'ENTREGADO').length
  );
  apartadosVigentes = computed(() =>
    this.pedidos().filter((p) => p.estatus === 'APARTADO' && !p.vencido).length
  );
  expirados = computed(() => this.pedidos().filter((p) => p.estatus === 'EXPIRADO').length);
  saldoPorLiquidar = computed(() =>
    this.pedidos()
      .filter((p) => p.estatus === 'APARTADO')
      .reduce((suma, p) => suma + p.saldo, 0)
  );

  // Texto y color de cada estatus del contrato
  readonly estatus: Record<EstatusPedido, { texto: string; clase: string }> = {
    APARTADO: { texto: 'Apartado', clase: 'bg-amber-100 text-amber-800' },
    EN_TRANSITO: { texto: 'En tránsito', clase: 'bg-blue-100 text-blue-800' },
    ENTREGADO: { texto: 'Entregado', clase: 'bg-green-100 text-green-800' },
    EXPIRADO: { texto: 'Expirado', clase: 'bg-slate-200 text-slate-600' },
  };

  readonly envios: Record<MetodoEnvio, string> = {
    PAQUETERIA: 'Paquetería',
    ESTANDAR: 'Estándar',
    ENTREGA_DIRECTA: 'Entrega directa (Don Trejo)',
  };

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.pedidos.set(await this.pedidosService.listar(this.busqueda()));
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  async buscar(texto: string) {
    this.busqueda.set(texto.trim());
    await this.cargar();
  }

  // Verde > 15, amarillo 6–15, rojo ≤ 5
  colorSemaforo(dias: number): string {
    if (dias > 15) return 'bg-green-500';
    if (dias > 5) return 'bg-yellow-400';
    return 'bg-red-500';
  }

  async liquidar(pedido: Pedido, metodo: string) {
    const saldo = pedido.saldo.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
    if (!confirm(`¿Liquidar ${pedido.folio} por ${saldo} con ${metodo}?`)) return;
    await this.ejecutarAccion(pedido, () =>
      this.pedidosService.liquidar(pedido.id, metodo as MetodoPago)
    );
  }

  async liberar(pedido: Pedido) {
    if (!confirm(`¿Liberar el apartado ${pedido.folio}? Los rollos pendientes vuelven a disponible.`)) return;
    await this.ejecutarAccion(pedido, () => this.pedidosService.liberar(pedido.id));
  }

  async entregar(pedido: Pedido) {
    if (!confirm(`¿Marcar ${pedido.folio} como entregado?`)) return;
    await this.ejecutarAccion(pedido, () => this.pedidosService.entregar(pedido.id));
  }

  // Lo común de las 3 acciones: marcar la fila, llamar a la API, mostrar error y recargar
  private async ejecutarAccion(pedido: Pedido, accion: () => Promise<Pedido>) {
    this.procesandoId.set(pedido.id);
    this.error.set('');
    try {
      await accion();
      await this.cargar();
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.procesandoId.set(null);
    }
  }
}
