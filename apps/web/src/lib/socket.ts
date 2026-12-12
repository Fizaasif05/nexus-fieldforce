import { io, type Socket } from "socket.io-client";
import { getAccessToken } from "./api/http";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export function createSocket(): Socket {
  return io(baseURL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
    auth: (cb) => cb({ token: getAccessToken() }),
  });
}
