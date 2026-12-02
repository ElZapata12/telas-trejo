# Telas Trejo

Punto de venta y logística para un mayorista de telas por rollo, con almacén en Mérida, Yucatán. Proyecto final de Diseño y Desarrollo Front-End (2026).

**En producción:** app en <https://telas-trejo-app.vercel.app> · API en <https://telas-trejo-api.onrender.com/api/> · admin en <https://telas-trejo-api.onrender.com/admin/>

## Qué hace la app

Los vendedores levantan pedidos de contado o de apartado (se paga el 50 % y se envía la mitad de los rollos), dan seguimiento a los pagos y al inventario en tiempo real, y el cliente puede consultar dónde va su pedido con el folio de su ticket.

| Vista | Ruta | Para qué |
|---|---|---|
| Login | `/login` | Inicia sesión; el token se guarda en una cookie |
| Consultar pedido (pública) | `/consultar-pedido` | El cliente escribe su folio y ve si su pedido va en camino |
| Resumen Operativo | `/resumen` | 3 indicadores y 3 gráficas de Chart.js |
| Punto de Venta | `/punto-venta` | Catálogo, carrito en SessionStorage y venta de contado o apartado |
| Pedidos | `/pedidos` | Tabla con búsqueda; liquidar, liberar y marcar entregado |
| Clientes | `/clientes` | Tabla y alta de clientes |
| Rastreo | `/rastreo` | Mapa de Leaflet; el repartidor comparte su ubicación |
| Finanzas | `/finanzas` | Pagos y totales cobrados |
| Recibos | `/recibos` | Ticket de la venta e impresión |
| Inventario | `/inventario` | Stock en vivo por WebSocket y aviso de stock bajo |
| Recuperar Ticket | `/recuperar-ticket` | Buscar una venta por folio, teléfono o nombre |
| Configuración | `/configuracion` | Nombre de la terminal, mensaje del ticket y umbral (LocalStorage) |

## Tecnologías

| Parte | Tecnología | Publicado en |
|---|---|---|
| Frontend | Angular, Tailwind CSS, Chart.js, Leaflet y ngx-cookie-service | Vercel |
| Backend | Django, Django REST Framework, Django Channels (WebSockets) y Daphne | Render |
| Base de datos | PostgreSQL (6 tablas: Tela, Cliente, Pedido, DetallePedido, Pago y Ubicacion) | Neon |

## Equipo

| GitHub | Rol |
|---|---|
| [ElZapata12](https://github.com/ElZapata12) | Backend Django, ApiService y coordinación |
| [UNDERTAKER775](https://github.com/UNDERTAKER775) | Estructura Angular, almacenamiento e interfaz |
| [Garcia6od](https://github.com/Garcia6od) | WebSockets, geolocalización y gráficas |

## Estructura del repositorio

```
telas-trejo/
├── frontend/   Angular (vistas en src/app/pages, servicios en src/app/core)
└── backend/    Django (configuración en config/, la API y los WebSockets en tienda/)
```

Ramas: `main` (producción), `develop` (integración) y una rama por funcionalidad (`feature/*`, `fix/*`, `refactor/*`) unida con Pull Requests.

## Correr el proyecto en tu computadora

**Backend**, desde `backend/`:

```bash
python -m venv .venv
source .venv/bin/activate          # Windows (Git Bash): source .venv/Scripts/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py loaddata demo     # telas, clientes y pedidos de ejemplo
python manage.py createsuperuser   # usuario para entrar a la app
python manage.py runserver
```

En tu computadora se usa SQLite. Las variables de entorno de producción (`SECRET_KEY`, `DATABASE_URL`, `CORS_ALLOWED_ORIGINS`…) están listadas en `backend/.env.example`.

**Frontend**, desde `frontend/`:

```bash
npm install
ng serve
```

Abre <http://localhost:4200> con el backend corriendo.
