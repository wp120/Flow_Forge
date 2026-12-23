export type BackendStatus = "waking" | "ready" | "unavailable";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  companyId: string;
  companyName?: string | null;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "INACTIVE";
  department: string | null;
  isDemo: boolean;
};

export type AuthResponse = {
  user: CurrentUser;
  message?: string;
};
