import { Component, signal, computed, inject, effect } from '@angular/core';
import { TelasService } from '../../core/telas.service';
import { Tela, MetodoEnvio, MetodoPago, NuevaVenta, TipoPedido } from '../../core/modelos';
import { ApiService } from '../../core/api.service';
import { ItemCarrito, StorageService } from '../../core/storage.service';
import { Estados } from '../../shared/estados';
import { FormsModule } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { PedidosService } from '../../core/pedidos.service';
import { Router } from '@angular/router';


function redondear(valor: number): number {
    return Math.round(Number((valor * 100).toFixed(4))) /100;
  }
@Component({
  imports: [FormsModule, CurrencyPipe],
  selector: 'app-punto-venta',
  styleUrl: './punto-venta.css',
  templateUrl: './punto-venta.html',
})  

export class PuntoVenta {

  private telaS = inject(TelasService);
  private api = inject(ApiService);
  private stor = inject(StorageService);
  private pedidosS = inject(PedidosService);
  private  router = inject(Router);

  telas = signal<Tela[]>([]);
  cargando = signal(true);
  error = signal('');
  
  carrito = signal<ItemCarrito[]>([]);
  total = computed(() => 
    this.carrito().reduce((acc, it) => acc + it.precio_rollo * it.rollos, 0)
  );

  private readonly estados = Estados;

  private readonly descuentosR = [0, 10, 15];

  private readonly envios: { valor: MetodoEnvio; texto: string }[] = [
    { valor: 'PAQUETERIA', texto: 'Paquetería' },
    { valor: 'ESTANDAR', texto: 'Estándar'},
    { valor: 'ENTREGA_DIRECTA', texto: 'Entrega directa (Don Trejo)'},
  ];

  private readonly pagos: { valor: MetodoPago; texto: string } [] = [
    { valor: 'EFECTIVO', texto: 'Efectivo' },
    { valor: 'TRANSFERENCIA', texto: 'Transferencia' },
    { valor: 'TARJETA', texto: 'Tarjeta'}
  ];

  private readonly clienteGuardado = this.stor.leerDatosCliente();

  clienteNombre = signal(this.clienteGuardado.nombre);
  clienteTelefono = signal(this.clienteGuardado.telefono);
  clienteEstado = signal(this.clienteGuardado.estado);
  tipoVenta = signal<'CONTADO' | 'APARTADO'>('CONTADO');
  descuentoPct = signal<number>(0);
  metodoEnvio = signal<'PAQUETERIA' | 'ESTANDAR' | 'ENTREGA_DIRECTA'>('ESTANDAR');
  metodoPago = signal<'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA'>('EFECTIVO');

  enviando = signal(false);
  errorCheckout = signal<string | null>(null);

  descuentoN = computed(() => {
    const pct = Number(this.descuentoPct());
    if (Number.isNaN(pct)) return 0;
    return Math.min(100, Math.max(0, pct));
  });

  descuentoE = computed(() => {
    const d = this.descuentoPct();
    return Number.isInteger(d) && d >= 0 && d <= 100;
  });

  totalConD = computed(() => 
    redondear((this.total() * (100 - this.descuentoN())) / 100)
  );

  anticipo = computed(() => 
    this.tipoVenta() === 'APARTADO'
      ? redondear(this.totalConD() / 2)
      : this.totalConD()
  );

  saldo = computed(() => redondear(this.totalConD() - this.anticipo()));

  rollosT = computed(() => 
    this.carrito().reduce((acc, it) => acc + it.rollos, 0)
  );

  rollosEnviados = computed(() =>
    this.tipoVenta() === 'APARTADO'
      ? this.carrito().reduce((acc, it) => acc + Math.floor(it.rollos / 2), 0)
      : this.rollosT()
  );

  rollosApartados = computed(() => this.rollosT() - this.rollosEnviados());

  ventaValidada = computed(() =>
    this.carrito().length > 0 &&
    this.clienteNombre().trim() !== '' &&
    /^\d{10}$/.test(this.clienteTelefono()) &&
    this.clienteEstado() !== '' &&
    this.descuentoE() &&
    !this.enviando()
  );

  constructor() {
    effect(() => {
      this.stor.guardarDatosCliente({
        nombre: this.clienteNombre(),
        telefono: this.clienteTelefono(),
        estado: this.clienteEstado(),
      });
    });
  }

  async ngOnInit() {
    this.carrito.set(this.stor.leerCarrito());
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.telas.set(await this.telaS.listar());
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  agregarRollo(tela: Tela) {
    const actual = this.carrito().find((x) => x.tela === tela.id);
    const sig = actual
      ? this.carrito().map((x) => 
        x.tela  === tela.id && x.rollos < tela.stock_disponible 
          ? { ...x, rollos: x.rollos + 1} 
          : x
        )
      : tela.stock_disponible > 0
      ? [...this.carrito(), 
          { tela: tela.id, 
            nombre: tela.nombre, 
            precio_rollo: tela.precio_rollo, 
            rollos: 1, 
          },
        ]
      : this.carrito();
    this.carrito.set(sig);
    this.stor.guardarCarrito(this.carrito());
  }

  quitarRollo(id: number) {
    this.carrito.set(this.carrito().filter((x) => x.tela !== id));
    this.stor.guardarCarrito(this.carrito());
  }

  cambiarCantidad(idTela: number, cantidad: number) {
    const tela = this.telas().find((t) => t.id === idTela);
    if (cantidad <= 0){
      this.quitarRollo(idTela);
      return;
    }

    if (!tela) return;

    const nuevaCantidad = Math.min(cantidad, tela.stock_disponible);

    this.carrito.set(
      this.carrito().map((x) =>
        x.tela === idTela ? { ...x, rollos: nuevaCantidad } : x
      )
    );

    this.stor.guardarCarrito(this.carrito());
  }

  async registrarVenta() {
    if (!this.ventaValidada()) return;
    this.enviando.set(true);
    this.errorCheckout.set(null);

    const venta: NuevaVenta = {
      cliente: {
        nombre: this.clienteNombre().trim(),
        telefono: this.clienteTelefono().trim(),
        estado: this.clienteEstado(),
      },
      tipo:this.tipoVenta(),
      metodo_envio: this.metodoEnvio(),
      metodo_pago: this.metodoPago(),
      descuento_pct: this.descuentoPct(),
      detalles: this.carrito().map((it) => ({
        tela: it.tela,
        rollos: it.rollos,
      })),
    };

    try {
      const pedidos = await this.pedidosS.crear(venta);
      this.stor.limpiarCarrito();
      this.stor.limpiarDatosCliente();
      this.carrito.set([]);
      await this.router.navigate(['/recibos'], {
        queryParams: { folio: pedidos.folio },
      });
    } catch (e) {
      this.errorCheckout.set(this.api.mensajeDeError(e));
    } finally {
      this.enviando.set(false);
    }
  }

}
