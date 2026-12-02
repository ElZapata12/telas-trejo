import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { PagosService } from '../../core/pagos.service';
import { Pago } from '../../core/modelos';

@Component({
  imports: [CurrencyPipe, DatePipe],
  selector: 'app-finanzas',
  styleUrl: './finanzas.css',
  templateUrl: './finanzas.html',
})
export class Finanzas implements OnInit{
  private pagoService=inject(PagosService);
  private api=inject(ApiService);

  pagos=signal<Pago[]>([]);
  cargando=signal(true);
  error=signal('');

  //Aqui se calculan los totales cuando cambian los pagos
  totalCobrado = computed(()=>
    this.pagos().reduce((suma, p)=> suma+p.monto, 0)
  );
  cobradoEnAnticipos=computed(()=>
    this.pagos()
  .filter((p) => p.tipo === 'ANTICIPO')
  .reduce((suma, p) => suma+p.monto, 0)
  );

  async ngOnInit(){
    await this.cargar();
  }

  async cargar(){
    this.cargando.set(true);
    this.error.set('');
    try{
      // la api regresa la lista de pagos acomodado del mas reciente al mas viejo
      this.pagos.set(await this.pagoService.listar());
    }catch (e){
      this.error.set(this.api.mensajeDeError(e));
    }finally {
      this.cargando.set(false);
    }
  }
  //Tipo de pago en la tabla (solo el texto)
  textoTipo(tipo:string): string{
    if (tipo==='CONTADO')return 'Contado';
    if (tipo==='ANTICIPO')return 'Anticipo';
    return 'Liquidación';
  }
}
