import type { Server } from "socket.io";
import { votes } from "./data.js";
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
}