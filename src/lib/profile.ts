type ProfileLike = {
  headline?: string | null;
  about?: string | null;
  phone?: string | null;
  location?: string | null;
  college?: string | null;
  skills?: string[] | null;
  education?: unknown[] | null;
  experience?: unknown[] | null;
  projects?: unknown[] | null;
  certifications?: unknown[] | null;
  links?: { linkedin?: string | null; github?: string | null; portfolio?: string | null } | null;
  resume?: { url?: string | null } | null;
};

const CHECKS: { key: string; label: string; weight: number; test: (p: ProfileLike, hasPhoto: boolean) => boolean }[] = [
  { key: "photo", label: "Add a profile photo", weight: 8, test: (_p, photo) => photo },
  { key: "headline", label: "Write a one-line headline", weight: 8, test: (p) => !!p.headline?.trim() },
  { key: "about", label: "Tell employers about yourself", weight: 8, test: (p) => (p.about?.trim().length ?? 0) >= 40 },
  { key: "contact", label: "Add your phone and location", weight: 8, test: (p) => !!p.phone && !!p.location },
  { key: "education", label: "Add your education", weight: 14, test: (p) => (p.education?.length ?? 0) > 0 || !!p.college },
  { key: "skills", label: "List at least 3 skills", weight: 14, test: (p) => (p.skills?.length ?? 0) >= 3 },
  { key: "resume", label: "Upload your resume", weight: 18, test: (p) => !!p.resume?.url },
  { key: "projects", label: "Show a project", weight: 10, test: (p) => (p.projects?.length ?? 0) > 0 },
  { key: "experience", label: "Add experience or certifications", weight: 6, test: (p) => (p.experience?.length ?? 0) > 0 || (p.certifications?.length ?? 0) > 0 },
  { key: "links", label: "Link your LinkedIn, GitHub or portfolio", weight: 6, test: (p) => !!(p.links?.linkedin || p.links?.github || p.links?.portfolio) },
];

export function profileCompletion(p: ProfileLike | null | undefined, hasPhoto: boolean) {
  const profile = p ?? {};
  let score = 0;
  const missing: { key: string; label: string }[] = [];
  for (const c of CHECKS) {
    if (c.test(profile, hasPhoto)) score += c.weight;
    else missing.push({ key: c.key, label: c.label });
  }
  return { percent: Math.min(100, score), missing };
}
