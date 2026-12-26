import { getSiteBaseUrl, getSiteFqdn, storeConfig } from '@/config/store.config'
import { AGENT_SKILLS } from '@/lib/agent-readiness/skills'

export function buildAiCatalogDocument() {
  const baseUrl = getSiteBaseUrl()
  const fqdn = getSiteFqdn()

  return {
    specVersion: '0.9',
    host: {
      displayName: storeConfig.name,
      identifier: fqdn,
      documentationUrl: `${baseUrl}/llms-full.txt`,
    },
    entries: [
      {
        identifier: `urn:air:${fqdn}:storefront:mcp`,
        displayName: `${storeConfig.name} Storefront MCP Server`,
        type: 'application/mcp-server-card+json',
        url: `${baseUrl}/mcp/server-card`,
        description: `Read-only MCP server for searching products, browsing collections, and checking prices at ${storeConfig.name}.`,
        capabilities: ['search_products', 'get_product', 'list_collections', 'get_store_info'],
        representativeQueries: [
          `search products on ${storeConfig.name}`,
          'check product price and stock availability',
          'list store collections and supported currencies',
        ],
      },
      {
        identifier: `urn:air:${fqdn}:storefront:openapi`,
        displayName: `${storeConfig.name} OpenAPI Specification`,
        type: 'application/openapi+json',
        url: `${baseUrl}/openapi.json`,
        description: `OpenAPI 3.1 contract with MPP payment discovery metadata for ${storeConfig.name}.`,
        representativeQueries: [
          'get the API schema for checkout and catalog search',
          'inspect machine payment protocol offers',
          'check storefront health endpoint specification',
        ],
      },
      ...AGENT_SKILLS.map((skill) => ({
        identifier: `urn:air:${fqdn}:${skill.name}:skill`,
        displayName: skill.name,
        type: 'application/agent-skills+md',
        url: `${baseUrl}/.well-known/agent-skills/${skill.name}/SKILL.md`,
        description: skill.description,
        representativeQueries: skill.representativeQueries,
      })),
    ],
  }
}
