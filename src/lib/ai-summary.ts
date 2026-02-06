import type {
  Evidence,
  TimelineEvent,
  LegalIssue,
  IncidentType,
} from '@/types/database'

// Classification info passed to summary
export type ClassificationInfo = {
  incident_type: IncidentType | string | null
  confidence: number | null
}

// Structured summary result
export type SummaryResult = {
  summary: string
  timeline: TimelineEvent[]
  key_facts: string[]
  recommended_actions: string[]
  legal_issues: LegalIssue[]
  client_exposure: string
  evidence_assessment: string
}

// System prompt for summary generation
const SUMMARY_SYSTEM_PROMPT = `You are a legal assistant AI helping attorneys review civil rights incident cases. Your task is to generate a comprehensive but concise summary for attorney review.

Context: Users record interactions with law enforcement to document potential civil rights violations. Recordings are protected by attorney-client privilege. Your summary helps attorneys quickly understand the case.

Your output must be a valid JSON object with these fields:

{
  "summary": "2-3 sentence overview of the incident",
  "timeline": [{"time": "HH:MM or relative", "event": "description"}],
  "key_facts": ["fact 1", "fact 2", "fact 3"],
  "recommended_actions": ["action 1", "action 2"],
  "legal_issues": [{"issue": "name", "severity": "low|medium|high", "explanation": "details"}],
  "client_exposure": "Assessment of client's legal risk/exposure",
  "evidence_assessment": "Quality and completeness of evidence"
}

Guidelines:
1. Be concise - attorneys are busy
2. Flag potential rights violations clearly
3. Note evidence quality issues (audio problems, missing footage, etc.)
4. Recommend specific legal actions based on incident type
5. Severity levels: low = minor concern, medium = needs attention, high = urgent action needed
6. Focus on legally relevant facts

For each incident type, consider:
- traffic_stop: Was there probable cause? Were Miranda rights read? Search legality?
- arrest: Was force proportional? Were rights explained? Proper booking?
- protest: Was assembly protected? Was dispersal order given? Selective enforcement?
- ice_encounter: Was warrant produced? Home vs public space? Rights explanation?
- workplace_raid: Did employers cooperate? Were workers detained without warrant?
- other: Apply general civil rights analysis

IMPORTANT: Always return valid JSON only, no additional text.`

/**
 * Generates a structured summary using Anthropic Claude Haiku
 *
 * @param caseId - The case ID
 * @param evidence - Array of evidence items
 * @param classification - Incident type and confidence from classification
 * @returns Structured summary for attorney review
 */
export async function generateEventSummary(
  caseId: string,
  evidence: Evidence[],
  classification: ClassificationInfo
): Promise<SummaryResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY not configured')
    return createErrorResult('AI summary unavailable - API key not configured')
  }

  // Build user message with case context
  const userMessage = buildSummaryMessage(caseId, evidence, classification)

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 1500,
        system: SUMMARY_SYSTEM_PROMPT,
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
      return createErrorResult(`AI summary failed - API error: ${response.status}`)
    }

    const data = await response.json()

    // Extract text content from response
    const textContent = data.content?.find(
      (block: { type: string }) => block.type === 'text'
    )?.text

    if (!textContent) {
      console.error('No text content in API response')
      return createErrorResult('AI summary failed - no response content')
    }

    // Parse JSON from response
    return parseSummaryResponse(textContent)
  } catch (error) {
    console.error('Summary generation error:', error)
    return createErrorResult(
      `AI summary failed - ${error instanceof Error ? error.message : 'unknown error'}`
    )
  }
}

/**
 * Builds the user message for summary generation
 */
function buildSummaryMessage(
  caseId: string,
  evidence: Evidence[],
  classification: ClassificationInfo
): string {
  const parts: string[] = [
    `Please generate a comprehensive summary for the following civil rights case:`,
    ``,
    `Case ID: ${caseId}`,
    `Incident Type: ${classification.incident_type || 'Unknown'} (Confidence: ${classification.confidence ? (classification.confidence * 100).toFixed(0) : 'N/A'}%)`,
    ``,
    `Evidence Items: ${evidence.length}`,
  ]

  // Add evidence details
  evidence.forEach((item, index) => {
    parts.push(``)
    parts.push(`--- Evidence ${index + 1} ---`)
    parts.push(`Type: ${item.type}`)
    parts.push(`Status: ${item.upload_status}`)

    if (item.duration_seconds != null) {
      const minutes = Math.floor(item.duration_seconds / 60)
      const seconds = item.duration_seconds % 60
      parts.push(`Duration: ${minutes}m ${seconds}s`)
    }

    if (item.capture_timestamp) {
      const date = new Date(item.capture_timestamp)
      parts.push(`Recorded: ${date.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })}`)
    }

    if (item.capture_gps_lat != null && item.capture_gps_lng != null) {
      parts.push(`Location: ${item.capture_gps_lat}, ${item.capture_gps_lng}`)
    }

    // Check for transcription in metadata
    const metadata = item.metadata as Record<string, unknown> | null
    if (metadata?.transcription) {
      parts.push(`Transcription: "${metadata.transcription}"`)
    }

    // Note evidence quality issues
    if (item.upload_status !== 'ready') {
      parts.push(`Note: Evidence is still ${item.upload_status}`)
    }

    if (!item.hash_verified) {
      parts.push(`Note: Hash verification pending or failed`)
    }
  })

  if (evidence.length === 0) {
    parts.push(``)
    parts.push(`Note: No evidence files available yet.`)
  }

  parts.push(``)
  parts.push(`Based on the above information, generate a comprehensive summary for attorney review.`)

  return parts.join('\n')
}

/**
 * Parses the summary response from Claude
 */
function parseSummaryResponse(text: string): SummaryResult {
  try {
    // Try to extract JSON from the response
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

    // Validate and normalize the response
    return {
      summary: String(parsed.summary || 'No summary generated'),
      timeline: normalizeTimeline(parsed.timeline),
      key_facts: normalizeStringArray(parsed.key_facts),
      recommended_actions: normalizeStringArray(parsed.recommended_actions),
      legal_issues: normalizeLegalIssues(parsed.legal_issues),
      client_exposure: String(parsed.client_exposure || 'Unable to assess exposure'),
      evidence_assessment: String(parsed.evidence_assessment || 'Unable to assess evidence'),
    }
  } catch (error) {
    console.error('Failed to parse summary response:', text, error)
    return createErrorResult('Failed to parse AI response')
  }
}

/**
 * Normalizes timeline array from AI response
 */
function normalizeTimeline(timeline: unknown): TimelineEvent[] {
  if (!Array.isArray(timeline)) return []

  return timeline
    .filter((item): item is { time: string; event: string } => {
      return (
        typeof item === 'object' &&
        item !== null &&
        'time' in item &&
        'event' in item
      )
    })
    .map((item) => ({
      time: String(item.time),
      event: String(item.event),
    }))
    .slice(0, 10) // Limit to 10 events
}

/**
 * Normalizes string array from AI response
 */
function normalizeStringArray(arr: unknown): string[] {
  if (!Array.isArray(arr)) return []

  return arr
    .filter((item): item is string => typeof item === 'string')
    .slice(0, 10) // Limit to 10 items
}

/**
 * Normalizes legal issues array from AI response
 */
function normalizeLegalIssues(issues: unknown): LegalIssue[] {
  if (!Array.isArray(issues)) return []

  const validSeverities = ['low', 'medium', 'high'] as const

  return issues
    .filter((item): item is { issue: string; severity: string; explanation: string } => {
      return (
        typeof item === 'object' &&
        item !== null &&
        'issue' in item &&
        'severity' in item &&
        'explanation' in item
      )
    })
    .map((item) => ({
      issue: String(item.issue),
      severity: validSeverities.includes(item.severity as typeof validSeverities[number])
        ? (item.severity as 'low' | 'medium' | 'high')
        : 'low',
      explanation: String(item.explanation),
    }))
    .slice(0, 10) // Limit to 10 issues
}

/**
 * Creates an error result structure
 */
function createErrorResult(errorMessage: string): SummaryResult {
  return {
    summary: errorMessage,
    timeline: [],
    key_facts: [],
    recommended_actions: [],
    legal_issues: [],
    client_exposure: 'Unable to assess - AI error',
    evidence_assessment: 'Unable to assess - AI error',
  }
}
