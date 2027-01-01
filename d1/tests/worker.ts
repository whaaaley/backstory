// The four programs in a Worker, for run.ts. Between a read and its save it calls MEANWHILE, which is a function of the test.
import type { D1Database, Fetcher, Request } from '@cloudflare/workers-types'
import { ask, start } from '../../roleplay/engine/hooks/drive.ts'
import { counted } from '../../roleplay/engine/tests/counted.ts'
import { d1 } from '../hooks.ts'
import { broken, type Breaks } from './broken.ts'
import module from './engine.wasm'
import bookmarks from './bookmarks.program'
import drafts from './drafts.program'
import forms from './forms.program'
import notes from './notes.program'

const apps = { bookmarks: start(module, bookmarks), drafts: start(module, drafts), forms: start(module, forms), notes: start(module, notes) }

export type Asked = { program: keyof typeof apps; procedure: string; me: number; given: Record<string, unknown>; request: unknown; waits: boolean; times?: number; breaks?: Breaks }
type Env = { DB: D1Database; MEANWHILE: Fetcher }

export default {
  async fetch(asks: Request, env: Env): Promise<Response> {
    const { program, procedure, me, given, request, waits, times, breaks } = await asks.json<Asked>()
    const meanwhile = async () => {
      const response = await env.MEANWHILE.fetch('http://test', { method: 'POST', body: String(request) })
      if (!response.ok) throw new Error(await response.text())
    }
    const { hooks, counts } = counted(d1(broken(env.DB, breaks)), waits ? meanwhile : undefined, times)
    return Response.json({ answer: await ask(apps[program], hooks, procedure, me, given, request), ...counts })
  },
}
