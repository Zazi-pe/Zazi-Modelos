/* ============================================================
   ZAZI — precio y tallas desde Shopify
   Lo usan la tienda (index.html) y el admin (admin.html).
   Lee la API pública de la tienda online de Shopify (Storefront API, sin token):
   solo ve los productos publicados en la Tienda online.

   Un producto del catálogo se conecta con "shopify": {"id": "<id del producto>", "color": "<color en Shopify>"}.
   De Shopify salen el precio, las tallas, las tallas agotadas y la foto de ese color (la foto vive en Shopify desde
   el 8 de diciembre: se pone o se cambia en ZAZI POS → Productos → Fotos); todo lo demás (nombre, descripción,
   "Nuevo"…) sale de productos.json. productos.json guarda la dirección de la foto solo para dibujar enseguida.
   ============================================================ */
(function (raiz) {
  "use strict";

  const TIENDA = "y0mdhy-r0.myshopify.com";          // dirección .myshopify.com de ZAZI
  const VERSION = "2026-10";
  const URL_API = "https://" + TIENDA + "/api/" + VERSION + "/graphql.json";
  const POR_CONSULTA = 3;                            // productos por consulta (límite de complejidad sin token)
  const ESPERA = 6000;                               // si Shopify no responde en 6 s, esa consulta falla
  const REINTENTOS = [1000, 3000];                   // una consulta que falla se repite tras 1 s y tras 3 s

  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const gid = (id) => "gid://shopify/Product/" + id;
  const numero = (g) => String(g || "").split("/").pop();

  async function graphql(consulta, variables) {
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), ESPERA);
    try {
      const r = await fetch(URL_API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query: consulta, variables: variables || {} }),
        signal: control.signal
      });
      if (!r.ok) throw new Error("Shopify respondió " + r.status);
      const d = await r.json();
      if (d.errors && d.errors.length) throw new Error(d.errors.map((e) => e.message).join("; "));
      return d.data;
    } finally {
      clearTimeout(reloj);
    }
  }

  const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function conReintentos(hacer) {
    for (let i = 0; ; i++) {
      try { return await hacer(); } catch (e) { if (i >= REINTENTOS.length) throw e; await pausa(REINTENTOS[i]); }
    }
  }

  // Color y talla de una variante (por el nombre de la opción, nunca por el título)
  function opciones(lista) {
    const r = { color: "", talla: "" };
    (lista || []).forEach((o) => {
      const n = norm(o.name);
      if (n === "color") r.color = String(o.value || "").trim();
      else if (n === "talla") r.talla = String(o.value || "").trim();
    });
    return r;
  }

  const CONSULTA_PRODUCTOS = `query($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product {
        id title
        variants(first: 100) { nodes { availableForSale price { amount } selectedOptions { name value } image { url } } }
      }
    }
  }`;

  /* ids (números como texto) -> Map(id -> { id, titulo, variantes: [{ color, talla, disponible, precio, foto }] })
     Los productos que no están publicados en la Tienda online no aparecen.
     Cada consulta (POR_CONSULTA productos) se reintenta si falla. Sin { parcial: true }, si alguna sigue fallando
     falla todo; con { parcial: true } se devuelve lo que sí llegó y mapa.fallidos (Set de ids de Shopify sin respuesta). */
  async function productos(ids, modo) {
    const unicos = [...new Set((ids || []).map(String).filter((id) => /^\d+$/.test(id)))];
    const grupos = [];
    for (let i = 0; i < unicos.length; i += POR_CONSULTA) grupos.push(unicos.slice(i, i + POR_CONSULTA));
    const resultados = await Promise.allSettled(grupos.map((g) => conReintentos(() => graphql(CONSULTA_PRODUCTOS, { ids: g.map(gid) }))));
    const fallo = resultados.find((r) => r.status === "rejected");
    if (fallo && !(modo && modo.parcial)) throw fallo.reason;
    const mapa = new Map();
    mapa.fallidos = new Set();
    resultados.forEach((r, i) => { if (r.status === "rejected") grupos[i].forEach((id) => mapa.fallidos.add(id)); });
    resultados.forEach((r) => ((r.status === "fulfilled" && r.value && r.value.nodes) || []).forEach((n) => {
      if (!n || !n.id) return;
      mapa.set(numero(n.id), {
        id: numero(n.id),
        titulo: n.title,
        variantes: ((n.variants && n.variants.nodes) || []).map((v) => {
          const o = opciones(v.selectedOptions);
          return { color: o.color, talla: o.talla, disponible: !!v.availableForSale, precio: Number(v.price && v.price.amount) || 0, foto: (v.image && v.image.url) || "" };
        })
      });
    }));
    return mapa;
  }

  // Tallas seguidas (35, 36… 40) se guardan como rango [35, 40], igual que en el admin
  function comoTallas(lista) {
    const nums = lista.map(Number);
    if (lista.length > 1 && nums.every((n, i) => Number.isInteger(n) && (i === 0 || n === nums[i - 1] + 1))) return [nums[0], nums[nums.length - 1]];
    return lista;
  }

  /* Datos de un color de un producto de Shopify: { precio, tallas, agotadas, foto }
     o null si el producto no está o no tiene ese color. foto: "" si ninguna talla del color tiene foto. */
  function datosDe(info, color) {
    if (!info || !color) return null;
    const vs = info.variantes.filter((v) => norm(v.color) === norm(color));
    if (!vs.length) return null;
    let tallas = [];
    const disponibles = new Set();
    vs.forEach((v) => {
      const t = v.talla || "Único";
      if (!tallas.includes(t)) tallas.push(t);
      if (v.disponible) disponibles.add(t);
    });
    if (tallas.every((t) => !isNaN(Number(t)))) tallas.sort((a, b) => Number(a) - Number(b));
    const precios = vs.map((v) => v.precio).filter((n) => n > 0);
    const conFoto = vs.find((v) => v.foto);
    return {
      precio: precios.length ? Math.min(...precios) : null,
      tallas: comoTallas(tallas),
      agotadas: tallas.filter((t) => !disponibles.has(t)),
      foto: conFoto ? conFoto.foto : ""
    };
  }

  /* Pone el precio, las tallas, las agotadas y la foto de Shopify en los productos conectados.
     Los que no se encuentran en Shopify se quedan con los datos de productos.json (un color sin foto en Shopify
     también se queda con la foto guardada).
     Devuelve Map(id del catálogo -> datos aplicados). Con { parcial: true } (la tienda), una consulta que no respondió
     no hace fallar a las demás: sus productos quedan en aplicados.fallidos (Set de ids del catálogo). */
  async function aplicar(lista, modo) {
    const conectados = (lista || []).filter((p) => p && p.shopify && p.shopify.id);
    const aplicados = new Map();
    aplicados.fallidos = new Set();
    if (!conectados.length) return aplicados;
    const mapa = await productos(conectados.map((p) => p.shopify.id), modo);
    conectados.forEach((p) => {
      if (mapa.fallidos.has(String(p.shopify.id))) { aplicados.fallidos.add(p.id); return; }
      const d = datosDe(mapa.get(String(p.shopify.id)), p.shopify.color);
      if (!d) { console.warn("Shopify: no se encontró " + p.nombre + " (" + p.shopify.id + ", " + p.shopify.color + "); se usan los datos guardados."); return; }
      p.precio = d.precio;
      p.tallas = d.tallas;
      if (d.agotadas.length) p.agotadas = d.agotadas; else delete p.agotadas;
      if (d.foto) p.foto = d.foto;
      aplicados.set(p.id, d);
    });
    return aplicados;
  }

  const CONSULTA_SKU = `query($q: String!) {
    search(first: 10, query: $q, types: PRODUCT) {
      nodes { ... on Product { id title variants(first: 100) { nodes { sku selectedOptions { name value } } } } }
    }
  }`;

  /* Para el admin: busca un SKU (de cualquier talla) y devuelve el producto y el color al que pertenece:
     { id, titulo, color, talla, sku } o null si ningún producto publicado tiene ese SKU exacto. */
  async function buscarSku(sku) {
    const buscado = String(sku || "").trim();
    if (!buscado) return null;
    const d = await graphql(CONSULTA_SKU, { q: buscado });
    for (const n of (d.search && d.search.nodes) || []) {
      const v = ((n.variants && n.variants.nodes) || []).find((x) => norm(x.sku) === norm(buscado));
      if (v) {
        const o = opciones(v.selectedOptions);
        return { id: numero(n.id), titulo: n.title, color: o.color, talla: o.talla, sku: v.sku };
      }
    }
    return null;
  }

  /* Foto de Shopify a un ancho: su CDN la achica (sin agrandarla nunca) y la entrega en WebP o AVIF según el navegador.
     Una foto que no es de Shopify (fotos/… de antes) queda igual. */
  const esFotoShopify = (url) => /^https:\/\/cdn\.shopify\.com\//.test(String(url || ""));
  function anchoFoto(url, ancho) {
    if (!esFotoShopify(url)) return url;
    const base = url.replace(/([?&])width=\d+(&|$)/, "$1").replace(/[?&]$/, "");
    return base + (base.includes("?") ? "&" : "?") + "width=" + ancho;
  }

  raiz.ZaziShopify = { TIENDA, aplicar, productos, datosDe, buscarSku, esFotoShopify, anchoFoto };
})(typeof window !== "undefined" ? window : globalThis);
