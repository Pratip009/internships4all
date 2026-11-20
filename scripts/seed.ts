/**
 * npm run seed            → admin account, settings, categories, legal pages, FAQs
 * npm run seed -- --demo  → also a verified demo company, listings and a demo student
 * Safe to run repeatedly: existing records are left alone.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User, Settings, Taxonomy, Page, Faq, Company, Internship, StudentProfile } from "../src/lib/models";
import { DEFAULT_TAXONOMY } from "../src/lib/taxonomy-defaults";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI missing (.env.local)");
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User, Settings, Taxonomy, Page, Faq, Company, Internship, StudentProfile].map((m) => m.syncIndexes()));
  console.log("✓ indexes synced");

  const email = (process.env.SEED_ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  if (!email || password.length < 10) throw new Error("Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of 10+ characters");
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
    }
    console.log(`✓ admin exists: ${email}`);
  } else {
    await User.create({ name: "Platform Admin", email, password: await bcrypt.hash(password, 12), role: "admin", emailVerified: new Date(), providers: ["credentials"] });
    console.log(`✓ admin created: ${email}`);
  }

  await Settings.updateOne({ key: "global" }, { $setOnInsert: { key: "global" } }, { upsert: true });

  for (const [kind, names] of Object.entries(DEFAULT_TAXONOMY))
    for (const [i, name] of names.entries()) await Taxonomy.updateOne({ kind, slug: slug(name) }, { $setOnInsert: { kind, name, slug: slug(name), order: i } }, { upsert: true });
  console.log("✓ categories, industries, cities");

  const pages = [
    { slug: "about", title: "About us", body: "## Internships that start careers\n\nWe connect students across India with verified companies offering real, paid work experience.\n\nEvery company is checked by our team, stipends are shown upfront, and students **never** pay to apply." },
    { slug: "contact", title: "Contact", body: "Questions, feedback or a problem with a listing? Email us at **support@yourdomain.com** and we'll reply within two business days.\n\nTo report a listing, use the *Report* link on its page." },
    { slug: "privacy", title: "Privacy policy", body: "_Replace this placeholder with a policy reviewed by your legal adviser before launch._\n\n## What we collect\n\nAccount details, your profile, resumes you upload and applications you send.\n\n## Who sees it\n\nYour profile and resume are shared only with companies you apply to.\n\n## Your choices\n\nYou can edit your profile or delete your account at any time from Settings." },
    { slug: "terms", title: "Terms & conditions", body: "_Replace this placeholder with terms reviewed by your legal adviser before launch._\n\n1. Employers must not charge students any fee.\n2. Listings must describe real roles.\n3. We may remove content or accounts that break these rules." },
  ];
  for (const p of pages) await Page.updateOne({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
  console.log("✓ static pages");

  if (!(await Faq.exists({}))) {
    await Faq.insertMany([
      { question: "Is it free for students?", answer: "Yes. Applying is always free, and companies are not allowed to ask you for money.", audience: "student", order: 0 },
      { question: "How do I know a company is real?", answer: "Our team verifies every company before it can publish. Look for the blue check next to the company name.", audience: "student", order: 1 },
      { question: "Can I use a different resume for each application?", answer: "Yes — when applying, choose “Upload one for this role” to send a tailored PDF.", audience: "student", order: 2 },
      { question: "How long does company verification take?", answer: "Usually one business day. You can draft listings while you wait.", audience: "employer", order: 3 },
    ]);
    console.log("✓ FAQs");
  }

  if (process.argv.includes("--demo")) await demo();
  await mongoose.disconnect();
  console.log("Done.");
}

async function demo() {
  const pw = await bcrypt.hash("DemoPass123", 12);
  const employer =
    (await User.findOne({ email: "employer@demo.internships4all.test" })) ??
    (await User.create({ name: "Riya Kapoor", email: "employer@demo.internships4all.test", password: pw, role: "employer", emailVerified: new Date(), providers: ["credentials"] }));
  const company =
    (await Company.findOne({ owner: employer._id })) ??
    (await Company.create({
      owner: employer._id, name: "Kitebird Labs", slug: "kitebird-labs", tagline: "Tools for small online stores",
      description: "Kitebird Labs builds simple storefront and inventory tools for 20,000+ small sellers across India. Interns ship real features with mentors from day one.",
      website: "https://example.com", industry: "E-commerce", size: "51-200", location: "Bengaluru", contactEmail: "employer@demo.internships4all.test",
      verificationStatus: "approved", verifiedAt: new Date(), featured: true,
    }));
  const in30 = new Date(Date.now() + 30 * 86_400_000);
  const listings = [
    { title: "Frontend Developer Intern", category: "Software Development", skills: ["React", "JavaScript", "CSS"], workMode: "hybrid", location: "Bengaluru", stipend: { paid: true, min: 20000, max: 25000, period: "month" } },
    { title: "Data Analyst Intern", category: "Data Science", skills: ["SQL", "Excel", "Python"], workMode: "remote", location: "Remote", stipend: { paid: true, min: 15000, max: 15000, period: "month" } },
    { title: "Product Design Intern", category: "Design", skills: ["Figma", "User research"], workMode: "onsite", location: "Bengaluru", stipend: { paid: true, min: 18000, max: 22000, period: "month" } },
    { title: "Content Marketing Intern", category: "Marketing", skills: ["Content writing", "SEO", "Social media"], workMode: "remote", location: "Remote", stipend: { paid: true, min: 8000, max: 10000, period: "month" } },
  ];
  for (const l of listings) {
    const s = slug(`${l.title} kitebird labs`);
    if (await Internship.exists({ slug: s })) continue;
    await Internship.create({
      ...l, slug: s, company: company._id, postedBy: employer._id, status: "published", publishedAt: new Date(), deadline: in30, durationMonths: 3, openings: 2,
      summary: `Work with our ${l.category.toLowerCase()} team on features used by thousands of sellers.`,
      description: `You'll join a small team and own real work from your first week. Expect weekly 1:1s with a mentor, code or design reviews, and a demo day at the end.\n\nWe care more about curiosity and follow-through than about your college or grades.`,
      responsibilities: ["Ship scoped tasks every week", "Pair with a mentor on reviews", "Present your work at demo day"],
      requirements: ["Available for 3 months", `Comfortable with ${l.skills[0]}`],
      perks: ["Certificate", "Letter of recommendation", "Flexible hours"],
      questions: [{ prompt: "Share a link to something you've built or written.", required: false, kind: "short" }],
    });
  }
  if (!(await User.exists({ email: "student@demo.internships4all.test" }))) {
    const st = await User.create({ name: "Aarav Sharma", email: "student@demo.internships4all.test", password: pw, role: "student", emailVerified: new Date(), providers: ["credentials"] });
    await StudentProfile.create({ user: st._id, headline: "3rd-year CSE student who likes building for the web", college: "College of Engineering, Pune", location: "Pune", skills: ["React", "JavaScript", "SQL"], completion: 40 });
  }
  console.log("✓ demo data — sign in as employer@demo.internships4all.test or student@demo.internships4all.test (password DemoPass123)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
