export type Role = 'ADMIN' | 'ANALYST' | 'VIEWER'

export type Sector = 'financial_services' | 'municipal' | 'insurance' | 'general'
export type AnalysisMode = 'fast' | 'standard' | 'comprehensive' | 'gallagher_pilot'
export type ExecStatus = 'queued' | 'running' | 'completed' | 'failed'
export type Phase = 'detection' | 'decision' | 'monitoring'

export interface User {
  id: string
  email: string
  role: Role
}

export interface Contract {
  id: string
  name: string
  sector: Sector
  updatedAt: string
}

export interface AnalysisRun {
  id: string
  contractId: string
  status: ExecStatus
  progress: number // 0-100
  phase: Phase
}

export interface Recommendation {
  impact: string      // Financial impact / ROI of fix
  wentWrong: string   // Negative precedent
  worked: string      // Positive precedent
}

export interface PortfolioSummary {
  irr: number
  potentialRecoveriesEUR: number
  activeRisks: number
  riskByVertical: Array<{ label: string; pct: number }>
  unlimitedLiabilityCount: number
  weakCovenants: number
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  role: Role
}

type ApiValueRangePercent = { type: "percent"; min_percent: number; max_percent: number };
type ApiValueRangeCurrency = { type: "currency"; currency: string; min_amount: number; max_amount: number };

export type GraphData = {
  failureRate?: number | null;          // e.g. 34
  failure_rate?: number | null;         // alt key
  erosion?: {
    range?: ApiValueRangePercent | ApiValueRangeCurrency;
  } | null;
  totalClauses?: number;                // e.g. 42
  total_clauses?: number;               // alt key
  fixRequiredPct?: number;              // e.g. 61
  fix_required_pct?: number;            // alt key
  percentClausesMidpoints?:
    | { labels: string[]; values: number[] }
    | Record<string, number>;           // also accept a map
  dominoTrend?:
    | { labels: string[]; values: number[] }
    | Record<string, number>;           // also accept a month->value map
};