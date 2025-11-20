const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function getRecommendations(query: string, limit: number = 10) {
  const response = await fetch(`${API_BASE_URL}/recommend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, limit }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to get recommendations");
  }

  return response.json();
}

export async function getAnimeDetails(animeId: number) {
  const response = await fetch(`${API_BASE_URL}/anime/${animeId}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to get anime details");
  }

  return response.json();
}

export async function getGenres() {
  const response = await fetch(`${API_BASE_URL}/genres`);

  if (!response.ok) {
    throw new Error("Failed to get genres");
  }

  return response.json();
}
