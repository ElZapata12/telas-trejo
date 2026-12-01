import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PedidosService } from '../../core/pedidos.service';
import { StorageService } from '../../core/storage.service';
import { Pedido } from '../../core/modelos';
import { CurrencyPipe} from '@angular/common'
@Component({
  imports: [CurrencyPipe],
  selector: 'app-recibos',
  styleUrl: './recibos.css',
  templateUrl: './recibos.html',
})
export class Recibos implements OnInit {
  private route = inject(ActivatedRoute);
  private pedidosS = inject(PedidosService);
  private stor = inject(StorageService);

  config = this.stor.leerConfig();
  ultimosP = signal<Pedido[]>([]);
  tickedA = signal<Pedido | null>(null);
  procesando = signal(true);

  async ngOnInit() {
    const folio = this.route.snapshot.queryParamMap.get('folio');

    try{
      const lista = await this.pedidosS.listar();
      this.ultimosP.set(lista.slice(0, 10));
    
      if (folio) {
          const encontrado = lista.find((p) => p.folio === folio) ?? null;
          this.tickedA.set(encontrado);
      } else {
          this.tickedA.set(lista[0] ?? null);
      }
        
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
