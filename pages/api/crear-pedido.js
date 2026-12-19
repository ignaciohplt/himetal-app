import { createHash, timingSafeEqual } from "node:crypto";

const fields = [
  ["orden", "NÚMERO DE ORDEN"],
  ["trabajo", "PIEZA / TRABAJO"],
  ["cantidad", "CANTIDAD"],
  ["material", "MATERIAL Y ESPESOR"],
  ["color", "NEGRO O BLANCO"],
  ["aporte", "MATERIAL LO APORTA"],
  ["medidas", "MEDIDAS"],
  ["plano", "PLANO"],
  ["aviso", "AVISAR A"],
  ["entrega", "RETIRO O ENVÍO"],
  ["observaciones", "OBSERVACIONES"],
];

const hash = (value) => createHash("sha256").update(value).digest();

export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido." });
  }

  const {
    PEDIDOS_CLAVE_INTERNA, TRELLO_API_KEY, TRELLO_TOKEN, TRELLO_PEDIDOS_LISTA_ID,
    TRELLO_ETIQUETA_NEGRO_ID, TRELLO_ETIQUETA_BLANCO_ID,
  } = process.env;
  if (![PEDIDOS_CLAVE_INTERNA, TRELLO_API_KEY, TRELLO_TOKEN, TRELLO_PEDIDOS_LISTA_ID,
    TRELLO_ETIQUETA_NEGRO_ID, TRELLO_ETIQUETA_BLANCO_ID].every(Boolean)) {
    return res.status(503).json({ error: "Falta configurar la conexión con Trello." });
  }

  const { clave, vencimiento, ...body } = req.body ?? {};
  if (typeof clave !== "string" || !timingSafeEqual(hash(clave), hash(PEDIDOS_CLAVE_INTERNA))) {
    return res.status(401).json({ error: "La clave interna es incorrecta." });
  }

  const pedido = Object.fromEntries(fields.map(([key]) => [
    key, typeof body[key] === "string" ? body[key].trim() : "",
  ]));
  if (!pedido.trabajo || !pedido.cantidad || !pedido.material ||
    !["Negro", "Blanco"].includes(pedido.color) ||
    !["Cliente", "Himetal"].includes(pedido.aporte) ||
    !["Retiro", "Envío"].includes(pedido.entrega) ||
    Object.values(pedido).some((value) => value.length > 2000)) {
    return res.status(400).json({ error: "Revisá los datos obligatorios del pedido." });
  }

  if (pedido.plano) {
    try {
      const url = new URL(pedido.plano);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    } catch {
      return res.status(400).json({ error: "El enlace al plano debe comenzar con https://." });
    }
  }

  let due;
  if (vencimiento) {
    if (typeof vencimiento !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(vencimiento) ||
      !Number.isFinite(Date.parse(vencimiento + "-03:00"))) {
      return res.status(400).json({ error: "Revisá la fecha de vencimiento." });
    }
    due = new Date(vencimiento + "-03:00").toISOString();
  }

  const etiqueta = pedido.color === "Negro" ? TRELLO_ETIQUETA_NEGRO_ID : TRELLO_ETIQUETA_BLANCO_ID;
  const name = [pedido.orden, pedido.trabajo].filter(Boolean).join(" — ").slice(0, 256);
  const desc = fields
    .map(([key, label]) => `**${label}:** ${pedido[key] || "—"}`)
    .join("\n\n");

  try {
    const response = await fetch("https://api.trello.com/1/cards", {
      method: "POST",
      headers: {
        Authorization: `OAuth oauth_consumer_key="${TRELLO_API_KEY}", oauth_token="${TRELLO_TOKEN}"`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        name, desc, idList: TRELLO_PEDIDOS_LISTA_ID, idLabels: [etiqueta], due,
        urlSource: pedido.plano || undefined,
      }),
    });
    if (!response.ok) {
      const error = response.status >= 500
        ? "Trello no confirmó el pedido. Revisá PEDIDOS antes de volver a enviarlo."
        : "Trello rechazó el pedido. Revisá los permisos y la configuración de la lista y las etiquetas.";
      return res.status(502).json({ error });
    }

    const { shortUrl } = await response.json();
    return res.status(201).json({ url: shortUrl });
  } catch {
    return res.status(502).json({
      error: "Trello no confirmó el pedido. Revisá PEDIDOS antes de volver a enviarlo.",
    });
  }
}
