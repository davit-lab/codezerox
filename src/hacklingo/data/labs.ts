import { labLameNest, labBorjomi } from "./labs-a";
import { labMtkvari, labCiphers, labLogs } from "./labs-b";
import type { Lab } from "./types";

export const labs: Lab[] = [labLameNest, labBorjomi, labCiphers, labMtkvari, labLogs];
export const getLab = (id: string) => labs.find((l) => l.id === id);
