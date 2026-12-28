import type { ParsedResume, ResumeFeedback } from "./schema";

/** Rule-based fallback parser, used when no AI key is configured or the AI call fails. */

const SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express", "Angular", "Vue", "HTML", "CSS", "Tailwind CSS", "Bootstrap", "Redux",
  "Python", "Django", "Flask", "FastAPI", "Java", "Spring Boot", "Kotlin", "Swift", "C", "C++", "C#", ".NET", "Go", "Rust", "PHP", "Laravel", "Ruby",
  "SQL", "MySQL", "PostgreSQL", "MongoDB", "Firebase", "Redis", "GraphQL", "REST APIs", "Docker", "Kubernetes", "AWS", "Azure", "Google Cloud", "Linux", "Git", "GitHub",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "scikit-learn", "Pandas", "NumPy", "Data Analysis", "Data Visualization", "Power BI", "Tableau", "Excel", "Statistics", "NLP", "Computer Vision", "R",
  "Figma", "Adobe XD", "Photoshop", "Illustrator", "Canva", "UI Design", "UX Research", "Wireframing", "Prototyping",
  "Flutter", "React Native", "Android", "iOS",
  "SEO", "Content Writing", "Copywriting", "Social Media Marketing", "Digital Marketing", "Google Analytics", "Email Marketing",
  "Accounting", "Tally", "Financial Analysis", "Financial Modeling", "Recruitment", "Sales", "Business Development", "Market Research", "Project Management", "Agile",
  "Communication", "Public Speaking", "AutoCAD", "SolidWorks", "MATLAB", "Arduino", "IoT", "Blockchain", "Cybersecurity",
];

const DEGREES = /\b(B\.?\s?Tech|B\.?\s?E\.?|M\.?\s?Tech|BCA|MCA|B\.?\s?Sc|M\.?\s?Sc|BBA|MBA|B\.?\s?Com|M\.?\s?Com|B\.?\s?A\.?|M\.?\s?A\.?|Ph\.?\s?D|Diploma|Class\s?(XII|X|12|10)|12th|10th|Higher Secondary|Senior Secondary|Bachelor[^,\n]*|Master[^,\n]*)\b/i;
const HEADINGS = /^(education|academic|experience|work experience|internships?|projects?|skills|technical skills|certifications?|courses|achievements|awards|extra[- ]?curricular|summary|objective|profile|languages|interests|hobbies|positions? of responsibility)\b/i;

function sections(text: string) {
  const out: Record<string, string[]> = { head: [] };
  let cur = "head";
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const h = line.replace(/[:\-–|]+$/, "").trim();
    if (h.length < 40 && HEADINGS.test(h)) {
      const k = h.toLowerCase();
      cur = /edu|academic/.test(k) ? "education" : /experience|internship|responsib/.test(k) ? "experience" : /project/.test(k) ? "projects" : /skill/.test(k) ? "skills" : /cert|course/.test(k) ? "certifications" : /achiev|award/.test(k) ? "achievements" : /summary|objective|profile/.test(k) ? "summary" : "other";
      out[cur] ??= [];
      continue;
    }
    (out[cur] ??= []).push(line);
  }
  return out;
}

const bullet = (l: string) => l.replace(/^[•●▪\-*–·]\s*/, "").trim();

export function basicParse(text: string): ParsedResume {
  const sec = sections(text);
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "";
  const phone = text.match(/(?<!\d)(?:\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/)?.[0]?.replace(/[^\d+]/g, "") ?? "";
  const url = (rx: RegExp) => {
    const m = text.match(rx)?.[0];
    return m ? (m.startsWith("http") ? m : `https://${m}`) : "";
  };
  const linkedin = url(/(https?:\/\/)?(www\.)?linkedin\.com\/in\/[\w-]+\/?/i);
  const github = url(/(https?:\/\/)?(www\.)?github\.com\/[\w-]+\/?/i);
  // Match longer skills first and remove them, so "Tailwind CSS" doesn't also count as "CSS". Ignore URLs.
  let work = text.toLowerCase().replace(/\S*(https?:\/\/|www\.|\.com\/)\S*/g, " ");
  const skills: string[] = [];
  for (const skill of [...SKILLS].sort((a, b) => b.length - a.length)) {
    const rx = new RegExp(`(^|[^a-z0-9+#.])${skill.toLowerCase().replace(/[.+#]/g, "\\$&")}(?=$|[^a-z0-9+#])`, "gi");
    if (rx.test(work)) {
      skills.push(skill);
      work = work.replace(rx, "$1 ");
    }
  }
  skills.sort((a, b) => SKILLS.indexOf(a) - SKILLS.indexOf(b));

  const education: ParsedResume["education"] = [];
  const eduLines = sec.education ?? [];
  const INST = /(institute|university|college|school|iit|nit|iiit|vidyalaya|academy)/i;
  for (let i = 0; i < eduLines.length; i++) {
    const line = eduLines[i]!;
    const deg = line.match(DEGREES);
    if (!deg) continue;
    const prev = eduLines[i - 1] ?? "";
    const prevIsOwn = prev && !DEGREES.test(prev) && INST.test(prev); // institution on the line above
    const ctx = prevIsOwn ? `${prev} ${line}` : line;
    const years = [...ctx.matchAll(/\b(19|20)\d{2}\b/g)].map((m) => Number(m[0]));
    const inLine = line.split(/[,|–—]/).map((x) => x.trim()).find((x) => INST.test(x));
    const institution = inLine ?? (prevIsOwn ? prev : line.split(/[,|–—]/)[0]!);
    const grade = (line.match(/\d{1,2}\.\d{1,2}\s*(\/\s*10)?|\b\d{2}(\.\d+)?\s?%/)?.[0] ?? "").trim();
    education.push({
      institution: bullet(institution).slice(0, 160),
      degree: deg[0].trim(),
      field: (line.match(/\bin\s+([A-Za-z &]+)/)?.[1] ?? "").trim().slice(0, 120),
      startYear: years.length > 1 ? Math.min(...years) : undefined,
      endYear: years.length ? Math.max(...years) : undefined,
      grade,
    });
  }

  const projects = (sec.projects ?? [])
    .filter((l) => !/^[•●▪\-*–·]/.test(l) && l.length < 90)
    .slice(0, 6)
    .map((l) => ({ title: l.split(/[|–—:]/)[0]!.trim(), link: l.match(/https?:\/\/\S+/)?.[0] ?? "", description: "" }))
    .filter((p) => p.title.length > 2);

  const name = (sec.head ?? []).find((l) => /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(l) && l.split(" ").length <= 4) ?? "";

  return {
    name,
    headline: "",
    about: (sec.summary ?? []).join(" ").slice(0, 600),
    email,
    phone: phone.slice(0, 20),
    location: "",
    links: { linkedin, github, portfolio: "" },
    skills,
    education: education.slice(0, 6),
    experience: [],
    projects,
    certifications: (sec.certifications ?? []).slice(0, 8).map((l) => ({ name: bullet(l).slice(0, 160), issuer: "", year: undefined })),
    achievements: (sec.achievements ?? []).slice(0, 8).map((l) => bullet(l).slice(0, 300)),
  };
}

export function basicFeedback(text: string, p: ParsedResume): ResumeFeedback {
  const improvements: string[] = [];
  const strengths: string[] = [];
  let score = 40;
  if (p.email && p.phone) { score += 8; } else improvements.push("Add your email and phone number at the top.");
  if (p.links.linkedin || p.links.github) { score += 6; strengths.push("Includes professional profile links."); } else improvements.push("Add your LinkedIn or GitHub link.");
  if (p.skills.length >= 6) { score += 12; strengths.push(`Lists ${p.skills.length} concrete skills.`); } else improvements.push("List more specific skills and tools (languages, software, frameworks).");
  if (p.projects.length) { score += 12; strengths.push("Shows projects you've worked on."); } else improvements.push("Add 2–3 projects with what you built and the result.");
  if (/\d+%|\d+\+|\b\d{2,}\s(users|students|customers|downloads)/i.test(text)) score += 10;
  else improvements.push("Quantify impact — numbers like users, percentages or time saved stand out.");
  const words = text.split(/\s+/).length;
  if (words > 900) improvements.push("Trim it to one page — internship resumes work best short.");
  else if (words < 150) improvements.push("Your resume looks very short; add detail on projects and coursework.");
  else score += 8;
  return { score: Math.min(95, score), strengths: strengths.slice(0, 3), improvements: improvements.slice(0, 5) };
}
