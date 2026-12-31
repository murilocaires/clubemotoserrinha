// O Codespaces entrega as visitas como se fossem para localhost, e o site recusa escrita quando
// Origin e Host diferem. Aqui o Host volta a ser o endereço que a pessoa abriu, e só ele.
import { createServer, request } from "node:http";

const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: domain = "app.github.dev" } =
  process.env;
const own = ["localhost:3000", CODESPACE_NAME && `${CODESPACE_NAME}-3000.${domain}`];

createServer((incoming, outgoing) => {
  const { origin } = incoming.headers;
  const host = URL.canParse(origin ?? "") ? new URL(origin).host : "";
  const headers = { ...incoming.headers, ...(own.includes(host) && { host }) };
  const { method, url: path } = incoming;
  const forwarded = request({ port: 3001, method, path, headers }, (response) => {
    outgoing.writeHead(response.statusCode ?? 502, response.headers);
    response.pipe(outgoing);
  });
  forwarded.on("error", () =>
    outgoing.headersSent ? outgoing.destroy() : outgoing.writeHead(502).end(),
  );
  outgoing.on("close", () => forwarded.destroy());
  incoming.pipe(forwarded);
}).listen(3000);
