/**
 * pages/owner_gym/OwnerPerfilPublico.jsx — Fotos y testimonios que el
 * gimnasio muestra en la pagina comercial publica de GymPro (Landing.jsx).
 *
 * Fotos: accesible a Propietario y Administrador, igual que "Perfil del
 * Gym" (OwnerProfile.jsx) -- aqui no hay dinero de por medio como en
 * OwnerPagos.jsx/HU-50, asi que no se restringe a solo Propietario.
 *
 * Testimonios: la sección (lista + form) vive en
 * components/perfilPublico/TestimoniosPanel.jsx, compartida con
 * pages/compartido/MiTestimonio.jsx (Entrenador/Recepcionista/Miembro,
 * que no administran Fotos pero sí pueden dejar su testimonio -- ver HU
 * "testimonios para todos los roles", 2026-11-30).
 */
import { useEffect, useState, useRef } from "react";
import Swal from "sweetalert2";
import { FiImage, FiTrash2, FiUpload } from "react-icons/fi";
import { getImagenesPropias, subirImagen, eliminarImagen } from "../../api/perfilPublico";
import TestimoniosPanel from "../../components/perfilPublico/TestimoniosPanel";

const getSwalTheme = () => {
  const s = getComputedStyle(document.documentElement);
  return {
    background: s.getPropertyValue("--bg-card").trim() || "var(--bg-card)",
    color:      s.getPropertyValue("--text-primary").trim() || "#f1f5f9",
  };
};

const MAX_IMAGENES = 4;

const S = {
  page:  { padding: "28px 32px", background: "var(--bg-main)", minHeight: "100vh", color: "var(--text-primary,#f1f5f9)", fontFamily: "Inter,system-ui,sans-serif" },
  title: { fontSize: 24, fontWeight: 700, margin: "0 0 4px" },
  sub:   { fontSize: 13, color: "var(--text-secondary,#94a3b8)", marginBottom: 28, maxWidth: 640 },
  card:  { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px 28px", marginBottom: 24, maxWidth: 760 },
  h2:    { fontSize: 16, fontWeight: 700, margin: "0 0 4px" },
  h2sub: { fontSize: 12.5, color: "var(--text-secondary,#94a3b8)", margin: "0 0 18px" },
  grid:  { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12, marginBottom: 16 },
  thumbWrap: { position: "relative", borderRadius: 10, overflow: "hidden", aspectRatio: "4 / 3", background: "var(--bg-input)" },
  thumb: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  delBtn: { position: "absolute", top: 6, right: 6, width: 26, height: 26, borderRadius: 999, border: "none", background: "rgba(0,0,0,.55)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" },
  uploadBtn: { display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 18px", background: "var(--accent-dim)", border: "1px solid var(--border-hover)", borderRadius: 8, color: "var(--accent)", cursor: "pointer", fontSize: 13.5, fontWeight: 600 },
  countHint: { fontSize: 12, color: "var(--text-tertiary,#64748b)", marginTop: 4 },
  empty: { fontSize: 13, color: "var(--text-tertiary,#64748b)", fontStyle: "italic", marginBottom: 14 },
};

export default function OwnerPerfilPublico() {
  const [imagenes, setImagenes] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const fileInputRef = useRef(null);

  const cargar = () => {
    setLoading(true);
    getImagenesPropias()
      .then(({ data }) => setImagenes(data || []))
      .catch(() => {
        Swal.fire({ ...getSwalTheme(), title: "No se pudo cargar", text: "Intenta recargar la página.", icon: "error" });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargar(); }, []);

  const handleElegirArchivo = () => fileInputRef.current?.click();

  const handleArchivoSeleccionado = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo despues
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({ ...getSwalTheme(), title: "Archivo no válido", text: "Solo se aceptan imágenes.", icon: "warning" });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      Swal.fire({ ...getSwalTheme(), title: "Imagen muy pesada", text: "Cada foto debe pesar menos de 15 MB.", icon: "warning" });
      return;
    }

    setSubiendo(true);
    try {
      const { data } = await subirImagen(file);
      setImagenes((prev) => [...prev, data]);
    } catch (err) {
      Swal.fire({
        ...getSwalTheme(), title: "No se pudo subir",
        text: err.response?.data?.msg || "Intenta de nuevo.", icon: "error",
      });
    } finally {
      setSubiendo(false);
    }
  };

  const handleBorrarImagen = async (img) => {
    const confirm = await Swal.fire({
      ...getSwalTheme(), title: "¿Quitar esta foto?",
      text: "Dejará de verse en la página pública de inmediato.",
      icon: "warning", showCancelButton: true, confirmButtonText: "Quitarla", cancelButtonText: "Cancelar",
    });
    if (!confirm.isConfirmed) return;

    try {
      await eliminarImagen(img.id);
      setImagenes((prev) => prev.filter((i) => i.id !== img.id));
    } catch {
      Swal.fire({ ...getSwalTheme(), title: "No se pudo quitar la foto", icon: "error" });
    }
  };

  if (loading) {
    return <div style={S.page}><p style={{ color: "var(--text-secondary)" }}>Cargando…</p></div>;
  }

  return (
    <div style={S.page}>
      <h1 style={S.title}>Perfil público</h1>
      <p style={S.sub}>
        Lo que subas aquí aparece sin que nadie inicie sesión: en el carrusel de
        gimnasios y en los testimonios de <b>gympro.lat</b>, la página comercial
        que ven los visitantes antes de registrarse.
      </p>

      <div style={S.card}>
        <h2 style={S.h2}><FiImage style={{ verticalAlign: "-2px", marginRight: 6 }} />Fotos de tu gimnasio</h2>
        <p style={S.h2sub}>Instalaciones, equipo, clases — lo que quieras mostrar al público.</p>

        {imagenes.length === 0 && <p style={S.empty}>Todavía no has subido ninguna foto.</p>}

        <div style={S.grid}>
          {imagenes.map((img) => (
            <div key={img.id} style={S.thumbWrap}>
              <img src={img.url} alt="Foto del gimnasio" style={S.thumb} />
              <button style={S.delBtn} onClick={() => handleBorrarImagen(img)} title="Quitar foto">
                <FiTrash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          style={{ display: "none" }}
          onChange={handleArchivoSeleccionado}
        />
        <button
          style={{ ...S.uploadBtn, opacity: imagenes.length >= MAX_IMAGENES || subiendo ? 0.6 : 1, cursor: imagenes.length >= MAX_IMAGENES || subiendo ? "not-allowed" : "pointer" }}
          onClick={handleElegirArchivo}
          disabled={imagenes.length >= MAX_IMAGENES || subiendo}
        >
          <FiUpload /> {subiendo ? "Subiendo…" : "Subir foto"}
        </button>
        <p style={S.countHint}>{imagenes.length} / {MAX_IMAGENES} fotos · PNG, JPG, GIF o WEBP, máx. 15 MB cada una</p>
      </div>

      <div style={S.card}>
        <TestimoniosPanel />
      </div>
    </div>
  );
}
