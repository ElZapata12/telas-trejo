import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "./auth.service";
//Se ejecuta antes de entrar a cualquier ruta (app.routes.ts)
export const authGuard: CanActivateFn = () => {
    const router = inject(Router);
    const auth = inject(AuthService);
    // Sin la cookie de sesion redirige a /login

    if (!auth.estaLogueado()) {
        return router.createUrlTree(['/login']);
    }
    return true;
}