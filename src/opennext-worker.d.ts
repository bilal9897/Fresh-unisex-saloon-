/// <reference types="@cloudflare/workers-types" />

declare module '../.open-next/worker.js' {
  const worker: {
    fetch: (request: Request, env: unknown, ctx: ExecutionContext) => Promise<Response>;
  };
  export default worker;
}
