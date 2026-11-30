import { Component, signal, computed, inject, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { TelasService } from '../../core/telas.service';
import { PedidosService } from '../../core/pedidos.service';
import { ApiService } from '../../core/api.service';
import { ItemCarrito, StorageService } from '../../core/storage.service';
import { Tela, MetodoEnvio, MetodoPago, NuevaVenta, TipoPedido } from '../../core/modelos';
import { Estados } from '../../shared/estados';

// Redondea a 2 decimales igual que el backend (el medio centavo sube).
// toFixed(4) quita el error de JavaScript: 275.275 * 100 da 27527.499999999996
function redondear(valor: number): number {
  return Math.round(Number((valor * 100).toFixed(4))) / 100;
}

@Component({
  imports: [FormsModule, CurrencyPipe],
  selector: 'app-punto-venta',
  styleUrl: './punto-venta.css',
  templateUrl: './punto-venta.html',
})
export class PuntoVenta {
  private telasService = inject(TelasService);
  private pedidosService = inject(PedidosService);
  private storage = inject(StorageService);
  private api = inject(ApiService);
  private router = inject(Router);

  // Listas que usa el HTML
  estados = Estados;
  descuentos = [0, 10, 15];
  envios: { valor: MetodoEnvio; texto: string }[] = [
    { valor: 'PAQUETERIA', texto: 'Paquetería' },
    { valor: 'ESTANDAR', texto: 'Estándar' },
    { valor: 'ENTREGA_DIRECTA', texto: 'Entrega directa (Don Trejo)' },
  ];
  pagos: { valor: MetodoPago; texto: string }[] = [
    { valor: 'EFECTIVO', texto: 'Efectivo' },
    { valor: 'TRANSFERENCIA', texto: 'Transferencia' },
    { valor: 'TARJETA', texto: 'Tarjeta' },
  ];

  // Catálogo
  telas = signal<Tela[]>([]);
  cargando = signal(true);
  error = signal('');

  // Carrito (también se guarda en SessionStorage)
  carrito = signal<ItemCarrito[]>([]);

  // Datos del cliente: empiezan con lo guardado en SessionStorage
  private clienteGuardado = this.storage.leerDatosCliente();
  clienteNombre = signal(this.clienteGuardado.nombre);
  clienteTelefono = signal(this.clienteGuardado.telefono);
  clienteEstado = signal(this.clienteGuardado.estado);

  // Opciones de la venta
  tipoVenta = signal<TipoPedido>('CONTADO');
  descuentoPct = signal(0);
  metodoEnvio = signal<MetodoEnvio>('ESTANDAR');
  metodoPago = signal<MetodoPago>('EFECTIVO');

  enviando = signal(false);
  errorCheckout = signal('');

  // ---- Resumen: se recalcula solo cuando cambia el carrito o el formulario
  subtotal = computed(() =>
    this.carrito().reduce((suma, item) => suma + item.precio_rollo * item.rollos, 0)
  );

  total = computed(() => redondear((this.subtotal() * (100 - this.descuentoPct())) / 100));

  // Apartado: hoy se paga la mitad. Contado: se paga todo.
  anticipo = computed(() => {
    if (this.tipoVenta() === 'APARTADO') {
      return redondear(this.total() / 2);
    }
    return this.total();
  });

  rollosTotales = computed(() =>
    this.carrito().reduce((suma, item) => suma + item.rollos, 0)
  );

  // Igual que el backend: en un apartado se envía la mitad de cada tela, redondeando hacia abajo
  rollosEnviados = computed(() => {
    if (this.tipoVenta() === 'CONTADO') {
      return this.rollosTotales();
    }
    let enviados = 0;
    for (const item of this.carrito()) {
      enviados += Math.floor(item.rollos / 2);
    }
    return enviados;
  });

  ventaValida = computed(() =>
    this.carrito().length > 0 &&
    this.clienteNombre().trim() !== '' &&
    /^\d{10}$/.test(this.clienteTelefono()) &&
    this.clienteEstado() !== '' &&
    !this.enviando()
  );

  constructor() {
    // Cada vez que cambia el nombre, el teléfono o el estado, se guardan en SessionStorage
    // para que no se pierdan si se recarga la página (F5).
    effect(() => {
      this.storage.guardarDatosCliente({
        nombre: this.clienteNombre(),
        telefono: this.clienteTelefono(),
        estado: this.clienteEstado(),
      });
    });
  }

  async ngOnInit() {
    this.carrito.set(this.storage.leerCarrito());
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.telas.set(await this.telasService.listar());
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  agregarRollo(tela: Tela) {
    const item = this.carrito().find((x) => x.tela === tela.id);
    if (item) {
      // Ya está en el carrito: suma uno (cambiarCantidad no deja pasar del stock)
      this.cambiarCantidad(tela.id, item.rollos + 1);
    } else {
      // Tela nueva: entra con 1 rollo
      const nuevo: ItemCarrito = {
        tela: tela.id,
        nombre: tela.nombre,
        precio_rollo: tela.precio_rollo,
        rollos: 1,
      };
      this.carrito.set([...this.carrito(), nuevo]);
      this.storage.guardarCarrito(this.carrito());
    }
  }

  quitarRollo(id: number) {
    this.carrito.set(this.carrito().filter((x) => x.tela !== id));
    this.storage.guardarCarrito(this.carrito());
  }

  cambiarCantidad(idTela: number, cantidad: number) {
    if (cantidad <= 0) {
      this.quitarRollo(idTela);
      return;
    }
    const tela = this.telas().find((t) => t.id === idTela);
    if (!tela) return;

    // No deja pedir más rollos de los disponibles
    const nuevaCantidad = Math.min(cantidad, tela.stock_disponible);
    this.carrito.set(
      this.carrito().map((x) => (x.tela === idTela ? { ...x, rollos: nuevaCantidad } : x))
    );
    this.storage.guardarCarrito(this.carrito());
  }

  async registrarVenta() {
    if (!this.ventaValida()) return;
    this.enviando.set(true);
    this.errorCheckout.set('');

    const venta: NuevaVenta = {
      cliente: {
        nombre: this.clienteNombre().trim(),
        telefono: this.clienteTelefono().trim(),
        estado: this.clienteEstado(),
      },
      tipo: this.tipoVenta(),
      metodo_envio: this.metodoEnvio(),
      metodo_pago: this.metodoPago(),
      descuento_pct: this.descuentoPct(),
      detalles: this.carrito().map((item) => ({ tela: item.tela, rollos: item.rollos })),
    };

    try {
      const pedido = await this.pedidosService.crear(venta);
      // La venta se guardó: se limpia lo que estaba en SessionStorage
      this.storage.limpiarCarrito();
      this.storage.limpiarDatosCliente();
      this.carrito.set([]);
      await this.router.navigate(['/recibos'], { queryParams: { folio: pedido.folio } });
    } catch (e) {
      this.errorCheckout.set(this.api.mensajeDeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
