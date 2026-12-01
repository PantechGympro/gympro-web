/**
 * api/perfilPublico.js — Fotos y testimonios que el gimnasio publica en la
 * pagina comercial (ver web/src/components/perfilPublico/TestimoniosPanel.jsx,
 * web/src/pages/owner_gym/OwnerPerfilPublico.jsx y
 * api/app/routes/owner_gym/perfil_publico.py).
 *
 * Cliente autenticado -- no confundir con api/landing.js, que es el
 * cliente PUBLICO (sin token) que usa la propia landing para mostrar lo
 * que aqui se sube. Las imagenes siguen siendo solo Propietario/
 * Administrador (el backend responde 403 a cualquier otro rol); los
 * testimonios estan abiertos a cualquier rol del gimnasio desde el
 * 2026-11-30 (ver docstring de perfil_publico.py).
 */
import axios from "axios";

const API = axios.create({ baseURL: "/api/owner_gym" });
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// -- Imagenes ------------------------------------------------------------

export const getImagenesPropias = () => API.get("/perfil-publico/imagenes");

export const subirImagen = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return API.post("/perfil-publico/imagenes", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const eliminarImagen = (idImagen) =>
  API.delete(`/perfil-publico/imagenes/${idImagen}`);

// -- Testimonios -----------------------------------------------------------

export const getTestimoniosPropios = () => API.get("/perfil-publico/testimonios");

export const crearTestimonio = (data) => API.post("/perfil-publico/testimonios", data);

export const eliminarTestimonio = (idTestimonio) =>
  API.delete(`/perfil-publico/testimonios/${idTestimonio}`);
