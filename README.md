# backstory

**What lies behind a program.**

Backstory is the glue for [roleplay](https://github.com/whaaaley/roleplay), a small language for back ends. Roleplay's engine says what it wants through hooks, and each folder here does it with one tool, such as a database, a login or a way to answer requests.

It does for roleplay what [wardrobe](https://github.com/whaaaley/wardrobe) does for [cosplay](https://github.com/whaaaley/cosplay).

**It is early.** One tool is here so far, and nothing is ready for a real app.

| Folder | Tool | Which hooks |
| --- | --- | --- |
| `d1/` | [D1](https://developers.cloudflare.com/d1/), Cloudflare's database | reading a row, saving a row |

`d1/trials/` has the hooks of roleplay's two first trials, each written for one procedure. The ones in `d1/` work for every program that the engine can run so far, which is one whose procedures read one row, may change it, and answer. [The file of a program](https://github.com/whaaaley/roleplay/blob/main/docs/file.md) says what such a program may hold.

The database has to be laid out the way `d1/hooks.ts` expects:

- A table is called as in the program, with a small letter in front, and its columns are called like the fields.
- Each table has an `id`, a whole number that is there only once: `INTEGER PRIMARY KEY`. A save finds its row by it, so with two alike it would change both.
- A text stands in a column of type `TEXT`. What points to a row stands in one of type `INTEGER`, as a whole number from 0 to 2^53 - 1.
- Roles are found in a table `teamMember` with `team`, `user` and `role`, where `team` and `user` together are there only once: `UNIQUE (team, user)`. The name is fixed for now, since the file of a program doesn't say yet how a role is found.
- The requests stand in a table made with the exact line `REQUEST` in `d1/hooks.ts`.
- There are no triggers, no columns worked out from others, and no keys that change a row along with another one.

A save stops when one of the last two doesn't hold. Nobody checks the others yet, so they are up to whoever makes the tables. [What the proof takes for granted](https://github.com/whaaaley/roleplay/blob/main/docs/file.md#what-is-proven) has all of it.

Nothing here makes these tables yet.

Glue decides nothing. Roleplay says what each hook has to promise, and its tests try every promise on any tool. A tool stands here once it passes them all.

## Testing instructions

You need Go 1.27, Node 26, pnpm and the WebAssembly tools of [watertight](https://github.com/whaaaley/watertight) in the folder next door.

```sh
git clone --recurse-submodules https://github.com/whaaaley/backstory
cd backstory
pnpm install
scripts/check
```

`roleplay/` is roleplay at one fixed commit, with the interface of the hooks, the engine and the tests. Everything runs on this computer, in Cloudflare's own runtime with a local database.

## License

[MIT](LICENSE)
