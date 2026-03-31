const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

export interface User {
  id: string;
  email: string;
  role: string;
  profile_image?: string | null;
  createdAt?: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

const handleResponse = async (response: Response) => {
  if (response.ok) return response;
  
  const text = await response.text();
  let errorMessage = 'An error occurred. Please try again.';
  
  try {
    const json = JSON.parse(text);
    errorMessage = json.message || errorMessage;
  } catch {
    errorMessage = text || errorMessage;
  }
  
  throw new Error(errorMessage);
};

export const registerUser = async (email: string, password: string): Promise<AuthResponse> => {
  const response = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const loginUser = async (email: string, password: string): Promise<AuthResponse> => {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const getTokenFromStorage = (): string | null => {
  return localStorage.getItem("auth_token");
};

export const saveTokenToStorage = (token: string): void => {
  localStorage.setItem("auth_token", token);
};

export const removeTokenFromStorage = (): void => {
  localStorage.removeItem("auth_token");
};

export const decodeToken = (token: string): User | null => {
  try {
    const payload = atob(token.split(".")[1]);
    return JSON.parse(payload);
  } catch {
    return null;
  }
};

const getAuthHeader = () => {
  const token = getTokenFromStorage();
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

export const getUserProfile = async (): Promise<User> => {
  const response = await fetch(`${API_BASE}/api/user/profile`, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const updateUserProfile = async (profile_image: string): Promise<{message: string, profile_image: string}> => {
  const response = await fetch(`${API_BASE}/api/user/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ profile_image })
  });
  const validated = await handleResponse(response);
  return validated.json();
};

// ដាក់ស្នើសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ - Submit password change request
// អ្នកប្រើប្រាស់បញ្ជូនពាក្យសម្ងាត់ចាស់ និងពាក្យសម្ងាត់ថ្មីដែរលូទៅអ្នកគ្រប់គ្រង
// ពេលអ្នកគ្រប់គ្រងអនុម័ត ពាក្យសម្ងាត់នឹងត្រូវបានធ្វើបច្ចុប្បន្នភាព
export const submitPasswordChangeRequest = async (oldPassword: string, newPassword: string): Promise<{message: string, requestId: string}> => {
  const response = await fetch(`${API_BASE}/api/user/password-change-request`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ oldPassword, newPassword })
  });
  const validated = await handleResponse(response);
  return validated.json();
};

// ទទួលបានសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់របស់អ្នកប្រើប្រាស់ - Get user's password change requests
// ពិនិត្យថាមានសំណើដែលកំពុងរង់ចាំ (pending) ឬទេ - Check if there's a pending request
export const getUserPasswordChangeRequests = async (): Promise<any[]> => {
  const response = await fetch(`${API_BASE}/api/user/password-change-requests`, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  return validated.json();
};
