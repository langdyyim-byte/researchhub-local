const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

const getAuthHeader = () => {
  const token = localStorage.getItem("auth_token");
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

const handleResponse = async (response: Response) => {
  if (response.ok) return response;
  const message = await response.text();
  throw new Error(message || `Request failed with status ${response.status}`);
};

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  profile_image?: string | null;
  createdAt: number;
}

export const fetchAllUsers = async (): Promise<AdminUser[]> => {
  const response = await fetch(`${API_BASE}/api/admin/users`, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const changeUserPassword = async (userId: string, newPassword: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/admin/users/${userId}/password`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ password: newPassword })
  });
  await handleResponse(response);
};

export const deleteUser = async (userId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/admin/users/${userId}`, {
    method: "DELETE",
    headers: getAuthHeader()
  });
  await handleResponse(response);
};

export const createAdminAccount = async (email: string, password: string): Promise<{ message: string; adminId: number; email: string }> => {
  const response = await fetch(`${API_BASE}/api/admin/create-admin`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ email, password })
  });
  const validated = await handleResponse(response);
  return validated.json();
};

// ទទួលបានសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ទាំងអស់ (Admin) - Fetch all password change requests (Admin)
// ប្រើសម្រាប់អ្នកគ្រប់គ្រងមើលនិងបម្រើប្រាស់ប៉ុណ្ណោះ - Used by admin to review and process all requests
export const fetchPasswordChangeRequests = async (): Promise<any[]> => {
  const response = await fetch(`${API_BASE}/api/admin/password-change-requests`, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  return validated.json();
};

// ដំណើរការសំណើផ្លាស់ប្តូរពាក្យសម្ងាត់ - Process password change request
// អ្នកគ្រប់គ្រងអាចអនុម័ត (approve) ឬបដិសេធ (reject) សំណើ - Admin can approve or reject request
export const processPasswordChangeRequest = async (requestId: string, action: 'approve' | 'reject'): Promise<{ message: string; status: string; userId: string }> => {
  const response = await fetch(`${API_BASE}/api/admin/password-change-requests/${requestId}`, {
    method: "PUT", // ប្រើ PUT សម្រាប់ការធ្វើបច្ចុប្បន្នភាព - Use PUT for update
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ action }) // បញ្ជូនសកម្មភាព - Send action
  });
  const validated = await handleResponse(response);
  return validated.json();
};
