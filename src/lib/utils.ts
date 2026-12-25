import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function str(val: unknown, fallback = ""): string {
  return typeof val === "string" || typeof val === "number" ? String(val) : fallback;
}
