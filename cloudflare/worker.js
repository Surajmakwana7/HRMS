/** Passes every request on to the tunnel, so visitors only see this address. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const target = new URL(url.pathname + url.search, env.TUNNEL);
    const response = await fetch(new Request(target, request), { redirect: "manual" });

    // The API builds links to uploaded files from the tunnel's address.
    if (!response.headers.get("content-type")?.includes("application/json")) return response;
    const body = (await response.text()).replaceAll(env.TUNNEL, url.origin);
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response([204, 304].includes(response.status) ? null : body, { status: response.status, headers });
  },
};
