import { http } from './http'
import { API } from './endpoints'
import type { LoginRequest, LoginResponse } from './types'

export async function login(req: LoginRequest): Promise<LoginResponse> {
  try {
  // console.log("login 1");
  const { data } = await http.post<LoginResponse>(API.auth.login, req)
  // console.log("login 2");
  return data
  } catch (e: any) {
    console.error(e.message);
    return e;
  }
}

export function setToken(token: string, remember: boolean) {
  const target = remember ? localStorage : sessionStorage
  target.setItem('token', token)
}

export function clearToken() {
  localStorage.removeItem('token')
  sessionStorage.removeItem('token')
}
