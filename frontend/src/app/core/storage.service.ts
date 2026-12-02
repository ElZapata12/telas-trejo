import { Injectable, inject } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';
import { environment } from '../../environments/environment';
import { DatosCliente } from './modelos';

// Lo que se guarda en LocalStorage desde Configuración
export interface Config {
    nombreTerminal: string;
    mensajeTicket: string;
    umbralStockBajo: number;
}

// Una línea del carrito del Punto de Venta (se guarda en SessionStorage)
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

    // ---------- SessionStorage: datos del cliente del Punto de Venta ----------
    // Sobreviven a F5 y se borran solos al cerrar la pestaña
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

    // ---------- Cookie: el token de la sesión ----------
    // La cookie caduca sola en 1 día para no dejar la sesión abierta.
    // secure: solo viaja por HTTPS en producción · sameSite Strict: no se manda desde otros sitios.
    // El token viaja a Render en el encabezado Authorization (lo agrega ApiService).
    guardarToken(token: string): void {
        this.cookieService.set(this.LLAVE_TOKEN, token, {
            expires: 1,
            path: '/',
            secure: environment.production,
            sameSite: 'Strict',
        });
    }

    // Regresa el token, o '' si no hay sesión (así sabe el guard si dejarte pasar)
    leerToken(): string {
        return this.cookieService.get(this.LLAVE_TOKEN);
    }

    // Borra la cookie al cerrar sesión o cuando la API responde 401
    borrarToken(): void {
        this.cookieService.delete(this.LLAVE_TOKEN, '/');
    }

    // ---------- LocalStorage: la configuración de la terminal ----------
    // Va en LocalStorage porque son preferencias no sensibles que deben seguir ahí aunque se cierre el navegador
    guardarConfig(config: Config): void {
        localStorage.setItem(this.LLAVE_CONFIG, JSON.stringify(config));
    }

    // Borra la configuracion guardada para regresar a los valores por defecto
    borrarConfig(): void {
        localStorage.removeItem(this.LLAVE_CONFIG);
    }

    // Lee la configuración guardada (texto JSON); si no hay, regresa los valores por defecto.
    // { ...defecto, ...guardado }: si al JSON le falta algún campo, se usa el de por defecto
    leerConfig(): Config {
        const config = localStorage.getItem(this.LLAVE_CONFIG);
        if (!config) return { ...this.CONFIG_DEFECTO };
        try {
            return { ...this.CONFIG_DEFECTO, ...JSON.parse(config) };
        } catch {
            return { ...this.CONFIG_DEFECTO };
        }
    }

    // ---------- SessionStorage: el carrito ----------
    // Se guarda en cada cambio para que no se pierda si se recarga la página
    guardarCarrito(item: ItemCarrito[]): void {
        sessionStorage.setItem(this.LLAVE_CARRITO, JSON.stringify(item));
    }

    // Regresa el carrito guardado; si no hay o el texto no es un arreglo válido, regresa []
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

    // Vacía el carrito después de vender o al cerrar sesión
    limpiarCarrito(): void {
        sessionStorage.removeItem(this.LLAVE_CARRITO);
    }
}
