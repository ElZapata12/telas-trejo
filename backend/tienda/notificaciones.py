from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


# Manda un mensaje a todos los navegadores conectados al grupo "tienda".
# "type": "notificacion" hace que Channels llame al método notificacion() del consumer.
# async_to_sync: las vistas de DRF son normales (no async) y group_send es async.
def notificar(tipo, datos):
    layer = get_channel_layer()
    if layer is not None:
        async_to_sync(layer.group_send)(
            "tienda",
            {
                "type": "notificacion",
                "tipo": tipo,
                "datos": datos,
            },
        )


# Aviso de que cambió el stock de una tela (Inventario lo escucha y recarga su tabla)
def notificar_stock(tela):
    notificar("stock_actualizado", {
        "tela": tela.id,
        "disponible": tela.stock_disponible,
        "apartado": tela.stock_apartado,
    })
