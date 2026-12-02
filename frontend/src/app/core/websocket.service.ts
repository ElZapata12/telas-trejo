import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export type EstadoConexion = 'conectado' | 'reconectando' | 'desconectado';

//Forma de mensajes mandados por backend
export interface MensajeWs {
  tipo: string;
  datos: any;
}

@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private socket: WebSocket | null = null;
  private cerradoPorUsuario = false;
  //checa los indicadores de conexion del encabezado
  estado = signal<EstadoConexion>('desconectado');

  //checa el ultimo mensaje enviado por el servidor
  ultimoMensaje = signal<MensajeWs | null>(null);

  conectar() {
    this.cerradoPorUsuario = false;
    this.socket = new WebSocket(environment.wsUrl);

    // 1. open: la conexión quedó lista
    this.socket.onopen = () => {
      this.estado.set('conectado');
    };

    // 2. message: llegó un JSON
    this.socket.onmessage = (evento) => {
      try {
        this.ultimoMensaje.set(JSON.parse(evento.data));
      } catch {
        console.error('Llegó un mensaje que no es JSON:', evento.data);
      }
    };

    // 3. error: algo fallo y despues close
    this.socket.onerror = () => {
      console.error('Error en el WebSocket');
    };

    // 4. se cierra para que no se reintente cada rato.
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

  // es para cerrar la sesion, cuando se cierra el layout
  desconectar() {
    this.cerradoPorUsuario = true;
    this.ultimoMensaje.set(null);
    if (this.socket) {
      this.socket.close();
    }
  }
}
