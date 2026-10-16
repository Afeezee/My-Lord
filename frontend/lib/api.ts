import axios from "axios";

// Render's Blueprint passes the backend as a bare hostname (no scheme) via
// `fromService.property: host`, so default to https:// when none is given.
const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_URL = /^https?:\/\//.test(RAW_API_URL)
  ? RAW_API_URL
  : `https://${RAW_API_URL}`;

const client = axios.create({ baseURL: API_URL, timeout: 60000 });

// Auth token is attached to every request when present.
let authToken: string | null = null;
export function setAuthToken(token: string | null) {
  authToken = token;
}
client.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

export interface AdvisoryResult {
  advisory: string;
  detected_case_type: string;
  sources: string[];
  session_id: string;
  query_id: string;
}

export interface Lawyer {
  id: string;
  full_name: string;
  entity_type: "organisation" | "lawyer";
  state: string;
  city: string;
  address?: string | null;
  nationwide: boolean;
  website?: string | null;
  specialisations: string[];
  years_experience: number;
  rating: number;
  bio: string;
  contact: { email: string; phone: string };
}

export interface RegisterLawyerInput {
  full_name: string;
  email?: string;
  phone?: string;
  state: string;
  city?: string;
  bar_number?: string;
  specialisations: string[];
  years_experience?: number;
  bio?: string;
}

export interface LawyerResult {
  lawyers: Lawyer[];
  state_match: boolean;
  total_found: number;
  note: string | null;
}

export async function queryLegalAdvisory(
  query: string,
  state: string,
  sessionId?: string
): Promise<AdvisoryResult> {
  const { data } = await client.post("/api/query", {
    query,
    state,
    session_id: sessionId,
  });
  return data;
}

export async function getLawyerRecommendations(
  caseType: string,
  state?: string,
  limit = 3
): Promise<LawyerResult> {
  const { data } = await client.get("/api/lawyers", {
    params: { case_type: caseType, state: state || undefined, limit },
  });
  return data;
}

export async function submitFeedback(
  queryId: string,
  helpful: boolean,
  comment?: string
): Promise<void> {
  await client.post("/api/feedback", {
    query_id: queryId,
    helpful,
    comment,
  });
}

export async function registerLawyer(
  input: RegisterLawyerInput
): Promise<{ status: string; message: string }> {
  const { data } = await client.post("/api/register-lawyer", input);
  return data;
}

// ── Auth & history ───────────────────────────────────────────────
export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface HistoryItem {
  id: string;
  query: string;
  case_type: string;
  state: string | null;
  advisory: string;
  sources: string[];
  created_at: string | null;
}

export async function signup(
  name: string,
  email: string,
  password: string
): Promise<AuthResult> {
  const { data } = await client.post("/api/auth/signup", { name, email, password });
  return data;
}

export async function login(
  email: string,
  password: string
): Promise<AuthResult> {
  const { data } = await client.post("/api/auth/login", { email, password });
  return data;
}

export async function getHistory(): Promise<HistoryItem[]> {
  const { data } = await client.get("/api/history");
  return data.history;
}
