from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ClienteViewSet, PagoViewSet, TelaViewSet, PedidoViewSet, guardar_ubicacion, rastreo_publico

router = DefaultRouter()
router.register("telas", TelaViewSet)
router.register("clientes", ClienteViewSet)
router.register("pedidos", PedidoViewSet)
router.register("pagos", PagoViewSet)

urlpatterns = router.urls + [
    path("ubicacion/", guardar_ubicacion),
    path("rastreo/<str:folio>/", rastreo_publico),
]
