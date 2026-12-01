import type { Source } from "./types";

export const ALL_SOURCES: Source[] = ["linkedin", "naukri", "indeed", "wellfound"];

export const SOURCE_LABELS: Record<Source, string> = {
  linkedin: "LinkedIn",
  naukri: "Naukri",
  indeed: "Indeed + Glassdoor",
  wellfound: "Wellfound",
};

export const DEFAULT_KEYWORDS = [
  "react developer fresher",
  "full stack developer fresher",
  "frontend developer intern",
  "web developer intern",
  "software engineer fresher",
];

export const WELLFOUND_ROLES = [
  "software engineer",
  "frontend developer",
  "full stack developer",
  "react developer",
];

export const MULTIBOARD_SITES = ["indeed", "glassdoor"];
export const LOCATION = "India";
export const MAX_TOTAL_RUNS = 20; // safety cap so one click can't start 100 scrapers

export const MAX_EXPERIENCE_YEARS = 2;
export const EXCLUDE_TITLE_WORDS = [
  "senior", "sr", "lead", "principal", "staff", "manager", "architect",
  "head", "director", "vp", "chief", "cto",
];
export const EXCLUDE_LEVEL_WORDS = ["mid-senior", "senior", "director", "executive"];

export const MY_SKILLS = [
  "react", "next.js", "nextjs", "node", "express", "typescript", "javascript",
  "postgresql", "postgres", "sql", "mysql", "python", "supabase", "docker",
  "git", "rest api", "html", "css",
];
export const PREFERRED_CITIES = ["jaipur", "remote", "work from home", "hybrid"];

export const INDIA_TERMS = [
  "india", "bengaluru", "bangalore", "hyderabad", "pune", "mumbai", "navi mumbai",
  "thane", "delhi", "new delhi", "gurgaon", "gurugram", "noida", "greater noida",
  "ghaziabad", "faridabad", "chennai", "kolkata", "ahmedabad", "surat", "vadodara",
  "jaipur", "jodhpur", "udaipur", "kota", "indore", "bhopal", "nagpur", "nashik",
  "kochi", "cochin", "thiruvananthapuram", "trivandrum", "kozhikode", "coimbatore",
  "madurai", "chandigarh", "mohali", "panchkula", "lucknow", "kanpur", "patna",
  "ranchi", "bhubaneswar", "visakhapatnam", "vijayawada", "mysuru", "mysore",
  "mangalore", "hubli", "dehradun", "guwahati", "itanagar", "raipur",
  "maharashtra", "karnataka", "rajasthan", "tamil nadu", "telangana", "kerala",
  "uttar pradesh", "madhya pradesh", "gujarat", "haryana", "west bengal",
  "odisha", "bihar", "andhra pradesh", "assam", "arunachal pradesh", "uttarakhand",
];
