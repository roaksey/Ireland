export const contractAnalysisData = {
  "CoreRiskSignals": {
    "RiskLevel": "High",
    "ToxicityScore": 0.42,
    "ROIHaircutRange": "15-25%",
    "ComparableFailureRate": "30%",
    "Verdict": "Amend"
  },
  "ClauseAtlas": [
    {
      "ClauseName": "Universalization & Quality Targets",
      "PlainMeaning": "Must meet government-mandated service rollout & quality obligations",
      "WhyItMatters": "Failure → fines up to R$50M, intervention, or forfeiture",
      "ROIImpact": "10-15%",
      "CollapsePrecedent": "Oi concession insolvency (Brazil, 2016)",
      "FixPrecedent": "Claro renegotiated universalization targets (2020)"
    },
    {
      "ClauseName": "Asset Reversion",
      "PlainMeaning": "At end of concession, all network assets revert to Anatel",
      "WhyItMatters": "No long-term asset retention → capital loss risk",
      "ROIImpact": "20%",
      "CollapsePrecedent": "Argentina YPF telecom disputes",
      "FixPrecedent": "Peru telecom contracts with compensatory payout"
    },
    {
      "ClauseName": "Sanctions",
      "PlainMeaning": "Breaches → fines, intervention, or forfeiture",
      "WhyItMatters": "Regulator discretion creates unpredictable capital calls",
      "ROIImpact": "5-10%",
      "CollapsePrecedent": "Telecom Italia fines in Brazil >R$100M",
      "FixPrecedent": "Vodafone capped regulator fines (EU)"
    },
    {
      "ClauseName": "Insurance & Performance Bond",
      "PlainMeaning": "Must maintain insurance and 10% performance bonds",
      "WhyItMatters": "Ongoing liquidity drag, noncompliance = forfeiture",
      "ROIImpact": "3-5%",
      "CollapsePrecedent": "Nextel Brasil forfeiture threat (2008)",
      "FixPrecedent": "Chile 2015 revised guarantee structures"
    },
    {
      "ClauseName": "Tariff Review & Adjustment",
      "PlainMeaning": "Tariffs may be revised by regulator for imbalance/tax changes",
      "WhyItMatters": "Removes pricing certainty, exposes revenue to politics",
      "ROIImpact": "10-15%",
      "CollapsePrecedent": "Argentina tariff freezes (2002–2015)",
      "FixPrecedent": "Colombia automatic inflation pass-through"
    }
  ],
  "TimelineMetrics": {
    "MonthsToFirstCrisis": "6-12",
    "YearsToStrategicConstraint": "2-4",
    "WarrantyCoveragePeriod": "Annual insurance and bonds",
    "TimeClauseConcerns": "Cure periods 30–120 days; forfeiture follows delays"
  },
  "Vulnerabilities": {
    "CrossDefaults": true,
    "WithdrawalRights": false,
    "AnnualAppropriation": false,
    "RatingDowngradeTriggers": true,
    "RelatedPartyRights": "Prohibited unless disclosed",
    "Curtailment": false,
    "MarginCollateralCalls": true
  },
  "ConcernsRedundancies": {
    "Conflicts": "Sanctions vs arbitration",
    "Redundancies": "Tariff adjustment overlaps with tariff review",
    "CapitalStrain": "10% performance bond",
    "LiquidityTriggers": "Daily compounding fines at 0.33% for late payments"
  },
  "TaxExposure": {
    "RiskOfChange": "10-15% haircut",
    "ExposureType": ["VAT/GST", "Telecom surcharges", "Cross-subsidies"],
    "Precedent": "Brazil tariff reviews tied to ICMS tax changes"
  },
  "PortfolioContext": {
    "HighCriticalRiskPercentage": "40%",
    "FrequentToxicClauses": ["Asset Reversion", "Universalization", "Regulator Fines"],
    "TotalValueAtRisk": "Billions",
    "SectorExposure": "Telecom concessions, LatAm"
  },
  "GraphOutputs": {
    "Heatmap": "Contract Risk = High",
    "Histogram": "6-12 months to first crisis",
    "BarChart": "ROI haircut 15-25%",
    "PieChart": {
      "AssetReversion": "30%",
      "Sanctions": "25%",
      "TariffReview": "20%",
      "Insurance": "15%",
      "Universalization": "10%"
    },
    "LineChart": "Rising intervention risk toward 2025"
  },
  "Recommendations": {
    "ImmediateActions": [
      "Stress-test with 20% ROI haircut",
      "Secure long-term insurance and bonds",
      "Prepare mitigation fund for fines"
    ],
    "NegotiationLevers": [
      "Cap fines (Clause 26)",
      "Seek payout at asset reversion (Clause 23)",
      "Request tariff pass-through for inflation/taxes (Clauses 12–13)"
    ],
    "BoardDecisionPoints": [
      "Accept or reject asset reversion without indemnity",
      "Tolerate fines up to R$50M?",
      "Proceed only if tariff protections are negotiated"
    ]
  }
}
