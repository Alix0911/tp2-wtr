import type { Participant, Poll, Vote } from "./types.js";

export const rooms = ["Salle 1", "Salle 2", "Salle 3"];
export const participants = new Map<Participant["pseudo"], Participant>(); 
export const polls: Poll[] = [];
export const votes: Vote[] = [];