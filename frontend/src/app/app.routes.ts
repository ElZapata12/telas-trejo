import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Login } from './pages/login/login';
import { Resumen } from './pages/resumen/resumen';
import { PuntoVenta } from './pages/punto-venta/punto-venta';
import { Pedidos } from './pages/pedidos/pedidos';
import { Clientes } from './pages/clientes/clientes';
import { Rastreo } from './pages/rastreo/rastreo';
import { Finanzas } from './pages/finanzas/finanzas';
import { Recibos } from './pages/recibos/recibos';
import { Inventario } from './pages/inventario/inventario';
import { RecuperarTicket } from './pages/recuperar-ticket/recuperar-ticket';
import { Configuracion } from './pages/configuracion/configuracion';
import { ConsultarPedido } from './pages/consultar-pedido/consultar-pedido';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  // Públicas (sin guard)
  { path: 'login', component: Login },
  // El cliente consulta su pedido por folio
  { path: 'consultar-pedido', component: ConsultarPedido },

  // Privadas: el guard revisa la cookie antes de entrar; todas se pintan dentro del Layout (menú + encabezado)
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      { path: 'resumen', component: Resumen },
      { path: 'punto-venta', component: PuntoVenta },
      { path: 'pedidos', component: Pedidos },
      { path: 'clientes', component: Clientes },
      { path: 'rastreo', component: Rastreo },
      { path: 'finanzas', component: Finanzas },
      { path: 'recibos', component: Recibos },
      { path: 'inventario', component: Inventario },
      { path: 'recuperar-ticket', component: RecuperarTicket },
      { path: 'configuracion', component: Configuracion },
    ],
  },

  // Cualquier otra URL manda a Resumen (y si no hay sesión, el guard manda al login)
  { path: '**', redirectTo: 'resumen' },
];
