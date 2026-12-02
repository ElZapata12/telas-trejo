import json
from channels.generic.websocket import AsyncWebsocketConsumer


# Atiende cada conexión a ws(s)://.../ws/notificaciones/ (ver routing.py)
class NotificacionesConsumer(AsyncWebsocketConsumer):
    # Al conectarse, el navegador entra al grupo "tienda" para recibir los avisos
    async def connect(self):
        self.grupo = "tienda"
        await self.channel_layer.group_add(self.grupo, self.channel_name)
        await self.accept()

    # Al cerrarse la conexión se saca del grupo
    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.grupo, self.channel_name)

    # Lo llama notificar() (notificaciones.py) y manda el aviso al navegador como texto JSON
    async def notificacion(self, event):
        await self.send(text_data=json.dumps({
            "tipo": event["tipo"],
            "datos": event["datos"],
        }))
