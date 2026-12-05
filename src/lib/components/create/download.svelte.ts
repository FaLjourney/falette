import type { Size } from '../../engine/types';
import { downloadFile } from '../../export/download';
import { checkPngSize, svgToPng, type PngCheck } from '../../export/png';

/** Where Download meets the browser, so tests can stand in for the canvas and the file. */
export interface DownloadEnvironment {
	check(size: Size): PngCheck;
	encode(svg: string, size: Size): Promise<Blob>;
	save(blob: Blob, name: string): void;
}

const browserDownloads: DownloadEnvironment = {
	check: checkPngSize,
	encode: svgToPng,
	save: downloadFile
};

export interface DownloadRequest {
	/** Called once the button is busy, so the render does not hold up the busy state. */
	svg(): string;
	size: Size;
	name: string;
}

/**
 * State of the Download button (EXP-01, EXP-06, EXP-07): busy while a PNG is made, failed after
 * one could not be made, and too large when this browser cannot make a PNG of the design's size.
 * It holds no text: the page shows the messages in its language.
 */
export function createDownload(env: DownloadEnvironment = browserDownloads) {
	let busy = $state(false);
	let failed = $state(false);
	let tooLarge = $state.raw<Size | null>(null);

	return {
		get busy() {
			return busy;
		},
		get failed() {
			return failed;
		},
		/** The design's size when the browser cannot make a PNG of it, otherwise `null`. */
		get tooLarge() {
			return tooLarge;
		},

		/** Checks the size of the design; call it whenever the size changes. */
		check(size: Size) {
			const fits = env.check(size).ok;
			if (fits) {
				tooLarge = null;
			} else if (tooLarge?.width !== size.width || tooLarge?.height !== size.height) {
				tooLarge = { width: size.width, height: size.height };
			}
		},

		/** Makes and saves the PNG. Does nothing while busy or while the size is too large. */
		async start(request: DownloadRequest) {
			if (busy || tooLarge !== null) return;
			busy = true;
			failed = false;
			try {
				const blob = await env.encode(request.svg(), request.size);
				env.save(blob, request.name);
			} catch {
				failed = true;
			} finally {
				busy = false;
			}
		},
	};
}
