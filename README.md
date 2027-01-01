<h1 align="center">backstory</h1>

<p align="center">
  <a href="https://github.com/whaaaley/backstory/actions/workflows/check.yaml"><img src="https://github.com/whaaaley/backstory/actions/workflows/check.yaml/badge.svg?branch=main" alt="Check"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/MIT-blue" alt="License: MIT"></a>
</p>

**What lies behind a program.**

Backstory is the glue for [roleplay](https://github.com/whaaaley/roleplay), a small language for back ends. Roleplay's engine says what it wants through hooks, and each folder here does it with one tool, such as a database, a login or a way to answer requests.

It does for roleplay what [wardrobe](https://github.com/whaaaley/wardrobe) does for [cosplay](https://github.com/whaaaley/cosplay).

**It is early.** One tool is here so far, and nothing is ready for a real app.

| Folder | Tool | Which hooks |
| --- | --- | --- |
| `d1/` | [D1](https://developers.cloudflare.com/d1/), Cloudflare's database | reading a row, saving a row |

## Background

Databases, logins and platforms keep changing, and an app shouldn't have to. So a program in roleplay says what it means, and what ties it to a tool stands here.
When a tool changes, only its folder here follows.

Glue decides nothing. Roleplay says what each hook has to promise, and its tests try every promise on any tool. A tool stands here once it passes them all.

## Usage

There is no package to install yet. Get the repository together with roleplay, which it holds at one commit:

```sh
git clone --recurse-submodules https://github.com/whaaaley/backstory
```

`d1/hooks.ts` has the hooks, and `d1/tests/worker.ts` is a Worker that uses them. They work for every program that the engine can run so far, which is one whose procedures read one row, may change it, and answer. [The file of a program](https://github.com/whaaaley/roleplay/blob/main/docs/file.md) says what such a program may hold.

### Lay out the tables

Nothing here makes the tables yet, so they are up to you:

- A table is called as in the program, with a small letter in front, and its columns are called like the fields.
- Each table has an `id`, a whole number that is there only once: `INTEGER PRIMARY KEY`. A save finds its row by it, so with two alike it would change both.
- A text stands in a column of type `TEXT`. What points to a row stands in one of type `INTEGER`, as a whole number from 0 to 2^53 - 1.
- Roles are found in a table `teamMember` with `team`, `user` and `role`, where `team` and `user` together are there only once: `UNIQUE (team, user)`. The name is fixed for now, since the file of a program doesn't say yet how a role is found.
- The requests stand in a table made with the exact line `REQUEST` in `d1/hooks.ts`.
- There are no triggers, no columns worked out from others, and no keys that change a row along with another one.

A save stops when one of the last two doesn't hold. Nobody checks the others yet. [What the proof takes for granted](https://github.com/whaaaley/roleplay/blob/main/docs/file.md#what-is-proven) has all of it.

## Project structure

```
d1/
  hooks.ts      the hooks to D1
  modules.d.ts  the types of what a Worker loads that is no TypeScript
  tests/        what roleplay asks of a tool, tried on D1
  trials/       the hooks of roleplay's two first trials, each written for one procedure
roleplay/       the language and its engine, at the commit git names
scripts/        the checks
```

Each tool gets a folder of its own, with its tests inside.

## Testing instructions

```sh
scripts/check lint       # the file names and the types
scripts/check test       # what roleplay asks of a tool, tried on each one here
scripts/check cov        # how much of the hooks the tests reach
scripts/check decisions  # the written rules
```

You need Go 1.27, Node 26, pnpm with `pnpm install` run once, and [watertight](https://github.com/whaaaley/watertight) in the folder next door. Everything runs on your computer, in Cloudflare's own runtime with a local database.

## Code style

- A tool's folder holds only what that tool needs. What decides something belongs to roleplay.
- A hook hands an error on as a value. It says that a save failed only where surely nothing was stored.
- Nothing in `roleplay/` is changed here.

## Contributing

Each commit is one Conventional Commits line. Run `git config core.hooksPath .hooks` once per clone to have it checked.

## License

[MIT](LICENSE)
