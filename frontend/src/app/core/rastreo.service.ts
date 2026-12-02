import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { ConsultaRastreo, Ubicacion } from './modelos';

@Injectable({ providedIn: 'root' })
export class RastreoService {
  private api = inject(ApiService);

  // El repartidor (con login) guarda su ubicación actual
  enviarUbicacion(latitud: number, longitud: number): Promise<Ubicacion> {
    return this.api.post<Ubicacion>('ubicacion/', { latitud, longitud });
  }

  // El cliente (sin login) consulta su pedido por folio
  consultar(folio: string): Promise<ConsultaRastreo> {
    return this.api.get<ConsultaRastreo>(`rastreo/${folio}/`);
  }
}
