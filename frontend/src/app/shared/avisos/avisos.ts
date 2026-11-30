import { Component, effect, inject, signal } from '@angular/core';
import { WebSocketService } from '../../core/websocket.service';

@Component({
  imports: [],
  selector: 'app-avisos',
  styleUrl: './avisos.css',
  templateUrl: './avisos.html',
})
export class Avisos {
  private ws = inject(WebSocketService);
  aviso = signal('');

  constructor() {
    // effect se vuelve a ejecutar cada vez que cambia ultimoMensaje()
    effect(() => {
      const mensaje = this.ws.ultimoMensaje();
      if (mensaje && mensaje.tipo === 'pedido_creado') {
        const datos = mensaje.datos;
        this.aviso.set(`Nuevo pedido ${datos.folio} · ${datos.cliente} · $${datos.total.toLocaleString('es-MX')}`);
        // El aviso desaparece solo a los 4 segundos
        setTimeout(() => this.aviso.set(''), 4000);
      }
    });
  }
}
