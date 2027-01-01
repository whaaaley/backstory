# backstory

**What lies behind a program.**

Backstory is the glue for [roleplay](https://github.com/whaaaley/roleplay), a small language for back ends. Roleplay's engine says what it wants through hooks, and each folder here does it with one tool, such as a database, a login or a way to answer requests.

It does for roleplay what [wardrobe](https://github.com/whaaaley/wardrobe) does for [cosplay](https://github.com/whaaaley/cosplay).

**It is early.** One tool is here so far, and nothing is ready for a real app.

| Folder | Tool | Which hooks |
| --- | --- | --- |
| `d1/` | [D1](https://developers.cloudflare.com/d1/), Cloudflare's database | reading a row, saving a row |

`d1/trials/` has the hooks of roleplay's two first trials, each written for one procedure. The ones in `d1/` work for every program.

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
