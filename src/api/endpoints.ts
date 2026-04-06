import { ENV } from "../env"
export const API = {
  baseURL: ENV.API_BASE,
  auth: {
    login: '/api/v2/auth/login',
  },
  contracts: {
    list: '/api/v2/contracts',
    upload: '/api/v2/upload/contract',           // multipart
    startRun: (id: string) => `/api/v2/contracts/${id}/runs`,
  },
  runs: {
    get: (runId: string) => `/api/v2/runs/${runId}`,
  },
  briefs: {
    get: (contractId: string) => `/api/v2/contracts/${contractId}/brief`,
  },
  portfolio: {
    summary: '/api/v2/portfolio/summary',
  },
} as const
