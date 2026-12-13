const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5001/api`;

export async function getMenu() {
  const response = await fetch(`${API_URL}/menu`);
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Failed to load menu");
  }

  return data.menu;
}