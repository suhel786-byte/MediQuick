import type { Server as HttpServer } from "node:http";
import { Server, type Socket } from "socket.io";

export function createSocketServer(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: (process.env.CORS_ORIGINS ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      credentials: true
    }
  });

  io.on("connection", (socket: Socket) => {
    socket.on("order:join", (orderId: string) => {
      if (typeof orderId === "string" && orderId.length > 0) {
        socket.join(`order:${orderId}`);
      }
    });

    socket.on("disconnect", () => undefined);
  });

  return io;
}

