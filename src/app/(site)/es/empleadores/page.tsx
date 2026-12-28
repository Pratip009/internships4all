import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { GRANT_RULES_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contrate pasantes en el condado de Hudson",
  description: "Publique pasantías y prácticas clínicas en Jersey City y el condado de Hudson. El primer puesto es gratis.",
  alternates: { canonical: "/es/empleadores", languages: { "en-US": "/for-employers", es: "/es/empleadores" } },
};

const STEPS = [
  ["Cree la página de su empresa", "Verificamos cada empresa, normalmente en un día hábil."],
  ["Publique el puesto", "Describa el trabajo, el pago por hora y los requisitos."],
  ["Revise a los candidatos", "Vea perfiles, currículums y respuestas en un solo lugar."],
  ["Entreviste y contrate", "Envíe invitaciones con fecha, hora y enlace."],
];

export default function Empleadores() {
  return (
    <main id="main" lang="es" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <h1 className="max-w-3xl font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[60px]">Encuentre pasantes cerca de su negocio.</h1>
      <p className="mt-6 max-w-xl text-lg text-ink-soft">Publique gratis y llegue a estudiantes y graduados de programas de capacitación en Jersey City y el condado de Hudson.</p>
      <div className="mt-8">
        <ButtonLink href="/es/registro?role=employer" size="lg">Crear cuenta de empleador</ButtonLink>
      </div>
      <h2 className="mt-20 font-display text-3xl font-bold tracking-[-0.02em]">Cómo funciona</h2>
      <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, body], i) => (
          <li key={title}>
            <span className="font-display text-5xl font-extrabold text-marigold-deep">{i + 1}</span>
            <h3 className="mt-2 font-display text-lg font-semibold">{title}</h3>
            <p className="mt-1.5 text-[15px] text-ink-muted">{body}</p>
          </li>
        ))}
      </ol>
      <section className="mt-16 max-w-2xl rounded-panel border border-line bg-paper-raised p-6">
        <h2 className="font-display text-xl font-semibold">Subvención de Nueva Jersey para pasantías</h2>
        <p className="mt-2 text-[15px] text-ink-soft">
          Es posible que su empresa pueda recibir ayuda del estado para pagar a pasantes universitarios. Usted mismo presenta la solicitud al estado; las agencias de personal no pueden participar.{" "}
          <a href={GRANT_RULES_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-sky underline">Lea las reglas (en inglés)</a>
        </p>
      </section>
    </main>
  );
}
