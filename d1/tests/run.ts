// Holds the hooks to D1 to all that roleplay asks of a tool, in Cloudflare's own runtime on this computer with its local D1. Behind that come the tests that only D1 needs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { after, before, test } from 'node:test'
import { URL } from 'node:url'
import type { D1Database } from '@cloudflare/workers-types'
import { convertV4MiniflareOptions, Miniflare } from 'miniflare'
import { readFile } from '../../roleplay/engine/hooks/file.ts'
import { CHANGED, FAILED, SAVED, type Value } from '../../roleplay/engine/hooks/interface.ts'
import { promises, type World } from '../../roleplay/engine/tests/promises.ts'
import { built, home, type More, type Place, requests, wide } from '../../roleplay/engine/tests/requests.ts'
import { d1 } from '../hooks.ts'
import { broken, stepped } from './broken.ts'
import { DATE } from './runtime.ts'

const here = (path: string) => new URL(`../../${path}`, import.meta.url)
const script = (path: string) => ({ type: 'ESModule' as const, path, contents: stripTypeScriptTypes(readFileSync(here(path), 'utf8')) })
const data = (name: string) => ({ type: 'Data' as const, path: `d1/tests/${name}.program`, contents: readFileSync(here(`roleplay/engine/build/${name}.program`)) })

// What each request that waits has to do meanwhile, by its number.
const waiting = new Map<string, () => Promise<void>>()
const mf = new Miniflare(convertV4MiniflareOptions({
  modules: [
    script('d1/tests/worker.ts'), script('d1/tests/broken.ts'), script('d1/hooks.ts'),
    ...['hooks/drive', 'hooks/file', 'hooks/interface', 'hooks/reckon', 'hooks/safe', 'tests/counted'].map((name) => script(`roleplay/engine/${name}.ts`)),
    { type: 'CompiledWasm' as const, path: 'd1/tests/engine.wasm', contents: readFileSync(here('roleplay/engine/build/engine.wasm')) },
    ...['bookmarks', 'drafts', 'forms', 'notes'].map(data),
  ],
  compatibilityDate: DATE,
  // Or it asks Cloudflare where this computer is, and keeps the answer in a file.
  cf: false,
  d1Databases: ['DB'],
  serviceBindings: {
    MEANWHILE: async (request: Request) => {
      const does = waiting.get(await request.text())
      if (does === undefined) return new Response('nobody waits for this request', { status: 404 })
      await does()
      return new Response('done')
    },
  },
}))

let db: D1Database
const run = async (...lines: string[]) => { for (const line of lines) await db.prepare(line).run() }
const called = (table: string) => `"${table.charAt(0).toLowerCase()}${table.slice(1)}"`
const tables = ['bookmark', 'teamMember', 'team', 'draft', 'note', 'request']

before(async () => {
  db = await mf.getD1Database('DB')
  await run(...readFileSync(new URL('./schema.sql', import.meta.url), 'utf8').split(';').map((line) => line.trim()).filter((line) => line !== ''))
})
after(() => mf.dispose())

const inD1 = async (): Promise<World> => {
  await run(...tables.map((table) => `DELETE FROM ${table}`))
  return {
    hooks: d1(db),
    broken: (when) => d1(broken(db, when)),
    // Behind the look at the tables, behind the number, and behind the fields.
    halfway: [1, 2, 3].map((behind) => d1(broken(db, { behind }))),
    stepped: (step) => d1(stepped(db, step)),
    // D1 takes a batch as one, so nobody ever waits for one that is half sent.
    blocked: () => new Promise(() => {}),
    patience: 10_000,
    put: async (table, row) => { await db.prepare(`INSERT OR REPLACE INTO ${called(table)} (${Object.keys(row).join(', ')}) VALUES (${Object.keys(row).map(() => '?').join(', ')})`).bind(...Object.values(row)).run() },
    drop: async (table, id) => { await db.prepare(`DELETE FROM ${called(table)} WHERE id = ?`).bind(id).run() },
    rows: async (table) => (await db.prepare(`SELECT * FROM ${called(table)}`).all<Record<string, Value>>()).results.map((row) => ({ ...row })),
    requests: async () => (await db.prepare('SELECT number FROM request').all<{ number: string }>()).results.map((row) => row.number),
    make: async (table, row) => {
      await run(`CREATE TABLE ${called(table)} (${Object.entries(row).map(([name, value]) => `${name} ${typeof value === 'number' ? 'INTEGER' : 'TEXT'}${name === 'id' ? ' PRIMARY KEY' : ''}`).join(', ')})`)
      return () => run(`DROP TABLE ${called(table)}`)
    },
  }
}
const ask = async (procedure: string, me: number, given: Record<string, unknown>, { request = 'r', meanwhile, times, breaks }: More = {}) => {
  if (meanwhile !== undefined) waiting.set(String(request), meanwhile)
  const body = JSON.stringify({ program: home[procedure], procedure, me, given, request, waits: meanwhile !== undefined, times, breaks })
  const response = await mf.dispatchFetch('http://localhost', { method: 'POST', body })
  assert.equal(response.status, 200, await response.clone().text())
  return await response.json() as Awaited<ReturnType<Place['ask']>>
}

const files = { bookmarks: readFile(built('bookmarks')), drafts: readFile(built('drafts')), notes: readFile(built('notes')) }
for (const [says, holds] of promises) test(`promise: ${says}`, async () => holds(await inD1(), files))
for (const [says, holds] of requests) test(`request: ${says}`, async () => holds({ world: await inD1(), ask }))

const [mia, ana, ben, cleo, dan, nobody] = [1, 2, 3, 4, 5, 0]
const [design, article, draft] = [10, 20, 40]
const failed = { kind: 'Failed', says: 'Failed to save the bookmark.' }
const worked = { kind: 'Worked', fields: { id: article, title: 'New', url: 'https://a.example' } }
const notFound = { kind: 'NotFound' }
const start = async () => {
  const world = await inD1()
  await world.put('Team', { id: design, owner: cleo })
  await world.put('TeamMember', { id: 1, team: design, user: ana, role: 'editor' })
  await world.put('TeamMember', { id: 2, team: design, user: ben, role: 'reader' })
  await world.put('Bookmark', { id: article, owner: mia, team: design, url: 'https://a.example', title: 'Old' })
  return world
}
const startDraft = async (more: Record<string, Value> = {}) => {
  const world = await inD1()
  await world.put('Draft', { id: draft, owner: mia, reviewer: dan, writer: dan, title: 'Old', ...more })
  return world
}
const stored = async (world: World) => JSON.stringify(await Promise.all(['Team', 'TeamMember', 'Bookmark'].map(world.rows)))
const askBookmark = (me: number, id = article, request = 'r') => ask('updateBookmark', me, { id, newTitle: 'New' }, { request })
const askDraft = (me: number, procedure = 'updateDraft', more: More = {}) => ask(procedure, me, { id: draft, newTitle: 'New' }, more)
const draftTitle = async () => (await db.prepare('SELECT title FROM draft').first<{ title: string }>())?.title

test('a stored id that JavaScript can not tell from its neighbor gives nobody else a right, and takes none from an editor', async () => {
  await start()
  await run(`UPDATE bookmark SET owner = 9007199254740993`)
  assert.deepEqual((await askBookmark(dan)).answer, notFound)
  assert.deepEqual((await askBookmark(ana)).answer, worked)
  await startDraft()
  await run('UPDATE draft SET reviewer = 9007199254740993')
  assert.deepEqual((await askDraft(mia, 'readDraft')).answer, { kind: 'Failed', says: 'Failed to read the draft.' })
  assert.deepEqual((await askDraft(ben, 'readDraft')).answer, notFound)
})

test('a stored text of another type fails for who may save it, and nobody else learns of it', async () => {
  for (const change of [`UPDATE bookmark SET url = x'00'`, `UPDATE bookmark SET title = x'00'`]) {
    const world = await start()
    await run(change)
    const before = await stored(world)
    for (const me of [mia, ana]) assert.deepEqual(await askBookmark(me), { answer: failed, reads: 1, saves: [] }, change)
    assert.deepEqual((await askBookmark(ben)).answer, { kind: 'Refused', says: 'You may not do this.' })
    for (const me of [dan, nobody]) assert.deepEqual(await askBookmark(me), await askBookmark(me, 21), `${change} for ${me}`)
    assert.equal(await stored(world), before, change)
    assert.deepEqual(await world.requests(), [], change)
  }
  await startDraft()
  await run(`UPDATE draft SET title = x'00'`)
  for (const [me, answer] of [[nobody, { kind: 'SignedOut' }], [mia, { kind: 'Failed', says: 'Failed to read the draft.' }], [ben, notFound]] as const) assert.deepEqual((await askDraft(me, 'readDraft')).answer, answer)
})

test('a stored id or role of another type gives nobody a right', async () => {
  for (const [change, me] of [
    [`UPDATE bookmark SET owner = '0x1', team = NULL`, mia], [`UPDATE bookmark SET team = '0xa'`, ana], [`UPDATE team SET owner = '0x4'`, cleo], [`UPDATE teamMember SET role = x'00'`, ana],
  ] as const) {
    const world = await start()
    await run(change)
    const before = await stored(world)
    assert.deepEqual(await askBookmark(me), { answer: notFound, reads: 1, saves: [] }, change)
    assert.equal(await stored(world), before, change)
  }
})

test('nothing is saved where the table of the requests is another one, or other rows could change too', async () => {
  const other = (columns: string) => ['DROP TABLE request', `CREATE TABLE request (${columns})`]
  const back = other('number TEXT PRIMARY KEY NOT NULL, holds INTEGER NOT NULL')
  for (const [change, undo] of [
    [other('number TEXT PRIMARY KEY NOT NULL, holds INTEGER'), back], [other('number TEXT PRIMARY KEY NOT NULL, holds INTEGER NOT NULL ON CONFLICT IGNORE'), back], [other('number TEXT NOT NULL, holds INTEGER NOT NULL'), back],
    [['CREATE UNIQUE INDEX one ON draft (title)', 'CREATE TABLE _cforeign (title TEXT REFERENCES draft (title) ON UPDATE CASCADE)', `INSERT INTO _cforeign VALUES ('Old')`], ['DROP TABLE _cforeign', 'DROP INDEX one']],
    [['ALTER TABLE draft ADD COLUMN mirror TEXT AS (title)'], ['ALTER TABLE draft DROP COLUMN mirror']],
    [['CREATE TRIGGER more AFTER UPDATE ON draft BEGIN SELECT 1; END'], ['DROP TRIGGER more']],
  ]) {
    await startDraft()
    await run(...change)
    try {
      assert.deepEqual(await askDraft(mia), { answer: { kind: 'Failed', says: 'Failed to save the draft.' }, reads: 1, saves: [FAILED] }, change.join('; '))
      assert.equal(await draftTitle(), 'Old')
    } finally {
      await run(...undo)
    }
  }
  assert.equal((await askDraft(mia)).answer.kind, 'Worked')
})

test('a change from small to capital letters in between is noticed, also where the column takes them for the same', async () => {
  await run('ALTER TABLE draft RENAME TO kept', 'CREATE TABLE draft (id INTEGER PRIMARY KEY, owner INTEGER NOT NULL, reviewer INTEGER, writer INTEGER, title TEXT NOT NULL COLLATE NOCASE)')
  try {
    await startDraft()
    assert.deepEqual(await askDraft(mia, 'updateDraft', { meanwhile: () => run(`UPDATE draft SET title = 'OLD'`) }), { answer: { kind: 'Worked', fields: { title: 'OLD' } }, reads: 2, saves: [CHANGED, SAVED] })
  } finally {
    await run('DROP TABLE draft', 'ALTER TABLE kept RENAME TO draft')
  }
})

test('a table can have a name that the hooks use inside of a statement', async () => {
  for (const table of ['Seen', 'R', 'X', 'M', 'Facts', 'F0', 'Select']) await wide(await inD1(), table, 2, (start, i) => `${start}${i}`)
})

test('the database takes no trigger or table that only one connection would see', async () => {
  for (const sql of ['CREATE TEMP TRIGGER more AFTER UPDATE ON draft BEGIN SELECT 1; END', 'CREATE TEMP TABLE draft (id INTEGER)', `ATTACH ':memory:' AS other`]) {
    await assert.rejects(db.prepare(sql).run(), /not authorized|SQLITE_AUTH/, sql)
  }
})
