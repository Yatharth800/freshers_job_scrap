export type Source = "linkedin" | "naukri" | "indeed" | "wellfound";

export interface RunRef {
  runId: string;
  source: Source;
  label: string;
}

export interface RunStatus extends RunRef {
  status: string; // READY | RUNNING | SUCCEEDED | FAILED | ABORTED | TIMED-OUT ...
}

export interface Job {
  source: string;
  title: string;
  company: string;
  location: string;
  link: string;
  posted: string;
  experience: string;
  salary: string;
  jobType: string;
  skills: string;
  description: string;
  score: number;
  matchedSkills: string;
  category: "Internship" | "Fresher / Entry" | "Other";
  sources: string[];
}

export interface Stats {
  raw: number;
  withTitle: number;
  india: number;
  fresherFriendly: number;
  unique: number;
}
