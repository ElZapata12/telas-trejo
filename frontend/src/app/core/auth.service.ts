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

    //Para loguearnos solicitamos el usuario y la contraseña
    async login(usuario: string, password: string): Promise<void> {
        // la cookie caduca en un dia  y el token busca la "autorizacion" 
        // entre Vercel y Render
        const res = await this.api.post<{ token: string }>('login/', { username: usuario, password });
        this.storage.guardarToken(res.token);
    }

    logout(): void {
        this.storage.borrarToken();
        this.storage.limpiarCarrito();
        this.storage.limpiarDatosCliente();
        this.router.navigate(['/login']);
    }

    estaLogueado(): boolean {
        return Boolean(this.storage.leerToken());
    }
}
