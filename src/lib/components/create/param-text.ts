import type { ParamDef, ParamValue } from '../../engine/types';
import type { MessageKey, Translate } from '../../i18n/index';
import type { Language } from '../../../params/lang';

/**
 * Label of one pattern param in the panel, from `patternPanel.params.<pattern>.<key>`. Keyed per
 * pattern, so a later pattern can give the same key another meaning. The key is built from module
 * data, so it is checked by a unit test, not by the type: tests/create/param-text.test.ts fails when
 * a param of a pattern module has no label in either dictionary.
 */
export function paramLabel(t: Translate, pattern: string, key: string): string {
	return t(`patternPanel.params.${pattern}.${key}` as MessageKey);
}

/** Label of one option of a choice param, from `patternPanel.options.<pattern>.<key>.<option>`. */
export function optionLabel(t: Translate, pattern: string, key: string, option: string): string {
	return t(`patternPanel.options.${pattern}.${key}.${option}` as MessageKey);
}

/** How a number param shows its value next to its label (docs/design-system: Slider, Field). */
export type ParamFormat = 'percent' | 'degree' | 'number';

/** A 0–1 range shows as a percentage, `angle` in degrees, anything else as a plain number. */
export function paramFormat(key: string, def: ParamDef): ParamFormat {
	if (def.type === 'number' && def.min === 0 && def.max === 1) return 'percent';
	if (key === 'angle') return 'degree';
	return 'number';
}

/**
 * The value as the slider shows it and as `aria-valuetext` reads it: "60%", "135°", "5". Narrow
 * units, so English writes "135°" and not "135 deg".
 */
export function formatParam(value: ParamValue, format: ParamFormat, lang: Language): string {
	if (typeof value === 'string') return value;
	if (format === 'percent') return new Intl.NumberFormat(lang, { style: 'percent' }).format(value);
	if (format === 'degree') {
		return new Intl.NumberFormat(lang, {
			style: 'unit',
			unit: 'degree',
			unitDisplay: 'narrow'
		}).format(value);
	}
	return new Intl.NumberFormat(lang).format(value);
}
