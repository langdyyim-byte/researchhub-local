// សេវាកម្មសម្រាប់គ្រប់គ្រងការជូនដំណឹង - Service for managing notifications
// ផ្ត្លូវនូវវិធីសាស្ត្រសម្រាប់ទាក់ទងជាមួយ API ការជូនដំណឹង

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

// ទទួលបានក្បាលការផ្ទៀងផ្ទាត់ - Get authentication header
// សម្រាប់បញ្ជូន token ទៅក្នុងសំណើ
const getAuthHeader = () => {
  const token = localStorage.getItem("auth_token");
  return token ? { "Authorization": `Bearer ${token}` } : {};
};

// គ្រប់គ្រងចម្លើយពី API - Handle API response
// ពិនិត្យកំហុស ហើយបញ្ជូនសារកំហុស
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

// ប្រភេទទិន្នន័យសម្រាប់ការជូនដំណឹង - Type definition for notification
export interface Notification {
  id: string;            // លេខសម្គាល់តេមួយគត់ - Unique identifier
  userId: string;        // ID អ្នកប្រើប្រាស់ - User ID
  type: string;          // ប្រភេទការជូនដំណឹង - Notification type
  title: string;         // ចំណងជើង - Title
  message: string;       // សារ - Message
  isRead: boolean;       // បានអានហើយឬនៅ - Read status
  createdAt: number;     // ពេលបង្កើត - Creation timestamp
  relatedId?: string | null; // ID ធ្នាក់ទង់ - Related ID (optional)
}

// ទទួលបានការជូនដំណឹងទាំងអស់របស់អ្នកប្រើប្រាស់ - Fetch all user's notifications
export const fetchNotifications = async (): Promise<Notification[]> => {
  const response = await fetch(`${API_BASE}/api/notifications`, {
    headers: getAuthHeader() // បញ្ជូនក្បាលផ្ទៀងផ្ទាត់ - Include auth header
  });
  const validated = await handleResponse(response);
  return validated.json();
};

// ទទួលបានចំនួនការជូនដំណឹងដែលមិនទាន់បានអាន - Fetch count of unread notifications
export const fetchUnreadCount = async (): Promise<number> => {
  const response = await fetch(`${API_BASE}/api/notifications/unread-count`, {
    headers: getAuthHeader()
  });
  const validated = await handleResponse(response);
  const data = await validated.json();
  return data.count; // ត្រឡប់ចំនួន - Return count
};

// សម្គាល់ការជូនដំណឹងថាបានអានហើយ - Mark a notification as read
export const markAsRead = async (notificationId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/notifications/${notificationId}/read`, {
    method: "PUT", // ប្រើ PUT សម្រាប់ការធ្វើបច្ចុប្បន្នភាព - Use PUT for update
    headers: getAuthHeader()
  });
  await handleResponse(response);
};

// សម្គាល់ការជូនដំណឹងទាំងអស់ថាបានអានហើយ - Mark all notifications as read
export const markAllAsRead = async (): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/notifications/mark-all-read`, {
    method: "PUT",
    headers: getAuthHeader()
  });
  await handleResponse(response);
};

// លុបការជូនដំណឹងមួយ - Delete a single notification
export const deleteNotification = async (notificationId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/notifications/${notificationId}`, {
    method: "DELETE", // ប្រើ DELETE សម្រាប់ការលុប - Use DELETE for deletion
    headers: getAuthHeader()
  });
  await handleResponse(response);
};

// លុបការជូនដំណឹងទាំងអស់ - Delete all notifications
export const deleteAllNotifications = async (): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/notifications/clear-all`, {
    method: "DELETE",
    headers: getAuthHeader()
  });
  await handleResponse(response);
};
