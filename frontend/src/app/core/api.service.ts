import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private storage = inject(StorageService);
  private router = inject(Router);
  private readonly base = environment.apiUrl;

  
  //aqui se arma el url telas/
  private url(ruta: string): string {
    return `${this.base}/${ruta}`;
  }

  //Agrega la autorizacion si hay token
  // login/ no necesita token, recien se pide
  // rastreo/ tampoco necesita token, aqui es consulta del cliente


  private encabezados(ruta: string): HttpHeaders {
    if (ruta === 'login/' || ruta.startsWith('rastreo/')) return new HttpHeaders();
    const token = this.storage.leerToken();
    return token
      ? new HttpHeaders({ Authorization: `Token ${token}` })
      : new HttpHeaders();
  }

  // HttpClient retorna un Observable; el firstValueFrom convierte en promise para despues poder usar await
  // get<T> es un tipo de dato que se espera, cada servicioo. dice que recibe
  async get<T>(ruta: string, params?: Record<string, string>): Promise<T> {
    return await firstValueFrom(
      this.http.get<T>(this.url(ruta), { headers: this.encabezados(ruta), params })
    );
  }

  async post<T>(ruta: string, cuerpo: unknown = {}): Promise<T> {
    return await firstValueFrom(
      this.http.post<T>(this.url(ruta), cuerpo, { headers: this.encabezados(ruta) })
    );
  }

  async patch<T>(ruta: string, cuerpo: unknown): Promise<T> {
    return await firstValueFrom(
      this.http.patch<T>(this.url(ruta), cuerpo, { headers: this.encabezados(ruta) })
    );
  }

  //cambia el error de una peticion a un mensaje para el usuario (esta en todos los catch)
  mensajeDeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Ocurrió un error inesperado.';
    }
    switch (error.status) {
      case 0:
        return 'No hay conexión con el servidor.';
      case 400:
        if (error.error?.detail) return error.error.detail;
        if (error.error?.telefono) return error.error.telefono[0];
        return 'Datos inválidos. Revisa la información.';
      case 401:
        this.storage.borrarToken();
        this.router.navigate(['/login']);
        return 'Tu sesión expiró. Vuelve a iniciar sesión.';
      case 404:
        return 'No se encontró lo que buscabas.';
      default:
        return error.status >= 500
          ? 'Error del servidor. Intenta más tarde.'
          : 'Ocurrió un error inesperado.';
    }
  }
}
