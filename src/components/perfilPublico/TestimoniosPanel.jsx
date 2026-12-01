/**
 * components/perfilPublico/TestimoniosPanel.jsx — Sección de testimonios
 * del perfil público del gimnasio, reutilizada por:
 *   - pages/owner_gym/OwnerPerfilPublico.jsx (Propietario/Administrador,
 *     junto a la sección de Fotos)
 *   - pages/compartido/MiTestimonio.jsx (Entrenador/Recepcionista/Miembro,
 *     página propia sin Fotos -- esos roles no administran el perfil
 *     público, solo pueden dejar su testimonio)
 *
 * Nombre y cargo del autor YA NO son campos libres (HU "testimonios para
 * todos los roles", 2026-11-30): se muestran de SOLO LECTURA, tomados de
 * la sesión actual (localStorage "user"), porque el backend los ignora
 * si vienen en el body y los deriva siempre del usuario autenticado (ver
 * api/app/routes/owner_gym/perfil_publico.py::crear_testimonio). Mostrarlos
 * aquí es solo una vista previa -- el valor real que queda guardado es el
 * que regresa el POST, no lo que haya en este formulario.
 *
 * `puede_borrar` (por testimonio) lo calcula el backend según rol/autoría
 * -- este componente no decide por su cuenta quién puede borrar qué, solo
 * oculta el botón cuando el backend ya le dijo que no aplica (así evita un
 * 403 visible en vez de prevenirlo).
 */
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { FiMessageSquare, FiStar, FiPlus, FiTrash2 } from "react-icons/fi";
import { getTestimoniosPropios, crearTestimonio, eliminarTestimonio } from "../../api/perfilPublico";
import { normalizarRol, ROL_LABEL } from "../../constants/roles";

const getSwalTheme = () => {
  const s = getComputedStyle(document.documentElement);
  return {
    background: s.getPropertyValue("--bg-card").trim() || "var(--bg-card)",
    color:      s.getPropertyValue("--text-primary").trim() || "#f1f5f9",
  };
};

const S = {
  h2:    { fontSize: 16, fontWeight: 700, margin: "0 0 4px" },
  h2sub: { fontSize: 12.5, color: "var(--text-secondary,#94a3b8)", margin: "0 0 18px" },
  label: { display: "block", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--text-secondary,#94a3b8)", marginBottom: 6 },
  input: { width: "100%", padding: "10px 14px", background: "var(--bg-main)", border: "1px solid var(--border,rgba(255,255,255,.12))", borderRadius: 8, color: "var(--text-primary,#f1f5f9)", fontSize: 14, outline: "none", boxSizing: "border-box" },
  inputReadOnly: { opacity: 0.75, cursor: "not-allowed" },
  field: { marginBottom: 14 },
  row:   { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  stars: { display: "flex", gap: 4 },
  starBtn: (activa) => ({ background: "none", border: "none", cursor: "pointer", padding: 2, color: activa ? "var(--warning)" : "var(--text-tertiary,#64748b)", fontSize: 18, lineHeight: 1 }),
  btnPrimary: { display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 20px", background: "var(--accent)", border: "none", borderRadius: 8, color: "var(--text-on-accent,#fff)", cursor: "pointer", fontSize: 14, fontWeight: 600, marginTop: 6 },
  testimonioCard: { border: "1px solid var(--border)", borderRadius: 10, padding: "14px 16px", marginBottom: 10, position: "relative" },
  testimonioTexto: { fontSize: 13.5, color: "var(--text-primary)", margin: "6px 0 8px", lineHeight: 1.5 },
  testimonioAutor: { fontSize: 12.5, fontWeight: 700, color: "var(--text-primary)" },
  testimonioCargo: { fontSize: 12, color: "var(--text-secondary,#94a3b8)" },
  testimonioDel: { position: "absolute", top: 12, right: 12, background: "none", border: "none", color: "var(--text-tertiary,#64748b)", cursor: "pointer" },
  empty: { fontSize: 13, color: "var(--text-tertiary,#64748b)", fontStyle: "italic", marginBottom: 14 },
};

function Estrellas({ valor }) {
  if (!valor) return null;
  return (
    <span style={{ ...S.stars, marginBottom: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <FiStar key={n} style={{ color: n <= valor ? "var(--warning)" : "var(--border)" }} size={13} fill={n <= valor ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

function usuarioActual() {
  try {
    const u = JSON.parse(localStorage.getItem("user") || "{}");
    return {
      nombre: u.nombre || "",
      cargo:  ROL_LABEL[normalizarRol(u.role)] || u.role || "",
    };
  } catch {
    return { nombre: "", cargo: "" };
  }
}

export default function TestimoniosPanel() {
  const [testimonios, setTestimonios] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [guardando, setGuardando]     = useState(false);
  const [texto, setTexto]             = useState("");
  const [calificacion, setCalificacion] = useState(5);

  const autor = usuarioActual();

  const cargar = () => {
    setLoading(true);
    getTestimoniosPropios()
      .then(({ data }) => setTestimonios(data || []))
      .catch(() => {
        Swal.fire({ ...getSwalTheme(), title: "No se pudo cargar", text: "Intenta recargar la página.", icon: "error" });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargar(); }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!texto.trim()) {
      Swal.fire({ ...getSwalTheme(), title: "Falta el testimonio", text: "Escribe el texto antes de guardar.", icon: "warning" });
      return;
    }

    setGuardando(true);
    try {
      const { data } = await crearTestimonio({ texto, calificacion });
      setTestimonios((prev) => [data, ...prev]);
      setTexto("");
      setCalificacion(5);
      Swal.fire({ ...getSwalTheme(), title: "¡Listo!", text: "Ya aparece en la página pública.", icon: "success", timer: 1800, showConfirmButton: false });
    } catch (err) {
      Swal.fire({
        ...getSwalTheme(), title: "No se pudo guardar",
        text: err.response?.data?.msg || "Intenta de nuevo.", icon: "error",
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleBorrar = async (t) => {
    const confirm = await Swal.fire({
      ...getSwalTheme(), title: "¿Quitar este testimonio?",
      icon: "warning", showCancelButton: true, confirmButtonText: "Quitarlo", cancelButtonText: "Cancelar",
    });
    if (!confirm.isConfirmed) return;

    try {
      await eliminarTestimonio(t.id);
      setTestimonios((prev) => prev.filter((x) => x.id !== t.id));
    } catch {
      Swal.fire({ ...getSwalTheme(), title: "No se pudo quitar", icon: "error" });
    }
  };

  return (
    <>
      <h2 style={S.h2}><FiMessageSquare style={{ verticalAlign: "-2px", marginRight: 6 }} />Testimonios</h2>
      <p style={S.h2sub}>Comparte lo que te han dicho tus socios o tu equipo — aparece tal cual lo escribas.</p>

      {loading ? (
        <p style={S.empty}>Cargando…</p>
      ) : (
        <>
          {testimonios.length === 0 && <p style={S.empty}>Todavía no hay ningún testimonio.</p>}

          {testimonios.map((t) => (
            <div key={t.id} style={S.testimonioCard}>
              {t.puede_borrar && (
                <button style={S.testimonioDel} onClick={() => handleBorrar(t)} title="Quitar testimonio">
                  <FiTrash2 size={14} />
                </button>
              )}
              <Estrellas valor={t.calificacion} />
              <p style={S.testimonioTexto}>"{t.texto}"</p>
              <div style={S.testimonioAutor}>{t.autor_nombre}</div>
              {t.autor_cargo && <div style={S.testimonioCargo}>{t.autor_cargo}</div>}
            </div>
          ))}
        </>
      )}

      <form onSubmit={handleCrear} style={{ marginTop: 18, paddingTop: 18, borderTop: "1px solid var(--border)" }}>
        <div style={S.row}>
          <div style={S.field}>
            <label style={S.label}>Nombre</label>
            <input style={{ ...S.input, ...S.inputReadOnly }} value={autor.nombre} readOnly disabled title="Se toma de tu cuenta." />
          </div>
          <div style={S.field}>
            <label style={S.label}>Cargo</label>
            <input style={{ ...S.input, ...S.inputReadOnly }} value={autor.cargo} readOnly disabled title="Se toma de tu rol en el sistema." />
          </div>
        </div>
        <div style={S.field}>
          <label style={S.label}>Testimonio</label>
          <textarea
            style={{ ...S.input, minHeight: 80, resize: "vertical", fontFamily: "inherit" }}
            value={texto} onChange={(e) => setTexto(e.target.value)}
            placeholder="Qué le dirías a alguien que está pensando en inscribirse…"
            maxLength={500}
          />
        </div>
        <div style={S.field}>
          <label style={S.label}>Calificación</label>
          <div style={S.stars}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} style={S.starBtn(n <= calificacion)} onClick={() => setCalificacion(n)}>
                <FiStar fill={n <= calificacion ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
        </div>
        <button type="submit" style={{ ...S.btnPrimary, opacity: guardando ? 0.7 : 1 }} disabled={guardando}>
          <FiPlus /> {guardando ? "Guardando…" : "Agregar testimonio"}
        </button>
      </form>
    </>
  );
}
