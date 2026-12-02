import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// Componente raíz: solo tiene <router-outlet />, donde el Router pinta la vista de la URL
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
