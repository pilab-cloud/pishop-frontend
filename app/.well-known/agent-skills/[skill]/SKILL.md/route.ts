import { getSiteBaseUrl } from '@/config/store.config'
import { getSkillByName, renderSkillMarkdown } from '@/lib/agent-readiness/skills'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ skill: string }> },
) {
  const { skill: skillName } = await context.params
  const skill = getSkillByName(skillName)

  if (!skill) {
    return new Response('# Skill not found\n', {
      status: 404,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      },
    })
  }

  const { body, digest } = renderSkillMarkdown(skill, getSiteBaseUrl())

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
      Digest: digest,
    },
  })
}
