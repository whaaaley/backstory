// What a Worker loads that is no TypeScript.
declare module '*.wasm' {
  const module: WebAssembly.Module
  export default module
}
declare module '*.program' {
  const bytes: ArrayBuffer
  export default bytes
}
