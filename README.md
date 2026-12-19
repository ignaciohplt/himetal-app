# Himetal App PRO

Proyecto React con TailwindCSS y componentes UI.
// trigger Vercel build
// trigger Next.js build

## Crear pedidos en Trello

En Vercel, agregá estas variables de entorno del lado del servidor para la implementación que quieras probar:

| Variable | Valor |
| --- | --- |
| `PEDIDOS_CLAVE_INTERNA` | Clave larga y aleatoria para el personal que carga pedidos. |
| `TRELLO_API_KEY` | Clave de la integración en Trello. |
| `TRELLO_TOKEN` | Token con permiso de escritura para el tablero de producción. |
| `TRELLO_PEDIDOS_LISTA_ID` | ID de la lista **PEDIDOS**. |
| `TRELLO_ETIQUETA_NEGRO_ID` | Opcional. ID de la etiqueta **Negro** de ese tablero. |
| `TRELLO_ETIQUETA_BLANCO_ID` | Opcional. ID de la etiqueta **Blanco** de ese tablero. |

[Autorización de la API de Trello](https://developer.atlassian.com/cloud/trello/guides/rest-api/authorization/)

Guardá los secretos en Vercel y volvé a desplegar. Si está habilitada la regla
que rellena la descripción, comprobá que solo se aplique a tarjetas sin
descripción o desactivala antes de probar la creación automática. Así la
regla respeta los datos enviados por el cotizador.

Abrí el cotizador, tocá **Crear pedido en Trello** y creá un pedido de prueba.
Verificá la tarjeta en **PEDIDOS** con el enlace devuelto por la app. El color
se incluye en la descripción y, si configuraste su etiqueta, también como etiqueta. El plano se adjunta mediante un enlace HTTPS.
