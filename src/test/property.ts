export interface Rng {
  next: () => number;
  int: (min: number, max: number) => number;
  bool: (probability?: number) => boolean;
  pick: <T>(items: readonly T[]) => T;
  string: (maxLength?: number, alphabet?: string) => string;
  array: <T>(gen: () => T, minLength?: number, maxLength?: number) => T[];
  bytes: (minLength?: number, maxLength?: number) => Uint8Array;
}

const DEFAULT_ALPHABET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 _-./\\!@#é日";

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const bool = (probability = 0.5) => next() < probability;
  const pick = <T>(items: readonly T[]) => items[int(0, items.length - 1)];
  const string = (maxLength = 24, alphabet = DEFAULT_ALPHABET) => {
    const len = int(0, maxLength);
    let out = "";
    for (let i = 0; i < len; i += 1) {
      out += alphabet[int(0, alphabet.length - 1)];
    }
    return out;
  };
  const array = <T>(gen: () => T, minLength = 0, maxLength = 8) => {
    const len = int(minLength, maxLength);
    return Array.from({ length: len }, () => gen());
  };
  const bytes = (minLength = 0, maxLength = 64) => {
    const len = int(minLength, maxLength);
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      out[i] = int(0, 255);
    }
    return out;
  };

  return { next, int, bool, pick, string, array, bytes };
}

export function forAll<T>(
  runs: number,
  generate: (rng: Rng) => T,
  check: (value: T) => void,
  seed = 0x5f3759df,
): void {
  const rng = createRng(seed);
  for (let i = 0; i < runs; i += 1) {
    const value = generate(rng);
    try {
      check(value);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Property failed (seed=${seed}, run=${i}, input=${JSON.stringify(value)}): ${detail}`,
        { cause: error },
      );
    }
  }
}

export async function forAllAsync<T>(
  runs: number,
  generate: (rng: Rng) => T,
  check: (value: T) => Promise<void>,
  seed = 0x5f3759df,
): Promise<void> {
  const rng = createRng(seed);
  for (let i = 0; i < runs; i += 1) {
    const value = generate(rng);
    try {
      await check(value);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Property failed (seed=${seed}, run=${i}, input=${JSON.stringify(value)}): ${detail}`,
        { cause: error },
      );
    }
  }
}
