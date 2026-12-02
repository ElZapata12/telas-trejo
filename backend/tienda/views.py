from django.db import transaction
from rest_framework import filters, mixins, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .notificaciones import notificar, notificar_stock

from .models import Cliente, Pago, Pedido, Tela, Ubicacion
from .serializers import (
    ClienteSerializer,
    LiquidarSerializer,
    PagoSerializer,
    PedidoSerializer,
    ReglaDeNegocio,
    TelaSerializer,
    UbicacionSerializer,
    VentaSerializer,
    esta_vencido,
)


# GET /api/telas/ (lista) y PATCH /api/telas/<id>/ (ajustar el stock desde Inventario)
class TelaViewSet(
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Tela.objects.order_by("nombre")
    serializer_class = TelaSerializer
    http_method_names = ["get", "patch", "head", "options"]

    # Después de guardar el ajuste se avisa por WebSocket para que Inventario se actualice en otros navegadores
    def perform_update(self, serializer):
        tela = serializer.save()
        notificar_stock(tela)


# GET /api/clientes/ (tabla) y POST /api/clientes/ (alta)
class ClienteViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Cliente.objects.order_by("nombre")
    serializer_class = ClienteSerializer


# GET /api/pagos/ (Finanzas); select_related trae el pedido y su cliente en la misma consulta
class PagoViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Pago.objects.select_related("pedido__cliente").order_by("-fecha")
    serializer_class = PagoSerializer


# GET /api/pedidos/?search=... (lista y búsqueda), POST /api/pedidos/ (vender)
# y las acciones POST /api/pedidos/<id>/liquidar/, /liberar/ y /entregar/
class PedidoViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = (
        Pedido.objects.select_related("cliente")
        .prefetch_related("detalles__tela", "pagos")
        .order_by("-fecha")
    )
    serializer_class = PedidoSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["folio", "cliente__telefono", "cliente__nombre"]

    # Regresa el pedido completo (cliente, detalles y pagos) para que el front vea cómo quedó
    def responder(self, pedido_id, codigo=status.HTTP_200_OK):
        pedido = self.get_queryset().get(pk=pedido_id)
        return Response(PedidoSerializer(pedido).data, status=codigo)

    # Vender: VentaSerializer valida los datos y su create() guarda todo (ver serializers.py)
    def create(self, request, *args, **kwargs):
        entrada = VentaSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        pedido = entrada.save()

        # Avisos por WebSocket: el aviso de "Nuevo pedido" y el stock nuevo de cada tela
        notificar("pedido_creado", {"folio": pedido.folio, "cliente": pedido.cliente.nombre, "total": float(pedido.total)})
        for detalle in pedido.detalles.all():
            notificar_stock(detalle.tela)

        return self.responder(pedido.id, status.HTTP_201_CREATED)

    # Liquidar un apartado: se paga el saldo y se envía la otra mitad de los rollos
    @action(detail=True, methods=["post"])
    def liquidar(self, request, pk=None):
        entrada = LiquidarSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)

        # transaction.atomic: o se guardan todos los cambios o ninguno
        with transaction.atomic():
            pedido = self.get_object()
            if pedido.estatus != "APARTADO" or esta_vencido(pedido):
                raise ReglaDeNegocio("Solo se pueden liquidar apartados vigentes.")

            for detalle in pedido.detalles.all():
                pendientes = detalle.rollos - detalle.rollos_enviados
                tela = detalle.tela
                tela.stock_apartado -= pendientes
                tela.save()
                detalle.rollos_enviados = detalle.rollos
                detalle.save()

            Pago.objects.create(
                pedido=pedido,
                monto=pedido.saldo,
                tipo="LIQUIDACION",
                metodo=entrada.validated_data["metodo_pago"],
            )
            pedido.saldo = 0
            pedido.estatus = "EN_TRANSITO"
            pedido.save()

        for detalle in pedido.detalles.all():
            notificar_stock(detalle.tela)

        return self.responder(pedido.id)

    # Liberar un apartado vencido (más de 30 días): los rollos que no se enviaron regresan a disponible
    @action(detail=True, methods=["post"])
    def liberar(self, request, pk=None):
        with transaction.atomic():
            pedido = self.get_object()
            if pedido.estatus != "APARTADO" or not esta_vencido(pedido):
                raise ReglaDeNegocio("Solo se pueden liberar apartados vencidos.")

            for detalle in pedido.detalles.all():
                pendientes = detalle.rollos - detalle.rollos_enviados
                tela = detalle.tela
                tela.stock_apartado -= pendientes
                tela.stock_disponible += pendientes
                tela.save()

            pedido.estatus = "EXPIRADO"
            pedido.save()

        for detalle in pedido.detalles.all():
            notificar_stock(detalle.tela)

        return self.responder(pedido.id)

    # Marcar entregado un pedido que va en tránsito
    @action(detail=True, methods=["post"])
    def entregar(self, request, pk=None):
        pedido = self.get_object()
        if pedido.estatus != "EN_TRANSITO":
            raise ReglaDeNegocio("Solo se pueden entregar pedidos en tránsito.")

        pedido.estatus = "ENTREGADO"
        pedido.save()
        return self.responder(pedido.id)


# El repartidor (con login) manda su ubicación actual desde la vista Rastreo
@api_view(["POST"])
def guardar_ubicacion(request):
    entrada = UbicacionSerializer(data=request.data)
    entrada.is_valid(raise_exception=True)
    entrada.save()
    return Response(entrada.data, status=status.HTTP_201_CREATED)


# Consulta pública del cliente por folio: no pide login y no regresa datos personales
@api_view(["GET"])
@permission_classes([AllowAny])
def rastreo_publico(request, folio):
    pedido = Pedido.objects.filter(folio=folio).first()
    if pedido is None:
        return Response({"detail": "No existe un pedido con ese folio."}, status=status.HTTP_404_NOT_FOUND)

    # Solo se comparte la ubicación si es entrega directa y el pedido va en camino:
    # en tránsito, o apartado (en un apartado ya se envió la primera mitad de los rollos)
    ubicacion = None
    if pedido.metodo_envio == "ENTREGA_DIRECTA" and pedido.estatus in ["APARTADO", "EN_TRANSITO"]:
        ultima = Ubicacion.objects.first()
        if ultima is not None:
            ubicacion = UbicacionSerializer(ultima).data

    return Response({
        "folio": pedido.folio,
        "estatus": pedido.estatus,
        "metodo_envio": pedido.metodo_envio,
        "ubicacion": ubicacion,
    })
