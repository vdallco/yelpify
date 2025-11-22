'use client'

import { useState, useEffect } from 'react'
import { signIn, signOut, useSession } from 'next-auth/react'
import axios from 'axios'

interface Location {
  latitude: number
  longitude: number
}

interface SpotifyHabits {
  topGenres: string[]
  topArtists: string[]
  topTracks: { name: string; artist: string }[]
  audioFeatures: {
    avgEnergy: number
    avgDanceability: number
    avgValence: number
  }
  recentListeningTime: number | null
}

interface Business {
  id: string
  name: string
  url: string
  location: {
    formatted_address: string
  }
  coordinates: {
    latitude: number
    longitude: number
  }
  review_count: number
  price?: string
  rating: number
  categories: Array<{
    alias: string
    title: string
  }>
  phone: string
  summaries: {
    short: string
    medium: string
    long: string
  }
  contextual_info: {
    photos: Array<{
      original_url: string
    }>
    review_snippet?: string
  }
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959 // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c
}

function parseHighlightText(text: string) {
  return text.split(/(\[\[HIGHLIGHT\]\].*?\[\[ENDHIGHLIGHT\]\])/g).map((part, index) => {
    if (part.startsWith('[[HIGHLIGHT]]')) {
      const content = part.replace(/\[\[HIGHLIGHT\]\]|\[\[ENDHIGHLIGHT\]\]/g, '')
      return (
        <span key={index} className="font-bold text-yellow-300 animate-pulse">
          {content}
        </span>
      )
    }
    return part
  })
}

function BusinessCard({ business, userLocation }: { business: Business; userLocation: Location | null }) {
  const [expanded, setExpanded] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null)

  const distance = userLocation
    ? calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        business.coordinates.latitude,
        business.coordinates.longitude
      )
    : null

  const handleCall = () => {
    if (business.phone) {
      window.location.href = `tel:${business.phone}`
    }
  }

  return (
    <div className="bg-[#595959]/40 rounded-xl p-4 border border-[#cccccc]/30">
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h5 className="text-white font-semibold text-lg mb-1">{business.name}</h5>
          <div className="flex items-center space-x-3 mb-2">
            <div className="flex items-center">
              <span className="text-yellow-400">⭐</span>
              <span className="text-white/80 text-sm ml-1">{business.rating}</span>
              <span className="text-white/60 text-sm ml-1">({business.review_count})</span>
            </div>
            {business.price && (
              <span className="text-green-400 text-sm font-medium">{business.price}</span>
            )}
            {distance && (
              <span className="text-white/70 text-sm">📍 {distance.toFixed(1)} mi</span>
            )}
          </div>
          <p className="text-white/70 text-sm">{business.location.formatted_address}</p>
        </div>

        {/* Photo */}
        {business.contextual_info.photos?.length > 0 && (
          <div className="w-16 h-16 rounded-lg overflow-hidden ml-3 flex-shrink-0">
            <img
              src={business.contextual_info.photos[photoIndex]?.original_url}
              alt={business.name}
              className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => setLightboxPhoto(business.contextual_info.photos[photoIndex]?.original_url)}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          </div>
        )}
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-1 mb-3">
        {business.categories.map((category, i) => (
          <span
            key={i}
            className="bg-[#7f7f7f]/40 text-white/80 px-2 py-1 rounded text-xs"
          >
            {category.title}
          </span>
        ))}
      </div>

      {/* Summary */}
      <p className="text-white/80 text-sm mb-3 leading-relaxed">
        {business.summaries.short}
      </p>

      {/* Action Buttons */}
      <div className="flex space-x-2 mb-3">
        <button
          onClick={handleCall}
          className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center"
        >
          📞 Call
        </button>
        <a
          href={business.url}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#595959] hover:bg-[#7f7f7f] text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          View on Yelp
        </a>
        <button
          onClick={() => setExpanded(!expanded)}
          className="bg-[#7f7f7f]/50 hover:bg-[#7f7f7f]/70 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          {expanded ? 'Less' : 'More'}
        </button>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="border-t border-white/10 pt-3 space-y-3">
          {/* Detailed Summary */}
          <div>
            <h6 className="text-white/90 text-sm font-medium mb-1">About</h6>
            <p className="text-white/70 text-sm leading-relaxed">{business.summaries.long}</p>
          </div>

          {/* Review Snippet */}
          {business.contextual_info.review_snippet && (
            <div>
              <h6 className="text-white/90 text-sm font-medium mb-1">Recent Review</h6>
              <p className="text-white/70 text-sm italic">"{parseHighlightText(business.contextual_info.review_snippet)}"</p>
            </div>
          )}

          {/* Photo Gallery */}
          {business.contextual_info.photos?.length > 1 && (
            <div>
              <h6 className="text-white/90 text-sm font-medium mb-2">Photos</h6>
              <div className="flex space-x-2 overflow-x-auto">
                {business.contextual_info.photos.map((photo, i) => (
                  <img
                    key={i}
                    src={photo.original_url}
                    alt={`${business.name} ${i + 1}`}
                    className="w-16 h-16 rounded-lg object-cover flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => setLightboxPhoto(photo.original_url)}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div className="relative max-w-4xl max-h-full">
            <img
              src={lightboxPhoto}
              alt={business.name}
              className="max-w-full max-h-full object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-2 right-2 bg-black/50 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Home() {
  const { data: session } = useSession()
  const [location, setLocation] = useState<Location | null>(null)
  const [habits, setHabits] = useState<SpotifyHabits | null>(null)
  const [recommendations, setRecommendations] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recommendationsAttempted, setRecommendationsAttempted] = useState(false)
  const [summaryExpanded, setSummaryExpanded] = useState(false)
  const [sortBy, setSortBy] = useState<'distance' | 'rating'>('distance')
  const [editingGenres, setEditingGenres] = useState(false)
  const [editingArtists, setEditingArtists] = useState(false)
  const [newGenre, setNewGenre] = useState('')
  const [newArtist, setNewArtist] = useState('')

  useEffect(() => {
    getLocation()
  }, [])

  useEffect(() => {
    if (session?.accessToken && !habits) {
      fetchSpotifyHabits()
    }
  }, [session?.accessToken])

  useEffect(() => {
    if (habits && location && !recommendations && !loading && !recommendationsAttempted) {
      getRecommendations()
    }
  }, [habits, location, recommendations, loading, recommendationsAttempted])

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          })
        },
        (error) => {
          setError('Location access denied. Please enable location services.')
        }
      )
    } else {
      setError('Geolocation is not supported by this browser.')
    }
  }

  const fetchSpotifyHabits = async () => {
    if (!session?.accessToken) return

    try {
      setLoading(true)
      setError(null)

      console.log('Fetching Spotify data...')

      // Call Spotify API directly from client
      const [topTracks, topArtists, recentlyPlayed] = await Promise.all([
        axios.get('https://api.spotify.com/v1/me/top/tracks?limit=10&time_range=short_term', {
          headers: { Authorization: `Bearer ${session.accessToken}` }
        }).catch(err => {
          console.error('Top tracks error:', err.response?.data)
          return { data: { items: [] } }
        }),
        axios.get('https://api.spotify.com/v1/me/top/artists?limit=10&time_range=short_term', {
          headers: { Authorization: `Bearer ${session.accessToken}` }
        }).catch(err => {
          console.error('Top artists error:', err.response?.data)
          return { data: { items: [] } }
        }),
        axios.get('https://api.spotify.com/v1/me/player/recently-played?limit=20', {
          headers: { Authorization: `Bearer ${session.accessToken}` }
        }).catch(err => {
          console.error('Recently played error:', err.response?.data)
          return { data: { items: [] } }
        })
      ])

      console.log('Spotify data received:', {
        topTracks: topTracks.data.items.length,
        topArtists: topArtists.data.items.length,
        recentlyPlayed: recentlyPlayed.data.items.length
      })

      // Extract genres from artists
      const genres = new Set<string>()
      topArtists.data.items.forEach((artist: any) => {
        artist.genres?.forEach((genre: string) => genres.add(genre))
      })

      // Simplified habits without audio features for now
      const habits = {
        topGenres: Array.from(genres).slice(0, 5),
        topArtists: topArtists.data.items.slice(0, 5).map((artist: any) => artist.name),
        topTracks: topTracks.data.items.slice(0, 5).map((track: any) => ({
          name: track.name,
          artist: track.artists[0]?.name || 'Unknown'
        })),
        audioFeatures: {
          avgEnergy: 0.6, // Default values for now
          avgDanceability: 0.5,
          avgValence: 0.5,
        },
        recentListeningTime: recentlyPlayed.data.items.length > 0 ?
          new Date(recentlyPlayed.data.items[0].played_at).getHours() : null
      }

      console.log('Processed habits:', habits)
      setHabits(habits)
    } catch (error) {
      console.error('Spotify fetch error:', error)
      setError('Failed to fetch Spotify data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getRecommendations = async () => {
    if (!habits || !location) return

    try {
      setLoading(true)
      setRecommendationsAttempted(true)
      setError(null)

      console.log('Getting Yelp recommendations...')
      const response = await axios.post('/api/yelp/recommendations', {
        habits,
        location,
      })
      setRecommendations(response.data)
    } catch (error) {
      console.error('Recommendations error:', error)
      setError('Failed to get recommendations from Yelp AI. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  const addCustomGenre = () => {
    if (newGenre.trim() && habits) {
      setHabits({
        ...habits,
        topGenres: [...habits.topGenres, newGenre.trim()]
      })
      setNewGenre('')
      setEditingGenres(false)
      // Reset recommendations to allow new search
      setRecommendations(null)
      setRecommendationsAttempted(false)
    }
  }

  const removeGenre = (genreToRemove: string) => {
    if (habits) {
      setHabits({
        ...habits,
        topGenres: habits.topGenres.filter(genre => genre !== genreToRemove)
      })
      // Reset recommendations to allow new search
      setRecommendations(null)
      setRecommendationsAttempted(false)
    }
  }

  const addCustomArtist = () => {
    if (newArtist.trim() && habits) {
      setHabits({
        ...habits,
        topArtists: [...habits.topArtists, newArtist.trim()]
      })
      setNewArtist('')
      setEditingArtists(false)
      // Reset recommendations to allow new search
      setRecommendations(null)
      setRecommendationsAttempted(false)
    }
  }

  const removeArtist = (artistToRemove: string) => {
    if (habits) {
      setHabits({
        ...habits,
        topArtists: habits.topArtists.filter(artist => artist !== artistToRemove)
      })
      // Reset recommendations to allow new search
      setRecommendations(null)
      setRecommendationsAttempted(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#595959] via-[#7f7f7f] to-[#a5a5a5]">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
              Yelpify
            </h1>
            <p className="text-xl text-white/90 max-w-2xl mx-auto">
              Connect your Spotify to discover venues and restaurants that match your music taste
            </p>
          </div>

          {/* Main Content */}
          <div className="bg-[#f2f2f2]/20 backdrop-blur-md rounded-3xl p-8 shadow-2xl border border-[#cccccc]/30">
            {!session ? (
              <div className="text-center">
                <div className="mb-8">
                  <h2 className="text-2xl font-semibold text-white mb-4">
                    Get Started
                  </h2>
                  <p className="text-white/70 mb-6">
                    Connect with Spotify to analyze your music taste and get personalized venue recommendations
                  </p>
                </div>
                <button
                  onClick={() => signIn('spotify')}
                  className="bg-[#595959] hover:bg-[#7f7f7f] text-white font-bold py-4 px-8 rounded-full transition-all transform hover:scale-105 shadow-lg"
                >
                  Connect with Spotify
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* User Info */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-[#7f7f7f] rounded-full flex items-center justify-center">
                      <span className="text-white font-bold">
                        {session.user?.name?.[0] || 'U'}
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-medium">
                        Welcome, {session.user?.name}!
                      </p>
                      <p className="text-white/60 text-sm">
                        {session.user?.email}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => signOut()}
                    className="text-white/70 hover:text-white transition-colors"
                  >
                    Sign out
                  </button>
                </div>

                {/* Location Status */}
                <div className="bg-[#f2f2f2]/10 rounded-2xl p-6">
                  <h3 className="text-white font-semibold mb-2">Location</h3>
                  {location ? (
                    <p className="text-green-100 font-medium">Location detected</p>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-yellow-300">Location needed for recommendations</p>
                      <button
                        onClick={getLocation}
                        className="bg-[#595959] hover:bg-[#7f7f7f] text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        Enable Location
                      </button>
                    </div>
                  )}
                </div>

                {/* Music Analysis */}
                <div className="bg-[#f2f2f2]/10 rounded-2xl p-6">
                  <h3 className="text-white font-semibold mb-4">Your Music Taste</h3>
                  {loading && !habits ? (
                    <div className="flex items-center space-x-3">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                      <p className="text-white">Analyzing your music taste...</p>
                    </div>
                  ) : habits ? (
                    <div className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-white/80 text-sm">Top Genres</p>
                            <button
                              onClick={() => setEditingGenres(!editingGenres)}
                              className="text-white/60 hover:text-white text-xs"
                            >
                              {editingGenres ? 'Done' : 'Edit'}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {habits.topGenres.length > 0 ? habits.topGenres.map((genre, i) => (
                              <span
                                key={i}
                                className="bg-[#7f7f7f]/60 text-white px-3 py-1 rounded-full text-sm flex items-center gap-1"
                              >
                                {genre}
                                {editingGenres && (
                                  <button
                                    onClick={() => removeGenre(genre)}
                                    className="text-red-300 hover:text-red-100 ml-1"
                                  >
                                    ✕
                                  </button>
                                )}
                              </span>
                            )) : (
                              <span className="text-white/60 text-sm">No genre data available</span>
                            )}
                            {editingGenres && (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={newGenre}
                                  onChange={(e) => setNewGenre(e.target.value)}
                                  placeholder="Add genre"
                                  className="bg-[#595959] text-white text-sm px-2 py-1 rounded border-none placeholder-white/50"
                                  onKeyPress={(e) => e.key === 'Enter' && addCustomGenre()}
                                />
                                <button
                                  onClick={addCustomGenre}
                                  className="text-green-300 hover:text-green-100 text-sm"
                                >
                                  ✓
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-white/80 text-sm">Top Artists</p>
                            <button
                              onClick={() => setEditingArtists(!editingArtists)}
                              className="text-white/60 hover:text-white text-xs"
                            >
                              {editingArtists ? 'Done' : 'Edit'}
                            </button>
                          </div>
                          <div className="space-y-1 text-sm text-white/70">
                            {habits.topArtists.map((artist, i) => (
                              <div key={i} className="flex items-center justify-between">
                                <span>• {artist}</span>
                                {editingArtists && (
                                  <button
                                    onClick={() => removeArtist(artist)}
                                    className="text-red-300 hover:text-red-100"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}
                            {editingArtists && (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={newArtist}
                                  onChange={(e) => setNewArtist(e.target.value)}
                                  placeholder="Add artist"
                                  className="bg-[#595959] text-white text-sm px-2 py-1 rounded border-none placeholder-white/50 flex-1"
                                  onKeyPress={(e) => e.key === 'Enter' && addCustomArtist()}
                                />
                                <button
                                  onClick={addCustomArtist}
                                  className="text-green-300 hover:text-green-100 text-sm"
                                >
                                  ✓
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      {habits.topGenres.length === 0 && habits.topArtists.length === 0 && (
                        <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-3">
                          <p className="text-yellow-200 text-sm">
                            No listening history found. Try listening to some music on Spotify first!
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-3">
                      <p className="text-blue-200 text-sm">
                        Waiting for Spotify connection...
                      </p>
                    </div>
                  )}
                </div>

                {/* Auto Recommendations Loading */}
                {habits && location && !recommendations && loading && (
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                      <p className="text-white text-lg">Finding places that match your vibe...</p>
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {recommendations && (
                  <div className="bg-[#f2f2f2]/10 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-white font-semibold text-lg">Recommended for You</h3>
                      <button
                        onClick={() => setRecommendations(null)}
                        className="bg-[#595959] hover:bg-[#7f7f7f] text-white px-3 py-1.5 rounded-lg transition-colors text-sm"
                      >
                        New Search
                      </button>
                    </div>

                    {/* Summary */}
                    <div className="bg-[#f2f2f2]/10 rounded-lg p-4 mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-white/80 text-sm font-medium">Summary</p>
                        <button
                          onClick={() => setSummaryExpanded(!summaryExpanded)}
                          className="text-white/60 hover:text-white text-xs"
                        >
                          {summaryExpanded ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      {summaryExpanded && (
                        <div className="text-white/90 text-sm leading-relaxed whitespace-pre-line">
                          {parseHighlightText(recommendations.recommendations.response?.text || 'No summary available')}
                        </div>
                      )}
                    </div>

                    {/* Business Cards */}
                    {recommendations.recommendations.entities?.[0]?.businesses && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-white font-medium">📍 Places to Check Out</h4>
                          <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as 'distance' | 'rating')}
                            className="bg-[#595959] text-white text-xs px-2 py-1 rounded border-none"
                          >
                            <option value="distance">Sort by Distance</option>
                            <option value="rating">Sort by Rating</option>
                          </select>
                        </div>
                        {[...recommendations.recommendations.entities[0].businesses]
                          .sort((a: any, b: any) => {
                            if (sortBy === 'distance' && location) {
                              const distA = calculateDistance(
                                location.latitude, location.longitude,
                                a.coordinates.latitude, a.coordinates.longitude
                              )
                              const distB = calculateDistance(
                                location.latitude, location.longitude,
                                b.coordinates.latitude, b.coordinates.longitude
                              )
                              return distA - distB
                            } else if (sortBy === 'rating') {
                              return b.rating - a.rating
                            }
                            return 0
                          })
                          .map((business: any) => (
                            <BusinessCard
                              key={business.id}
                              business={business}
                              userLocation={location}
                            />
                          ))
                        }
                      </div>
                    )}
                  </div>
                )}

                {/* Error Display */}
                {error && (
                  <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4">
                    <p className="text-red-200">{error}</p>
                    <div className="mt-3 space-x-3">
                      <button
                        onClick={() => {
                          setError(null)
                          setRecommendationsAttempted(false)
                        }}
                        className="bg-[#595959] hover:bg-[#7f7f7f] text-white px-4 py-2 rounded-lg transition-colors text-sm"
                      >
                        Retry
                      </button>
                      <button
                        onClick={() => setError(null)}
                        className="text-red-200 hover:text-white transition-colors text-sm underline"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
