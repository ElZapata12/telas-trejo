import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { PedidosService } from '../../core/pedidos.service';
import { StorageService } from '../../core/storage.service';
import { Pedido } from '../../core/modelos';

@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-recibos',
  styleUrl: './recibos.css',
  templateUrl: './recibos.html',
})
export class Recibos implements OnInit {
  private route = inject(ActivatedRoute);
  private pedidosS = inject(PedidosService);
  private stor = inject(StorageService);
  private api = inject(ApiService);

  // Nombre de la terminal y mensaje del ticket (se guardan en Configuración)
  config = this.stor.leerConfig();
  ultimosP = signal<Pedido[]>([]);
  tickedA = signal<Pedido | null>(null);
  procesando = signal(true);
  error = signal('');

  async ngOnInit() {
    // Si venimos del Punto de Venta, la URL trae ?folio=TT-...
    const folio = this.route.snapshot.queryParamMap.get('folio');

    try {
      // La API regresa los pedidos del más reciente al más antiguo
      const lista = await this.pedidosS.listar();
      this.ultimosP.set(lista.slice(0, 10));

      if (folio) {
        this.tickedA.set(lista.find((p) => p.folio === folio) ?? null);
      } else {
        this.tickedA.set(lista[0] ?? null);
      }
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.procesando.set(false);
    }
  }

  ver(pedido: Pedido) {
    this.tickedA.set(pedido);
  }

  imprimir() {
    window.print();
  }
}
