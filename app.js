// Referencias a los elementos principales del HTML
const nombreProductoInput = document.getElementById("nombreProducto");
const unidadesInput = document.getElementById("unidades");
const listaCostosEl = document.getElementById("listaCostos");
const btnAgregarCosto = document.getElementById("btnAgregarCosto");
const estadoTipoCambioEl = document.getElementById("estadoTipoCambio");
const textoTipoCambioEl = document.getElementById("textoTipoCambio");
const cajaManualTcEl = document.getElementById("cajaManualTc");
const tipoCambioManualInput = document.getElementById("tipoCambioManual");
const utilidadRange = document.getElementById("utilidadRange");
const utilidadInput = document.getElementById("utilidadInput");
const precioListaInput = document.getElementById("precioLista");
const descuentoRange = document.getElementById("descuentoRange");
const descuentoInput = document.getElementById("descuentoInput");

// Referencias a la tarjeta de resultados
const margenBadge = document.getElementById("margenBadge");
const etiquetaTotalClienteEl = document.getElementById("etiquetaTotalCliente");
const precioTotalClienteEl = document.getElementById("precioTotalCliente");
const precioUnitarioClienteEl = document.getElementById("precioUnitarioCliente");
const costoRealUnidadEl = document.getElementById("costoRealUnidad");
const utilidadUnidadEl = document.getElementById("utilidadUnidad");
const utilidadTotalEl = document.getElementById("utilidadTotal");
const botonesMonedaSalida = document.querySelectorAll(".moneda-salida-btn");
const btnCopiar = document.getElementById("btnCopiar");

// Dirección pública de la API gratuita de tipo de cambio
const URL_API_USD = "https://open.er-api.com/v6/latest/USD";

// Estado inicial de los renglones de costo (todos en MXN por defecto)
let costos = [
  { id: 1, nombre: "Insumo principal", monto: 100, tipo: "unidad", moneda: "MXN" },
  { id: 2, nombre: "Envío o empaque", monto: 20, tipo: "lote", moneda: "MXN" }
];
let siguienteId = 3;

// Moneda en la que se muestra y copia la cotización final
let monedaResultado = "MXN";

// Estado del tipo de cambio (vive solo en memoria durante la sesión)
let tipoCambioActual = null;
let cargandoApi = false;

// Formateador de moneda dinámico (MXN o USD)
function formatoMoneda(valor, moneda = "MXN") {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: moneda,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valor);
}

// Convierte un texto numérico a número seguro (evita NaN si está vacío)
function leerNumero(valor, minimo = 0) {
  const numero = parseFloat(valor);
  if (Number.isNaN(numero) || numero < minimo) {
    return minimo;
  }
  return numero;
}

// Revisa si algún renglón de costo o la tarjeta de resultados está usando USD
function hayUsoDeUsd() {
  const costoEnUsd = costos.some((costo) => costo.moneda === "USD");
  return costoEnUsd || monedaResultado === "USD";
}

// Muestra u oculta el aviso del tipo de cambio y llama a la API solo cuando hace falta
function verificarNecesidadApi() {
  if (!hayUsoDeUsd()) {
    estadoTipoCambioEl.classList.add("oculto");
    return;
  }

  estadoTipoCambioEl.classList.remove("oculto");
  if (!tipoCambioActual) {
    consultarTipoCambio();
  }
}

// Consulta la API pública de tipo de cambio USD -> MXN
async function consultarTipoCambio() {
  if (cargandoApi) return;
  cargandoApi = true;

  estadoTipoCambioEl.classList.remove("oculto", "estado-error");
  cajaManualTcEl.classList.add("oculto");
  textoTipoCambioEl.textContent = "Consultando tipo de cambio del día...";

  try {
    // 1. fetch() hace la petición por internet y espera la respuesta del servidor
    const respuesta = await fetch(URL_API_USD);

    if (!respuesta.ok) {
      throw new Error("Respuesta no válida de la API");
    }

    // 2. .json() convierte el texto recibido en un objeto fácil de leer en JavaScript
    const datos = await respuesta.json();
    const valorMxn = datos?.rates?.MXN;

    if (typeof valorMxn !== "number" || valorMxn <= 0) {
      throw new Error("No se encontró el valor de MXN");
    }

    tipoCambioActual = valorMxn;
    tipoCambioManualInput.value = valorMxn.toFixed(2);
    textoTipoCambioEl.textContent = `1 USD = $${valorMxn.toFixed(2)} MXN (en vivo)`;
    calcularDesdeUtilidadFija();
  } catch (error) {
    // Si no hay internet o falla la API, mostramos un aviso amable y el campo manual
    estadoTipoCambioEl.classList.add("estado-error");
    textoTipoCambioEl.textContent =
      "No pudimos consultar el tipo de cambio en vivo. Escríbelo a mano:";
    cajaManualTcEl.classList.remove("oculto");

    const manual = leerNumero(tipoCambioManualInput.value, 0);
    tipoCambioActual = manual > 0 ? manual : null;
    calcularDesdeUtilidadFija();
  } finally {
    cargandoApi = false;
  }
}

// Dibuja los renglones de costo en pantalla
function renderizarCostos() {
  listaCostosEl.innerHTML = "";
  const puedeEliminar = costos.length > 1;

  costos.forEach((costo) => {
    const fila = document.createElement("div");
    fila.className = "renglon-costo";
    const simbolo = costo.moneda === "USD" ? "US$" : "$";

    fila.innerHTML = `
      <div class="renglon-inputs">
        <input
          type="text"
          class="costo-nombre"
          placeholder="Nombre del costo"
          value="${costo.nombre}"
        >
        <div class="monto-wrap">
          <span>${simbolo}</span>
          <input
            type="number"
            class="costo-monto"
            min="0"
            step="any"
            value="${costo.monto}"
          >
        </div>
      </div>
      <div class="renglon-acciones">
        <div class="grupo-pastillas">
          <div class="selector-tipo" role="group" aria-label="Tipo de costo">
            <button
              type="button"
              class="tipo-btn tipo-alcance-btn ${costo.tipo === "unidad" ? "activo" : ""}"
              data-tipo="unidad"
            >Por unidad</button>
            <button
              type="button"
              class="tipo-btn tipo-alcance-btn ${costo.tipo === "lote" ? "activo" : ""}"
              data-tipo="lote"
            >Por lote</button>
          </div>
          <div class="selector-tipo" role="group" aria-label="Moneda del costo">
            <button
              type="button"
              class="tipo-btn tipo-moneda-btn ${costo.moneda === "MXN" ? "activo" : ""}"
              data-moneda="MXN"
            >MXN</button>
            <button
              type="button"
              class="tipo-btn tipo-moneda-btn ${costo.moneda === "USD" ? "activo" : ""}"
              data-moneda="USD"
            >USD</button>
          </div>
        </div>
        <button
          type="button"
          class="btn-eliminar"
          title="Quitar costo"
          ${puedeEliminar ? "" : "disabled"}
        >&times;</button>
      </div>
    `;

    const inputNombre = fila.querySelector(".costo-nombre");
    const inputMonto = fila.querySelector(".costo-monto");
    const botonesAlcance = fila.querySelectorAll(".tipo-alcance-btn");
    const botonesMoneda = fila.querySelectorAll(".tipo-moneda-btn");
    const btnEliminar = fila.querySelector(".btn-eliminar");

    inputNombre.addEventListener("input", (e) => {
      costo.nombre = e.target.value;
    });

    inputMonto.addEventListener("input", (e) => {
      costo.monto = leerNumero(e.target.value, 0);
      calcularDesdeUtilidadFija();
    });

    botonesAlcance.forEach((btn) => {
      btn.addEventListener("click", () => {
        costo.tipo = btn.dataset.tipo;
        renderizarCostos();
        calcularDesdeUtilidadFija();
      });
    });

    botonesMoneda.forEach((btn) => {
      btn.addEventListener("click", () => {
        costo.moneda = btn.dataset.moneda;
        renderizarCostos();
        verificarNecesidadApi();
        calcularDesdeUtilidadFija();
      });
    });

    btnEliminar.addEventListener("click", () => {
      if (costos.length <= 1) return;
      costos = costos.filter((item) => item.id !== costo.id);
      renderizarCostos();
      verificarNecesidadApi();
      calcularDesdeUtilidadFija();
    });

    listaCostosEl.appendChild(fila);
  });
}

// Calcula el costo real por unidad en MXN (moneda base interna)
function obtenerCostoRealUnitarioMxn() {
  const unidades = Math.max(1, Math.floor(leerNumero(unidadesInput.value, 1)));
  const tc = tipoCambioActual && tipoCambioActual > 0 ? tipoCambioActual : 1;

  let totalPorUnidad = 0;
  let totalPorLote = 0;

  costos.forEach((costo) => {
    const montoMxn = costo.moneda === "USD" ? costo.monto * tc : costo.monto;
    if (costo.tipo === "unidad") {
      totalPorUnidad += montoMxn;
    } else {
      totalPorLote += montoMxn;
    }
  });

  return totalPorUnidad + totalPorLote / unidades;
}

// Mantiene fija la utilidad (%) y recalcula el precio de lista unitario en MXN
function calcularDesdeUtilidadFija() {
  const costoRealUnitarioMxn = obtenerCostoRealUnitarioMxn();
  const utilidadPorcentaje = Math.max(0, leerNumero(utilidadInput.value, 0));
  const nuevoPrecioListaMxn = costoRealUnitarioMxn * (1 + utilidadPorcentaje / 100);

  precioListaInput.value = nuevoPrecioListaMxn.toFixed(2);
  pintarResultados(costoRealUnitarioMxn, nuevoPrecioListaMxn);
}

// Si el usuario edita el precio de lista manualmente, recalcula la utilidad (%)
function calcularDesdePrecioManual() {
  const costoRealUnitarioMxn = obtenerCostoRealUnitarioMxn();
  const precioListaMxn = Math.max(0, leerNumero(precioListaInput.value, 0));

  const utilidadPorcentaje = costoRealUnitarioMxn > 0
    ? ((precioListaMxn - costoRealUnitarioMxn) / costoRealUnitarioMxn) * 100
    : 0;
  const utilidadSegura = Math.max(0, utilidadPorcentaje);

  utilidadInput.value = utilidadSegura.toFixed(1);
  utilidadRange.value = Math.min(100, utilidadSegura);

  pintarResultados(costoRealUnitarioMxn, precioListaMxn);
}

// Convierte los resultados desde MXN a la moneda elegida y los pinta en la tarjeta oscura
function pintarResultados(costoRealUnitarioMxn, precioListaMxn) {
  const unidades = Math.max(1, Math.floor(leerNumero(unidadesInput.value, 1)));
  const descuento = Math.min(50, Math.max(0, leerNumero(descuentoInput.value, 0)));

  const precioUnitarioFinalMxn = precioListaMxn * (1 - descuento / 100);
  const totalClienteMxn = precioUnitarioFinalMxn * unidades;

  const utilidadPorUnidadMxn = precioUnitarioFinalMxn - costoRealUnitarioMxn;
  const utilidadTotalLoteMxn = utilidadPorUnidadMxn * unidades;

  const margenPorcentaje = precioUnitarioFinalMxn > 0
    ? (utilidadPorUnidadMxn / precioUnitarioFinalMxn) * 100
    : 0;

  // Si la tarjeta está en USD y ya tenemos tipo de cambio, dividimos entre el tipo de cambio
  const mostrarUsd = monedaResultado === "USD" && tipoCambioActual && tipoCambioActual > 0;
  const divisor = mostrarUsd ? tipoCambioActual : 1;
  const monedaVisible = mostrarUsd ? "USD" : "MXN";

  etiquetaTotalClienteEl.textContent = `Precio final al cliente (total ${monedaVisible})`;
  precioTotalClienteEl.textContent = formatoMoneda(totalClienteMxn / divisor, monedaVisible);
  precioUnitarioClienteEl.textContent =
    `Unitario: ${formatoMoneda(precioUnitarioFinalMxn / divisor, monedaVisible)} ${monedaVisible}`;
  costoRealUnidadEl.textContent = formatoMoneda(costoRealUnitarioMxn / divisor, monedaVisible);
  utilidadUnidadEl.textContent = formatoMoneda(utilidadPorUnidadMxn / divisor, monedaVisible);
  utilidadTotalEl.textContent = formatoMoneda(utilidadTotalLoteMxn / divisor, monedaVisible);

  actualizarSemaforo(margenPorcentaje);
}

// Cambia color y texto de la insignia según el margen sobre venta
function actualizarSemaforo(margen) {
  margenBadge.classList.remove("badge-sano", "badge-justo", "badge-riesgo");

  const porcentajeTexto = `${margen.toFixed(1)}%`;

  if (margen >= 20) {
    margenBadge.classList.add("badge-sano");
    margenBadge.textContent = `${porcentajeTexto} · Sano`;
  } else if (margen >= 10) {
    margenBadge.classList.add("badge-justo");
    margenBadge.textContent = `${porcentajeTexto} · Ajustado`;
  } else {
    margenBadge.classList.add("badge-riesgo");
    margenBadge.textContent = margen < 0
      ? `${porcentajeTexto} · Pérdida`
      : `${porcentajeTexto} · Bajo`;
  }
}

// Selector de moneda en la tarjeta oscura de resultados
botonesMonedaSalida.forEach((btn) => {
  btn.addEventListener("click", () => {
    monedaResultado = btn.dataset.moneda;
    botonesMonedaSalida.forEach((b) => b.classList.toggle("activo", b === btn));
    verificarNecesidadApi();
    pintarResultados(
      obtenerCostoRealUnitarioMxn(),
      Math.max(0, leerNumero(precioListaInput.value, 0))
    );
  });
});

// Captura manual de tipo de cambio (cuando falla la API o no hay internet)
tipoCambioManualInput.addEventListener("input", () => {
  const manual = leerNumero(tipoCambioManualInput.value, 0);
  tipoCambioActual = manual > 0 ? manual : null;
  if (tipoCambioActual) {
    textoTipoCambioEl.textContent = `1 USD = $${tipoCambioActual.toFixed(2)} MXN (manual)`;
  }
  calcularDesdeUtilidadFija();
});

// Eventos de botones y sliders
btnAgregarCosto.addEventListener("click", () => {
  costos.push({
    id: siguienteId++,
    nombre: "",
    monto: 0,
    tipo: "unidad",
    moneda: "MXN"
  });
  renderizarCostos();
});

unidadesInput.addEventListener("input", calcularDesdeUtilidadFija);
unidadesInput.addEventListener("change", calcularDesdeUtilidadFija);

utilidadRange.addEventListener("input", () => {
  utilidadInput.value = utilidadRange.value;
  calcularDesdeUtilidadFija();
});

utilidadInput.addEventListener("input", () => {
  const valor = Math.max(0, leerNumero(utilidadInput.value, 0));
  utilidadRange.value = Math.min(100, valor);
  calcularDesdeUtilidadFija();
});

precioListaInput.addEventListener("input", calcularDesdePrecioManual);

descuentoRange.addEventListener("input", () => {
  descuentoInput.value = descuentoRange.value;
  pintarResultados(
    obtenerCostoRealUnitarioMxn(),
    Math.max(0, leerNumero(precioListaInput.value, 0))
  );
});

descuentoInput.addEventListener("input", () => {
  const valor = Math.min(50, Math.max(0, leerNumero(descuentoInput.value, 0)));
  descuentoRange.value = valor;
  pintarResultados(
    obtenerCostoRealUnitarioMxn(),
    Math.max(0, leerNumero(precioListaInput.value, 0))
  );
});

// Genera un resumen limpio y lo copia al portapapeles para WhatsApp
btnCopiar.addEventListener("click", async () => {
  const producto = nombreProductoInput.value.trim();
  const unidades = Math.max(1, Math.floor(leerNumero(unidadesInput.value, 1)));
  const descuento = Math.min(50, Math.max(0, leerNumero(descuentoInput.value, 0)));
  const monedaVisible = monedaResultado === "USD" && tipoCambioActual > 0 ? "USD" : "MXN";

  const titulo = producto ? `*Cotización · ${producto}*` : "*Cotización*";

  const resumen = [
    titulo,
    `• Unidades: ${unidades}`,
    `• Precio unitario: ${precioUnitarioClienteEl.textContent.replace("Unitario: ", "")}`,
    descuento > 0 ? `• Descuento aplicado: ${descuento}%` : null,
    `*Total: ${precioTotalClienteEl.textContent} ${monedaVisible}*`
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await navigator.clipboard.writeText(resumen);
    btnCopiar.textContent = "¡Cotización copiada!";
    setTimeout(() => {
      btnCopiar.textContent = "Copiar cotización";
    }, 1800);
  } catch (error) {
    btnCopiar.textContent = "No se pudo copiar";
    setTimeout(() => {
      btnCopiar.textContent = "Copiar cotización";
    }, 1800);
  }
});

// Inicialización al abrir la página
renderizarCostos();
calcularDesdeUtilidadFija();
