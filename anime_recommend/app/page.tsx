"use client";

import { useState } from "react";
import Image from "next/image";

interface Anime {
  anime_id: number;
  name: string;
  genre: string;
  type: string;
  episodes: number;
  rating: number;
  members: number;
  similarity_score: number;
  image_url?: string;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [recommendations, setRecommendations] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [currentLimit, setCurrentLimit] = useState(10);
  const [lastQuery, setLastQuery] = useState("");

  const handleRecommend = async (appendMode = false) => {
    if (!query.trim()) {
      setError("Please enter an anime name or genre");
      return;
    }

    if (appendMode) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError("");
      setRecommendations([]);
      setCurrentLimit(10);
    }
    
    setLastQuery(query);

    try {
      const limitToFetch = appendMode ? currentLimit + 6 : 10;
      
      const response = await fetch("http://localhost:8000/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query, limit: limitToFetch }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to get recommendations");
      }

      const data = await response.json();
      
      if (appendMode) {
        setCurrentLimit(limitToFetch);
      }
      
      // Set recommendations first (with placeholders)
      setRecommendations(data);
      
      // Fetch images for each anime from Jikan API with delay to avoid rate limiting
      const animeWithImages = [];
      for (let i = 0; i < data.length; i++) {
        const anime = data[i];
        try {
          // Add delay between requests (Jikan API rate limit)
          if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          
          const jikanResponse = await fetch(
            `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(anime.name)}&limit=1`,
            { cache: 'no-store' }
          );
          
          if (jikanResponse.ok) {
            const jikanData = await jikanResponse.json();
            
            if (jikanData.data && jikanData.data.length > 0) {
              animeWithImages.push({
                ...anime,
                image_url: jikanData.data[0].images.jpg.large_image_url || jikanData.data[0].images.jpg.image_url
              });
            } else {
              animeWithImages.push(anime);
            }
          } else {
            animeWithImages.push(anime);
          }
        } catch (error) {
          console.error(`Failed to fetch image for ${anime.name}:`, error);
          animeWithImages.push(anime);
        }
        
        // Update recommendations progressively as images load
        setRecommendations([...animeWithImages, ...data.slice(i + 1)]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleLoadMore = () => {
    handleRecommend(true);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleRecommend();
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ backgroundColor: '#11110F' }}>
      {/* Header Image - Fixed height 454px */}
      <div className="relative w-full" style={{ height: '350px' }}>
        <Image
          src="/Header.png"
          alt="Anime collage background"
          fill
          className="object-cover"
          priority
        />
        {/* Gradient overlay to blend image with background */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#11110F]" 
             style={{ 
               background: 'linear-gradient(to bottom, transparent 0%, transparent 0%, #11110F 100%)' 
             }} 
        />
      </div>

      {/* Content - Centered below header */}
      <div className="relative flex flex-col items-center px-4 -mt-32">
        {/* Title and Subtitle on black background */}
        <div className="text-center mb-12">
          <h1 className="text-8xl md:text-8xl font-oughter mb-2 tracking-wide" style={{ letterSpacing: '0.05em' }}>
            <span className="text-[#DC2626]">MIRAI</span>
            <span className="text-white">WATCH</span>
          </h1>
          <p className="text-white text-xl md:text-2xl font-inter tracking-wide">
            your favorite recommendation system
          </p>
        </div>

        {/* White floating card with label and input box */}
        <div className="w-full max-w-4xl mb-10">
          <div className="bg-white rounded-3xl shadow-2xl p-12 px-14" style={{
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5), 0 0 100px rgba(255, 255, 255, 0.1)',
            border: '3px solid #DC2626'
          }}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="What kind of recommendation you will like?"
              className="w-full px-0 py-2 border-0 focus:outline-none text-gray-800 text-lg bg-transparent font-oughter placeholder:text-gray-300"
              disabled={loading}
            />
          </div>
        </div>

        {/* Button using Btn.svg */}
        <button
          onClick={() => handleRecommend(false)}
          disabled={loading}
          className="relative disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
        >
          <Image
            src="/Btn.svg"
            alt="Recommend button"
            width={200}
            height={80}
            className="w-auto h-auto"
          />
          <span className="absolute inset-0 flex items-center justify-center text-white font-bold text-xl font-inter">
            {loading ? "Searching..." : "Recommend"}
          </span>
        </button>

        {/* Error Message */}
        {error && (
          <div className="w-full max-w-3xl mb-6">
            <div className="bg-red-500/90 backdrop-blur-sm text-white px-6 py-4 rounded-lg shadow-lg">
              <p className="font-medium">{error}</p>
            </div>
          </div>
        )}

        {/* Recommendations Grid */}
        {recommendations.length > 0 && (
          <div className="w-full max-w-6xl mb-12 mt-8">
            <h2 className="text-3xl font-bold text-white mb-6 text-center font-oughter">
              Recommended Anime
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendations.map((anime) => (
                <div
                  key={anime.anime_id}
                  className="rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl hover:scale-105 transition-all duration-300"
                  style={{ backgroundColor: '#D9D9D9' }}
                >
                  {/* Anime Image */}
                  <div className="relative h-64 w-full bg-gradient-to-br from-red-100 to-red-50 overflow-hidden">
                    <img
                      src={anime.image_url || `https://placehold.co/400x600/DC2626/FFFFFF?text=${encodeURIComponent(anime.name.slice(0, 20))}`}
                      alt={anime.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://placehold.co/400x600/DC2626/FFFFFF?text=${encodeURIComponent(anime.name.slice(0, 20))}`;
                      }}
                    />
                    {/* Rating Badge */}
                    <div className="absolute top-3 right-3 bg-yellow-500 text-white px-3 py-1 rounded-full flex items-center gap-1 font-bold shadow-lg font-[family-name:var(--font-alkatra)]">
                      <span className="text-sm">★</span>
                      <span className="text-sm">{anime.rating.toFixed(1)}</span>
                    </div>
                  </div>

                  {/* Anime Details */}
                  <div className="p-5">
                    <h3 className="text-2xl font-bold text-gray-800 mb-2 line-clamp-2 min-h-[3.5rem] font-[family-name:var(--font-roboto-mono)] uppercase">
                      {anime.name}
                    </h3>
                    
                    <div className="space-y-1 text-sm font-[family-name:var(--font-alkatra)] mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-800 italic">Genre:</span>
                        <div className="flex flex-wrap gap-1 font-[family-name:var(--font-akshar)]">
                          {anime.genre.split(',').slice(0, 4).map((genre, idx) => (
                            <span key={idx} className="text-gray-800 font-semibold uppercase text-xs">
                              {genre.trim()}{idx < Math.min(anime.genre.split(',').length - 1, 3) ? ',' : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-800 italic">Rating:</span>
                          <span className="text-gray-800 font-semibold">{anime.rating.toFixed(1)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-800 italic">Type:</span>
                          <span className="text-gray-800 font-semibold">{anime.type}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-gray-800 italic">Episodes</span>
                        <span className="text-gray-800 font-semibold">{anime.episodes || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Divider Line */}
                    <div className="border-t border-gray-400 my-2"></div>

                    {/* Members Count */}
                    <div>
                      <p className="text-sm text-gray-800 font-[family-name:var(--font-alkatra)]">
                        {anime.members.toLocaleString()} <span className="italic">Members</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Load More Button */}
            {!loading && recommendations.length > 0 && currentLimit < 50 && (
              <div className="flex justify-center mt-8">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="bg-[#DC2626] hover:bg-[#B91C1C] text-white font-bold py-3 px-8 rounded-full transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed font-inter text-lg shadow-lg"
                >
                  {loadingMore ? "Loading..." : "Load More"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-red-600 border-t-transparent"></div>
            <p className="text-white mt-4">Finding perfect anime for you...</p>
          </div>
        )}
      </div>
    </div>
  );
}
