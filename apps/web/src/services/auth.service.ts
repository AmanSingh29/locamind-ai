import { apiClient } from "@/utils/apiClient";
import type {
  AuthResponseData,
  LoginPayload,
  RegisterPayload,
  User,
} from "@/types/auth";

export async function loginApi(
  payload: LoginPayload,
): Promise<AuthResponseData> {
  const res = await apiClient<AuthResponseData>("/api/v1/auth/login", {
    method: "POST",
    body: payload,
    skipAuth: true,
  });

  if (!res.data) {
    throw new Error("Invalid login response from server");
  }

  return res.data;
}

export async function registerApi(
  payload: RegisterPayload,
): Promise<AuthResponseData> {
  const res = await apiClient<AuthResponseData>("/api/v1/auth/register", {
    method: "POST",
    body: payload,
    skipAuth: true,
  });

  if (!res.data) {
    throw new Error("Invalid registration response from server");
  }

  return res.data;
}

export async function getMeApi(): Promise<User> {
  const res = await apiClient<User>("/api/v1/auth/me", {
    method: "POST",
  });

  if (!res.data) {
    throw new Error("Unable to fetch user profile");
  }

  return res.data;
}
