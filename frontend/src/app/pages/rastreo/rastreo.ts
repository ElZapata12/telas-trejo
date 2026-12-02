import { AfterViewInit, Component, signal } from '@angular/core';
import * as L from 'leaflet';

@Component({
  imports: [],
  selector: 'app-rastreo',
  styleUrl: './rastreo.css',
  templateUrl: './rastreo.html',
})
export class Rastreo implements AfterViewInit {
  // El mapa se guarda aquí para poder agregarle marcadores después
  mapa!: L.Map;

  // Mi ubicación
  permiso = signal('Sin pedir');
  latitud = signal<number | null>(null);
  longitud = signal<number | null>(null);
  buscando = signal(false);
  error = signal('');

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
          this.error.set('Ocurrió un error al obtener tu ubicación.');
      }
    } finally {
      this.buscando.set(false);
    }
  }
}
