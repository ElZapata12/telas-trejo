import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export type EstadoConexion = 'conectado' | 'reconectando' | 'desconectado';

// Forma de los mensajes que manda el backend: { tipo, datos }
export interface MensajeWs {
  tipo: string;
  datos: any;
}

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private socket: WebSocket | null = null;
  private cerradoPorUsuario = false;

  // Lo lee el indicador de conexión del encabezado
  estado = signal<EstadoConexion>('desconectado');

  // Último aviso que llegó del servidor; lo leen Avisos e Inventario
  ultimoMensaje = signal<MensajeWs | null>(null);

  conectar() {
    this.cerradoPorUsuario = false;
    this.socket = new WebSocket(environment.wsUrl);

    // 1. open: la conexión quedó lista
    this.socket.onopen = () => {
      this.estado.set('conectado');
    };

    // 2. message: llegó un aviso en texto JSON
    this.socket.onmessage = (evento) => {
      try {
        this.ultimoMensaje.set(JSON.parse(evento.data));
      } catch {
        console.error('Llegó un mensaje que no es JSON:', evento.data);
      }
    };

    // 3. error: algo falló; después de un error siempre llega close
    this.socket.onerror = () => {
      console.error('Error en el WebSocket');
    };

    // 4. close: si no lo cerramos nosotros, se reintenta en 3 segundos
    this.socket.onclose = () => {
      if (this.cerradoPorUsuario) {
        this.estado.set('desconectado');
        return;
      }
      this.estado.set('reconectando');
      setTimeout(() => {
        if (!this.cerradoPorUsuario) {
          this.conectar();
        }
      }, 3000);
    };
  }

  // Se llama al cerrar sesión (cuando se destruye el layout)
  desconectar() {
    this.cerradoPorUsuario = true;
    this.ultimoMensaje.set(null);
    if (this.socket) {
      this.socket.close();
    }
  }
}
