/** Largest numeric seed Create draws (PAT-04). */
const SEED_MAX = 99999;

/**
 * A new numeric seed from 1 to 99999 as text (PAT-05), never equal to `previous`, so the Random
 * button always changes the wallpaper. This folder is outside the engine, where `Math.random()` is
 * banned (ENG-02); `random` is a parameter so tests can steer it.
 */
export function randomSeed(previous?: string, random: () => number = Math.random): string {
	let seed: string;
	do {
		seed = String(1 + Math.floor(random() * SEED_MAX));
	} while (seed === previous);
	return seed;
}
