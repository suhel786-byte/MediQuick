import http from "node:http";
import { createApp } from "./server";
import { createSocketServer } from "./realtime/socket";

const port = Number(process.env.PORT ?? 8080);
const app = createApp();

const server = http.createServer(app);
createSocketServer(server);

server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[api] listening on :${port}`);
});

