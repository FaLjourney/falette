import { el } from '../engine/svg';
import type { EffectModule } from './types';

// Warm light colours, deliberately not from the palette: a leak is stray
// light hitting film, so it keeps its orange/pink/yellow cast on any design.
const WARM = ['#ff6a00', '#ff4d6d', '#ffb703', '#ff8c42'];
const CORE = '#fff6e0';

const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** Warm light bleeding in from the edges, like a film camera leak. */
const lightLeaks: EffectModule = {
	id: 'light-leaks',
	name: 'Light Leaks',
	generate({ width, height, strength, rng, variant }) {
		if (strength <= 0) return '';
		const unit = Math.max(width, height);
		// Alpha overlay reads stronger on a pale background; ease it there.
		const peak = strength * (variant === 'light' ? 0.42 : 0.58);
		const leaks = 3 + Math.floor(rng() * 2);
		const colorOffset = Math.floor(rng() * WARM.length);
		let defs = '';
		let body = '';
		let flare = '';
		for (let i = 0; i < leaks; i++) {
			// Anchor each leak on an edge, centre just outside the canvas so
			// only the falloff bleeds in, brightest at the border.
			const side = Math.floor(rng() * 4);
			const along = lerp(0.05, 0.95, rng());
			const out = lerp(0, 0.12, rng()) * unit;
			const cx = side === 0 ? -out : side === 1 ? width + out : along * width;
			const cy = side === 2 ? -out : side === 3 ? height + out : along * height;
			const r = unit * lerp(0.4, 0.8, rng());
			const color = WARM[(colorOffset + i) % WARM.length];
			const alpha = peak * (i === 0 ? 1 : lerp(0.45, 0.75, rng()));
			const id = `light-leaks-${i}`;
			const stops =
				el('stop', { offset: '0%', 'stop-color': CORE, 'stop-opacity': alpha * 0.9 }) +
				el('stop', { offset: '18%', 'stop-color': color, 'stop-opacity': alpha }) +
				el('stop', { offset: '55%', 'stop-color': color, 'stop-opacity': alpha * 0.35 }) +
				el('stop', { offset: '100%', 'stop-color': color, 'stop-opacity': 0 });
			defs += el('radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx, cy, r }, stops);
			body += el('rect', { width, height, fill: `url(#${id})` });
			if (i === 0) {
				// Flare rings around the main leak, like glare inside a lens.
				for (let ring = 0; ring < 2; ring++) {
					flare += el('circle', {
						cx: cx + (rng() - 0.5) * r * 0.3,
						cy: cy + (rng() - 0.5) * r * 0.3,
						r: r * lerp(0.35, 0.6, rng()),
						fill: 'none',
						stroke: ring === 0 ? '#ff8fab' : '#ffc300',
						'stroke-width': unit * (ring === 0 ? 0.006 : 0.003),
						'stroke-opacity': strength * (ring === 0 ? 0.22 : 0.16)
					});
				}
			}
		}
		return el('defs', {}, defs) + body + flare;
	}
};

export default lightLeaks;
