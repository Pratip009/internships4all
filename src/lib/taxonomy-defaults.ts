/** Healthcare roles listed as their own fields. Choosing "Healthcare" also finds these. */
export const HEALTHCARE_FIELDS = [
  "Medical Assistant", "Phlebotomy", "Patient Care Technician", "EKG", "Medical Billing and Coding", "Front Desk",
] as const;

export const DEFAULT_TAXONOMY = {
  category: [
    "Healthcare", ...HEALTHCARE_FIELDS,
    "Software Development", "Data Science", "Design", "Marketing", "Content Writing", "Finance",
    "Human Resources", "Sales", "Operations", "Product Management", "Research", "Law",
  ],
  industry: [
    "Healthcare", "Information Technology", "Fintech", "Edtech", "E-commerce", "Media",
    "Consulting", "Manufacturing", "Non-profit", "Government",
  ],
  location: [
    "Jersey City", "Journal Square, Jersey City", "Downtown, Jersey City", "The Heights, Jersey City",
    "Greenville, Jersey City", "West Side, Jersey City",
    "Hoboken", "Bayonne", "Union City", "West New York", "North Bergen", "Secaucus", "Kearny", "Newark", "Remote",
  ],
} as const;

const isHealthcareField = (c?: string | null) => (HEALTHCARE_FIELDS as readonly string[]).includes(c ?? "");

/** Fields to search when someone picks these: "Healthcare" also covers its roles. */
export const expandFields = (picked: readonly string[]) =>
  picked.includes("Healthcare") ? [...new Set([...picked, ...HEALTHCARE_FIELDS])] : [...picked];

/** The field itself, plus "Healthcare" when it is a healthcare role. */
export const fieldAndParent = (field: string) => (isHealthcareField(field) ? [field, "Healthcare"] : [field]);
