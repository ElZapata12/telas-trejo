import { Component, signal, computed, inject } from '@angular/core';
import { TelasService } from '../../core/telas.service';
import { Tela } from '../../core/modelos';
import { ApiService } from '../../core/api.service';
import { ItemCarrito, StorageService } from '../../core/storage.service';

@Component({
  imports: [],
  selector: 'app-punto-venta',
  styleUrl: './punto-venta.css',
  templateUrl: './punto-venta.html',
})

export class PuntoVenta {

  private telaS = inject(TelasService);
  private api = inject(ApiService);
  private stor = inject(StorageService);

  telas = signal<Tela[]>([]);

  cargando = signal(true);

  error = signal('');
  

  carrito = signal<ItemCarrito[]>([]);
  total = computed(() => this.carrito().reduce((acc, it) => acc + it.precio_rollo * it.rollos, 0)
  );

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
    const sig = actual? this.carrito().map((x) => x.tela  === tela.id && x.rollos < tela.stock_disponible ? { ...x, rollos: x.rollos + 1} : x)
      : tela.stock_disponible > 0? [...this.carrito(), { tela: tela.id, nombre: tela.nombre, precio_rollo: tela.precio_rollo, rollos: 1 }] : this.carrito();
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
  
}
