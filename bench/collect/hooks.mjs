export async function resolve(spec, ctx, next) {
  if (spec === 'node:child_process' && ctx.parentURL?.endsWith('/scraper/scrape.mjs')) return { url: new URL('./child-shim.mjs', import.meta.url).href, shortCircuit: true };
  return next(spec, ctx);
}
