import { theoryA } from "./theory-a";
import { theoryB } from "./theory-b";
import { theoryC } from "./theory-c";
import { theoryD } from "./theory-d";
import { theoryE } from "./theory-e";
import { theoryF } from "./theory-f";
import type { Lesson, Module } from "./types";

export const modules: Module[] = [...theoryA, ...theoryB, ...theoryC, ...theoryD, ...theoryE, ...theoryF];
export const allLessons: { lesson: Lesson; module: Module }[] = modules.flatMap((m) =>
  m.lessons.map((lesson) => ({ lesson, module: m })),
);
export const findLesson = (id: string) => allLessons.find((x) => x.lesson.id === id);
