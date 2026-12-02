import axios from "axios";

const API_URL = "/api/pagos";

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export const getPagos = async (page = 1) => {
  const res = await axios.get(`${API_URL}?page=${page}`, {
    headers: authHeader(),
  });
  return res.data;
};

export const registrarPago = async (data) => {
  const res = await axios.post(API_URL, data, {
    headers: {
      ...authHeader(),
      "Content-Type": "application/json",
    },
  });
  return res.data;
};

/**
 * Historial unificado de pagos y ventas POS.
 *
 * `anio`/`mes` acotan el periodo (mes sin año se ignora en el backend, así que
 * sólo se envía acompañado). `desde`/`hasta` (rango libre "YYYY-MM-DD") tiene
 * prioridad sobre anio/mes -- así se filtra por día o semana sin necesitar un
 * parámetro distinto por cada granularidad. La respuesta trae `monto_total`,
 * que suma TODO el filtro y no sólo la página pedida, y `anios` para poblar
 * el selector.
 */
export const getTodosMovimientos = async ({
  page = 1, tipo = "todos", categoria = "", anio = 0, mes = 0,
  desde = "", hasta = "", per_page = 0, id_membresia = 0,
} = {}) => {
  const params = new URLSearchParams({ page, tipo });
  if (categoria) params.set("categoria", categoria);
  if (id_membresia) params.set("id_membresia", id_membresia);
  if (desde && hasta) {
    params.set("desde", desde);
    params.set("hasta", hasta);
  } else if (anio) {
    params.set("anio", anio);
    if (mes) params.set("mes", mes);
  }
  if (per_page)  params.set("per_page", per_page);
  const res = await axios.get(`${API_URL}/todos?${params}`, {
    headers: authHeader(),
  });
  return res.data;
};

export const getCategoriasVentas = async () => {
  const res = await axios.get(`${API_URL}/categorias`, {
    headers: authHeader(),
  });
  return res.data;
};

// Corrige un pago de membresía ya registrado (monto, método, referencia,
// concepto o fecha capturados mal).
export const editarPago = async (id, data) => {
  const res = await axios.put(`${API_URL}/${id}`, data, {
    headers: { ...authHeader(), "Content-Type": "application/json" },
  });
  return res.data;
};

// Elimina un pago registrado por error. El backend revierte también la
// membresía que ese pago activó SOLO si es el último pago del miembro;
// `membresia_revertida` en la respuesta indica qué ocurrió (ver eliminar_pago()).
export const eliminarPago = async (id) => {
  const res = await axios.delete(`${API_URL}/${id}`, {
    headers: authHeader(),
  });
  return res.data;
};

// Vista ampliada de un pago de membresía: miembro, tipo de membresía (de PG,
// no el texto libre de `concepto`), quién lo registró y con qué vigencia
// quedó la membresía después de este pago. Ver detalle_pago() en el backend.
export const getDetallePago = async (id) => {
  const res = await axios.get(`${API_URL}/${id}/detalle`, {
    headers: authHeader(),
  });
  return res.data;
};

// Reenvía por correo el comprobante de un pago ya registrado.
export const reenviarRecibo = async (id) => {
  const res = await axios.post(`${API_URL}/${id}/reenviar-recibo`, {}, {
    headers: authHeader(),
  });
  return res.data;
};

// Envía el monto de un pago ya cobrado a la terminal física Mercado Pago
// Point del gimnasio, para que imprima el comprobante al instante. No
// vuelve a cobrar nada -- ver imprimir_pago_en_terminal() en el backend.
export const imprimirEnTerminal = async (id) => {
  const res = await axios.post(`${API_URL}/${id}/imprimir-point`, {}, {
    headers: authHeader(),
  });
  return res.data;
};
