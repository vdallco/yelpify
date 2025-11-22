import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

export async function POST(request: NextRequest) {
  try {
    const { habits, location } = await request.json()

    if (!habits || !location) {
      return NextResponse.json({ error: 'Habits and location required' }, { status: 400 })
    }

    // Create a personalized query based on listening habits
    const query = createPersonalizedQuery(habits)

    console.log('Calling Yelp AI API with query:', query)

    // Call Yelp AI API directly
    const response = await axios.post('https://api.yelp.com/ai/chat/v2', {
      query: query,
      user_context: {
        locale: "en_US", // TODO: Get locale from web user
        latitude: location.latitude,
        longitude: location.longitude
      }
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.YELP_API_KEY}`,
        'Content-Type': 'application/json'
      }
    })

    return NextResponse.json({
      recommendations: response.data,
      query: query
    })

  } catch (error: any) {
    console.error('Yelp API error:', error.response?.data || error.message)
    return NextResponse.json({
      error: 'Failed to get recommendations from Yelp AI',
      details: error.response?.data || error.message
    }, { status: 500 })
  }
}

function createPersonalizedQuery(habits: any): string {
  const { topGenres, topArtists, audioFeatures, recentListeningTime } = habits

  let query = "Find me restaurants, bars, and venues that would match my music taste. "

  // Add genre information
  if (topGenres?.length > 0) {
    query += `I love ${topGenres.slice(0, 3).join(', ')} music. `
  }

  // Add energy level information
  if (audioFeatures) {
    if (audioFeatures.avgEnergy > 0.7) {
      query += "I prefer high-energy, lively places with upbeat atmospheres. "
    } else if (audioFeatures.avgEnergy < 0.4) {
      query += "I prefer calm, relaxing places with chill atmospheres. "
    }

    if (audioFeatures.avgDanceability > 0.7) {
      query += "I love places where I can dance or have a party vibe. "
    }

    if (audioFeatures.avgValence > 0.7) {
      query += "I enjoy upbeat, happy environments. "
    } else if (audioFeatures.avgValence < 0.4) {
      query += "I prefer more intimate, moody settings. "
    }
  }

  // Add time-based preferences
  if (recentListeningTime !== null) {
    if (recentListeningTime >= 22 || recentListeningTime <= 6) {
      query += "I'm looking for late night spots or 24-hour places. "
    } else if (recentListeningTime >= 7 && recentListeningTime <= 11) {
      query += "I'm interested in brunch spots or morning cafes. "
    }
  }

  query += "Please suggest specific venues with their vibes, music scenes, and what makes them special."

  return query
}