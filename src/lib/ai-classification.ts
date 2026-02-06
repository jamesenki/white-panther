import type { IncidentType } from '@/types/database'

// Classification result from AI
export type ClassificationResult = {
  incident_type: IncidentType
  confidence: number
  reasoning: string
}

// Metadata for classification
export type ClassificationMetadata = {
  gps_lat: number | null
  gps_lng: number | null
  timestamp: string | null
  duration_seconds: number | null
  transcription?: string | null
}

// Valid incident types for classification
const VALID_INCIDENT_TYPES: IncidentType[] = [
  'traffic_stop',
  'arrest',
  'protest',
  'ice_encounter',
  'workplace_raid',
  'other',
]

// System prompt for incident classification
const CLASSIFICATION_SYSTEM_PROMPT = `You are an AI assistant for a civil rights protection application. Your task is to classify recorded incidents from law enforcement encounters.

Context: Users record interactions with law enforcement to document potential civil rights violations. The recording is immediately protected by attorney-client privilege once uploaded.

Your task: Analyze the provided metadata and any transcription to classify the incident type.

Valid incident types:
- traffic_stop: Vehicle stop by police (routine or pretextual)
- arrest: Person being detained or arrested by law enforcement
- protest: Recording at a protest, demonstration, or public gathering
- ice_encounter: Immigration and Customs Enforcement (ICE) encounter, including home visits, workplace checks, or street stops
- workplace_raid: Law enforcement raid at a workplace (often immigration-related)
- other: Any incident that doesn't fit the above categories, or when uncertain

Guidelines:
1. Prefer 'other' over an incorrect classification when uncertain
2. Consider location context: certain areas may indicate specific incident types
3. Time of day and duration can provide clues
4. If transcription is available, use keywords and context
5. Confidence should reflect your certainty (0-1 scale)

IMPORTANT: Always return valid JSON with exactly these fields:
{
  "incident_type": "<one of the valid types>",
  "confidence": <number between 0 and 1>,
  "reasoning": "<brief explanation of your classification>"
}`

/**
 * Classifies an incident using Anthropic Claude API (Sonnet model)
 *
 * @param evidenceId - The ID of the evidence being classified
 * @param metadata - Location, time, and transcription data
 * @returns Classification result with incident type, confidence, and reasoning
 */
export async function classifyIncident(
  evidenceId: string,
  metadata: ClassificationMetadata
): Promise<ClassificationResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY not configured')
    return {
      incident_type: 'other',
      confidence: 0,
      reasoning: 'AI classification unavailable - API key not configured',
    }
  }

  // Build user message with available metadata
  const userMessage = buildUserMessage(evidenceId, metadata)

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 500,
        system: CLASSIFICATION_SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: userMessage,
          },
        ],
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Anthropic API error:', response.status, errorText)
      return {
        incident_type: 'other',
        confidence: 0,
        reasoning: `AI classification failed - API error: ${response.status}`,
      }
    }

    const data = await response.json()

    // Extract text content from response
    const textContent = data.content?.find(
      (block: { type: string }) => block.type === 'text'
    )?.text

    if (!textContent) {
      console.error('No text content in API response')
      return {
        incident_type: 'other',
        confidence: 0,
        reasoning: 'AI classification failed - no response content',
      }
    }

    // Parse JSON from response
    const result = parseClassificationResponse(textContent)
    return result
  } catch (error) {
    console.error('Classification error:', error)
    return {
      incident_type: 'other',
      confidence: 0,
      reasoning: `AI classification failed - ${error instanceof Error ? error.message : 'unknown error'}`,
    }
  }
}

/**
 * Builds the user message for classification
 */
function buildUserMessage(
  evidenceId: string,
  metadata: ClassificationMetadata
): string {
  const parts: string[] = [
    `Please classify the following incident:`,
    ``,
    `Evidence ID: ${evidenceId}`,
  ]

  if (metadata.timestamp) {
    const date = new Date(metadata.timestamp)
    parts.push(`Recording time: ${date.toISOString()}`)
    parts.push(`Day of week: ${date.toLocaleDateString('en-US', { weekday: 'long' })}`)
    parts.push(`Time of day: ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`)
  }

  if (metadata.duration_seconds != null) {
    const minutes = Math.floor(metadata.duration_seconds / 60)
    const seconds = metadata.duration_seconds % 60
    parts.push(`Duration: ${minutes}m ${seconds}s`)
  }

  if (metadata.gps_lat != null && metadata.gps_lng != null) {
    parts.push(`Location coordinates: ${metadata.gps_lat}, ${metadata.gps_lng}`)
    // Note: In production, you might reverse geocode to get address/context
  }

  if (metadata.transcription) {
    parts.push(``)
    parts.push(`Transcription:`)
    parts.push(`"${metadata.transcription}"`)
  } else {
    parts.push(``)
    parts.push(`Note: No audio transcription available for this recording.`)
  }

  parts.push(``)
  parts.push(`Based on this information, classify the incident type and provide your confidence level.`)

  return parts.join('\n')
}

/**
 * Parses the classification response from Claude
 */
function parseClassificationResponse(text: string): ClassificationResult {
  try {
    // Try to extract JSON from the response
    // Claude may wrap JSON in markdown code blocks
    let jsonStr = text

    // Check for markdown code block
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim()
    }

    // Try to find JSON object if not in code block
    if (!jsonStr.startsWith('{')) {
      const startIdx = text.indexOf('{')
      const endIdx = text.lastIndexOf('}')
      if (startIdx !== -1 && endIdx !== -1) {
        jsonStr = text.substring(startIdx, endIdx + 1)
      }
    }

    const parsed = JSON.parse(jsonStr)

    // Validate incident_type
    const incidentType = parsed.incident_type as string
    if (!VALID_INCIDENT_TYPES.includes(incidentType as IncidentType)) {
      console.warn('Invalid incident type from AI:', incidentType)
      return {
        incident_type: 'other',
        confidence: 0.3,
        reasoning: `AI returned invalid type '${incidentType}', defaulting to other`,
      }
    }

    // Validate confidence
    let confidence = Number(parsed.confidence)
    if (isNaN(confidence) || confidence < 0 || confidence > 1) {
      confidence = 0.5
    }

    return {
      incident_type: incidentType as IncidentType,
      confidence,
      reasoning: String(parsed.reasoning || 'No reasoning provided'),
    }
  } catch (error) {
    console.error('Failed to parse classification response:', text, error)
    return {
      incident_type: 'other',
      confidence: 0,
      reasoning: 'Failed to parse AI response',
    }
  }
}
