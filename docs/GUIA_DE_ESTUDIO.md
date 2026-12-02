# Guía de estudio · Telas Trejo

Recorrido completo por **todos los archivos del proyecto**, en el orden en que viaja la información: del clic en el navegador hasta la base de datos y de regreso. Está pensada para estudiarla **en equipo en unas 2 horas**, con el código abierto en VS Code al lado.

> **Cómo estudiar cada archivo:** ábrelo, lee la explicación de aquí, busca las líneas clave en el código y di en voz alta **qué hace** y **de dónde le llegan los datos**. Si no te sale en 2 frases, vuelve a leerlo.
>
> ⭐ marca lo que casi seguro van a preguntar. Los fragmentos de código son copia exacta del proyecto.

## Plan (2 horas)

| # | Bloque | Min | Lo explica |
|---|---|---|---|
| 1 | [El mapa y los 3 patrones](#1-el-mapa-y-los-3-patrones-que-se-repiten) | 15 | ElZapata12 |
| 2 | [Arranque, login y sesión](#2-arranque-login-y-sesión) | 15 | UNDERTAKER775 |
| 3 | [ApiService y los servicios](#3-apiservice-y-los-servicios-de-la-api) | 10 | ElZapata12 |
| 4 | [Layout y tiempo real (WebSocket)](#4-layout-y-tiempo-real-websocket) | 15 | Garcia6od |
| 5 | [Vender: Punto de Venta → API → Recibos](#5-vender-punto-de-venta--api--recibos) | 20 | UNDERTAKER775 y ElZapata12 |
| 6 | [Después de vender](#6-después-de-vender-pedidos-recuperar-ticket-finanzas-y-clientes) | 10 | ElZapata12 |
| 7 | [Inventario, Configuración y gráficas](#7-inventario-configuración-y-gráficas) | 10 | Garcia6od y UNDERTAKER775 |
| 8 | [Mapa y geolocalización](#8-mapa-y-geolocalización) | 10 | Garcia6od y ElZapata12 |
| 9 | [Backend base y despliegue](#9-backend-base-y-despliegue) | 5 | ElZapata12 |
| 10 | [Repaso: criterios y autoexamen](#10-repaso-criterios-y-autoexamen) | 10 | Todos |

Aunque cada bloque lo explica su dueño, **los tres estudian todo**: en la revisión pueden preguntarle a cualquiera por cualquier archivo.

---

## 1. El mapa y los 3 patrones que se repiten

### Cómo está armado

```
Navegador (Angular, publicado en Vercel)
   │  HTTPS: /api/...  con el encabezado  Authorization: Token <token>
   ▼
Django REST Framework (publicado en Render, servidor Daphne)  ───►  PostgreSQL en Neon (6 tablas)
   │
   └──  WSS: /ws/notificaciones/  (Django Channels) ───► avisos en vivo a todos los navegadores
```

- **Frontend** (`frontend/`): Angular + Tailwind. 12 vistas, servicios y componentes.
- **Backend** (`backend/`): Django + Django REST Framework (la API) + Channels (los WebSockets).
- **Base de datos:** PostgreSQL en Neon en producción; SQLite en la computadora de cada quien.

### Las carpetas

```
frontend/src/
├── main.ts, index.html, styles.css        arranque y Tailwind
├── environments/                           URL de la API y del WebSocket (local y producción)
└── app/
    ├── app.ts, app.html, app.config.ts, app.routes.ts    componente raíz, proveedores y rutas
    ├── core/      servicios: api, auth (+ guard), storage, websocket y uno por recurso de la API
    ├── layout/    menú lateral + encabezado (envuelve las vistas con sesión)
    ├── shared/    piezas reusables: avisos, indicador de conexión, lista de estados
    └── pages/     las 12 vistas (cada una con .ts, .html y .css)

backend/
├── config/    settings.py, urls.py, asgi.py (configuración del proyecto Django)
└── tienda/    models, serializers, views, urls (la API) · consumers, routing, notificaciones (WebSocket)
               admin.py · fixtures/demo.json (datos de ejemplo) · migrations/
```

### ⭐ Patrón 1 · Así es casi todo componente de una vista

Lo aprendes una vez y sirve para Clientes, Finanzas, Inventario, Pedidos, Recuperar Ticket y Recibos:

```ts
  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.clientes.set(await this.clientesService.listar());
    } catch (e) {
      this.error.set(this.api.mensajeDeError(e));
    } finally {
      this.cargando.set(false);
    }
  }
```

(`pages/clientes/clientes.ts`)

1. **Signals** con los datos (`clientes`), si está cargando (`cargando`) y el mensaje de error (`error`).
2. `ngOnInit` (se ejecuta una vez, al abrir la vista) llama a `cargar()`.
3. `try`: con `await` espera la respuesta de la API y la guarda con `.set()`.
4. `catch`: si falla, `mensajeDeError` la convierte en un texto para el usuario.
5. `finally`: se ejecuta siempre, haya error o no, y apaga el «Cargando…».

Y en el HTML: `@if (cargando())` → texto de carga · `@if (error())` → caja roja · `@for (...; track ...)` → filas de la tabla · `@empty` → «No hay…».

### ⭐ Patrón 2 · Así es cada servicio de la API

```ts
@Injectable({ providedIn: 'root' })
export class ClientesService {
  private api = inject(ApiService);

  listar(): Promise<Cliente[]> {
    return this.api.get<Cliente[]>('clientes/');
  }
```

(`core/clientes.service.ts`)

- `@Injectable({ providedIn: 'root' })`: Angular crea **una sola instancia** para toda la app.
- `inject(ApiService)`: pide prestado otro servicio (inyección de dependencias).
- Cada método regresa una **Promise** con el tipo de dato que viene de la API (`Cliente[]`).

### ⭐ Patrón 3 · Así es cada recurso del backend

**Modelo** (la tabla) → **Serializer** (convierte entre objeto de Python y JSON, y valida) → **ViewSet** (las operaciones) → **router** (crea las URL solo).

```python
router = DefaultRouter()
router.register("telas", TelaViewSet)
router.register("clientes", ClienteViewSet)
router.register("pedidos", PedidoViewSet)
router.register("pagos", PagoViewSet)
```

(`backend/tienda/urls.py`) · `router.register("clientes", ClienteViewSet)` crea `/api/clientes/`, y los **mixins** del ViewSet deciden qué se puede hacer: `ListModelMixin` = GET de la lista, `CreateModelMixin` = POST, `UpdateModelMixin` = PATCH.

### ⭐ Signals en 4 líneas

| Qué | Para qué | Ejemplo |
|---|---|---|
| `signal(valor)` | Variable que **avisa a Angular** cuando cambia, para que repinte la vista | `error = signal('')` |
| Leer / cambiar | Se lee como función; se cambia con `set` o `update` | `this.error()` · `this.error.set('…')` |
| `computed(() => …)` | Valor que **se recalcula solo** cuando cambian las signals que usa | `total` en Punto de Venta |
| `effect(() => …)` | Código que **se vuelve a ejecutar** cuando cambia una signal que lee | Guardar el cliente en SessionStorage; recargar Inventario con el WebSocket |

---

## 2. Arranque, login y sesión

### `src/main.ts` e `index.html`
`index.html` tiene `<app-root>`, y `main.ts` arranca Angular ahí con `bootstrapApplication(App, appConfig)`. Es lo primero que corre al abrir la página.

### `app/app.config.ts`
Los **proveedores** de toda la app: `provideRouter(routes)` activa el Router con nuestras rutas y `provideHttpClient()` permite hacer peticiones HTTP. `provideBrowserGlobalErrorListeners()` lo pone el CLI de Angular: registra los errores no atrapados del navegador.

### `app/app.ts` y `app.html`
El componente raíz. Su HTML solo es `<router-outlet />`: el lugar donde el Router pinta la vista que corresponde a la URL.

### ⭐ `app/app.routes.ts` · las 12 vistas (C1)

```ts
  // Privadas: el guard revisa la cookie antes de entrar; todas se pintan dentro del Layout (menú + encabezado)
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
```

- **2 públicas:** `/login` y `/consultar-pedido` (el cliente consulta su pedido sin cuenta).
- **10 privadas:** son *hijas* del `Layout`. Por eso todas tienen el menú, y por eso **un solo guard** las protege a todas.
- `{ path: '**', redirectTo: 'resumen' }`: cualquier URL que no existe manda a Resumen (y si no hay sesión, el guard manda al login).

### ⭐ `core/auth.guard.ts` (C1, C7)

```ts
    // Sin cookie de sesión: en lugar de entrar, se redirige a /login
    if (!auth.estaLogueado()) {
        return router.createUrlTree(['/login']);
    }
    return true;
```

Es una función que Angular ejecuta **antes** de entrar a una ruta: `true` deja pasar y `createUrlTree(['/login'])` redirige. `estaLogueado()` solo revisa si existe la cookie con el token.

### `pages/login/` (login.ts y login.html)

```ts
      await this.auth.login(usuario, password);
      await this.router.navigate(['/resumen']);
    } catch (e) {
      // Django responde 400 cuando el usuario o la contraseña no coinciden
      if (e instanceof HttpErrorResponse && e.status === 400) {
        this.error.set('Usuario o contraseña incorrectos');
```

El formulario usa variables de plantilla (`#usuario`, `#password`) y `(ngSubmit)` manda sus valores a `alEnviar`. Si el login sale bien, navega a Resumen; si Django responde 400, muestra «Usuario o contraseña incorrectos». Abajo está el enlace a la consulta pública del cliente.

### `core/auth.service.ts`

```ts
    async login(usuario: string, password: string): Promise<void> {
        const res = await this.api.post<{ token: string }>('login/', { username: usuario, password });
        this.storage.guardarToken(res.token);
    }
```

- **De dónde sale el token:** `POST /api/login/` es la vista `obtain_auth_token` de DRF (en `backend/config/urls.py`). Revisa usuario y contraseña, y responde `{ "token": "..." }`.
- `logout()` borra la cookie, el carrito y los datos del cliente, y manda al login.

### ⭐ `core/storage.service.ts` · cookie, LocalStorage y SessionStorage (C7, 15 pts)

| Dónde | Llave | Qué guarda | Por qué ahí |
|---|---|---|---|
| **Cookie** | `tt_token` | El token de la sesión | Caduca sola en **1 día**; `secure` (solo HTTPS en producción) y `sameSite: 'Strict'` (no se manda desde otros sitios) |
| **LocalStorage** | `tt_config` | Nombre de la terminal, mensaje del ticket y umbral de stock bajo | Son preferencias **no sensibles** que deben seguir ahí aunque se cierre el navegador |
| **SessionStorage** | `tt_carrito` y `tt_cliente` | El carrito y los datos del cliente del Punto de Venta | Sobreviven a **F5** pero se borran al **cerrar la pestaña**: una venta a medias no debe quedarse para siempre |

```ts
    guardarToken(token: string): void {
        this.cookieService.set(this.LLAVE_TOKEN, token, {
            expires: 1,
            path: '/',
            secure: environment.production,
            sameSite: 'Strict',
        });
    }
```

- **LocalStorage y SessionStorage solo guardan texto:** por eso se guarda con `JSON.stringify` y se lee con `JSON.parse` dentro de un `try/catch` (si el texto está dañado, se regresan los valores por defecto).
- `{ ...this.CONFIG_DEFECTO, ...JSON.parse(config) }`: se copian los valores por defecto y encima los guardados. Si al JSON le falta un campo, se usa el de por defecto.
- La cookie la maneja la librería `ngx-cookie-service` (`CookieService`).

---

## 3. ApiService y los servicios de la API

### ⭐ `core/api.service.ts` (C2, 12 pts)

```ts
  // HttpClient regresa un Observable; firstValueFrom lo convierte en Promise para usar await.
  // <T> es el tipo de dato que se espera (por ejemplo Tela[]), así cada servicio dice qué recibe.
  async get<T>(ruta: string, params?: Record<string, string>): Promise<T> {
    return await firstValueFrom(
      this.http.get<T>(this.url(ruta), { headers: this.encabezados(ruta), params })
    );
  }
```

- **Un solo lugar** arma la URL (`environment.apiUrl` + la ruta), agrega el token y hace la petición. Tiene `get`, `post` y `patch`.
- **`encabezados()`**: agrega `Authorization: Token <token>`. `login/` y `rastreo/` van **sin** token: en el login apenas se pide uno, y la consulta del cliente es pública.
- **⭐ `mensajeDeError()`**: todas las vistas lo usan en su `catch`.

| `status` | Qué pasó | Mensaje |
|---|---|---|
| 0 | No hubo respuesta (sin internet o servidor apagado) | «No hay conexión con el servidor.» |
| 400 | Datos inválidos o regla de negocio | El `detail` que manda Django, el error del teléfono o «Datos inválidos…» |
| 401 | Token inválido o vencido | Borra el token y manda al login |
| 404 | No existe | «No se encontró lo que buscabas.» |
| 500 o más | Falla del servidor | «Error del servidor. Intenta más tarde.» |

### `core/modelos.ts`
Las **interfaces** de TypeScript: describen exactamente el JSON que manda la API (`Tela`, `Cliente`, `Pedido`, `Pago`, `NuevaVenta`, `Ubicacion`…). Así el editor avisa si escribes mal un campo. Los `type` como `EstatusPedido = 'APARTADO' | 'EN_TRANSITO' | ...` solo permiten esos textos.

### Los servicios por recurso

| Archivo | Métodos | Endpoint de la API |
|---|---|---|
| `telas.service.ts` | `listar()` · `ajustarStock(id, n)` | `GET /api/telas/` · `PATCH /api/telas/<id>/` |
| `clientes.service.ts` | `listar()` · `crear(datos)` | `GET` y `POST /api/clientes/` |
| `pagos.service.ts` | `listar()` | `GET /api/pagos/` |
| `pedidos.service.ts` | `listar(busqueda)` · `crear(venta)` · `liquidar` · `liberar` · `entregar` | `GET /api/pedidos/?search=…` · `POST /api/pedidos/` · `POST /api/pedidos/<id>/liquidar/` (y `liberar/`, `entregar/`) |
| `rastreo.service.ts` | `enviarUbicacion(lat, lng)` · `consultar(folio)` | `POST /api/ubicacion/` · `GET /api/rastreo/<folio>/` |

`listar(busqueda)` manda `?search=texto` solo si hay texto. En el backend, `SearchFilter` busca ese texto en el folio, el teléfono y el nombre del cliente.

---

## 4. Layout y tiempo real (WebSocket)

### `layout/` (layout.ts y layout.html)

- **HTML:** el menú lateral (`<aside>`) con los 10 enlaces (`routerLink`; `routerLinkActive` pinta el activo), y el encabezado con el indicador de conexión, los avisos y «Cerrar Sesión». En `<main>` va el `<router-outlet />` donde se pintan las vistas privadas.
- **Responsive (C9):** `<div class="min-h-screen md:flex">` pone el menú y el contenido en columna en celular y en fila desde `md` (768 px). En celular el menú se abre con el botón ☰ (`md:hidden`), que cambia la signal `menuAbierto`.

```ts
  // El layout solo existe con sesión iniciada: aquí se abre y se cierra el WebSocket
  ngOnInit(): void {
    this.ws.conectar();
  }

  ngOnDestroy(): void {
    this.ws.desconectar();
  }
```

`ngOnDestroy` se ejecuta cuando el Layout desaparece, que es al cerrar sesión.

### ⭐ `core/websocket.service.ts` (C6, 10 pts)

```ts
    // 4. close: si no lo cerramos nosotros, se reintenta en 3 segundos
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
```

- `new WebSocket(environment.wsUrl)`: en tu computadora `ws://localhost:8000/...` y en producción **`wss://`** (WebSocket seguro, como https).
- **Los 4 eventos:** `onopen` → estado «conectado» · `onmessage` → `JSON.parse` del aviso y lo guarda en `ultimoMensaje` · `onerror` → lo escribe en consola (después de un error siempre llega `close`) · `onclose` → reintenta a los 3 segundos.
- **`cerradoPorUsuario`**: si cerramos nosotros (al cerrar sesión), **no** se reconecta.
- **Dos signals** que leen otros componentes: `estado` (el indicador) y `ultimoMensaje` (Avisos e Inventario). Como el servicio es `providedIn: 'root'`, **todos leen la misma instancia**.

### `shared/indicador-conexion/`
Solo HTML: un `@switch (ws.estado())` pinta el punto verde «Conectado», el amarillo «Reconectando…» o el rojo «Sin conexión».

### `shared/avisos/`

```ts
    effect(() => {
      const mensaje = this.ws.ultimoMensaje();
      if (mensaje && mensaje.tipo === 'pedido_creado') {
```

El `effect` se vuelve a ejecutar cada vez que cambia `ultimoMensaje()`. Si es `pedido_creado`, muestra «Nuevo pedido TT-… · cliente · $total» y lo borra a los 4 segundos con `setTimeout`.

### ⭐ El WebSocket del lado del backend

| Archivo | Qué hace |
|---|---|
| `config/asgi.py` | `ProtocolTypeRouter`: las peticiones `http` van a Django normal y las `websocket` a las rutas de `routing.py` |
| `tienda/routing.py` | La URL `ws/notificaciones/` apunta a `NotificacionesConsumer` |
| `tienda/consumers.py` | `connect` mete al navegador al grupo `"tienda"` y acepta · `disconnect` lo saca · `notificacion` le manda el aviso como texto JSON |
| `tienda/notificaciones.py` | `notificar(tipo, datos)` manda un mensaje a todo el grupo; `notificar_stock(tela)` manda el stock nuevo |
| `settings.py` | `CHANNEL_LAYERS` con `InMemoryChannelLayer`: el «buzón» que reparte los mensajes del grupo |

```python
        async_to_sync(layer.group_send)(
            "tienda",
            {
                "type": "notificacion",
                "tipo": tipo,
                "datos": datos,
            },
        )
```

`"type": "notificacion"` hace que Channels llame al método `notificacion()` del consumer en **cada** conexión del grupo. `async_to_sync` hace falta porque las vistas de DRF son normales y `group_send` es asíncrono.

**Los dos avisos que existen:** `pedido_creado` (`{folio, cliente, total}`, al vender) y `stock_actualizado` (`{tela, disponible, apartado}`, al vender, liquidar, liberar o ajustar el stock).

---

## 5. Vender: Punto de Venta → API → Recibos

### ⭐ El recorrido completo de una venta

1. Clic en «Confirmar venta» → `registrarVenta()` en `punto-venta.ts` arma un objeto `NuevaVenta`.
2. `pedidosService.crear(venta)` → `api.post('pedidos/')` → **`POST /api/pedidos/`** con el token.
3. Django: `config/urls.py` → `tienda/urls.py` (router) → `PedidoViewSet.create`.
4. `VentaSerializer` valida los datos y su `create()` guarda cliente, pedido, detalles y pago, y descuenta el stock.
5. La vista llama a `notificar(...)`: **todos** los navegadores ven el aviso y su Inventario se actualiza.
6. Responde 201 con el pedido. El front limpia el carrito y navega a `/recibos?folio=TT-2026-0007`.
7. Recibos lee el folio de la URL y muestra el ticket.

### `pages/punto-venta/` (UNDERTAKER775)

**Signals:** el catálogo (`telas`), el `carrito`, los datos del cliente y las opciones de la venta (`tipoVenta`, `descuentoPct`, `metodoEnvio`, `metodoPago`).

**⭐ computed:** el resumen se recalcula solo cuando cambia el carrito o el formulario.

```ts
  total = computed(() => redondear((this.subtotal() * (100 - this.descuentoPct())) / 100));

  // Apartado: hoy se paga la mitad. Contado: se paga todo.
  anticipo = computed(() => {
    if (this.tipoVenta() === 'APARTADO') {
      return redondear(this.total() / 2);
    }
    return this.total();
  });
```

- `subtotal` usa `reduce` para sumar precio × rollos. `rollosEnviados` usa un `for` con `Math.floor(rollos / 2)`, igual que el backend.
- `ventaValida`: hay algo en el carrito, hay nombre, el teléfono cumple `/^\d{10}$/` (exactamente 10 dígitos) y no se está enviando. Con eso se habilita el botón.
- **`redondear()`**: redondea a 2 decimales igual que el backend. El `toFixed(4)` quita el error de JavaScript con decimales (`275.275 * 100` da `27527.499999999996`).
- **⭐ SessionStorage:** el carrito se guarda en cada cambio (`guardarCarrito`) y se lee en `ngOnInit`. Los datos del cliente se guardan con un `effect`:

```ts
    effect(() => {
      this.storage.guardarDatosCliente({
        nombre: this.clienteNombre(),
        telefono: this.clienteTelefono(),
        estado: this.clienteEstado(),
      });
    });
```

- `cambiarCantidad` no deja pasar del stock (`Math.min`) y, si llega a 0, quita la tela.
- En el HTML: `[(ngModel)]="clienteNombre"` (enlace en los dos sentidos con una signal; necesita `FormsModule`). Los botones de tipo y descuento se pintan con `[class.bg-slate-800]="…"`.

### ⭐ `backend/tienda/serializers.py` · `VentaSerializer` (ElZapata12, C5)

```python
    # transaction.atomic: si algo falla (por ejemplo, no hay stock), no se guarda nada de la venta
    @transaction.atomic
    def create(self, datos):
```

- **Validación automática:** los campos del serializer revisan que `tipo`, `metodo_envio` y `metodo_pago` sean opciones válidas (`ChoiceField`), que haya al menos un detalle (`allow_empty=False`), que cada tela exista (`PrimaryKeyRelatedField`) y que haya al menos 1 rollo (`min_value=1`). Si algo falla, DRF responde **400** solo.
- `Cliente.objects.get_or_create(telefono=…, defaults=…)`: si ya hay un cliente con ese teléfono se usa; si no, se crea.
- **Por cada tela:** si no hay stock → `ReglaDeNegocio` (400 con `{"detail": "Stock insuficiente de …"}`). Si hay, se descuenta de disponible, y en un apartado la mitad no enviada pasa a apartado:

```python
            # Apartado: se envía la mitad (// redondea hacia abajo) y el resto queda apartado
            enviados = rollos // 2 if es_apartado else rollos
            tela.stock_disponible -= rollos
            tela.stock_apartado += rollos - enviados
```

- **Totales:** `total = subtotal con descuento`; el primer pago es la mitad en un apartado o todo en contado; `saldo = total - primer_pago`. Se usa `Decimal` (no `float`) porque el dinero debe ser exacto.
- **Folio:** `f"TT-{año}-{pedido.id:04d}"` → `TT-2026-0007` (`:04d` = 4 dígitos con ceros a la izquierda).
- **Estatus inicial:** apartado → `APARTADO`; contado → `EN_TRANSITO`.
- Al final se crea el `Pago` (`ANTICIPO` o `CONTADO`).

**Ojo:** en un apartado de **1 rollo** se envían 0 (`1 // 2 = 0`) y el rollo queda apartado.

### `pages/recibos/` (UNDERTAKER775)

```ts
    // Si venimos del Punto de Venta, la URL trae ?folio=TT-...
    const folio = this.route.snapshot.queryParamMap.get('folio');
```

- `ActivatedRoute` da acceso a la URL actual: `snapshot.queryParamMap.get('folio')` lee el `?folio=`.
- Pide los pedidos, se queda con los 10 más recientes (`slice(0, 10)`) y elige el del folio con `find`. Si no hay folio, muestra el más reciente.
- `config = this.stor.leerConfig()`: el nombre de la terminal y el mensaje del pie salen de **LocalStorage** (Configuración).
- El ticket muestra folio, fecha (pipe `date`), cliente, la tabla de telas con **rollos enviados**, total, pagos y saldo.
- «Imprimir recibo» → `window.print()`. En `recibos.css`, `@media print` esconde el menú y la lista para que solo salga el ticket.

---

## 6. Después de vender: Pedidos, Recuperar Ticket, Finanzas y Clientes

### `pages/pedidos/` (ElZapata12)

- **4 indicadores con `computed`:** liquidados, apartados vigentes, expirados y saldo por liquidar (se recalculan solos al recargar `pedidos`).
- **Búsqueda:** `#caja` + `(keyup.enter)` o el botón → `buscar(texto)` → `listar(busqueda)` → `?search=`.
- **Estatus con `@switch`:** Apartado (ámbar), En tránsito (azul), Entregado (verde), Expirado (gris).
- **Semáforo de vigencia:** `colorSemaforo(dias)` regresa `bg-green-500` si quedan más de 15 días, `bg-yellow-400` de 6 a 15 y `bg-red-500` con 5 o menos. `dias_restantes` y `vencido` los calcula el backend.
- **Acciones según el estado:** apartado vigente → «Liquidar saldo» (con método de pago) · apartado vencido → «Liberar» · en tránsito → «Marcar entregado». Cada una pide `confirm()`, llama al servicio y vuelve a cargar. `procesandoId` desactiva el botón de esa fila mientras tanto.

### ⭐ Las acciones en `backend/tienda/views.py` (ElZapata12)

```python
    # Liquidar un apartado: se paga el saldo y se envía la otra mitad de los rollos
    @action(detail=True, methods=["post"])
    def liquidar(self, request, pk=None):
```

| Acción | Regla (si no se cumple → 400) | Qué cambia |
|---|---|---|
| `liquidar` | Apartado y no vencido | Los rollos pendientes salen de apartado y se marcan como enviados; se crea el pago `LIQUIDACION`; saldo 0; estatus `EN_TRANSITO` |
| `liberar` | Apartado y vencido (más de 30 días) | Los rollos no enviados regresan de apartado a disponible; estatus `EXPIRADO` |
| `entregar` | En tránsito | Estatus `ENTREGADO` |

- `@action(detail=True, methods=["post"])` crea la URL `/api/pedidos/<id>/liquidar/`; `self.get_object()` busca el pedido de ese id (404 si no existe).
- **`transaction.atomic`**: o se guardan todos los cambios o ninguno.
- `esta_vencido()` y `calcular_dias_restantes()` (en `serializers.py`) usan `DIAS_APARTADO = 30` y la fecha del pedido.
- Después se avisa el stock nuevo por WebSocket y se responde el pedido actualizado (`responder`).

### `pages/recuperar-ticket/` (UNDERTAKER775)
Buscador por folio, teléfono o nombre: el mismo `listar(busqueda)` de Pedidos. `consulta` indica si ya se buscó, para no mostrar «No se encontraron ventas.» antes de buscar. «Ver ticket» es un enlace `routerLink="/recibos"` con `[queryParams]="{ folio: p.folio }"`, que abre Recibos con ese folio.

### `pages/finanzas/` (ElZapata12)

```ts
  totalCobrado = computed(()=>
    this.pagos().reduce((suma, p)=> suma+p.monto, 0)
  );
```

La tabla de pagos (`GET /api/pagos/`) y dos totales con `computed`: total cobrado, y cobrado en anticipos (`filter` por tipo `ANTICIPO` + `reduce`). `textoTipo()` traduce `LIQUIDACION` → «Liquidación». En el backend, `PagoSerializer` agrega el folio y el cliente con `source="pedido.folio"`, para que la tabla no tenga que buscarlos.

### `pages/clientes/` (ElZapata12)
Tabla de clientes + formulario de alta (`POST /api/clientes/`). Después de guardar limpia el formulario y vuelve a cargar la lista. **El teléfono repetido** lo detecta el backend: `UniqueValidator` en `ClienteSerializer` responde 400 con «Ya existe un cliente con este teléfono.», y `mensajeDeError` lo muestra tal cual. El nombre vacío también es 400 («Datos inválidos…»).

---

## 7. Inventario, Configuración y gráficas

### ⭐ `pages/inventario/` (ElZapata12 la tabla y el ajuste · Garcia6od lo en vivo)

```ts
    effect(() => {
      const mensaje = this.ws.ultimoMensaje();
      if (mensaje && mensaje.tipo === 'stock_actualizado') {
        this.cargar();
      }
    });
```

- **En vivo (C6):** cuando llega `stock_actualizado` por el WebSocket, se vuelve a pedir la lista. Así, si alguien vende en otro navegador, la tabla cambia sola.
- **Stock bajo:** `umbral = this.storage.leerConfig().umbralStockBajo` (de LocalStorage). La fila se pinta con `[class.bg-red-50]="tela.stock_disponible <= umbral"` y aparece «Stock bajo».
- **Ajuste ±1:** `ajustar(tela, cambio)` → `PATCH /api/telas/<id>/` → el backend guarda y avisa por WebSocket (`perform_update` → `notificar_stock`).
- `cargar()` no vuelve a poner `cargando` en true: al recargar por un aviso, la tabla no desaparece ni parpadea.
- 4 indicadores con `computed` + `reduce`: referencias, rollos disponibles, apartados y valor estimado.

### `pages/configuracion/` (UNDERTAKER775)
Tres signals que empiezan con lo guardado (`leerConfig()`), enlazadas a los inputs con `[(ngModel)]`. «Guardar» → `guardarConfig({...})` en **LocalStorage**. «Restablecer» → `borrarConfig()` y vuelve a leer (salen los valores por defecto). Lo usan Recibos (nombre y mensaje) e Inventario (umbral).

### ⭐ `pages/resumen/` · las 3 gráficas (Garcia6od, C3)

```ts
  // Se usa ngAfterViewInit porque aquí los <canvas> del HTML ya existen
  async ngAfterViewInit() {
```

- `Chart.register(...registerables)` registra todos los tipos de gráfica de Chart.js (se hace una vez, arriba del archivo).
- Pide telas y pedidos con `await` y **calcula todo en el front**: 3 indicadores (pedidos, total vendido, saldo por cobrar) y 3 gráficas con `new Chart('idDelCanvas', { type, data: { labels, datasets } })`.

| Gráfica | Tipo | Datos |
|---|---|---|
| Rollos por tela | `bar` | `labels` = nombres · 2 datasets: disponibles y apartados (`map`) |
| Pedidos por estatus | `doughnut` | Cuántos hay de cada estatus (`filter(...).length`) |
| Ventas por estado | `bar` | Un objeto `{ 'Yucatán': 5300, ... }` armado con un `for`; `Object.keys` = etiquetas y `Object.values` = datos |

- Los `<canvas>` van **fuera** de cualquier `@if`: Chart.js los necesita existentes al dibujar.

---

## 8. Mapa y geolocalización

### ⭐ `pages/rastreo/` · vista del repartidor (Garcia6od el mapa y la geolocalización, C4)

```ts
  // getCurrentPosition trabaja con callbacks; aquí se convierte en una Promise
  private obtenerPosicion(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
    });
  }
```

- **Mapa (Leaflet):** en `ngAfterViewInit` (el `<div id="mapa">` ya existe) se crea con `L.map('mapa').setView([23.6, -102.5], 5)` (México). Las imágenes las da OpenStreetMap (`L.tileLayer`). El almacén de Mérida es un `circleMarker` rojo.
- **«Actualizar mi ubicación»:** `await obtenerPosicion()`. La **primera vez el navegador pide el permiso**. Si se concede, se muestran latitud y longitud (`toFixed(5)`), se pone el marcador azul «Estás aquí» y se centra el mapa.
- **⭐ Errores:** en el `catch`, un `switch (error.code)`: **1** permiso denegado (y `permiso` = «Denegado») · **2** posición no disponible (sin GPS o sin red) · **3** tiempo agotado (los 10 segundos del `timeout`).
- **Refactor del 1 dic (ElZapata12):** después del marcador, `await this.rastreoService.enviarUbicacion(lat, lng)` guarda la ubicación en la API para que la vea el cliente. Si falla el envío, `error.code` no es 1, 2 ni 3, así que cae en el `default` y muestra `mensajeDeError`.
- La geolocalización **solo funciona en HTTPS o en localhost**. Vercel ya es HTTPS.

### `pages/consultar-pedido/` · la página pública del cliente (ElZapata12)

- Ruta **sin guard**: el cliente no tiene cuenta. Escribe su folio (`trim().toUpperCase()`) → `GET /api/rastreo/<folio>/`.
- Un `@if` encadenado elige el mensaje: paquetería o estándar → «Consulta la ubicación… por medio de la paquetería» · entregado · expirado · si viene `ubicacion`: «Tu pedido va en camino» + marcador azul (y en un apartado, «Va la primera mitad de tus rollos»).
- `this.marcador?.remove()` quita el punto de la consulta anterior (`?.` = solo si existe).

### ⭐ Las dos vistas del backend (`views.py`)

```python
    # Solo se comparte la ubicación si es entrega directa y el pedido va en camino:
    # en tránsito, o apartado (en un apartado ya se envió la primera mitad de los rollos)
    ubicacion = None
    if pedido.metodo_envio == "ENTREGA_DIRECTA" and pedido.estatus in ["APARTADO", "EN_TRANSITO"]:
```

- `guardar_ubicacion` (`POST /api/ubicacion/`) usa el permiso global, así que **pide token**. Valida con `UbicacionSerializer` y crea un registro en la tabla `Ubicacion`.
- `rastreo_publico` (`GET /api/rastreo/<folio>/`) lleva `@permission_classes([AllowAny])`: es **la única vista pública** además del login. Responde **solo** folio, estatus, método de envío y la última ubicación: **ningún dato personal**.
- La regla de cuándo se comparte la ubicación vive en el **backend**, para que nunca salga cuando no toca.

---

## 9. Backend base y despliegue

### ⭐ `tienda/models.py` · las 6 tablas (C5, 20 pts)

| Tabla | Campos importantes | Relación |
|---|---|---|
| `Tela` | nombre, precio_rollo, `stock_disponible`, `stock_apartado`, color | — |
| `Cliente` | nombre, `telefono` (`unique=True`), estado | — |
| `Pedido` | folio, tipo, estatus, metodo_envio, descuento_pct, total, `saldo`, fecha | `cliente` → Cliente (`PROTECT`) |
| `DetallePedido` | rollos, `rollos_enviados`, `precio_unitario` | `pedido` → Pedido (`CASCADE`) · `tela` → Tela |
| `Pago` | monto, tipo (contado, anticipo o liquidación), método, fecha | `pedido` → Pedido |
| `Ubicacion` | latitud, longitud, fecha | — (la del repartidor) |

- `choices`: el primer valor se guarda (`EN_TRANSITO`) y el segundo es el texto («En tránsito»).
- `related_name="detalles"` permite escribir `pedido.detalles.all()`.
- `precio_unitario` guarda el precio **del día de la venta**, aunque después cambie el de la tela.
- Cada cambio de modelos → `makemigrations` crea un archivo en `migrations/` y `migrate` lo aplica a la base.

### `tienda/admin.py` y `fixtures/demo.json`
El admin (`/admin/`) muestra las 6 tablas con `list_display`. `demo.json` trae datos de ejemplo (6 telas, 4 clientes, 6 pedidos, 9 detalles y 7 pagos) y se carga con `python manage.py loaddata demo`.

### `config/settings.py`
- **Variables de entorno** (`os.environ.get`): `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`… Los valores reales están en Render, **nunca en el repositorio**.
- **`DATABASES` con `dj_database_url`:** si existe `DATABASE_URL` (Neon) usa PostgreSQL; si no, SQLite.
- **`REST_FRAMEWORK`:** `TokenAuthentication` + `IsAuthenticated`. **Toda** la API pide token, salvo lo marcado con `AllowAny`. `COERCE_DECIMAL_TO_STRING: False` manda el dinero como número y no como texto.
- **CORS (`corsheaders`):** el navegador bloquea peticiones a otro dominio, salvo que el servidor lo permita. `CORS_ALLOWED_ORIGINS` permite el dominio de Vercel.
- **Channels:** `daphne` y `channels` en `INSTALLED_APPS`, `ASGI_APPLICATION` y `CHANNEL_LAYERS`.

### `config/urls.py`
`admin/` · `api/login/` (`obtain_auth_token`) · `api/` → `tienda.urls` (router + `ubicacion/` + `rastreo/<folio>/`).

### Archivos de apoyo (para que no te tomen por sorpresa)

| Archivo | Qué es |
|---|---|
| `frontend/package.json` | Las librerías del front: Angular, `chart.js` (gráficas), `leaflet` (mapa), `ngx-cookie-service` (cookie) y Tailwind. `npm install` las baja a `node_modules/` |
| `frontend/angular.json` | Configuración del CLI: los estilos globales (`leaflet.css` y `styles.css`) y el cambio de `environment` entre desarrollo y producción |
| `frontend/src/styles.css` | `@import 'tailwindcss'`: activa las clases de Tailwind en toda la app |
| `shared/estados.ts` | La lista de los 32 estados para los `<select>` de Clientes y Punto de Venta |
| Los `.css` de cada vista | Casi todos vacíos: los estilos van con clases de Tailwind en el HTML. El único con reglas es `recibos.css` (impresión) |
| `backend/requirements.txt` | Las librerías de Python: Django, DRF, Channels, Daphne, `dj-database-url`, `psycopg` (PostgreSQL), `whitenoise` (archivos estáticos) y `django-cors-headers` |
| `backend/manage.py` | La herramienta de Django: `runserver`, `migrate`, `makemigrations`, `loaddata`, `createsuperuser` |
| `config/wsgi.py`, `tienda/apps.py`, `tienda/tests.py` | Los crea Django al iniciar el proyecto. Usamos ASGI (Daphne) en lugar de WSGI, y no escribimos pruebas automáticas |
| `backend/.env.example` | Los **nombres** de las variables de entorno, sin valores; los valores reales viven en Render |
| `.gitignore` | Lo que nunca se sube: `node_modules/`, `.venv/`, `db.sqlite3`, `.env` |

### Despliegue (R1)

| Pieza | Dónde | Qué hace |
|---|---|---|
| Frontend | **Vercel** | Compila con `ng build` (usa `environment.ts`: API y `wss://` de Render). `vercel.json` manda todas las rutas a `index.html` para que `/pedidos` funcione al recargar |
| Backend | **Render** | Build: `pip install` + `collectstatic` + `migrate`. Arranque: `daphne ... config.asgi:application` (ASGI, para HTTP **y** WebSocket) |
| Base de datos | **Neon** | PostgreSQL. Render se conecta con `DATABASE_URL` |

- `ng serve` usa `environment.development.ts` (localhost) y `ng build` usa `environment.ts` (producción). El cambio lo hace `fileReplacements` en `angular.json`.
- Cada PR de `develop` a `main` vuelve a publicar en Vercel y Render solos.

---

## 10. Repaso: criterios y autoexamen

### Criterios → dónde está → cómo se muestra

| Criterio | Dónde está en el código | Cómo se demuestra |
|---|---|---|
| **R1** Producción | Vercel + Render + Neon | Abrir la URL de Vercel y el admin de Render |
| **R2** No hecho con IA | Todo el código | Explicar cualquier archivo con esta guía |
| **R3** Commits propios | GitHub → Insights → Contributors | Solo aparecen los 3 integrantes |
| **C1** Angular (10) | `app.routes.ts` (12 vistas), `core/` (servicios), `auth.guard.ts` | Entrar sin sesión a `/pedidos` → manda al login |
| **C2** Promesas (12) | `api.service.ts` (`firstValueFrom`), `try/catch/finally` en cada vista | DevTools → Offline → «No hay conexión con el servidor.» |
| **C3** Visualización (8) | `@for` + `@empty` + pipes en las tablas · `resumen.ts` (3 gráficas) | Resumen y la tabla de Pedidos |
| **C4** Geolocalización (10) | `rastreo.ts` (`obtenerPosicion`, `switch` 1/2/3, Leaflet) | Permitir y negar el permiso |
| **C5** Backend 6 tablas (20) | `models.py`, `serializers.py`, `views.py` | Admin de producción con una venta nueva |
| **C6** WebSockets (10) | `websocket.service.ts`, `consumers.py`, `notificaciones.py` | Dos navegadores: vender en uno y ver el aviso e Inventario en el otro · Network → WS con `wss://` |
| **C7** Almacenamiento (15) | `storage.service.ts` | DevTools → Application: cookie `tt_token`, `tt_config`, `tt_carrito` y `tt_cliente` |
| **C8** Git (8) | `main`, `develop`, `feature/*`, `fix/*`, `refactor/*` y PRs | GitHub → Insights → Network |
| **C9** Interfaz (7) | Tailwind: `md:flex`, `md:hidden`, `grid-cols-1 md:grid-cols-3`, `overflow-x-auto` | La app en el celular: menú ☰ y tablas con scroll |

### Preguntas trampa

| Pregunta | Respuesta |
|---|---|
| ¿Por qué el token en cookie y no en LocalStorage? | Porque la cookie caduca sola en 1 día y la configuramos `secure` y `sameSite: 'Strict'`. No es `HttpOnly` porque la crea Angular; por eso la leemos y la mandamos nosotros en `Authorization`. |
| ¿Qué pasa si recargo `/pedidos` sin sesión? | El guard no encuentra la cookie y redirige a `/login`. |
| ¿Por qué `firstValueFrom`? | `HttpClient` regresa un Observable; `firstValueFrom` toma su primer valor como Promise y así podemos usar `await` y `try/catch`. |
| ¿Diferencia entre `computed` y `effect`? | `computed` **calcula un valor** (solo lectura); `effect` **ejecuta una acción** (guardar en SessionStorage, recargar Inventario). |
| ¿Por qué Avisos e Inventario ven el mismo mensaje? | `WebSocketService` es `providedIn: 'root'`: hay una sola instancia y sus signals son compartidas. |
| ¿El WebSocket pide login? | No. Solo reparte avisos; los datos de verdad se piden a la API, que sí pide token. Se abre en el Layout, que solo existe con sesión. |
| ¿Por qué `InMemoryChannelLayer` y no Redis? | En Render corre un solo proceso de Daphne y el grupo vive en su memoria. Con varios servidores haría falta Redis. |
| ¿Qué es ASGI y por qué Daphne? | ASGI es la forma de correr Django con conexiones largas como los WebSockets (WSGI solo sirve para HTTP). Daphne es el servidor ASGI. |
| ¿Qué es CORS? | Una regla del navegador: solo deja llamar a otro dominio si ese servidor lo permite. Django permite el dominio de Vercel. |
| ¿Por qué `Decimal` en el backend? | El dinero debe ser exacto; `float` tiene errores de redondeo. |
| ¿Por qué `transaction.atomic`? | Si una tela no tiene stock a media venta, se deshace todo y no queda una venta a medias. |
| ¿Qué pasa en un apartado de 1 rollo? | Se envían 0 (`1 // 2`) y el rollo queda apartado hasta liquidar. |
| ¿Por qué la geolocalización no funciona en `http://`? | Los navegadores solo la dan en sitios seguros (HTTPS) o en localhost. |
| ¿Qué son los archivos `.spec.ts`? | Las pruebas que genera el CLI de Angular al crear cada componente; no las usamos. |
| ¿Qué pasa si se cae Render? | Las peticiones dan status 0 → «No hay conexión con el servidor.», y el indicador pasa a «Reconectando…» hasta que vuelve. |
| ¿Cómo se protege la consulta pública? | Solo regresa folio, estatus, método de envío y ubicación; sin nombre, teléfono ni montos. |

### Cambios en vivo que pueden pedir

| Si piden… | Dónde se cambia |
|---|---|
| Reconectar cada 5 segundos | `websocket.service.ts`: `3000` → `5000` |
| Otro umbral de stock bajo por defecto | `storage.service.ts`: `umbralStockBajo: 5` en `CONFIG_DEFECTO` |
| Que el aviso dure más | `avisos.ts`: el `4000` del `setTimeout` |
| Agregar un descuento de 20 % | `punto-venta.ts`: `descuentos = [0, 10, 15]` |
| Apartados de 45 días | `serializers.py`: `DIAS_APARTADO = 30` |
| Una columna más en una tabla | Un `<th>` en el `thead` y un `<td>` dentro del `@for` |
| Otro color del semáforo | `pedidos.ts`: `colorSemaforo()` |

### Autoexamen relámpago (contesta en voz alta y luego revisa)

| # | Pregunta | Respuesta corta |
|---|---|---|
| 1 | ¿Cuántas vistas tiene la app y cuáles son públicas? | 12; públicas `/login` y `/consultar-pedido` |
| 2 | ¿Qué archivo decide qué componente se ve en cada URL? | `app.routes.ts` |
| 3 | ¿Dónde se agrega el token a cada petición? | `ApiService.encabezados()` |
| 4 | ¿Qué responde Django si el login es incorrecto? | 400 |
| 5 | ¿Qué hace `finally`? | Se ejecuta siempre; apaga «Cargando…» |
| 6 | ¿Con qué se lee y se cambia una signal? | `nombre()` y `.set()` / `.update()` |
| 7 | ¿Qué llaves hay en SessionStorage? | `tt_carrito` y `tt_cliente` |
| 8 | ¿Y en LocalStorage? | `tt_config` |
| 9 | ¿Cuánto dura la cookie? | 1 día |
| 10 | ¿Los 4 eventos del WebSocket? | open, message, error y close |
| 11 | ¿Cuándo NO se reconecta? | Cuando cerramos nosotros (`cerradoPorUsuario`) |
| 12 | ¿Qué avisos manda el backend? | `pedido_creado` y `stock_actualizado` |
| 13 | ¿Qué método del consumer manda el aviso al navegador? | `notificacion()` |
| 14 | ¿Cómo llega el folio a Recibos? | En la URL: `?folio=…`, leído con `ActivatedRoute` |
| 15 | ¿Qué se envía en un apartado de 4 rollos? | 2 (la mitad, hacia abajo) |
| 16 | ¿Qué hace `liquidar`? | Paga el saldo, envía lo pendiente, saldo 0 y estatus «En tránsito» |
| 17 | ¿Cuándo se puede liberar? | Apartado con más de 30 días |
| 18 | ¿Quién detecta el teléfono repetido? | El backend (`UniqueValidator`) |
| 19 | ¿Por qué las gráficas se crean en `ngAfterViewInit`? | Porque ahí ya existen los `<canvas>` |
| 20 | ¿Qué gráficas hay? | Barras de rollos por tela, dona de estatus y barras de ventas por estado |
| 21 | ¿Qué significa el error 1 de geolocalización? | Permiso denegado |
| 22 | ¿Por qué `obtenerPosicion` regresa una Promise? | Para usar `await` y `try/catch` en vez de callbacks |
| 23 | ¿Qué librería dibuja el mapa? | Leaflet, con imágenes de OpenStreetMap |
| 24 | ¿Cuándo ve el cliente la ubicación? | Entrega directa y estatus apartado o en tránsito |
| 25 | ¿Cuántas tablas hay y cuáles? | 6: Tela, Cliente, Pedido, DetallePedido, Pago y Ubicacion |
| 26 | ¿Qué hace `get_or_create`? | Usa el cliente con ese teléfono o lo crea |
| 27 | ¿Qué genera las URL de la API? | El `DefaultRouter` de `tienda/urls.py` |
| 28 | ¿Dónde se publican front, back y base de datos? | Vercel, Render y Neon |
| 29 | ¿Qué archivo usa `ng serve` para la URL de la API? | `environment.development.ts` |
| 30 | ¿Qué clase de Tailwind cambia el layout desde tablet? | `md:flex` (y `md:hidden` en el botón ☰) |
