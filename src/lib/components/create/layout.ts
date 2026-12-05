/** How the two preview tiles sit on the stage: next to each other, or one above the other. */
export type Arrangement = 'side' | 'stacked';

/** Size of the stage's content box in px, which is what the CSS container units measure. */
export interface StageSize {
	width: number;
	height: number;
}

// Pixel sizes of the artboard of the Create design (docs/design-system/implementation.md gives the
// formulas but no numbers). The design system has no tokens for them. The gap between the columns
// is `--space-7` and comes from the stage's CSS, because spacing is a token.
export const LAYOUT = {
	/** Frame of a tile on each axis: 2 × (4 px line + 2 px gap). */
	frame: 12,
	/** Room kept for the hard shadow of a frame, which arrives with the session 2 tokens. */
	shadow: 8,
	/** Height for both captions and the space between the rows when the tiles are stacked. */
	captionStacked: 132,
	/** Height of the caption row under the side-by-side tiles. */
	captionSide: 56
} as const;

/**
 * Width in px of one wallpaper image (without its frame) when the stage shows the pair this way.
 * The CSS in `Preview.svelte` evaluates the same expressions with `cqw` and `cqh`, so what this
 * returns is what the stage draws. `ratio` is the wallpaper's width divided by its height.
 */
export function imageWidth(
	stage: StageSize,
	ratio: number,
	gap: number,
	arrangement: Arrangement
): number {
	const { frame, shadow, captionStacked, captionSide } = LAYOUT;
	const width =
		arrangement === 'side'
			? Math.min(
					(stage.width - gap - shadow) / 2 - frame,
					(stage.height - captionSide - shadow - frame) * ratio
				)
			: Math.min(
					stage.width - shadow - frame,
					((stage.height - captionStacked - shadow - 2 * frame) / 2) * ratio
				);
	return Math.max(0, width);
}

/**
 * The arrangement that makes both images larger (MODE-03). When both come out the same, which
 * includes a stage too small for either, a landscape wallpaper is stacked and a portrait or
 * square one goes side by side (the Create design).
 */
export function chooseArrangement(stage: StageSize, ratio: number, gap: number): Arrangement {
	const side = imageWidth(stage, ratio, gap, 'side');
	const stacked = imageWidth(stage, ratio, gap, 'stacked');
	if (side !== stacked) return side > stacked ? 'side' : 'stacked';
	return ratio > 1 ? 'stacked' : 'side';
}

/** The custom properties the stage's CSS reads, so its numbers and the ones above are one. */
export function stageProperties(ratio: number): Record<string, string> {
	return {
		'--ratio': String(ratio),
		'--frame': `${LAYOUT.frame}px`,
		'--shadow': `${LAYOUT.shadow}px`,
		'--caption-stacked': `${LAYOUT.captionStacked}px`,
		'--caption-side': `${LAYOUT.captionSide}px`
	};
}
