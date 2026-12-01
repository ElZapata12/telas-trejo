import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { PedidosService } from '../../core/pedidos.service';
import { Pedido } from '../../core/modelos';

@Component({
  imports: [CurrencyPipe, DatePipe, RouterLink],
  selector: 'app-recuperar-ticket',
  styleUrl: './recuperar-ticket.css',
  templateUrl: './recuperar-ticket.html',
})
export class RecuperarTicket {
  private pedidosS = inject(PedidosService);
  private api = inject(ApiService);

  result = signal<Pedido[]>([]);
  buscando = signal(false);
  consulta = signal(false);
  error = signal('');

  async buscar(texto: string) {
    const busqueda = texto.trim();
    if (busqueda === '') return;

    this.buscando.set(true);
    this.error.set('');
    try {
      this.result.set(await this.pedidosS.listar(busqueda));
      this.consulta.set(true);
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.buscando.set(false);
    }
  }
  

}
