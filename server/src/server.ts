import express from "express";
import { Server } from "socket.io";
import { registerParticipants } from "./participants.js";
import { registerAdmin } from "./admin.js";

const app = express();

const PORT = Number(process.env.PORT) || 3001;
const server = app.listen(PORT, () => console.log(`http://localhost:${PORT}`));

const io = new Server(server, { cors: { origin: "*" } });

registerParticipants(io);
registerAdmin(io);