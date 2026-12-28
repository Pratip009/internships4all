import { readFileSync } from "node:fs";
import { join } from "node:path";

export const ABOUT = {
  slug: "about",
  title: "About us",
  body: `## Internships and externships close to home

Internships4all connects people in Jersey City and Hudson County, New Jersey with local employers: clinics, small businesses, startups and offices.

It's for everyone starting out, not only four-year students. College students, career changers and graduates of training programs are all welcome.

Our team checks every company before it can post. Pay is shown on every paid listing, and applicants **never** pay to apply.

## A BHI Learning company

We're the sister company of [BHI Learning](https://www.bhilearning.com/) in Jersey City, which trains healthcare workers such as medical assistants and phlebotomists.`,
};

export function contactPage(email?: string, phone?: string) {
  return {
    slug: "contact",
    title: "Contact",
    body: `Questions, feedback or a problem with a listing? Email us at **${email || "support@yourdomain.com"}** and we'll reply within two business days.
${phone ? `\nPhone: **${phone}**\n` : ""}
## Visit us

591 Summit Avenue, Jersey City, New Jersey (near Journal Square)

To report a listing, use the *Report* link on its page.`,
  };
}

const TITLES = { privacy: "Privacy policy", terms: "Terms & conditions" } as const;

export function legalPage(slug: keyof typeof TITLES, { draft }: { draft: boolean }) {
  const body = readFileSync(join(__dirname, "legal", `${slug}.md`), "utf8").trim();
  return { slug, title: TITLES[slug], body: draft ? `_Replace this placeholder: this is a draft and has not been reviewed by a lawyer._\n\n${body}` : body };
}
