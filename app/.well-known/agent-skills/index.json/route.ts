import { getSiteBaseUrl } from '@/config/store.config'
import { AGENT_SKILLS, renderSkillMarkdown } from '@/lib/agent-readiness/skills'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const skills = AGENT_SKILLS.map((skill) => {
    const { digest } = renderSkillMarkdown(skill, baseUrl)
    return {
      name: skill.name,
      type: skill.type,
      description: skill.description,
      url: `/.well-known/agent-skills/${skill.name}/SKILL.md`,
      digest,
    }
  })

  return Response.json(
    {
      $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
      skills,
    },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      },
    },
  )
}
