import type { ActionState } from "./validation";

export type Lang = "en" | "es";

export const REGISTER_TEXT = {
  en: {
    joining: "I'm joining as", student: "An applicant", employer: "An employer", yourName: "Your name", fullName: "Full name", workEmail: "Work email", email: "Email",
    password: "Password", passwordHint: "At least 8 characters, with a letter and a number.", agree: "I agree to the", terms: "terms", and: "and", privacy: "privacy policy",
    creating: "Creating account…", create: "Create account",
  },
  es: {
    joining: "Me registro como", student: "Candidato/a", employer: "Empleador", yourName: "Su nombre", fullName: "Nombre completo", workEmail: "Correo del trabajo", email: "Correo electrónico",
    password: "Contraseña", passwordHint: "Al menos 8 caracteres, con una letra y un número.", agree: "Acepto los", terms: "términos", and: "y la", privacy: "política de privacidad",
    creating: "Creando la cuenta…", create: "Crear cuenta",
  },
} as const;

const ES_ERRORS: Record<string, string> = {
  "Check the highlighted fields.": "Revise los campos marcados.",
  "Name is required.": "Escriba su nombre.",
  "Enter a valid email address.": "Escriba un correo electrónico válido.",
  "Use at least 8 characters.": "Use al menos 8 caracteres.",
  "Use 128 characters or fewer.": "Use 128 caracteres o menos.",
  "Use at least one letter and one number.": "Use al menos una letra y un número.",
  "Accept the terms to continue.": "Acepte los términos para continuar.",
  "An account with this email exists. Sign in instead.": "Ya existe una cuenta con este correo. Inicie sesión.",
  "That email is already registered.": "Ese correo ya está registrado.",
  "Too many attempts. Wait a few minutes and try again.": "Demasiados intentos. Espere unos minutos e intente de nuevo.",
  "Student sign-ups are paused right now.": "El registro de candidatos está en pausa.",
  "Employer sign-ups are paused right now.": "El registro de empleadores está en pausa.",
};

export function translateError(state: ActionState, lang: Lang): ActionState {
  if (lang === "en") return state;
  const t = (m?: string) => (m ? (ES_ERRORS[m] ?? m) : m);
  return { ...state, error: t(state.error), fieldErrors: state.fieldErrors && Object.fromEntries(Object.entries(state.fieldErrors).map(([k, v]) => [k, t(v)!])) };
}
