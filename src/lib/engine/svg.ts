/**
 * Formats a number for SVG output: at most 2 decimals (4 below 1, where
 * opacity/offset/frequency values live and 2 decimals would erase them),
 * halves rounded away from zero, no trailing zeros and never `-0` (EXP-02).
 */
export function num(n: number): string {
	if (!Number.isFinite(n)) {
		throw new RangeError(`Cannot write non-finite number to SVG: ${n}`);
	}
	const scale = Math.abs(n) < 1 ? 10000 : 100;
	const rounded = (Math.sign(n) * Math.round(Math.abs(n) * scale)) / scale;
	return String(rounded === 0 ? 0 : rounded);
}

export type AttrValue = number | string;

function escapeAttr(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

/**
 * Escapes raw text for element content (e.g. inside `<text>`), where `el()`
 * deliberately passes children through as markup. Pattern code that puts
 * characters into a text element must run them through this first.
 */
export function escapeText(value: string): string {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Tags `el()` may emit: the shapes, gradients, filters and text the pattern
 * and effect catalogues actually use, plus title/desc. Anything else —
 * script, style, a, image, foreignObject, animation — is rejected, so a
 * pattern cannot smuggle active content into an exported SVG. Extend this
 * list deliberately when a pattern needs a new safe element.
 */
const ALLOWED_TAGS = new Set([
	'svg',
	'defs',
	'g',
	'path',
	'rect',
	'circle',
	'ellipse',
	'line',
	'polyline',
	'polygon',
	'use',
	'text',
	'tspan',
	'title',
	'desc',
	'linearGradient',
	'radialGradient',
	'stop',
	'pattern',
	'clipPath',
	'filter',
	'feTurbulence',
	'feColorMatrix',
	'feMerge',
	'feMergeNode'
]);

/**
 * Attributes `el()` may emit, inventoried from the 200 patterns + effects.
 * Event handlers (`on*`), `style` and anything unlisted are rejected.
 * `href`/`xlink:href` and `url(...)` values are additionally restricted to
 * same-document fragments below, so references can never leave the file.
 */
const ALLOWED_ATTRS = new Set([
	'xmlns',
	'id',
	'viewBox',
	'preserveAspectRatio',
	'x',
	'y',
	'x1',
	'y1',
	'x2',
	'y2',
	'cx',
	'cy',
	'r',
	'rx',
	'ry',
	'fx',
	'fy',
	'width',
	'height',
	'd',
	'points',
	'transform',
	'fill',
	'fill-opacity',
	'fill-rule',
	'stroke',
	'stroke-width',
	'stroke-opacity',
	'stroke-dasharray',
	'stroke-dashoffset',
	'stroke-linecap',
	'stroke-linejoin',
	'opacity',
	'clip-path',
	'filter',
	'href',
	'xlink:href',
	'offset',
	'stop-color',
	'stop-opacity',
	'gradientUnits',
	'gradientTransform',
	'spreadMethod',
	'patternUnits',
	'patternTransform',
	'color-interpolation-filters',
	'type',
	'in',
	'result',
	'values',
	'baseFrequency',
	'numOctaves',
	'seed',
	'font-family',
	'font-size',
	'font-weight',
	'letter-spacing',
	'text-anchor',
	'textLength',
	'lengthAdjust',
	'dominant-baseline',
	'xml:space'
]);

const FRAGMENT_HREF = /^#[^\s"'<>]+$/;
const FRAGMENT_URL = /^url\(#[^\s"'<>]+\)$/;
const SVG_XMLNS = 'http://www.w3.org/2000/svg';

/**
 * Builds one SVG element. Numbers go through `num()`. Styling must use
 * presentation attributes, so `style` is rejected as a tag or attribute
 * (ENG-01); tags and attributes outside the allowlists above are rejected
 * too. Children are trusted markup built by pattern code — escape raw text
 * with `escapeText()` before interpolating it.
 */
export function el(tag: string, attrs: Record<string, AttrValue>, children = ''): string {
	if (tag === 'style') {
		throw new Error('SVG output must not contain a <style> element');
	}
	if (!ALLOWED_TAGS.has(tag)) {
		throw new Error(`SVG element <${tag}> is not in the engine allowlist`);
	}
	let out = `<${tag}`;
	for (const [name, value] of Object.entries(attrs)) {
		if (name === 'style') {
			throw new Error('SVG output must not contain a style attribute');
		}
		if (!ALLOWED_ATTRS.has(name)) {
			throw new Error(`SVG attribute "${name}" is not in the engine allowlist`);
		}
		if (typeof value === 'string') {
			if ((name === 'href' || name === 'xlink:href') && !FRAGMENT_HREF.test(value)) {
				throw new Error(`SVG ${name} must be a same-document fragment, got "${value}"`);
			}
			if (value.includes('url(') && !FRAGMENT_URL.test(value)) {
				throw new Error(`SVG ${name} url() must be a same-document fragment, got "${value}"`);
			}
			if (name === 'xmlns' && value !== SVG_XMLNS) {
				throw new Error(`SVG xmlns must be "${SVG_XMLNS}", got "${value}"`);
			}
		}
		out += ` ${name}="${typeof value === 'number' ? num(value) : escapeAttr(value)}"`;
	}
	return children === '' ? `${out}/>` : `${out}>${children}</${tag}>`;
}

/**
 * Suffixes every id in a rendered SVG with `-<uid>` and rewrites the
 * references to match (`url(#id)`, `href="#id"`, `xlink:href="#id"`), so
 * several copies of one design can share a page without pointing at each
 * other's definitions — a copy hidden with `display:none` would otherwise
 * leave the visible copy's gradients and `<use>` shapes empty.
 */
export function scopeSvgIds(svg: string, uid: string): string {
	if (!/^[a-zA-Z0-9_-]+$/.test(uid)) {
		throw new Error(`SVG id scope must be alphanumeric, got "${uid}"`);
	}
	return svg
		.replace(/(\s)id="([^"]+)"/g, `$1id="$2-${uid}"`)
		.replace(/url\(#([^)]+)\)/g, `url(#$1-${uid})`)
		.replace(/(\s(?:xlink:)?href="#)([^"]+)"/g, `$1$2-${uid}"`);
}
