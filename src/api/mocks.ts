import type { PortfolioSummary, Contract, Recommendation } from './types'

export const MOCK_PORTFOLIO: PortfolioSummary = {
  irr: 18.9,
  potentialRecoveriesEUR: 2_400_000,
  activeRisks: 7,
  riskByVertical: [
    { label: 'Fintech', pct: 33 },
    { label: 'Bio', pct: 22 },
    { label: 'AI Infra', pct: 18 },
    { label: 'Other', pct: 27 },
  ],
  unlimitedLiabilityCount: 3,
  weakCovenants: 2,
}

export const MOCK_CONTRACTS: Contract[] = [
  { id: 'c1', name: 'LPA — Growth Fund I', sector: 'general', updatedAt: '2025-09-02' },
  { id: 'c2', name: 'Term Sheet — BlueFin', sector: 'financial_services', updatedAt: '2025-08-30' },
  { id: 'c3', name: 'SAFE — SeedCo', sector: 'general', updatedAt: '2025-08-25' },
]

const picks = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]

export function randomRecommendation(): Recommendation {
  const impact = [
    'Exposure concentrated in a single counterparty; ROI of fix ~12–18% over 12 months.',
    'Risk exposure reduced by tightening cure periods; ROI 9–14% after renegotiation.',
    'Cap indemnities at 1.0x fees; downside reduction 35% and ROI 8–12%.',
    'Introduce FX collar; reduces variance 22% with ROI 6–9%.',
  ]
  const wentWrong = [
    'Broad cross-default triggered via supplier invoice dispute.',
    'Unlimited liability clause pierced insurance coverage.',
    'Weak termination-for-convenience led to abrupt revenue loss in Q3.',
    'Missing notice periods caused auto-renewal at poor terms.',
  ]
  const worked = [
    'Indemnity cap + carve-outs preserved coverage; dispute settled within cap.',
    'Materiality thresholds prevented immaterial breaches from cascading.',
    'Rebate schedule with KPIs — cash recovered within 60 days.',
    'Extended cure period/staged remedies avoided cross-default at HoldCo.',
  ]
  return { impact: picks(impact), wentWrong: picks(wentWrong), worked: picks(worked) }
}
