import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

//Componente raiz, aqui se encuentra el router outlet del html
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
