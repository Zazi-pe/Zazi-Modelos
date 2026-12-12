# ZAZI — estructura de los catálogos

Los dos repositorios (`Zazi-pe/Zazi` y `Zazi-pe/Zazi-Modelos`) usan **los mismos archivos de código**.
Solo cambian sus datos (`productos.json`, `pendientes.json`). Las fotos de los productos viven en Shopify (desde el
8 de diciembre de 2026): se ponen o se cambian en ZAZI POS → Productos → el modelo → Fotos.

| Archivo | Qué es | ¿Igual en los dos? |
|---|---|---|
| `index.html` | La tienda. Reconoce el catálogo por su dirección (`/Zazi/` o `/Zazi-Modelos/`). Datos de la tienda, `SITIOS` y `DIAS_NUEVO` arriba. | Sí |
| `admin.html` | El panel para editar el catálogo. Reconoce el catálogo por su dirección. | Sí |
| `validar.js` | Las reglas de revisión. Las usan el admin (antes de publicar) y GitHub Actions (antes de publicar la tienda). | Sí |
| `shopify.js` | Lee de Shopify el precio, las tallas, las agotadas y la foto de los productos conectados. Lo usan la tienda y el admin. | Sí |
| `.github/workflows/publicar.yml` | Revisa `productos.json` y publica en GitHub Pages. Si hay errores, no publica. | Sí |
| `productos.json` | Filtros y productos del catálogo. Lo escribe el admin. | No |
| `pendientes.json` | Productos que llegaron desde "Nuevos modelos" (ZAZI POS), aún sin cuadrito. No salen en la tienda; se publican desde el admin. Puede no existir. | No |
| `img/` | Logos, favicon y QR de Yape. | Sí |

Ya no hay `fotos/` ni `fotos-web/`: la tienda pide cada foto a Shopify al ancho que necesita (400, 800, 1200 o 1600 px,
con `&width=`), y Shopify la entrega en WebP o AVIF según el navegador.

Para probar en la computadora: `python3 -m http.server` en la carpeta que contiene la del repo y abrir
`http://localhost:8000/Zazi/` (o agregar `?sitio=zazi-modelos` a la dirección).

## productos.json

```json
{
  "filtros": [["anda","Anda"], ["you","You"]],
  "productos": [
    {"id":4001, "shopify":{"id":"15503136456925","color":"Gris Lila"}, "filtro":"you", "linea":"You",
     "nombre":"You Urbano Onda Gris Lila", "modelo":"You Urbano Onda",
     "estilo":"Urbana", "genero":"mujer", "color":"Gris Lila", "colores":["#B0A6BE"],
     "precio":59.9, "tallas":[35,40], "agotadas":["35","36"], "estado":"disponible", "creado":"2026-09-24",
     "foto":"https://cdn.shopify.com/s/files/1/…/files/you-urbano-onda-gris-lila.jpg?v=…", "descripcion":"…"}
  ]
}
```

| Campo | Significado |
|---|---|
| `id` | Número único. Cada línea usa un bloque de 1000 (Anda 3000, You 4000…). Sirve para los enlaces `#p3001`. |
| `shopify` | Opcional. Conexión con Shopify: `id` del producto en Shopify, su `color` (como está en Shopify) y el `sku` con el que se conectó. Se hace una vez desde el admin, escribiendo o escaneando el SKU de cualquier talla. Si está, el precio, las tallas y las agotadas salen de Shopify; lo guardado aquí queda de respaldo por si Shopify no responde. |
| `filtro` / `linea` | Clave y nombre de la línea o categoría (debe existir en `filtros`). |
| `nombre` / `modelo` / `color` | Nombre completo (es el que se ve en la tienda y en el pedido de WhatsApp; el admin lo arma una vez con Línea + Modelo + Color y luego no cambia solo), modelo sin color y color. Mismo `filtro` + `modelo` = colores del mismo modelo: la tienda muestra **una tarjeta por modelo** con sus cuadritos de color. |
| `estilo` | Opcional. "Running", "Urbana"… Sale en la tarjeta (estilo · color) y en "Filtros". Igual en todos los colores. |
| `pequeno` | Opcional: `true` si el modelo es pequeño (horma pequeña). La guía de tallas baja 1 cm cada talla (40 = 25.5 cm). Se marca en el admin; igual en todos los colores. |
| `genero` | `mujer`, `hombre` o `unisex` (sale en Mujer y en Hombre). "Para" dentro de "Filtros". Igual en todos los colores. |
| `colores` | Tono del cuadrito: 1 o 2 hex. Sin tono, se muestra el nombre del color. |
| `precio` | Número, o `null` = "Consultar precio". |
| `oferta` | Opcional. Precio con descuento (S/), puesto en el admin ("Descuento": el % o el precio nuevo; con % se redondea hacia arriba al sol entero). Solo vale en el catálogo: la tienda muestra el precio rebajado en rojo, el de antes tachado y "-N%" en la foto, y cobra ese precio en el carrito y el pedido de WhatsApp. Shopify y ZAZI POS no lo ven. Si no es menor que el precio, no se muestra. |
| `tallas` | `[a, b]` = de a hasta b; `["36","38"]` = esas tallas; `["Único"]` = talla única. |
| `agotadas` | Tallas agotadas (texto). Si están todas, el producto se muestra agotado. |
| `estado` | `disponible`, `agotado` o `proximamente`. |
| `nuevo` | Sin el campo = automático (los primeros `DIAS_NUEVO` días desde `creado`); `"si"` o `"no"` lo fuerzan. |
| `creado` | Fecha de alta (AAAA-MM-DD). Ordena "Nuevos", decide "Nuevo" y la vitrina (el más nuevo). "Recomendados" pone primero los modelos con más tallas disponibles. |
| `foto` | Dirección de la foto del color en Shopify (`cdn.shopify.com`). La pone el admin al publicar y la deja al día con Shopify en cada publicación; la tienda la usa para dibujar enseguida y, cuando Shopify responde, muestra la foto actual de ese color. |
| `descripcion` | Se muestra solo en el catálogo que tiene descripciones (`SITIOS` en `index.html`). |

## pendientes.json

```json
{
  "pendientes": [
    {"shopify":{"id":"15520067780829","color":"Negro","sku":"2053758919498"}, "filtro":"you", "linea":"You",
     "nombre":"Modelo Nuevo Negro", "modelo":"Modelo Nuevo", "color":"Negro", "precio":69.9, "tallas":[35,39],
     "agotadas":["37"], "agregado":"2026-11-19"}
  ]
}
```

Uno por modelo + color, ya conectados a Shopify. En el admin salen arriba, en "Pendientes de publicar": se les pone el
cuadrito de color (obligatorio) y **Publicar** los pasa a `productos.json` en un solo commit, con la foto de Shopify de
ese color (obligatoria: si el color aún no tiene foto, se pone en ZAZI POS y luego se publica). Precio, tallas y
agotadas son solo de respaldo (los de verdad salen de Shopify).

## Diferencias entre los dos catálogos (`SITIOS` en index.html)

| | Zazi | Zazi-Modelos |
|---|---|---|
| Título de la página (`titulo`; publicar.yml lo escribe en el HTML) | ZAZI — Zapatillas Catálogo Oficial | (sin titulo: ZAZI — Catálogo Oficial) |
| Carrito guardado en | `zazi-carrito-v1` | `zazi-propios-carrito-v1` |
| Nombre de los chips de línea (`grupo`, "Filtrar por …") | Marca | Categoría |
| Palabras que la búsqueda acepta para todo (`tipo`) | zapatilla, zapatillas | — |
| Descripciones | Sí | No |

## Revisión (validar.js)

**Errores (no se publica):** sin foto, foto de otra dirección que no es Shopify, precio no válido, sin tallas o tallas al
revés, nombre repetido, id repetido o no válido, línea que no existe, estado o "nuevo" no válidos, `genero` no
válido, o sin `genero` cuando algún producto del catálogo ya lo tiene.

**Avisos (se puede publicar):** sin tono de color, disponible con todas las tallas agotadas, agotadas que no
están en sus tallas, sin fecha de alta, foto que aún está en el repositorio (`fotos/…`, de antes), sin estilo (cuando el catálogo ya usa ese
campo), colores de un mismo modelo con distinto estilo o género.
