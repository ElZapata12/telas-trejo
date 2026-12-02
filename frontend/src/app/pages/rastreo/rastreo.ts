import { AfterViewInit, Component, inject, signal } from '@angular/core';
import * as L from 'leaflet';
import { ApiService } from '../../core/api.service';
import { RastreoService } from '../../core/rastreo.service';

@Component({
  imports: [],
  selector: 'app-rastreo',
  styleUrl: './rastreo.css',
  templateUrl: './rastreo.html',
})
export class Rastreo implements AfterViewInit {
  private rastreoService = inject(RastreoService);
  private api = inject(ApiService);

  // El mapa se guarda aquí para poder agregarle marcadores después
  mapa!: L.Map;

  // Mi ubicación
  permiso = signal('Sin pedir');
  latitud = signal<number | null>(null);
  longitud = signal<number | null>(null);
  buscando = signal(false);
  error = signal('');
  mensaje = signal('');

  ngAfterViewInit() {
    // El div con id="mapa" ya existe: se crea el mapa centrado en México
    this.mapa = L.map('mapa').setView([23.6, -102.5], 5);

    // Imágenes (teselas) de OpenStreetMap; piden mostrar su atribución
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(this.mapa);

    // Almacén de Mérida
    L.circleMarker([20.9674, -89.5926], { color: 'red' })
      .addTo(this.mapa)
      .bindPopup('Almacén Telas Trejo · Mérida');
  }

  // getCurrentPosition trabaja con callbacks; aquí se convierte en una Promise
  private obtenerPosicion(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
    });
  }

  async miUbicacion() {
    if (!navigator.geolocation) {
      this.error.set('Tu navegador no tiene geolocalización.');
      return;
    }

    this.buscando.set(true);
    this.error.set('');
    this.mensaje.set('');
    try {
      const posicion = await this.obtenerPosicion();
      const lat = posicion.coords.latitude;
      const lng = posicion.coords.longitude;

      this.latitud.set(lat);
      this.longitud.set(lng);
      this.permiso.set('Concedido');

      L.circleMarker([lat, lng], { color: 'blue' })
        .addTo(this.mapa)
        .bindPopup('Estás aquí')
        .openPopup();
      this.mapa.setView([lat, lng], 13);

      // Se guarda en la API para que el cliente la vea en "Consultar pedido"
      await this.rastreoService.enviarUbicacion(lat, lng);
      this.mensaje.set('Ubicación enviada. Los clientes con entrega directa en tránsito ya la pueden ver.');
    } catch (error: any) {
      switch (error.code) {
        case 1:
          this.permiso.set('Denegado');
          this.error.set('Permiso denegado. Actívalo en el candado de la barra de direcciones y vuelve a intentar.');
          break;
        case 2:
          this.error.set('No se pudo obtener tu ubicación. Revisa tu conexión o el GPS.');
          break;
        case 3:
          this.error.set('Se agotó el tiempo para obtener tu ubicación. Intenta otra vez.');
          break;
        default:
          // No es un error de geolocalización (1, 2 o 3): falló el envío a la API
          this.error.set(this.api.mensajeDeError(error));
      }
    } finally {
      this.buscando.set(false);
    }
  }
}
