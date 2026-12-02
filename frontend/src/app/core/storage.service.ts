import { Injectable, inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { environment } from '../../environments/environment';
import { DatosCliente } from './modelos';

// Se guarda en LocalStorage en la parte de configuracion
export interface Config {
    nombreTerminal: string;
    mensajeTicket: string;
    umbralStockBajo: number;
}

// se guarda en Sessionstorage una linea del carrito POS
export interface ItemCarrito {
    tela: number;
    nombre: string;
    precio_rollo: number;
    rollos: number;
}

@Injectable({ providedIn: 'root'})
export class StorageService {
    private cookieService = inject(CookieService);
    private readonly LLAVE_CONFIG ='tt_config';
    private readonly LLAVE_CARRITO = 'tt_carrito';
    private readonly LLAVE_TOKEN = 'tt_token';
    private readonly LLAVE_CLIENTE = 'tt_cliente';

    private readonly CONFIG_DEFECTO: Config = {
        nombreTerminal: 'Terminal Mérida',
        mensajeTicket: 'Gracias por su compra en Telas Trejo',
        umbralStockBajo: 5,
    };

    private readonly CLIENTE_DEFECTO: DatosCliente = {
        nombre: '',
        telefono: '',
        estado: 'Yucatán',
    };

    //Datos del cliente en POS se borran al cerrar la pestaña
    guardarDatosCliente(datos: DatosCliente): void {
        sessionStorage.setItem(this.LLAVE_CLIENTE, JSON.stringify(datos));
    }

    leerDatosCliente(): DatosCliente {
        const guardado = sessionStorage.getItem(this.LLAVE_CLIENTE);
        if (!guardado) return { ...this.CLIENTE_DEFECTO };
        try {
            return { ...this.CLIENTE_DEFECTO, ...JSON.parse(guardado) };
        } catch {
            return { ...this.CLIENTE_DEFECTO };
        }
    }

    limpiarDatosCliente(): void{
        sessionStorage.removeItem(this.LLAVE_CLIENTE);
    }

    //token en cookie de sesion, caduca en 1 dia, secure sirve para produccion 
    // El token se va a render en el encabezado
    guardarToken(token: string): void {
        this.cookieService.set(this.LLAVE_TOKEN, token, {
            expires: 1,
            path: '/',
            secure: environment.production,
            sameSite: 'Strict',
        });
    }
    // Recibe el token y si no hay token guard decide si lo deja pasar o no
    leerToken(): string {
        return this.cookieService.get(this.LLAVE_TOKEN);
    }

    borrarToken(): void {
        this.cookieService.delete(this.LLAVE_TOKEN, '/');
    }

    // guardar config de la terminal de pago
    guardarConfig(config: Config): void {
        localStorage.setItem(this.LLAVE_CONFIG, JSON.stringify(config));
    }

    // borrar la configuracion de la terminal
    borrarConfig(): void {
        localStorage.removeItem(this.LLAVE_CONFIG);
    }

    // Lee la configuracion en JSON, si no hay nada los valores son predet.
    leerConfig(): Config {
        const config = localStorage.getItem(this.LLAVE_CONFIG);
        if (!config) return { ...this.CONFIG_DEFECTO };
        try {
            return { ...this.CONFIG_DEFECTO, ...JSON.parse(config) };
        } catch {
            return { ...this.CONFIG_DEFECTO };
        }
    }

   //Se guarda en local storage el carrito por si recarga pagina
    guardarCarrito(item: ItemCarrito[]): void {
        sessionStorage.setItem(this.LLAVE_CARRITO, JSON.stringify(item));
    }

    // regresa el carrito guardado o arreglo vacio
    leerCarrito(): ItemCarrito[] {
        const guardado = sessionStorage.getItem(this.LLAVE_CARRITO);
        if (!guardado) return [];
        try {
            const datos = JSON.parse(guardado);
            return Array.isArray(datos) ? datos : [];
        } catch {
            return [];
        }
    }

    //vacia el carrito al terminar compra o al cerrar sesion
    limpiarCarrito(): void {
        sessionStorage.removeItem(this.LLAVE_CARRITO);
    }
}
