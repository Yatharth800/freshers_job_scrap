// Run:  npx tsx scripts/demo-test.ts
// Feeds fake jobs (in each site's own field style) through the same filtering
// code the web app uses, so you can see the logic work without spending credits.
import { processItems, type RawItem } from "../lib/process";

const items: RawItem[] = [
  { _source: "linkedin", title: "React.js Developer (Fresher)", companyName: "Demo Tech", location: "Jaipur, Rajasthan, India", jobUrl: "https://example.com/1", seniorityLevel: "Entry level", descriptionText: "Freshers welcome. React, Next.js, Node.js and PostgreSQL. Git." },
  { _source: "linkedin", title: "Senior Full Stack Engineer", companyName: "Big", location: "Bengaluru, India", seniorityLevel: "Mid-Senior level", descriptionText: "8+ years" },
  { _source: "linkedin", title: "Frontend Intern", companyName: "S1", location: "London, United Kingdom" },
  { _source: "naukri", jobTitle: "Full Stack Developer - Fresher", companyName: "Demo Tech", locations: [{ name: "Jaipur" }], jdURL: "/job-listings-1", experienceText: "0-1 Yrs", salary: "3-4 Lacs PA", keySkills: "React, Node.js, SQL, JavaScript" },
  { _source: "naukri", jobTitle: "Software Engineer", companyName: "Mid", locations: ["Pune"], experienceText: "4-6 Yrs" },
  { _source: "indeed", title: "Web Developer Intern", company: "Pixel", location: "Pune, Maharashtra, India", job_url: "https://example.com/4", job_type: "internship", min_amount: 10000, max_amount: 15000, currency: "INR", interval: "monthly", description: "Internship. HTML, CSS, JavaScript, React." },
  { _source: "glassdoor", title: "React.js Developer (Fresher)", company: "Demo Tech", location: "Jaipur, India", job_url: "https://example.com/5", description: "duplicate of the LinkedIn job" },
  { _source: "wellfound", title: "Junior Frontend Engineer", companyName: "Seed", location: "Bangalore, India", url: "/jobs/789", description: "React, TypeScript. 0-2 years." },
  { _source: "wellfound", title: "Software Engineer", companyName: "US Startup", location: "New York, NY", url: "/jobs/9" },
];

const { jobs, stats } = processItems(items);
console.log(stats);
for (const j of jobs) {
  console.log(j.score, "|", j.title, "|", j.location, "|", j.category, "|", j.sources.join("+"), "|", j.link, "|", j.salary);
}
