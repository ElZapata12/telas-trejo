from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def notificar(tipo, datos):
    layer=get_channel_layer()
    if layer is not None:
        async_to_sync(layer.group_send)(
            "tienda",
            {
                "type": "notificacion",
                "tipo": tipo,
                "datos": datos,
            },
        )
def notificar_stock(tela):
    notificar("stock_actualizado", 
              {
                  "tela": tela.id,
                    "disponible": tela.stock_disponible,
                      "apartado": tela.stock_apartado})