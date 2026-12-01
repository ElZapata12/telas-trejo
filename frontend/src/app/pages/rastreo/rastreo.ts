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

   ngAfterViewInit() {
    // El div con id="mapa" ya existe: se crea el mapa centrado en México
    this.mapa = L.map('mapa').setView([23.6, -102.5], 5);

     L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(this.mapa);

     L.circleMarker([20.9674, -89.5926], { color: 'red' })
      .addTo(this.mapa)
      .bindPopup('Almacén Telas Trejo · Mérida');
  }
}




