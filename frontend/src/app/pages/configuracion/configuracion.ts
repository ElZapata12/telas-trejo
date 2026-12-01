import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StorageService } from '../../core/storage.service';

@Component({
  imports: [FormsModule],
  selector: 'app-configuracion',
  styleUrl: './configuracion.css',
  templateUrl: './configuracion.html',
})
export class Configuracion {
  private storage = inject(StorageService);

  private guardada = this.storage.leerConfig();

  nombreT = signal(this.guardada.nombreTerminal);
  mensajeTi = signal(this.guardada.mensajeTicket);
  umbralStockB = signal(this.guardada.umbralStockBajo);
  mensaje = signal('');

  guardar() {
    this.storage.guardarConfig({
      nombreTerminal: this.nombreT(),
      mensajeTicket: this.mensajeTi(),
      umbralStockBajo: this.umbralStockB(),
    });
    this.mensaje.set('Configuración guardada');
  }

  restablecer() {
    this.storage.borrarConfig();
    const config = this.storage.leerConfig();
    this.nombreT.set(config.nombreTerminal);
    this.mensajeTi.set(config.mensajeTicket);
    this.umbralStockB.set(config.umbralStockBajo);
    this.mensaje.set('Se restablecieron los valores por defecto');
  }
}
