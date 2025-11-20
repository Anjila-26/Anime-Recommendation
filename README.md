# MIRAIWATCH - Anime Recommendation System

A full-stack anime recommendation system with a beautiful UI and intelligent recommendation engine.

![MIRAIWATCH](https://img.shields.io/badge/MIRAIWATCH-Anime%20Recommendations-red)

## Features

- 🎯 **Content-Based Recommendations**: Get anime recommendations based on your favorite shows
- 🔍 **Smart Search**: Search by anime name, genre, or type
- ⭐ **Rating System**: View ratings and popularity metrics
- 🎨 **Beautiful UI**: Stunning MIRAIWATCH design with anime-themed interface
- 🚀 **Fast API**: Built with FastAPI for high-performance recommendations
- 📱 **Responsive**: Works perfectly on all devices

## Tech Stack

### Frontend
- **Next.js 15** - React framework
- **TypeScript** - Type-safe code
- **Tailwind CSS** - Utility-first styling

### Backend
- **FastAPI** - Modern Python web framework
- **Pandas** - Data manipulation
- **Scikit-learn** - Machine learning for recommendations
- **Uvicorn** - ASGI server

## Getting Started

### Prerequisites
- Node.js 18+ and npm/yarn
- Python 3.9+
- pip

### Installation

#### 1. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

#### 2. Install Frontend Dependencies

```bash
cd anime_recommend
npm install
```

### Running the Application

#### Start Backend Server

```bash
cd backend
python main.py
```

The API will be available at `http://localhost:8000`

#### Start Frontend Development Server

```bash
cd anime_recommend
npm run dev
```

The application will be available at `http://localhost:3000`

## Usage

1. Enter an anime name, genre, or type in the search box
2. Click "Recommend" or press Enter
3. View personalized recommendations with ratings and details

### Example Queries

- **By Name**: "Naruto", "One Piece", "Attack on Titan"
- **By Genre**: "Action", "Romance", "Comedy", "Sci-Fi"
- **By Type**: "TV", "Movie", "OVA"

## API Endpoints

### POST /recommend
Get anime recommendations based on query

```json
{
  "query": "Naruto",
  "limit": 10
}
```

### GET /anime/{anime_id}
Get details of a specific anime

### GET /genres
Get list of all available genres

### GET /
API health check

## Project Structure

```
anime_recommendation/
├── backend/
│   ├── data/
│   │   ├── anime.csv
│   │   └── rating.csv
│   ├── main.py
│   └── requirements.txt
└── anime_recommend/
    ├── app/
    │   ├── page.tsx
    │   ├── layout.tsx
    │   └── globals.css
    ├── lib/
    │   ├── api.ts
    │   └── types.ts
    └── package.json
```

## Dataset

The recommendation system uses the MyAnimeList dataset containing:
- 12,000+ anime titles
- Ratings and popularity metrics
- Genre and type classifications
- Episode counts

## How It Works

1. **Content-Based Filtering**: Uses TF-IDF vectorization on anime genres and types
2. **Cosine Similarity**: Calculates similarity scores between anime
3. **Hybrid Approach**: Combines name matching with genre-based recommendations
4. **Popularity Weighting**: Considers ratings and member counts for quality results

## Development

### Backend Development

```bash
# Run with auto-reload
cd backend
uvicorn main:app --reload
```

### Frontend Development

```bash
cd anime_recommend
npm run dev
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is open source and available under the MIT License.

## Acknowledgments

- MyAnimeList for the anime dataset
- Next.js team for the amazing framework
- FastAPI team for the backend framework

---

Made with ❤️ for anime lovers
