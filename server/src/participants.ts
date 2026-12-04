import type { Server, Socket } from "socket.io";
import { participants, polls, rooms, votes } from "./data.js";
import { getResults, sendPoll, sendStats } from "./polls.js";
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
    sendStats(io); 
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
      const poll = polls.filter(p => p.room === room).at(-1);
      if (poll) socket.emit("poll", { poll, results: getResults(poll) });
      answer(reply, { ok: true });
    });

    socket.on("vote", (data: unknown, reply: unknown) => {
      const { pollId, choice } = (data ?? {}) as Record<string, unknown>;
      const poll = polls.find(p => p.id === pollId);

      if (!poll) return answer(reply, { ok: false, error: "Sondage inconnu" });
      if (!poll.open) return answer(reply, { ok: false, error: "Sondage clos" });
      if (participant.room !== poll.room)
        return answer(reply, { ok: false, error: "Vous n'êtes pas dans la salle de ce sondage" });
      if (typeof choice !== "string" || !poll.choices.includes(choice))
        return answer(reply, { ok: false, error: "Choix inconnu" });
      if (votes.some(v => v.pollId === poll.id && v.pseudo === participant.pseudo))
        return answer(reply, { ok: false, error: "Vous avez déjà voté" });

      votes.push({ pollId: poll.id, pseudo: participant.pseudo, choice });
      answer(reply, { ok: true });
      sendPoll(io, poll); 
    });

    socket.on("disconnect", () => {
      participants.delete(participant.pseudo);
      if (participant.room) sendPresence(io, participant.room);
      console.log("parti :", participant.pseudo);
    });
  });
}