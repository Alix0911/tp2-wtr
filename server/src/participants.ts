import type { Server, Socket } from "socket.io";
import { participants, rooms } from "./data.js";
import type { Participant } from "./types.js";

type Answer = { ok: true } | { ok: false; error: string };

export function answer(reply: unknown, res: Answer) {
  if (typeof reply === "function") reply(res);
}

function readPseudo(socket: Socket): string {
  const pseudo: unknown = socket.handshake.auth.pseudo;
  return typeof pseudo === "string" ? pseudo.trim() : "";
}

function sendPresence(io: Server, room: string) {
  const pseudos = [...participants.values()]
    .filter(p => p.room === room)
    .map(p => p.pseudo);
  io.to(room).emit("presence", { room, pseudos });
}

export function registerParticipants(io: Server) {
  io.use((socket, next) => {
    const pseudo = readPseudo(socket);
    if (pseudo === "") return next(new Error("Pseudo manquant"));
    if (participants.has(pseudo)) return next(new Error("Pseudo déjà pris"));
    next();
  });

  io.on("connection", (socket) => {
    const participant: Participant = { pseudo: readPseudo(socket), room: null };
    participants.set(participant.pseudo, participant);
    console.log("connecté :", participant.pseudo);
    socket.emit("rooms", rooms);

    socket.on("join-room", (room: unknown, reply: unknown) => {
      if (typeof room !== "string" || !rooms.includes(room))
        return answer(reply, { ok: false, error: "Salle inconnue" });

      const oldRoom = participant.room;
      if (oldRoom === room) return answer(reply, { ok: true });
      if (oldRoom) socket.leave(oldRoom);
      socket.join(room);
      participant.room = room;

      if (oldRoom) sendPresence(io, oldRoom);
      sendPresence(io, room);
      answer(reply, { ok: true });
    });

    socket.on("disconnect", () => {
      participants.delete(participant.pseudo);
      if (participant.room) sendPresence(io, participant.room);
      console.log("parti :", participant.pseudo);
    });
  });
}