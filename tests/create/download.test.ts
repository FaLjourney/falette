import { describe, expect, it, vi } from 'vitest';
import {
	createDownload,
	type DownloadEnvironment
} from '../../src/lib/components/create/download.svelte';
import type { Size } from '../../src/lib/engine/types';

const SIZE: Size = { width: 1206, height: 2622 };
const LARGE: Size = { width: 7680, height: 4320 };

function deferred<T>() {
	let resolve!: (value: T) => void;
	let reject!: (error: unknown) => void;
	const promise = new Promise<T>((done, fail) => {
		resolve = done;
		reject = fail;
	});
	return { promise, resolve, reject };
}

/** A browser whose canvas cannot hold more than 16.7 MP, as iOS Safari (EXP-06). */
function fakeEnvironment() {
	const pending: ReturnType<typeof deferred<Blob>>[] = [];
	const env = {
		check: vi.fn((size: Size) =>
			size.width * size.height <= 16_777_216
				? { ok: true as const }
				: { ok: false as const, smaller: { width: 4096, height: 2304 } }
		),
		encode: vi.fn(() => {
			const next = deferred<Blob>();
			pending.push(next);
			return next.promise;
		}),
		save: vi.fn()
	} satisfies DownloadEnvironment;
	return { env, pending };
}

describe('createDownload (EXP-01, EXP-07)', () => {
	it('is busy while the PNG is made, then saves it under the name and is ready again', async () => {
		const { env, pending } = fakeEnvironment();
		const download = createDownload(env);
		const svg = vi.fn(() => '<svg/>');
		const started = download.start({ svg, size: SIZE, name: 'a.png' });
		expect(download.busy).toBe(true);
		expect(svg).toHaveBeenCalledOnce();
		expect(env.encode).toHaveBeenCalledWith('<svg/>', SIZE);
		const blob = new Blob(['png']);
		pending[0].resolve(blob);
		await started;
		expect(env.save).toHaveBeenCalledWith(blob, 'a.png');
		expect(download.busy).toBe(false);
		expect(download.failed).toBe(false);
	});

	it('ignores a second press while busy', async () => {
		const { env, pending } = fakeEnvironment();
		const download = createDownload(env);
		const first = download.start({ svg: () => '<svg/>', size: SIZE, name: 'a.png' });
		await download.start({ svg: () => '<svg/>', size: SIZE, name: 'a.png' });
		expect(env.encode).toHaveBeenCalledOnce();
		pending[0].resolve(new Blob());
		await first;
		expect(env.save).toHaveBeenCalledOnce();
	});

	it('marks a failure, saves nothing, and is ready to try again', async () => {
		const { env, pending } = fakeEnvironment();
		const download = createDownload(env);
		const started = download.start({ svg: () => '<svg/>', size: SIZE, name: 'a.png' });
		pending[0].reject(new Error('out of memory'));
		await started;
		expect(download.failed).toBe(true);
		expect(download.busy).toBe(false);
		expect(env.save).not.toHaveBeenCalled();
		const again = download.start({ svg: () => '<svg/>', size: SIZE, name: 'a.png' });
		expect(download.failed).toBe(false);
		pending[1].resolve(new Blob());
		await again;
		expect(env.save).toHaveBeenCalledOnce();
	});
});

describe('createDownload: a size the browser cannot make (EXP-06)', () => {
	it('is too large for a size that does not fit, and refuses to start', async () => {
		const { env } = fakeEnvironment();
		const download = createDownload(env);
		download.check(LARGE);
		expect(download.tooLarge).toEqual(LARGE);
		await download.start({ svg: () => '<svg/>', size: LARGE, name: 'a.png' });
		expect(env.encode).not.toHaveBeenCalled();
		expect(download.busy).toBe(false);
	});

	it('is no longer too large once the size fits again', () => {
		const { env } = fakeEnvironment();
		const download = createDownload(env);
		download.check(LARGE);
		download.check(SIZE);
		expect(download.tooLarge).toBeNull();
	});

	it('keeps the same object for the same size, so nothing reacts to a repeated check', () => {
		const { env } = fakeEnvironment();
		const download = createDownload(env);
		download.check(LARGE);
		const first = download.tooLarge;
		download.check({ ...LARGE });
		expect(download.tooLarge).toBe(first);
	});
});
