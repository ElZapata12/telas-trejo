import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private router = inject(Router);
  private auth = inject(AuthService);
  private api = inject(ApiService);

  cargando = signal(false);
  error = signal('');

  async alEnviar(usuario: string, password: string): Promise<void> {
    this.error.set('');
    this.cargando.set(true);
    try {
      await this.auth.login(usuario, password);
      await this.router.navigate(['/resumen']);
    } catch (e) {
      // Django responde 400 cuando el usuario o la contraseña no coinciden
      if (e instanceof HttpErrorResponse && e.status === 400) {
        this.error.set('Usuario o contraseña incorrectos');
      } else {
        this.error.set(this.api.mensajeDeError(e));
      }
    } finally {
      this.cargando.set(false);
    }
  }
}
