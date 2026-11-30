import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { PedidosService } from '../../core/pedidos.service';
import { MetodoPago, Pedido } from '../../core/modelos';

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

  // Texto del método de envío para la tabla
  textoEnvio(metodo: string): string {
    if (metodo === 'PAQUETERIA') return 'Paquetería';
    if (metodo === 'ESTANDAR') return 'Estándar';
    return 'Entrega directa (Don Trejo)';
  }

  async liquidar(pedido: Pedido, metodo: string) {
    if (!confirm(`¿Liquidar ${pedido.folio} por $${pedido.saldo.toLocaleString('es-MX')} con ${metodo}?`)) return;
    this.procesandoId.set(pedido.id);
    this.error.set('');
    try {
      await this.pedidosService.liquidar(pedido.id, metodo as MetodoPago);
      await this.cargar();
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.procesandoId.set(null);
    }
  }

  async liberar(pedido: Pedido) {
    if (!confirm(`¿Liberar el apartado ${pedido.folio}? Los rollos pendientes vuelven a disponible.`)) return;
    this.procesandoId.set(pedido.id);
    this.error.set('');
    try {
      await this.pedidosService.liberar(pedido.id);
      await this.cargar();
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.procesandoId.set(null);
    }
  }

  async entregar(pedido: Pedido) {
    if (!confirm(`¿Marcar ${pedido.folio} como entregado?`)) return;
    this.procesandoId.set(pedido.id);
    this.error.set('');
    try {
      await this.pedidosService.entregar(pedido.id);
      await this.cargar();
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.procesandoId.set(null);
    }
  }
}
