export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  isActive?: boolean;
  isVerified?: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponseData {
  user: User;
  token: string;
}
