import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ClientesService } from '../../core/clientes.service';
import { Cliente } from '../../core/modelos';
import { Estados } from '../../shared/estados';

@Component({
  imports: [FormsModule],
  selector: 'app-clientes',
  styleUrl: './clientes.css',
  templateUrl: './clientes.html',
})
export class Clientes implements OnInit {
  private clientesService = inject(ClientesService);
  private api = inject(ApiService);

  // Lista de estados para el select
  estados = Estados;

  // Tabla
  clientes = signal<Cliente[]>([]);
  cargando = signal(true);
  error = signal('');

  // Formulario de alta
  nombre = signal('');
  telefono = signal('');
  estado = signal('Yucatán');
  guardando = signal(false);
  errorAlta = signal('');
  mensaje = signal('');

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.clientes.set(await this.clientesService.listar());
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  async guardar() {
    this.guardando.set(true);
    this.errorAlta.set('');
    this.mensaje.set('');
    try {
      const nuevo = await this.clientesService.crear({
        nombre: this.nombre().trim(),
        telefono: this.telefono().trim(),
        estado: this.estado(),
      });
      this.mensaje.set(`Se agregó a ${nuevo.nombre}`);
      // Limpia el formulario y vuelve a pedir la lista
      this.nombre.set('');
      this.telefono.set('');
      await this.cargar();
    } catch (e) {
      // Por ejemplo, 400 con "Ya existe un cliente con este teléfono."
      this.errorAlta.set(this.api.mensajeDeError(e));
    } finally {
      this.guardando.set(false);
    }
  }
}