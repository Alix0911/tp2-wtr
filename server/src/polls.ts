import type { Server } from "socket.io";
import { participants, polls, rooms, votes } from "./data.js";
import type { Poll } from "./types.js";

export function getResults(poll: Poll): Record<string, number> {
  return Object.fromEntries(poll.choices.map(choice => [
    choice,
    votes.filter(v => v.pollId === poll.id && v.choice === choice).length,
  ]));
}

export function sendPoll(io: Server, poll: Poll) {
  const state = { poll, results: getResults(poll) };
  io.to(poll.room).emit("poll", state);
  io.of("/admin").emit("poll", state);
  sendStats(io); 
}

export function sendStats(io: Server) {
  const stats = rooms.map(room => {
    const present = [...participants.values()].filter(p => p.room === room);
    const poll = polls.filter(p => p.room === room).at(-1);
    const voted = present.filter(p => votes.some(v => v.pollId === poll?.id && v.pseudo === p.pseudo));
    return { room, pseudos: present.map(p => p.pseudo), voted: voted.length };
  });
  io.of("/admin").emit("stats", stats);
}