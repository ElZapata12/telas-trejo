import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ClientesService } from '../../core/clientes.service';
import { Cliente, DatosCliente } from '../../core/modelos';
import { Estados } from '../../shared/estados';

@Component({
  imports: [FormsModule],
  selector: 'app-clientes',
  styleUrl: './clientes.css',
  templateUrl: './clientes.html',
})
export class Clientes implements OnInit {
  private readonly clientesS = inject(ClientesService);
  private readonly api = inject(ApiService);

  protected readonly estados = Estados;
  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly mensajeExito = signal<string | null>(null);
  protected readonly editandoId = signal<number | null>(null);

  protected nombre = '';
  protected telefono = '';
  protected estado = Estados[0] ?? '';

  ngOnInit(): void {
    void this.cargarClientes();
  }
  
  async cargarClientes(): Promise<void> {
    this.cargando.set(true);
    this.error.set(null);
    try {
      const lista = await  this.clientesS.listar();
      this.clientes.set(lista);
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
    
  protected iniciarEdicion(cliente: Cliente): void {
    this.editandoId.set(cliente.id);
    this.nombre = cliente.nombre;
    this.telefono = cliente.telefono;
    this.estado = cliente.estado;
    this.error.set(null);
    this.mensajeExito.set(null);
  }

  protected cancelarEdicion(): void {
    this.editandoId.set(null);
    this.limpiarCampos();
    this.error.set(null);
  }

  async guardar(): Promise<void> {
    const nombreCliente = this.nombre.trim();
    const telefonoCliente = this.telefono.trim();

    if (!nombreCliente || !telefonoCliente || !this.estado) {
      this.error.set('Completa el nombre, el teléfono y el estado.');
      return;
    }

    const datos: DatosCliente = {
      nombre: nombreCliente,
      telefono: telefonoCliente,
      estado: this.estado,
    };

    this.guardando.set(true);
    this.error.set(null);
    this.mensajeExito.set(null);

    try {
      const idActual = this.editandoId();
      if (idActual === null) {
        const creado = await this.clientesS.crear(datos);
        this.clientes.update((lista) => [creado, ...lista]);
        this.mensajeExito.set('Cliente o taller registrado correctamente.');
      } else {
        const actualizado = await this.clientesS.actualizar(idActual, datos);
        this.clientes.update((lista) =>
          lista.map((item) => (item.id === idActual ? actualizado : item))
        );
        this.mensajeExito.set('Los datos han sido actualizados correctamente.');
        this.editandoId.set(null);
      }
      this.limpiarCampos();
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.guardando.set(false);
    }
  }

  private limpiarCampos(): void {
    this.nombre = '';
    this.telefono = '';
    this.estado = Estados[0] ?? '';
  }

}
