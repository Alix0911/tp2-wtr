import type { Server } from "socket.io";
import { polls, rooms } from "./data.js";
import { answer } from "./participants.js";
import { getResults, sendPoll, sendStats } from "./polls.js";
import type { Poll } from "./types.js";

export function registerAdmin(io: Server) {
  const admin = io.of("/admin");

  admin.use((socket, next) => {
    const token: unknown = socket.handshake.auth.token;
    if (typeof token !== "string" || token !== process.env.ADMIN_TOKEN)
      return next(new Error("Token invalide"));
    next();
  });

  admin.on("connection", (socket) => {
    console.log("animateur connecté");
    socket.emit("rooms", rooms);
    for (const poll of polls) socket.emit("poll", { poll, results: getResults(poll) });
        sendStats(io); 

    socket.on("open-poll", (data: unknown, reply: unknown) => {
      const { room, question, choices } = (data ?? {}) as Record<string, unknown>;

      if (typeof room !== "string" || !rooms.includes(room))
        return answer(reply, { ok: false, error: "Salle inconnue" });
      if (typeof question !== "string" || question.trim() === "")
        return answer(reply, { ok: false, error: "Question vide" });
      if (!Array.isArray(choices) || choices.length < 2 || choices.length > 4)
        return answer(reply, { ok: false, error: "Il faut entre 2 et 4 choix" });

      const list: unknown[] = choices;
      const cleanChoices = list.map(c => (typeof c === "string" ? c.trim() : ""));
      if (cleanChoices.includes(""))
        return answer(reply, { ok: false, error: "Un choix est vide ou invalide" });
      if (new Set(cleanChoices).size !== cleanChoices.length)
        return answer(reply, { ok: false, error: "Deux choix sont identiques" });

      if (polls.some(p => p.room === room && p.open))
        return answer(reply, { ok: false, error: "Un sondage est déjà ouvert dans cette salle" });

      const poll: Poll = {
        id: polls.length + 1,
        room,
        question: question.trim(),
        choices: cleanChoices,
        open: true,
      };
      polls.push(poll);
      sendPoll(io, poll);
      answer(reply, { ok: true });
    });

    socket.on("close-poll", (room: unknown, reply: unknown) => {
      const poll = polls.find(p => p.room === room && p.open);
      if (!poll) return answer(reply, { ok: false, error: "Aucun sondage ouvert dans cette salle" });
      poll.open = false;
      sendPoll(io, poll); 
      answer(reply, { ok: true });
    });
  });
}