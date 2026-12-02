import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { ApiService } from '../../core/api.service';
import { RastreoService } from '../../core/rastreo.service';
import { ConsultaRastreo } from '../../core/modelos';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-consultar-pedido',
  styleUrl: './consultar-pedido.css',
  templateUrl: './consultar-pedido.html',
})
export class ConsultarPedido implements AfterViewInit {
  private rastreoService = inject(RastreoService);
  private api = inject(ApiService);

  mapa!: L.Map;
  // Se guarda para quitarlo antes de poner el de la siguiente consulta
  marcador: L.CircleMarker | null = null;

  resultado = signal<ConsultaRastreo | null>(null);
  buscando = signal(false);
  error = signal('');

  ngAfterViewInit() {
    // Mismo mapa que Rastreo: México con el almacén de Mérida
    this.mapa = L.map('mapa').setView([23.6, -102.5], 5);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(this.mapa);
    L.circleMarker([20.9674, -89.5926], { color: 'red' })
      .addTo(this.mapa)
      .bindPopup('Almacén Telas Trejo · Mérida');
  }

  async consultar(texto: string) {
    const folio = texto.trim().toUpperCase();
    if (folio === '') return;

    this.buscando.set(true);
    this.error.set('');
    this.resultado.set(null);
    this.marcador?.remove();
    try {
      const datos = await this.rastreoService.consultar(folio);
      this.resultado.set(datos);

      // La API solo manda ubicación si es entrega directa y va en camino (apartado o en tránsito)
      if (datos.ubicacion) {
        const punto: L.LatLngTuple = [datos.ubicacion.latitud, datos.ubicacion.longitud];
        this.marcador = L.circleMarker(punto, { color: 'blue' })
          .addTo(this.mapa)
          .bindPopup('Tu pedido está aquí')
          .openPopup();
        this.mapa.setView(punto, 13);
      }
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.buscando.set(false);
    }
  }
}
