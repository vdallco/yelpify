import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

export async function POST(request: NextRequest) {
  try {
    const { accessToken } = await request.json()

    if (!accessToken) {
      return NextResponse.json({ error: 'Access token required' }, { status: 400 })
    }

    // Get user's top tracks and artists
    const [topTracks, topArtists, recentlyPlayed] = await Promise.all([
      axios.get('https://api.spotify.com/v1/me/top/tracks?limit=20&time_range=short_term', {
        headers: { Authorization: `Bearer ${accessToken}` }
      }),
      axios.get('https://api.spotify.com/v1/me/top/artists?limit=20&time_range=short_term', {
        headers: { Authorization: `Bearer ${accessToken}` }
      }),
      axios.get('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
        headers: { Authorization: `Bearer ${accessToken}` }
      })
    ])

    // Extract genres from artists
    const genres = new Set<string>()
    topArtists.data.items.forEach((artist: any) => {
      artist.genres.forEach((genre: string) => genres.add(genre))
    })

    // TODO: Extract track features for mood analysis
    // COMMENTED OUT: The audio-features endpoint was causing issues
    // const trackIds = topTracks.data.items.map((track: any) => track.id).join(',')
    // const audioFeatures = await axios.get(`https://api.spotify.com/v1/audio-features?ids=${trackIds}`, {
    //   headers: { Authorization: `Bearer ${accessToken}` }
    // })

    // Analyze listening habits
    const habits = {
      topGenres: Array.from(genres).slice(0, 5),
      topArtists: topArtists.data.items.slice(0, 5).map((artist: any) => artist.name),
      topTracks: topTracks.data.items.slice(0, 5).map((track: any) => ({
        name: track.name,
        artist: track.artists[0].name
      })),
      // COMMENTED OUT: Audio features temporarily disabled
      // audioFeatures: {
      //   avgEnergy: audioFeatures.data.audio_features.reduce((sum: number, f: any) => sum + (f?.energy || 0), 0) / audioFeatures.data.audio_features.length,
      //   avgDanceability: audioFeatures.data.audio_features.reduce((sum: number, f: any) => sum + (f?.danceability || 0), 0) / audioFeatures.data.audio_features.length,
      //   avgValence: audioFeatures.data.audio_features.reduce((sum: number, f: any) => sum + (f?.valence || 0), 0) / audioFeatures.data.audio_features.length,
      // },
      audioFeatures: {
        avgEnergy: 0.6, // Default placeholder values
        avgDanceability: 0.5,
        avgValence: 0.5,
      },
      recentListeningTime: recentlyPlayed.data.items.length > 0 ?
        new Date(recentlyPlayed.data.items[0].played_at).getHours() : null
    }

    return NextResponse.json({ habits })

  } catch (error) {
    console.error('Spotify API error:', error)
    return NextResponse.json({ error: 'Failed to fetch Spotify data' }, { status: 500 })
  }
}