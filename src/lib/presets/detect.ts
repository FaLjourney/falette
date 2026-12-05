import type { Size } from '../engine/types';
import { CUSTOM_MAX, CUSTOM_MIN, type Device } from '../share/link';
import presets from './presets.json' with { type: 'json' };

/** A preset matches when both sides are within this many percent of the preset's side (DEV-03). */
const TOLERANCE_PERCENT = 1;

function physicalSide(cssPixels: number, devicePixelRatio: number): number {
	const side = Math.round(cssPixels * (devicePixelRatio > 0 ? devicePixelRatio : 1));
	return Number.isFinite(side) ? Math.min(CUSTOM_MAX, Math.max(CUSTOM_MIN, side)) : CUSTOM_MIN;
}

/**
 * The device Create starts with for this screen (DEV-03). `screen` is `screen.width` and
 * `screen.height` in CSS px, `coarsePointer` is `(pointer: coarse)`: touch devices are phones and
 * tablets and read as portrait whatever the current rotation (U1). The preset whose sides both lie
 * within 1% of the physical size wins, otherwise the size itself ("Layar ini"), clamped to the
 * link limits so `writeLink()` always accepts it (DEV-04).
 */
export function detectDevice(
	screen: Size,
	devicePixelRatio: number,
	coarsePointer: boolean
): Device {
	const sides = [
		physicalSide(screen.width, devicePixelRatio),
		physicalSide(screen.height, devicePixelRatio)
	];
	const [w, h] = coarsePointer ? sides.sort((a, b) => a - b) : sides;
	// Integer arithmetic keeps the 1% boundary free of rounding error. No size matches two
	// presets: the closest pair differs by 8.5% on one side.
	const match = presets.find(
		(preset) =>
			100 * Math.abs(w - preset.width) <= TOLERANCE_PERCENT * preset.width &&
			100 * Math.abs(h - preset.height) <= TOLERANCE_PERCENT * preset.height
	);
	return match ? { preset: match.id } : { width: w, height: h };
}

/** Pixel size of a device: a preset's size from Appendix A, or the custom size itself. */
export function deviceSize(device: Device): Size {
	if ('preset' in device) {
		const preset = presets.find(({ id }) => id === device.preset);
		if (preset === undefined) {
			throw new RangeError(`Unknown preset: ${device.preset}`);
		}
		return { width: preset.width, height: preset.height };
	}
	return { width: device.width, height: device.height };
}
