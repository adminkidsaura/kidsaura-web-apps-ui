type QuizSummary = {
  parentEmail: string
  childName: string
  category: string
  score: number
  total: number
  timeTaken: string
}

export type ParentEmailStatus = 'sent' | 'not-configured' | 'unavailable' | 'failed'

function escapeHtml(value: string) {
  const replacements: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }
  return value.replace(/[&<>"']/g, (character) => replacements[character] ?? character)
}

export async function sendParentSixthClassQuizSummary(summary: QuizSummary): Promise<ParentEmailStatus> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.KIDSAURA_EMAIL_FROM
  if (!apiKey || !from) return 'not-configured'

  const safeName = summary.childName.replace(/[\r\n]/g, ' ').trim()
  const safeCategory = summary.category.replace(/[\r\n]/g, ' ').trim()
  const safeTime = summary.timeTaken.replace(/[\r\n]/g, ' ').trim()
  const subject = `${safeName}'s 6th Class maths: ${summary.score}/${summary.total} correct`
  const text = [
    `Maths quiz update for ${safeName}`,
    `Class: 6th Class`,
    `Activity: ${safeCategory}`,
    `Score: ${summary.score} out of ${summary.total} correct`,
    `Time taken: ${safeTime}`,
  ].join('\n')
  const html = `<main style="font-family:Arial,sans-serif;color:#263d32;line-height:1.6"><h1 style="color:#23483c">Maths quiz update</h1><p>${escapeHtml(safeName)} completed a 6th Class maths activity.</p><p><strong>Activity:</strong> ${escapeHtml(safeCategory)}<br><strong>Score:</strong> ${summary.score} out of ${summary.total} correct<br><strong>Time taken:</strong> ${escapeHtml(safeTime)}</p></main>`

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [summary.parentEmail],
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    })
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
