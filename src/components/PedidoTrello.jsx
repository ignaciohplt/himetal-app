import React, { useRef, useState } from "react";

const inputClass = "block w-full rounded border bg-white px-3 py-2";

function Opciones({ label, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              required
              className="peer sr-only"
            />
            <span className="block rounded border bg-white px-3 py-2 peer-checked:border-blue-700 peer-checked:bg-blue-700 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const inputs = [
  { name: "orden", label: "Número de orden", maxLength: 48 },
  { name: "trabajo", label: "Pieza / trabajo", required: true, maxLength: 200 },
  { name: "cantidad", label: "Cantidad", required: true, maxLength: 80 },
  { name: "material", label: "Material y espesor", required: true, maxLength: 200 },
  { name: "medidas", label: "Medidas", maxLength: 200 },
  { name: "plano", label: "Enlace al plano", type: "url", maxLength: 2000 },
  { name: "aviso", label: "Avisar a", maxLength: 120 },
  { name: "vencimiento", label: "Vencimiento (hora argentina)", type: "datetime-local" },
];

export default function PedidoTrello({ material, medidas }) {
  const [abierto, setAbierto] = useState(false);
  const [opciones, setOpciones] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const pendiente = useRef(false);

  async function crearPedido(event) {
    event.preventDefault();
    if (pendiente.current || url) return;
    const pedido = Object.fromEntries(new FormData(event.currentTarget));
    pendiente.current = true;
    setEnviando(true);
    setError("");
    try {
      const response = await fetch("/api/crear-pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pedido),
      });
      const result = await response.json();
      if (response.ok && result.url) {
        setUrl(result.url);
      } else {
        setError(result.error || "No se confirmó el pedido. Revisá PEDIDOS antes de reintentar.");
      }
    } catch {
      setError("No se confirmó el pedido. Revisá PEDIDOS antes de reintentar.");
    } finally {
      pendiente.current = false;
      setEnviando(false);
    }
  }

  function reiniciar() {
    setAbierto(true);
    setOpciones({});
    setError("");
    setUrl("");
  }

  return (
    <div className="mt-4">
      {!abierto && (
        <button type="button" className="rounded border border-blue-700 px-4 py-2 text-blue-800" onClick={reiniciar}>
          Crear pedido en Trello
        </button>
      )}
      {abierto && url && (
        <div className="flex flex-wrap items-center gap-3 rounded bg-green-50 p-4" role="status">
          <span>Pedido creado.</span>
          <a className="text-blue-800 underline" href={url} target="_blank" rel="noreferrer">Abrir en Trello</a>
          <button type="button" className="rounded border px-3 py-2" onClick={reiniciar}>Nuevo pedido</button>
        </div>
      )}
      {abierto && !url && (
        <form className="space-y-4 rounded bg-sky-50 p-4" onSubmit={crearPedido}>
          <h2 className="text-lg font-semibold">Nuevo pedido en Trello</h2>
          <fieldset disabled={enviando} className="grid gap-3 sm:grid-cols-2">
            {inputs.map(({ name, label, ...props }) => (
              <label key={name} className="space-y-1">
                <span className="font-semibold">{label}</span>
                <input
                  name={name}
                  className={inputClass}
                  defaultValue={{ material, medidas }[name]}
                  {...props}
                />
              </label>
            ))}
            {[
              ["color", "Negro o blanco", ["Negro", "Blanco"]],
              ["aporte", "Material lo aporta", ["Cliente", "Himetal"]],
              ["entrega", "Retiro o envío", ["Retiro", "Envío"]],
            ].map(([name, label, options]) => (
              <Opciones
                key={name}
                name={name}
                label={label}
                options={options}
                value={opciones[name]}
                onChange={(value) => setOpciones((actual) => ({ ...actual, [name]: value }))}
              />
            ))}
            <label className="space-y-1">
              <span className="font-semibold">Clave interna de pedidos</span>
              <input name="clave" type="password" required maxLength={256} className={inputClass} />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold">Observaciones</span>
              <textarea name="observaciones" rows={3} maxLength={2000} className={inputClass} />
            </label>
          </fieldset>
          {error && <p role="alert" className="text-red-800">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={enviando} className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-60">
              {enviando ? "Creando pedido…" : "Crear pedido"}
            </button>
            <button type="button" disabled={enviando} className="rounded border px-4 py-2" onClick={() => setAbierto(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
