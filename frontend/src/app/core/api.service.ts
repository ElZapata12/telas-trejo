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

  // Arma la URL completa: 'telas/' -> http://localhost:8000/api/telas/
  private url(ruta: string): string {
    return `${this.base}/${ruta}`;
  }

  // Agrega Authorization: Token <token> si hay sesión.
  // login/ va sin token: es la ruta donde apenas se pide uno.
  // rastreo/ también: es la consulta pública del cliente.
  private encabezados(ruta: string): HttpHeaders {
    if (ruta === 'login/' || ruta.startsWith('rastreo/')) return new HttpHeaders();
    const token = this.storage.leerToken();
    return token
      ? new HttpHeaders({ Authorization: `Token ${token}` })
      : new HttpHeaders();
  }

  // HttpClient regresa un Observable; firstValueFrom lo convierte en Promise para usar await.
  // <T> es el tipo de dato que se espera (por ejemplo Tela[]), así cada servicio dice qué recibe.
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

  // Traduce el error de una petición a un mensaje para el usuario (lo usan todas las vistas en su catch)
  mensajeDeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Ocurrió un error inesperado.';
    }
    switch (error.status) {
      case 0:
        return 'No hay conexión con el servidor.';
      case 400:
        // El backend manda { "detail": "..." } o el error de un campo, como { "telefono": ["..."] }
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
