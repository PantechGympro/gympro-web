/**
 * pages/compartido/MiTestimonio.jsx — Página de "Dejar un Testimonio"
 * para Entrenador, Recepcionista y Miembro (HU "testimonios para todos
 * los roles", 2026-11-30).
 *
 * A diferencia de pages/owner_gym/OwnerPerfilPublico.jsx (que además
 * administra las Fotos del perfil público), estos roles no administran
 * el perfil público del gimnasio -- solo pueden dejar su propio
 * testimonio. Por eso es una página aparte, no una pestaña dentro del
 * panel de Propietario/Administrador. La sección en sí (lista + form) es
 * el mismo componente que usa OwnerPerfilPublico.jsx -- ver
 * components/perfilPublico/TestimoniosPanel.jsx.
 */
import TestimoniosPanel from "../../components/perfilPublico/TestimoniosPanel";

const S = {
  page:  { padding: "28px 32px", background: "var(--bg-main)", minHeight: "100vh", color: "var(--text-primary,#f1f5f9)", fontFamily: "Inter,system-ui,sans-serif" },
  title: { fontSize: 24, fontWeight: 700, margin: "0 0 4px" },
  sub:   { fontSize: 13, color: "var(--text-secondary,#94a3b8)", marginBottom: 28, maxWidth: 640 },
  card:  { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px 28px", maxWidth: 760 },
};

export default function MiTestimonio() {
  return (
    <div style={S.page}>
      <h1 style={S.title}>Dejar un testimonio</h1>
      <p style={S.sub}>
        Lo que escribas aquí aparece sin que nadie inicie sesión, en la página
        comercial de <b>gympro.lat</b> que ven los visitantes antes de
        registrarse. Tu nombre y cargo se toman de tu cuenta.
      </p>

      <div style={S.card}>
        <TestimoniosPanel />
      </div>
    </div>
  );
}
