import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { AhaClient } from '../client.js'
import { registerSpacesTools } from './spaces.js'
import { registerBoardTools } from './board.js'
import { registerTrailTools } from './trail.js'
import { registerNoteTools } from './note.js'
import { registerListTools } from './list.js'
import { registerLinksTools } from './links.js'
import { registerSearchTools } from './search.js'
import { registerTableTools } from './table.js'
import { registerWebhooksTools } from './webhooks.js'
import { registerNotificationsTools } from './notifications.js'
import { registerCalendarTools } from './calendar.js'
import { registerPageTools } from './pages.js'

export const SERVER_VERSION = '0.3.0'

/**
 * Every Ah-Ha tool and resource. `origin` is where the pages live (https://ah-ha.app), used to
 * read and build page links.
 */
export function registerAllTools(server: McpServer, client: AhaClient, origin: string) {
  registerSpacesTools(server, client)
  registerBoardTools(server, client)
  registerTrailTools(server, client)
  registerNoteTools(server, client)
  registerListTools(server, client)
  registerLinksTools(server, client)
  registerSearchTools(server, client)
  registerTableTools(server, client)
  registerWebhooksTools(server, client)
  registerNotificationsTools(server, client)
  registerCalendarTools(server, client)
  registerPageTools(server, client, origin)
}
