import { inject, Injectable } from '@angular/core';
import { StorageService } from './storage.service';
import { ApiService } from './api.service';
import { Router } from '@angular/router';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    private storage = inject(StorageService);
    private api = inject(ApiService);
    private router = inject(Router);

    // Manda usuario y contraseña a /api/login/; Django responde { token } y se guarda en la cookie
    async login(usuario: string, password: string): Promise<void> {
        const res = await this.api.post<{ token: string }>('login/', { username: usuario, password });
        this.storage.guardarToken(res.token);
    }

    // Cerrar sesión: se borra la cookie y lo que quedó de la venta en SessionStorage
    logout(): void {
        this.storage.borrarToken();
        this.storage.limpiarCarrito();
        this.storage.limpiarDatosCliente();
        this.router.navigate(['/login']);
    }

    // Hay sesión si existe la cookie con el token (Boolean('') es false)
    estaLogueado(): boolean {
        return Boolean(this.storage.leerToken());
    }
}
