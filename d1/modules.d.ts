// What a Worker loads that is no TypeScript.
declare module '*.wasm' {
  const module: WebAssembly.Module
  export default module
}
declare module '*.rpb' {
  const bytes: ArrayBuffer
  export default bytes
}
