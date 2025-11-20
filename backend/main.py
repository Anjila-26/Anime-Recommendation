from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

import pandas as pd
import numpy as np

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from pathlib import Path
import httpx
import asyncio

from schema import RecommendationRequest, AnimeResponse

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load data
data_path = Path(__file__).parent / "data"
anime_df = pd.read_csv(data_path / "anime.csv")
rating_df = pd.read_csv(data_path / "rating.csv")

# Clean data
anime_df = anime_df[anime_df['rating'] != -1]
anime_df = anime_df.dropna(subset=['genre', 'type'])
anime_df['genre'] = anime_df['genre'].fillna('')
anime_df['type'] = anime_df['type'].fillna('')
# Replace NaN ratings with 0
anime_df['rating'] = anime_df['rating'].fillna(0)
# Ensure rating is numeric and valid
anime_df['rating'] = pd.to_numeric(anime_df['rating'], errors='coerce').fillna(0)

# Create content-based recommendation system
anime_df['content'] = anime_df['genre'] + ' ' + anime_df['type']
tfidf = TfidfVectorizer(stop_words='english')
tfidf_matrix = tfidf.fit_transform(anime_df['content'])
cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)



@app.get("/")
def read_root():
    return {"message": "MIRAIWATCH Anime Recommendation API", "status": "active"}

async def fetch_anime_from_jikan(query: str):
    """Fetch anime data from Jikan API if not in dataset"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://api.jikan.moe/v4/anime?q={query}&limit=1",
                timeout=10.0
            )
            if response.status_code == 200:
                data = response.json()
                if data.get('data') and len(data['data']) > 0:
                    anime = data['data'][0]
                    # Extract genres
                    genres = ', '.join([g['name'] for g in anime.get('genres', [])])
                    if not genres:
                        genres = 'Unknown'
                    
                    return {
                        'name': anime.get('title', 'Unknown'),
                        'genre': genres,
                        'type': anime.get('type', 'Unknown'),
                        'rating': anime.get('score', 0.0) or 0.0,
                        'episodes': anime.get('episodes', 0) or 0,
                        'members': anime.get('members', 0) or 0
                    }
    except Exception as e:
        print(f"Error fetching from Jikan API: {e}")
    return None

@app.post("/recommend", response_model=list[AnimeResponse])
async def get_recommendations(request: RecommendationRequest):
    """
    Get anime recommendations based on query.
    Supports:
    - Anime name search
    - Genre-based search
    - Type-based search
    - Falls back to Jikan API if anime not in dataset
    """
    query = request.query.strip().lower()
    limit = min(request.limit, 50)  # Max 50 recommendations
    
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    
    # Search by name first
    name_matches = anime_df[anime_df['name'].str.lower().str.contains(query, na=False)]
    
    if not name_matches.empty:
        # Get the best match
        best_match = name_matches.iloc[0]
        idx = anime_df[anime_df['anime_id'] == best_match['anime_id']].index[0]
        
        # Get similarity scores
        sim_scores = list(enumerate(cosine_sim[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        sim_scores = sim_scores[1:limit+1]  # Exclude the anime itself
        
        anime_indices = [i[0] for i in sim_scores]
        recommendations = anime_df.iloc[anime_indices].copy()
        recommendations['similarity_score'] = [i[1] for i in sim_scores]
        
    else:
        # Search by genre or type
        genre_matches = anime_df[anime_df['genre'].str.lower().str.contains(query, na=False)]
        type_matches = anime_df[anime_df['type'].str.lower().str.contains(query, na=False)]
        
        combined_matches = pd.concat([genre_matches, type_matches]).drop_duplicates()
        
        if combined_matches.empty:
            # Try fetching from Jikan API
            jikan_data = await fetch_anime_from_jikan(request.query)
            
            if jikan_data:
                # Use the fetched data to find similar anime
                # Create a temporary content string from the API data
                api_content = f"{jikan_data['genre']} {jikan_data['type']}"
                
                # Transform the API content using the same TF-IDF vectorizer
                api_tfidf = tfidf.transform([api_content])
                
                # Calculate similarity with all anime in dataset
                api_similarities = cosine_similarity(api_tfidf, tfidf_matrix)[0]
                
                # Get top similar anime
                sim_indices = api_similarities.argsort()[-limit:][::-1]
                recommendations = anime_df.iloc[sim_indices].copy()
                recommendations['similarity_score'] = api_similarities[sim_indices]
            else:
                raise HTTPException(
                    status_code=404, 
                    detail=f"No anime found matching '{request.query}'. Try different keywords or anime titles."
                )
        else:
            # Sort by rating and popularity
            recommendations = combined_matches.sort_values(
                by=['rating', 'members'], 
                ascending=[False, False]
            ).head(limit).copy()
            recommendations['similarity_score'] = 1.0
    
    # Convert to response format
    results = []
    for _, row in recommendations.iterrows():
        # Handle episodes - convert to int, handle "Unknown" or other non-numeric values
        try:
            episodes_val = int(row['episodes']) if pd.notna(row['episodes']) else 0
        except (ValueError, TypeError):
            episodes_val = 0
        
        # Handle rating - ensure it's a valid float
        try:
            rating_val = float(row['rating']) if pd.notna(row['rating']) else 0.0
            # Check if rating is NaN or infinity
            if not (0 <= rating_val <= 10):
                rating_val = 0.0
        except (ValueError, TypeError):
            rating_val = 0.0
        
        # Handle similarity score
        try:
            similarity_val = float(row['similarity_score']) if pd.notna(row['similarity_score']) else 0.0
            # Check if similarity is NaN or infinity
            if not (0 <= similarity_val <= 1):
                similarity_val = 0.0
        except (ValueError, TypeError):
            similarity_val = 0.0
        
        results.append(AnimeResponse(
            anime_id=int(row['anime_id']),
            name=str(row['name']),
            genre=str(row['genre']),
            type=str(row['type']),
            episodes=episodes_val,
            rating=rating_val,
            members=int(row['members']),
            similarity_score=similarity_val
        ))
    
    return results

@app.get("/anime/{anime_id}")
def get_anime_details(anime_id: int):
    """Get details of a specific anime by ID"""
    anime = anime_df[anime_df['anime_id'] == anime_id]
    
    if anime.empty:
        raise HTTPException(status_code=404, detail="Anime not found")
    
    anime_data = anime.iloc[0]
    
    # Handle episodes - convert to int, handle "Unknown" or other non-numeric values
    try:
        episodes_val = int(anime_data['episodes']) if pd.notna(anime_data['episodes']) else 0
    except (ValueError, TypeError):
        episodes_val = 0
    
    return {
        "anime_id": int(anime_data['anime_id']),
        "name": str(anime_data['name']),
        "genre": str(anime_data['genre']),
        "type": str(anime_data['type']),
        "episodes": episodes_val,
        "rating": float(anime_data['rating']),
        "members": int(anime_data['members'])
    }

@app.get("/genres")
def get_genres():
    """Get list of available genres"""
    all_genres = set()
    for genres in anime_df['genre'].dropna():
        all_genres.update([g.strip() for g in genres.split(',')])
    return {"genres": sorted(list(all_genres))}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
