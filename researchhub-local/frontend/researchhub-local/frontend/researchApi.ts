import { ResearchItem } from "./types";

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

export const fetchResearchItems = async (filters?: {
  search?: string;
  tag?: string;
  type?: string;
  dateFrom?: number;
  dateTo?: number;
}): Promise<ResearchItem[]> => {
  let url = `${API_BASE}/api/research`;
  if (filters) {
    const params = new URLSearchParams();
    if (filters.search) params.append("search", filters.search);
    if (filters.tag) params.append("tag", filters.tag);
    if (filters.type) params.append("type", filters.type);
    if (filters.dateFrom) params.append("dateFrom", filters.dateFrom.toString());
    if (filters.dateTo) params.append("dateTo", filters.dateTo.toString());
    if (params.toString()) url += "?" + params.toString();
  }
  const response = await fetch(url, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const createResearchItem = async (item: ResearchItem): Promise<ResearchItem> => {
  const response = await fetch(`${API_BASE}/api/research`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(item)
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const updateResearchItem = async (id: string, item: Omit<ResearchItem, 'id' | 'createdAt'>): Promise<ResearchItem> => {
  const response = await fetch(`${API_BASE}/api/research/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(item)
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const deleteResearchItem = async (id: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/research/${id}`, { 
    method: "DELETE",
    headers: getAuthHeader()
  });
  await handleResponse(response);
};

export const fetchTrashedItems = async (): Promise<ResearchItem[]> => {
  const response = await fetch(`${API_BASE}/api/research/trash`, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  return validated.json();
};

export const moveToTrash = async (id: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/research/${id}/trash`, {
    method: "PUT",
    headers: getAuthHeader()
  });
  await handleResponse(response);
};

export const restoreFromTrash = async (id: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/research/${id}/restore`, {
    method: "PUT",
    headers: getAuthHeader()
  });
  await handleResponse(response);
};
