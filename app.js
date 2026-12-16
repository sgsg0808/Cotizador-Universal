// Referencias a los elementos principales del HTML
const nombreProductoInput = document.getElementById("nombreProducto");
const unidadesInput = document.getElementById("unidades");
const listaCostosEl = document.getElementById("listaCostos");
const btnAgregarCosto = document.getElementById("btnAgregarCosto");
const utilidadRange = document.getElementById("utilidadRange");
const utilidadInput = document.getElementById("utilidadInput");
const precioListaInput = document.getElementById("precioLista");
const descuentoRange = document.getElementById("descuentoRange");
const descuentoInput = document.getElementById("descuentoInput");

// Referencias a la tarjeta de resultados
const margenBadge = document.getElementById("margenBadge");
const precioTotalClienteEl = document.getElementById("precioTotalCliente");
const precioUnitarioClienteEl = document.getElementById("precioUnitarioCliente");
const costoRealUnidadEl = document.getElementById("costoRealUnidad");
const utilidadUnidadEl = document.getElementById("utilidadUnidad");
const utilidadTotalEl = document.getElementById("utilidadTotal");
const btnCopiar = document.getElementById("btnCopiar");

// Estado inicial de los renglones de costo
let costos = [
  { id: 1, nombre: "Insumo principal", monto: 100, tipo: "unidad" },
  { id: 2, nombre: "Envío o empaque", monto: 20, tipo: "lote" }
];
let siguienteId = 3;

// Formateador de moneda en pesos mexicanos
function formatoMoneda(valor) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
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

// Dibuja los renglones de costo en pantalla
function renderizarCostos() {
  listaCostosEl.innerHTML = "";
  const puedeEliminar = costos.length > 1;

  costos.forEach((costo) => {
    const fila = document.createElement("div");
    fila.className = "renglon-costo";

    fila.innerHTML = `
      <div class="renglon-inputs">
        <input
          type="text"
          class="costo-nombre"
          placeholder="Nombre del costo"
          value="${costo.nombre}"
        >
        <div class="monto-wrap">
          <span>$</span>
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
        <div class="selector-tipo" role="group" aria-label="Tipo de costo">
          <button
            type="button"
            class="tipo-btn ${costo.tipo === "unidad" ? "activo" : ""}"
            data-tipo="unidad"
          >Por unidad</button>
          <button
            type="button"
            class="tipo-btn ${costo.tipo === "lote" ? "activo" : ""}"
            data-tipo="lote"
          >Por lote</button>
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
    const botonesTipo = fila.querySelectorAll(".tipo-btn");
    const btnEliminar = fila.querySelector(".btn-eliminar");

    inputNombre.addEventListener("input", (e) => {
      costo.nombre = e.target.value;
    });

    inputMonto.addEventListener("input", (e) => {
      costo.monto = leerNumero(e.target.value, 0);
      calcularDesdeUtilidadFija();
    });

    botonesTipo.forEach((btn) => {
      btn.addEventListener("click", () => {
        costo.tipo = btn.dataset.tipo;
        renderizarCostos();
        calcularDesdeUtilidadFija();
      });
    });

    btnEliminar.addEventListener("click", () => {
      if (costos.length <= 1) return;
      costos = costos.filter((item) => item.id !== costo.id);
      renderizarCostos();
      calcularDesdeUtilidadFija();
    });

    listaCostosEl.appendChild(fila);
  });
}

// Suma costos por unidad y reparte los costos por lote entre la cantidad de unidades
function obtenerCostoRealUnitario() {
  const unidades = Math.max(1, Math.floor(leerNumero(unidadesInput.value, 1)));
  let totalPorUnidad = 0;
  let totalPorLote = 0;

  costos.forEach((costo) => {
    if (costo.tipo === "unidad") {
      totalPorUnidad += costo.monto;
    } else {
      totalPorLote += costo.monto;
    }
  });

  return totalPorUnidad + totalPorLote / unidades;
}

// Mantiene fija la utilidad (%) y recalcula el precio de lista unitario
function calcularDesdeUtilidadFija() {
  const costoRealUnitario = obtenerCostoRealUnitario();
  const utilidadPorcentaje = Math.max(0, leerNumero(utilidadInput.value, 0));
  const nuevoPrecioLista = costoRealUnitario * (1 + utilidadPorcentaje / 100);

  precioListaInput.value = nuevoPrecioLista.toFixed(2);
  pintarResultados(costoRealUnitario, nuevoPrecioLista);
}

// Si el usuario edita el precio de lista manualmente, recalcula la utilidad (%)
function calcularDesdePrecioManual() {
  const costoRealUnitario = obtenerCostoRealUnitario();
  const precioLista = Math.max(0, leerNumero(precioListaInput.value, 0));

  const utilidadPorcentaje = costoRealUnitario > 0
    ? ((precioLista - costoRealUnitario) / costoRealUnitario) * 100
    : 0;
  const utilidadSegura = Math.max(0, utilidadPorcentaje);

  utilidadInput.value = utilidadSegura.toFixed(1);
  utilidadRange.value = Math.min(100, utilidadSegura);

  pintarResultados(costoRealUnitario, precioLista);
}

// Actualiza todas las cifras y el semáforo en la tarjeta oscura
function pintarResultados(costoRealUnitario, precioLista) {
  const unidades = Math.max(1, Math.floor(leerNumero(unidadesInput.value, 1)));
  const descuento = Math.min(50, Math.max(0, leerNumero(descuentoInput.value, 0)));

  const precioUnitarioFinal = precioLista * (1 - descuento / 100);
  const totalCliente = precioUnitarioFinal * unidades;

  const utilidadPorUnidad = precioUnitarioFinal - costoRealUnitario;
  const utilidadTotalLote = utilidadPorUnidad * unidades;

  const margenPorcentaje = precioUnitarioFinal > 0
    ? (utilidadPorUnidad / precioUnitarioFinal) * 100
    : 0;

  precioTotalClienteEl.textContent = formatoMoneda(totalCliente);
  precioUnitarioClienteEl.textContent = `Unitario: ${formatoMoneda(precioUnitarioFinal)}`;
  costoRealUnidadEl.textContent = formatoMoneda(costoRealUnitario);
  utilidadUnidadEl.textContent = formatoMoneda(utilidadPorUnidad);
  utilidadTotalEl.textContent = formatoMoneda(utilidadTotalLote);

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

// Eventos de botones y sliders
btnAgregarCosto.addEventListener("click", () => {
  costos.push({
    id: siguienteId++,
    nombre: "",
    monto: 0,
    tipo: "unidad"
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
    obtenerCostoRealUnitario(),
    Math.max(0, leerNumero(precioListaInput.value, 0))
  );
});

descuentoInput.addEventListener("input", () => {
  const valor = Math.min(50, Math.max(0, leerNumero(descuentoInput.value, 0)));
  descuentoRange.value = valor;
  pintarResultados(
    obtenerCostoRealUnitario(),
    Math.max(0, leerNumero(precioListaInput.value, 0))
  );
});

// Genera un resumen limpio y lo copia al portapapeles para WhatsApp
btnCopiar.addEventListener("click", async () => {
  const producto = nombreProductoInput.value.trim();
  const unidades = Math.max(1, Math.floor(leerNumero(unidadesInput.value, 1)));
  const descuento = Math.min(50, Math.max(0, leerNumero(descuentoInput.value, 0)));

  const titulo = producto ? `*Cotización · ${producto}*` : "*Cotización*";

  const resumen = [
    titulo,
    `• Unidades: ${unidades}`,
    `• Precio unitario: ${precioUnitarioClienteEl.textContent.replace("Unitario: ", "")}`,
    descuento > 0 ? `• Descuento aplicado: ${descuento}%` : null,
    `*Total: ${precioTotalClienteEl.textContent}*`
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
