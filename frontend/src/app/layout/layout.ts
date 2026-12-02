import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Avisos } from '../shared/avisos/avisos';
import { IndicadorConexion } from '../shared/indicador-conexion/indicador-conexion';
import { WebSocketService } from '../core/websocket.service';
import { AuthService } from '../core/auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Avisos, IndicadorConexion],
  selector: 'app-layout',
  styleUrl: './layout.css',
  templateUrl: './layout.html',
})
export class Layout implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private ws = inject(WebSocketService);

  // En celular el menú empieza cerrado y se abre con el botón ☰
  menuAbierto = signal(false);

  // El layout solo existe con sesión iniciada: aquí se abre y se cierra el WebSocket
  ngOnInit(): void {
    this.ws.conectar();
  }

  ngOnDestroy(): void {
    this.ws.desconectar();
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  alternarMenu(): void {
    this.menuAbierto.update((actual) => !actual);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }
}
