import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { ConsultaRastreo, Ubicacion } from './modelos';

@Injectable({ providedIn: 'root' })
export class RastreoService {
  private api = inject(ApiService);

  //Metodo para guardar la ubicacion actual
  enviarUbicacion(latitud: number, longitud: number): Promise<Ubicacion> {
    return this.api.post<Ubicacion>('ubicacion/', { latitud, longitud });
  }

  // metodo para consultar su pedido.
  consultar(folio: string): Promise<ConsultaRastreo> {
    return this.api.get<ConsultaRastreo>(`rastreo/${folio}/`);
  }
}
