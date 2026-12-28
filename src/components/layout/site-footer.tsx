import Link from "next/link";
import { Brand } from "./brand";

const cols = [
  { title: "Students", links: [["Browse internships", "/internships"], ["Companies hiring", "/companies"], ["Career guides", "/blog"], ["Create a profile", "/register?role=student"]] },
  { title: "Employers", links: [["Why hire here", "/for-employers"], ["Post an internship", "/register?role=employer"], ["Employer sign in", "/login"]] },
  { title: "Company", links: [["About us", "/p/about"], ["Contact", "/p/contact"], ["FAQ", "/faq"], ["Español", "/es"]] },
  { title: "Legal", links: [["Privacy policy", "/p/privacy"], ["Terms & conditions", "/p/terms"]] },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="space-y-3">
          <Brand light />
          <p className="max-w-xs text-sm leading-relaxed text-white/60">Paid internships and externships in Jersey City and Hudson County, with a clear answer on every application.</p>
          <p className="text-sm text-white/60">
            A{" "}
            <a href="https://www.bhilearning.com/" target="_blank" rel="noopener" className="font-semibold text-white/80 underline hover:text-marigold">
              BHI Learning
            </a>{" "}
            company
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="mb-3 font-display text-[15px] font-semibold text-white">{c.title}</h3>
            <ul className="space-y-2 text-sm">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href!} className="hover:text-marigold">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/50 sm:px-6">© {new Date().getFullYear()} Internships4all. We never charge students to apply.</p>
      </div>
    </footer>
  );
}
