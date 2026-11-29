import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiSave, FiArrowLeft, FiAlertCircle, FiCheckCircle, FiHeart, FiDroplet, FiPhone,
} from "react-icons/fi";
import { GiLeg } from "react-icons/gi";
import Swal from "sweetalert2";
import ListaEditable from "../../components/compartido/ListaEditable";
import { EVENTO_PERFIL_COMPLETITUD } from "../../components/compartido/PerfilCompletoBadge";
import "../../css/CSSUnificado.css";

/**
 * UserMedicalUpdate.jsx — Fix 15 (2026-11-28).
 *
 * Formulario de información médica del Miembro para la web: ya existía en
 * la app móvil (app/(member)/health.tsx, modal "Información médica") pero
 * la web solo MOSTRABA estos datos (ver el bloque "Perfil Médico" de
 * UserBodyProgress.jsx) sin ninguna manera de capturarlos o editarlos --
 * un miembro que solo usa la web no podía completar ese bloque del
 * indicador de completitud ni registrar un contacto de emergencia.
 *
 * Mismo contrato que ya usa la app móvil:
 *   GET /api/user/health            -> precarga (condicionesMedicas, alergias, ...)
 *   PUT /api/user/health/medical    -> guarda (requiere consentimiento=true)
 *
 * El dato médico es sensible bajo la LFPDPPP: es opcional y requiere
 * consentimiento explícito -- el backend ya rechaza con 400 si se manda
 * algún campo médico sin consentimiento=true (ver update_user_medical en
 * user_health.py), así que aquí se bloquea el guardado del lado cliente
 * con el mismo criterio antes de llegar a ese error.
 */
export default function UserMedicalUpdate({ asModal = false, onClose, onSaved } = {}) {
  const navigate = useNavigate();
  const goBack = () => { if (asModal) { onClose?.(); } else { navigate("/user/health"); } };

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [condiciones, setCondiciones] = useState([]);
  const [alergias, setAlergias] = useState([]);
  const [medicamentos, setMedicamentos] = useState([]);
  const [lesiones, setLesiones] = useState([]);
  const [contactoNombre, setContactoNombre] = useState("");
  const [contactoTelefono, setContactoTelefono] = useState("");
  const [consentimiento, setConsentimiento] = useState(false);
  const [errorConsentimiento, setErrorConsentimiento] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) { navigate("/", { replace: true }); return; }
    setUser(JSON.parse(storedUser));
    fetchCurrentData();
  }, []);

  const fetchCurrentData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/health", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        // Defensivo: estos 4 campos tienen dos vias de escritura con
        // formatos historicos distintos en Mongo (ver el comentario de
        // _a_lista en user_health.py); si algun registro viejo trae algo
        // que no sea string puro, se normaliza aqui en vez de arriesgar un
        // "Objects are not valid as a React child" al pintarlo.
        const aListaStr = (v) => Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : String(x ?? ""))).filter(Boolean) : [];
        setCondiciones(aListaStr(data.condicionesMedicas));
        setAlergias(aListaStr(data.alergias));
        setMedicamentos(aListaStr(data.medicamentos));
        setLesiones(aListaStr(data.lesiones));
        setContactoNombre(data.contactoEmergenciaNombre || "");
        setContactoTelefono(data.contactoEmergenciaTelefono || "");
        setConsentimiento(!!data.consentimientoDatosMedicos);
      }
    } catch (err) {
      console.error("Error al cargar información médica:", err);
    } finally {
      setLoading(false);
    }
  };

  const hayDatoMedico = () =>
    condiciones.length > 0 || alergias.length > 0 || medicamentos.length > 0 ||
    lesiones.length > 0 || contactoNombre.trim() || contactoTelefono.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (hayDatoMedico() && !consentimiento) {
      setErrorConsentimiento(true);
      Swal.fire({
        icon: "warning",
        title: "Consentimiento requerido",
        text: "Para guardar tu información médica necesitamos tu consentimiento explícito. Activa la casilla al final del formulario.",
        background: "var(--bg-card)",
        color: "var(--text-primary)",
      });
      return;
    }
    setErrorConsentimiento(false);

    try {
      setSaving(true);
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/health/medical", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          condicionesMedicas: condiciones,
          alergias,
          medicamentos,
          lesiones,
          contactoEmergenciaNombre: contactoNombre.trim(),
          contactoEmergenciaTelefono: contactoTelefono.trim(),
          consentimiento: true,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Error al guardar");

      // El indicador de completitud (badge flotante) es un componente
      // aparte, montado una sola vez en Layout.jsx -- sin este evento no
      // se enteraría de que el bloque médico acaba de cambiar (ver Fix 12).
      window.dispatchEvent(new CustomEvent(EVENTO_PERFIL_COMPLETITUD));

      await Swal.fire({
        icon: "success",
        title: "¡Información Médica Actualizada!",
        text: "Tus datos se han guardado correctamente",
        background: "var(--bg-card)",
        color: "var(--text-primary)",
        confirmButtonColor: "var(--accent)",
      });

      if (asModal) { onSaved?.(); onClose?.(); }
      else navigate("/user/health");
    } catch (err) {
      console.error("Error al guardar información médica:", err);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se pudo guardar la información. Intenta nuevamente.",
        background: "var(--bg-card)",
        color: "var(--text-primary)",
      });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="dashboard-layout">
        <div className="main-wrapper">
          <header className="top-header"><h2 className="page-title">Información Médica</h2></header>
          <main className="dashboard-content">
            <div style={{ textAlign: "center", padding: "40px" }}>
              <div className="spinner dashboard-spinner" style={{ margin: "0 auto 20px" }} />
              <p>Cargando información...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div
      className={asModal ? "" : "dashboard-layout"}
      style={asModal ? { position: "fixed", inset: 0, background: "rgba(0,0,0,.8)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", overflowY: "auto", padding: "24px" } : undefined}
      onClick={asModal ? goBack : undefined}
    >
      <div
        className={asModal ? "" : "main-wrapper"}
        style={asModal ? { background: "var(--bg-card)", borderRadius: 16, maxWidth: 820, width: "100%", maxHeight: "92vh", overflowY: "auto", border: "1px solid var(--border)" } : undefined}
        onClick={asModal ? (e) => e.stopPropagation() : undefined}
      >
        <header className="top-header">
          <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <button
              onClick={goBack}
              style={{
                background: "transparent", border: "1px solid var(--border-dark)", borderRadius: "8px",
                padding: "8px", cursor: "pointer", color: "var(--text-secondary)",
                display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.3s ease",
              }}
              onMouseOver={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = "var(--border-dark)"; e.currentTarget.style.color = "var(--text-secondary)"; }}
            >
              <FiArrowLeft size={20} />
            </button>
            <h2 className="page-title">Información Médica</h2>
          </div>
        </header>

        <main className="dashboard-content">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div style={{
              padding: "20px", background: "rgba(74, 144, 226, 0.1)", borderRadius: "12px", marginBottom: "25px",
              border: "1px solid rgba(74, 144, 226, 0.3)", display: "flex", alignItems: "flex-start", gap: "15px",
            }}>
              <FiAlertCircle size={24} style={{ color: "var(--accent)", flexShrink: 0, marginTop: "2px" }} />
              <div>
                <h4 style={{ marginBottom: "8px", fontSize: "16px", fontWeight: "600" }}>Dato sensible y opcional</h4>
                <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: "1.6", margin: 0 }}>
                  Esta información es completamente opcional y ayuda a tu entrenador a cuidarte mejor
                  durante tu entrenamiento. Puedes avanzar tu perfil al 100% sin registrarla.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <motion.div className="chart-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} style={{ marginBottom: "20px" }}>
                <div className="chart-header">
                  <h3 style={{ display: "flex", alignItems: "center", gap: "10px" }}><FiHeart /> Condiciones médicas</h3>
                </div>
                <div style={{ padding: "20px" }}>
                  <ListaEditable items={condiciones} onChange={setCondiciones} placeholder="Ej. Hipertensión, asma…" max={15} />
                </div>
              </motion.div>

              <motion.div className="chart-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} style={{ marginBottom: "20px" }}>
                <div className="chart-header">
                  <h3 style={{ display: "flex", alignItems: "center", gap: "10px" }}><FiAlertCircle /> Alergias</h3>
                </div>
                <div style={{ padding: "20px" }}>
                  <ListaEditable items={alergias} onChange={setAlergias} placeholder="Ej. Polen, látex…" max={15} />
                </div>
              </motion.div>

              <motion.div className="chart-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} style={{ marginBottom: "20px" }}>
                <div className="chart-header">
                  <h3 style={{ display: "flex", alignItems: "center", gap: "10px" }}><FiDroplet /> Medicamentos</h3>
                </div>
                <div style={{ padding: "20px" }}>
                  <ListaEditable items={medicamentos} onChange={setMedicamentos} placeholder="Ej. Losartán 50mg…" max={15} />
                </div>
              </motion.div>

              <motion.div className="chart-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} style={{ marginBottom: "20px" }}>
                <div className="chart-header">
                  <h3 style={{ display: "flex", alignItems: "center", gap: "10px" }}><GiLeg /> Lesiones / Limitaciones</h3>
                </div>
                <div style={{ padding: "20px" }}>
                  <ListaEditable items={lesiones} onChange={setLesiones} placeholder="Ej. Lesión de rodilla derecha…" max={15} />
                </div>
              </motion.div>

              <motion.div className="chart-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} style={{ marginBottom: "20px" }}>
                <div className="chart-header">
                  <h3 style={{ display: "flex", alignItems: "center", gap: "10px" }}><FiPhone /> Contacto de emergencia</h3>
                </div>
                <div style={{ padding: "20px" }}>
                  <div className="compact-form-grid">
                    <div className="form-group compact">
                      <label className="form-label-compact">Nombre</label>
                      <input
                        type="text" className="input-compact" placeholder="Ej: María Hernández"
                        value={contactoNombre} onChange={(e) => setContactoNombre(e.target.value)}
                      />
                    </div>
                    <div className="form-group compact">
                      <label className="form-label-compact">Teléfono</label>
                      <input
                        type="tel" className="input-compact" placeholder="Ej: 722 123 4567"
                        value={contactoTelefono} onChange={(e) => setContactoTelefono(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Consentimiento LFPDPPP -- puerta de todo el bloque médico,
                  igual que ya hace el backend (update_user_medical) y el
                  modal equivalente en la app móvil. */}
              <motion.div
                className="chart-card"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
                style={{ marginBottom: "20px", padding: "20px", borderColor: errorConsentimiento ? "var(--error-color)" : undefined }}
              >
                <label style={{ display: "flex", alignItems: "flex-start", gap: "12px", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={consentimiento}
                    onChange={(e) => { setConsentimiento(e.target.checked); setErrorConsentimiento(false); }}
                    style={{ marginTop: "3px", width: "18px", height: "18px", flexShrink: 0, cursor: "pointer" }}
                  />
                  <span style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
                    Autorizo a GymPro a guardar mi información médica (condiciones, alergias, medicamentos,
                    lesiones y contacto de emergencia) para fines de seguridad durante mi entrenamiento.
                    Es opcional: puedo completar mi perfil sin esta información.
                  </span>
                </label>
                {errorConsentimiento && (
                  <div style={{ marginTop: "10px", fontSize: "13px", color: "var(--error-color)", display: "flex", alignItems: "center", gap: "6px" }}>
                    <FiAlertCircle size={14} /> Marca la casilla para poder guardar estos datos.
                  </div>
                )}
              </motion.div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="submit" disabled={saving}
                  style={{
                    display: "flex", alignItems: "center", gap: "8px", padding: "12px 24px",
                    background: "var(--accent)", color: "var(--text-on-accent)", border: "none",
                    borderRadius: "8px", cursor: saving ? "default" : "pointer", fontWeight: "600",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? "Guardando…" : (<><FiSave /> Guardar</>)}
                </button>
              </div>
            </form>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
