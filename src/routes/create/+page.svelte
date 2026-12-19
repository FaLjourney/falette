<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PatternPicker from '#lib/components/PatternPicker.svelte';
	import PalettePicker from '#lib/components/PalettePicker.svelte';
	import Wallpaper from '#lib/components/Wallpaper.svelte';
	import {
		DEVICE_CATEGORIES,
		DEVICE_PRESETS,
		HARMONIES,
		MAX_SIDE,
		MIN_SIDE,
		backgroundInfo,
		createStateHash,
		detectScreen,
		harmonyColors,
		overlayCategory,
		parseCreateHash,
		pngTooLarge,
		slotPair,
		smallerSize,
		svgCode,
		type DeviceCategory,
		type Harmony
	} from '#lib/create.ts';
	import {
		EFFECTS,
		PATTERN_LIST,
		designColors,
		downloadName,
		ensurePattern,
		getLoadedPattern,
		isKnownPattern,
		patternMeta,
		renderDesign,
		type Design,
		type Mode
	} from '#lib/design.ts';
	import { featuredIdsForSession, featuredPatterns } from '#lib/pattern-picker.ts';
	import { PALETTES, featuredPalettes } from '#lib/palettes.ts';
	import { app, t } from '#lib/state.svelte.ts';
	import type { Variant } from '#lib/engine/types.ts';

	type Section = 'device' | 'pattern' | 'color' | 'export';
	let openSection = $state<Section | null>('pattern');
	let panelScroll = $state<HTMLElement | null>(null);
	function toggleSection(id: Section) {
		openSection = openSection === id ? null : id;
		if (panelScroll) panelScroll.scrollTop = 0;
	}
	let sheetSection = $state<Section | null>(null);
	let createRoot = $state<HTMLElement | null>(null);
	let sheetEl = $state<HTMLElement | null>(null);
	let sheetTrigger: HTMLElement | null = null;
	$effect(() => {
		app.createSheetOpen = sheetSection !== null;
		// Latar Create inert selama sheet terbuka: Tab/klik tidak bisa
		// masuk ke kanvas, bilah ringkasan, atau panel di belakangnya.
		if (createRoot) createRoot.inert = sheetSection !== null;
		return () => {
			app.createSheetOpen = false;
			if (createRoot) createRoot.inert = false;
		};
	});
	// Fokus awal sheet: tombol Selesai (fokus pertama yang terlihat),
	// sesudah DOM sheet benar-benar terpasang.
	$effect(() => {
		if (!sheetSection) return;
		void tick().then(() => {
			sheetEl?.querySelector<HTMLElement>('[data-sheet-done]')?.focus();
		});
	});
	function openSheet(id: Section, e: MouseEvent) {
		sheetTrigger = e.currentTarget as HTMLElement;
		sheetSection = id;
	}
	function closeSheet(returnFocus = true) {
		const was = sheetSection;
		sheetSection = null;
		harmonyOpenFor = null;
		if (!returnFocus || !was) return;
		// Lepas inert dulu, baru fokus bisa kembali. Di desktop pemicunya
		// (bilah ringkasan) tersembunyi, jadi fokus ke kepala panelnya.
		if (createRoot) createRoot.inert = false;
		const desktop = window.matchMedia('(min-width: 1024px)').matches;
		const target = desktop
			? document.querySelector<HTMLElement>(`[data-section-head="${was}"]`)
			: sheetTrigger;
		void tick().then(() => target?.focus());
	}
	function onSheetKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			// Listbox/picker yang terbuka di dalam sheet menutup dirinya
			// dulu (handler-nya stopPropagation); ini untuk sheet-nya.
			e.preventDefault();
			closeSheet();
			return;
		}
		if (e.key !== 'Tab' || !sheetEl) return;
		const focusable = [
			...sheetEl.querySelectorAll<HTMLElement>(
				'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
			)
		].filter((el) => el.offsetParent !== null || el === document.activeElement);
		if (!focusable.length) return;
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		} else if (!sheetEl.contains(document.activeElement)) {
			e.preventDefault();
			first.focus();
		}
	}
	let deviceId = $state('desk-fhd');
	let deviceCategory = $state<DeviceCategory | 'custom'>('desktop');
	let detectedId = $state<string | null>(null);
	let detectedCategory = $state<DeviceCategory | null>(null);
	let thisScreen = $state<{ width: number; height: number } | null>(null);
	let customWidth = $state<number | null>(1170);
	let customHeight = $state<number | null>(2532);
	let appliedCustom = $state({ width: 1170, height: 2532 });
	// Selama Custom belum diubah manual (atau diisi hash), kolomnya
	// mengikuti ukuran layar terdeteksi; sesudah diubah, tidak ditimpa.
	let customTouched = $state(false);
	// Custom yang dipilih manual (walau belum diedit) tidak lagi
	// mengikuti resize/rotasi diam-diam; isian awalnya dari layar
	// saat kategori itu pertama dibuka.
	let customPinned = $state(false);
	let format = $state<'png' | 'svg'>('png');
	let exportVariant = $state<Variant | 'both'>('light');
	let harmony = $state<Harmony>('analogous');
	// Panel dan sheet merender sectionBody bersamaan; keadaan buka
	// listbox dibedakan per instans (prefix) agar tidak ikut terbuka
	// di instans tersembunyi.
	let harmonyOpenFor = $state<string | null>(null);
	let hexDrafts = $state<Record<string, string>>({});
	let hexErrors = $state<Record<string, boolean>>({});
	let statusMessage = $state('');
	let selectedSlot = $state(0);
	let pickerOpen = $state(false);
	let palettePickerOpen = $state(false);
	let zoom = $state(1);
	let pan = $state({ x: 0, y: 0 });
	let ready = $state(false);
	let canvasW = $state(0);
	let canvasH = $state(0);
	let viewportW = $state(0);
	let now = $state(new Date());
	let copied = $state<string | null>(null);
	let processing = $state(false);
	let exporting = $state(false);
	let exportErrors = $state<Variant[]>([]);
	let lastExportFormat = $state<'png' | 'svg'>('png');
	const exportError = $derived(exportErrors.length > 0);
	let failScale = $state(1);

	const preset = $derived(DEVICE_PRESETS.find((d) => d.id === deviceId));
	const validSide = (value: number | null) =>
		value !== null && Number.isFinite(value) && value >= MIN_SIDE && value <= MAX_SIDE;
	const customValid = $derived(validSide(customWidth) && validSide(customHeight));
	const customInvalid = $derived(deviceId === 'custom' && !customValid);
	$effect(() => {
		if (customValid)
			appliedCustom = { width: Math.round(customWidth!), height: Math.round(customHeight!) };
	});
	const size = $derived(
		deviceId === 'custom'
			? customValid
				? { width: Math.round(customWidth!), height: Math.round(customHeight!) }
				: appliedCustom
			: deviceId === 'this-screen' && thisScreen
				? thisScreen
				: { width: preset?.width ?? 1920, height: preset?.height ?? 1080 }
	);
	const deviceLabel = $derived(
		deviceId === 'custom'
			? t().createPage.custom
			: deviceId === 'this-screen'
				? t().createPage.thisScreen
				: (preset?.label[app.lang] ?? '')
	);
	const category = $derived(preset?.category ?? overlayCategory(size.width, size.height));
	// Ikon kotak Perangkat di bilah ringkasan mengikuti pilihan device.
	const deviceIcon = $derived(
		deviceId === 'custom'
			? 'ruler'
			: { phone: 'smartphone', tablet: 'tablet', laptop: 'laptop', desktop: 'monitor' }[category]
	);
	const patternName = $derived(
		PATTERN_LIST.find((p) => p.id === app.design.pattern)?.name ?? app.design.pattern
	);
	const paletteName = $derived(
		app.design.colors?.length
			? t().createPage.customPalette
			: ((PALETTES.find((p) => p.id === app.design.paletteId) ?? PALETTES[0]).name[app.lang] ?? '')
	);
	const colors = $derived(designColors(app.design));
	// Hash/palet baru bisa menyusutkan slot: jepit pilihan agar tidak
	// menunjuk slot yang sudah tidak ada.
	$effect(() => {
		if (selectedSlot > colors.length - 1) selectedSlot = Math.max(0, colors.length - 1);
	});
	// Schema slider dari metadata ringan; modul pola dimuat per kebutuhan.
	const schema = $derived(patternMeta(app.design.pattern)?.params ?? {});
	// Unggulan diundi acak sekali per sesi (di klien, sesudah mount, agar
	// tidak bentrok dengan hasil prerender); pola terpilih selalu ikut tampil.
	let featuredBase = $state<string[] | undefined>(undefined);
	const featured = $derived(featuredPatterns(PATTERN_LIST, app.design.pattern, 4, featuredBase));
	// Panel Warna menampilkan 12 palet; terpilih di luar 12 tetap ikut tampil.
	const shownPalettes = $derived(featuredPalettes(app.design.paletteId));
	const modes: Mode[] = ['light', 'dark', 'compare'];
	const modeLabel = (m: Mode) =>
		m === 'light' ? t().studio.light : m === 'dark' ? t().studio.dark : t().studio.compare;
	const bgMode = $derived(app.design.background ? 'manual' : 'auto');
	const bgWarn = $derived(
		bgMode === 'manual' &&
			(backgroundInfo(colors, app.design.background!, 'light').tooSimilar ||
				backgroundInfo(colors, app.design.background!, 'dark').tooSimilar)
	);
	const formatLabel = $derived(format.toUpperCase());
	const variantLabel = $derived(
		exportVariant === 'both'
			? t().createPage.both
			: exportVariant === 'dark'
				? t().studio.dark
				: t().studio.light
	);
	const chosenVariants = $derived<Variant[]>(
		exportVariant === 'both' ? ['light', 'dark'] : [exportVariant]
	);
	const downloadLabel = $derived(
		`${t().createPage.download} ${formatLabel}${exportVariant === 'both' ? ' ×2' : ''}`
	);
	const tooLarge = $derived(format === 'png' && pngTooLarge(size.width, size.height));
	// Kode SVG menunggu modul pola termuat; kosong sesaat bila chunk
	// polanya baru diunduh (pratinjau memicu pemuatannya).
	const codeTexts = $derived(
		getLoadedPattern(app.design.pattern)
			? chosenVariants.map((variant) => ({
					variant,
					text: svgCode(renderDesign(app.design, variant, size.width, size.height))
				}))
			: chosenVariants.map((variant) => ({ variant, text: '' }))
	);
	const clock = $derived.by(() => {
		const locale = app.lang === 'id' ? 'id-ID' : 'en-US';
		const time = new Intl.DateTimeFormat(locale, {
			hour: 'numeric',
			minute: '2-digit',
			hour12: app.lang === 'en'
		}).format(now);
		const date = new Intl.DateTimeFormat(locale, {
			weekday: 'long',
			day: 'numeric',
			month: 'long'
		}).format(now);
		return { time, date };
	});

	const sheet = $derived.by(() => {
		const ratio = size.width / size.height;
		const compare = app.mode === 'compare';
		// Cadangan mengikuti padding kanvas di CSS per breakpoint
		// (desktop 28, tablet 8/20, ponsel 20/8/8) + frame 12 + label 26;
		// sebelumnya cadangan desktop dipakai di semua lebar, jadi
		// pratinjau tablet/ponsel lebih kecil dari ruang yang ada.
		// Padding ponsel diperkecil agar ruang kosong di bawah label
		// dipakai memperbesar pratinjau, celahnya sekecil tablet.
		// Cadangan tinggi desktop dipertahankan apa adanya.
		const desktop = viewportW > 1023;
		const padX = desktop ? 56 : viewportW > 640 ? 40 : 16;
		const padY = desktop ? 56 : viewportW > 640 ? 16 : 28;
		const gap = compare ? (desktop ? 48 : viewportW > 640 ? 24 : 16) : 0;
		const reserveH = desktop ? 132 : padY + 38;
		const side = Math.min(
			(canvasW - padX - gap) / (compare ? 2 : 1) - 18,
			(canvasH - reserveH) * ratio
		);
		const stacked = compare
			? Math.min(canvasW - padX - 18, ((canvasH - (desktop ? 220 : padY + 108)) / 2) * ratio)
			: side;
		const stackedMode = compare && (stacked > side || (stacked === side && ratio > 1));
		const w = Math.max(40, Math.round(stackedMode ? stacked : side));
		return { w, h: Math.round(w / ratio), stacked: stackedMode };
	});

	function applyHash() {
		const parsed = parseCreateHash(window.location.hash);
		if (parsed.pattern && isKnownPattern(parsed.pattern)) app.design.pattern = parsed.pattern;
		if (parsed.paletteId && PALETTES.some((p) => p.id === parsed.paletteId))
			app.design.paletteId = parsed.paletteId;
		if (parsed.seed) app.design.seed = parsed.seed;
		if (parsed.params) app.design.params = parsed.params;
		if (parsed.effects) app.design.effects = parsed.effects;
		if (parsed.colors) app.design.colors = parsed.colors;
		if (parsed.background)
			app.design.background = parsed.background === 'auto' ? undefined : parsed.background;
		if (parsed.mode) app.mode = parsed.mode;
		if (parsed.deviceId) {
			deviceId = parsed.deviceId;
			const p = DEVICE_PRESETS.find((d) => d.id === deviceId);
			deviceCategory = p?.category ?? 'custom';
		}
		if (parsed.width) customWidth = parsed.width;
		if (parsed.height) customHeight = parsed.height;
		if (parsed.width || parsed.height) customTouched = true;
		if (parsed.deviceId === 'custom') customPinned = true;
		return parsed;
	}

	// Deteksi layar selalu berjalan (label Terdeteksi + isian Custom),
	// tetapi hanya memilih otomatis bila hash tidak menentukan device.
	// Dipanggil ulang saat ukuran layar berubah dan saat tab Custom
	// dibuka, supaya isian Custom mengikuti layar yang sedang dipakai.
	function refreshDetection(autoSelect = false) {
		const det = detectScreen(
			window.screen.width,
			window.screen.height,
			window.devicePixelRatio || 1
		);
		if (thisScreen?.width !== det.width || thisScreen?.height !== det.height)
			thisScreen = { width: det.width, height: det.height };
		detectedId = det.presetId ?? 'this-screen';
		detectedCategory = det.category;
		if (!customTouched && !customPinned) {
			customWidth = det.width;
			customHeight = det.height;
		}
		if (autoSelect) {
			deviceCategory = det.category;
			deviceId = det.presetId ?? 'this-screen';
		} else if (deviceId === 'this-screen' && det.presetId) {
			// Layar berubah jadi cocok preset: pilihan tetap terlihat.
			deviceId = det.presetId;
		}
	}

	onMount(() => {
		featuredBase = featuredIdsForSession(PATTERN_LIST);
		const hadHash = window.location.hash.length > 1;
		const parsed = applyHash();
		if (!hadHash) {
			// Seed acak tiap kunjungan + deteksi layar (DEV-03, Lampiran B).
			app.design.seed = String(Math.floor(10000 + Math.random() * 90000));
		}
		refreshDetection(!parsed.deviceId);
		exportVariant = app.mode === 'dark' ? 'dark' : 'light';
		ready = true;
		const tick = () => {
			now = new Date();
		};
		const timer = setInterval(tick, 1000);
		const onHash = () => {
			const parsed = applyHash();
			// Hash tanpa device = state lengkap berdefault: kembali ke
			// layar terdeteksi, bukan mempertahankan device lama.
			if (!parsed.deviceId) {
				customTouched = false;
				customPinned = false;
				refreshDetection(true);
			}
		};
		window.addEventListener('hashchange', onHash);
		// Rotasi / pindah monitor / ubah skala: deteksi mengikuti,
		// tanpa merebut pilihan device yang sudah ditentukan pengguna.
		const onResize = () => refreshDetection();
		window.addEventListener('resize', onResize);
		// Rotasi/resize ke desktop: sheet (hanya distyle <=1023px)
		// ditutup, bukan dibiarkan jadi blok tanpa style dengan
		// kontrol ganda. Fokus kembali ke kepala panel seksi itu.
		const desktopMq = window.matchMedia('(min-width: 1024px)');
		const onDesktop = (e: MediaQueryListEvent) => {
			if (e.matches && sheetSection) closeSheet();
		};
		desktopMq.addEventListener('change', onDesktop);
		// Klik di luar listbox harmoni menutupnya.
		const onPointerDown = (e: PointerEvent) => {
			if (!harmonyOpenFor) return;
			if (!(e.target as HTMLElement).closest('.harmony-select')) harmonyOpenFor = null;
		};
		window.addEventListener('pointerdown', onPointerDown);
		const onKey = (e: KeyboardEvent) => {
			const el = e.target as HTMLElement;
			if (e.key === 'Escape' && sheetSection && !pickerOpen && !palettePickerOpen) {
				// Fokus yang lolos dari sheet tetap bisa menutupnya;
				// dialog picker/listbox menangani Escape-nya sendiri.
				if (!sheetEl?.contains(el)) closeSheet();
				return;
			}
			// Pintasan R: tanpa modifier (Ctrl/Cmd/Alt+R milik browser),
			// dan tidak saat sheet/dialog/listbox terbuka.
			if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
			if (sheetSection || pickerOpen || palettePickerOpen || harmonyOpenFor) return;
			if (document.querySelector('dialog[open]')) return;
			if (
				e.key.toLowerCase() === 'r' &&
				!/INPUT|TEXTAREA|SELECT/.test(el.tagName) &&
				!el.isContentEditable
			)
				randomSeed();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			clearInterval(timer);
			window.removeEventListener('hashchange', onHash);
			window.removeEventListener('resize', onResize);
			desktopMq.removeEventListener('change', onDesktop);
			window.removeEventListener('pointerdown', onPointerDown);
			window.removeEventListener('keydown', onKey);
		};
	});

	$effect(() => {
		const hash = createStateHash({
			pattern: app.design.pattern,
			paletteId: app.design.paletteId,
			seed: app.design.seed,
			params: app.design.params,
			effects: app.design.effects,
			colors: app.design.colors,
			background: app.design.background,
			mode: app.mode,
			deviceId,
			width: size.width,
			height: size.height
		});
		if (ready) untrack(() => history.replaceState(null, '', hash));
	});

	function choosePattern(id: string) {
		app.design = { ...app.design, pattern: id, params: {} };
		pickerOpen = false;
	}
	function randomSeed() {
		app.design = { ...app.design, seed: String(Math.floor(10000 + Math.random() * 90000)) };
	}
	function toggleEffect(id: string) {
		const effects = { ...app.design.effects };
		if (effects[id]) delete effects[id];
		else effects[id] = 0.5;
		app.design = { ...app.design, effects };
	}
	function setEffect(id: string, strength: number) {
		app.design = { ...app.design, effects: { ...app.design.effects, [id]: strength } };
	}
	function setParam(key: string, value: number | string) {
		app.design = { ...app.design, params: { ...app.design.params, [key]: value } };
	}
	function paramLabel(key: string): string {
		return (t().createPage.params as Record<string, string>)[key] ?? key;
	}
	function paramDisplay(key: string, value: number): string {
		if (key === 'angle') return `${value}°`;
		if (value <= 1 && schema[key]?.type === 'number' && schema[key].max <= 1)
			return `${Math.round(value * 100)}%`;
		return String(value);
	}
	function choosePalette(id: string) {
		app.design = { ...app.design, paletteId: id, colors: undefined };
		selectedSlot = 0;
		palettePickerOpen = false;
	}
	function randomPalette() {
		app.design = {
			...app.design,
			colors: harmonyColors(harmony, Math.random() * 360, colors.length)
		};
	}
	function chooseDeviceCategory(c: DeviceCategory | 'custom') {
		deviceCategory = c;
		if (c === 'custom') {
			// Isi dari layar saat ini sekali; sesudah dipilih manual,
			// resize tidak mengubahnya lagi walau belum diedit.
			if (!customTouched && !customPinned) refreshDetection();
			customPinned = true;
			deviceId = 'custom';
			return;
		}
		// Kategori memilih perangkat: pilihan yang sudah di kategori
		// ini dipertahankan, selain itu perangkat pertama kategori.
		const alreadyHere =
			preset?.category === c || (deviceId === 'this-screen' && detectedCategory === c);
		if (!alreadyHere) {
			const first = DEVICE_PRESETS.find((d) => d.category === c);
			if (first) deviceId = first.id;
		}
	}
	async function toggleHarmony(prefix: string) {
		if (harmonyOpenFor === prefix) {
			harmonyOpenFor = null;
			return;
		}
		harmonyOpenFor = prefix;
		await tick();
		document
			.getElementById(`${prefix}-harmony-list`)
			?.querySelector<HTMLElement>('[aria-selected="true"]')
			?.focus();
	}
	function closeHarmony(prefix: string, refocus = true) {
		harmonyOpenFor = null;
		if (refocus) document.getElementById(`${prefix}-harmony-btn`)?.focus();
	}
	function onHarmonyButtonKey(e: KeyboardEvent, prefix: string) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (harmonyOpenFor !== prefix) void toggleHarmony(prefix);
		}
	}
	function onHarmonyListKey(e: KeyboardEvent, prefix: string) {
		const list = e.currentTarget as HTMLElement;
		const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')];
		const i = options.indexOf(document.activeElement as HTMLElement);
		if (e.key === 'Escape') {
			e.preventDefault();
			e.stopPropagation();
			closeHarmony(prefix);
		} else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			const next =
				e.key === 'ArrowDown'
					? options[Math.min(options.length - 1, i + 1)]
					: options[Math.max(0, i - 1)];
			next?.focus();
		} else if (e.key === 'Home' || e.key === 'End') {
			e.preventDefault();
			(e.key === 'Home' ? options[0] : options[options.length - 1])?.focus();
		} else if (e.key === 'Tab') {
			// Tutup listbox; Tab lanjut dari tombol harmoni.
			closeHarmony(prefix);
		}
	}
	function pickHarmony(prefix: string, h: Harmony) {
		harmony = h;
		closeHarmony(prefix);
	}
	const hexErrorText = () =>
		app.lang === 'id' ? 'HEX harus 6 digit (0–9, a–f).' : 'HEX must be 6 digits (0–9, a–f).';
	function clearHexState(match: (key: string) => boolean) {
		hexDrafts = Object.fromEntries(Object.entries(hexDrafts).filter(([k]) => !match(k)));
		hexErrors = Object.fromEntries(Object.entries(hexErrors).filter(([k]) => !match(k)));
	}
	function submitHex(key: string, raw: string, apply: (hex: string) => boolean) {
		if (apply(raw)) {
			clearHexState((k) => k === key);
		} else {
			// Invalid tidak diam-diam: draft dipertahankan, ditandai,
			// dan pesan kesalahan tampil + terhubung via aria-describedby.
			hexDrafts = { ...hexDrafts, [key]: raw };
			hexErrors = { ...hexErrors, [key]: true };
			statusMessage = hexErrorText();
		}
	}
	function setSlotColor(hex: string): boolean {
		const clean = hex.replace('#', '').toLowerCase();
		if (!/^[0-9a-f]{6}$/.test(clean)) return false;
		const next = [...colors];
		next[selectedSlot] = clean;
		app.design = { ...app.design, colors: next };
		clearHexState((k) => k.endsWith(`-slot-${selectedSlot}`));
		return true;
	}
	function addSlot() {
		if (colors.length >= 5) return;
		app.design = { ...app.design, colors: [...colors, colors[colors.length - 1]] };
		selectedSlot = colors.length;
	}
	function removeSlot() {
		if (colors.length <= 1) return;
		const next = colors.filter((_, i) => i !== selectedSlot);
		app.design = { ...app.design, colors: next };
		selectedSlot = Math.min(selectedSlot, next.length - 1);
	}
	function setBackground(hex: string): boolean {
		const clean = hex.replace('#', '').toLowerCase();
		if (!/^[0-9a-f]{6}$/.test(clean)) return false;
		app.design = { ...app.design, background: clean };
		clearHexState((k) => k.endsWith('-background'));
		return true;
	}
	function setZoom(next: number) {
		zoom = Math.min(3, Math.max(0.5, Math.round(next * 100) / 100));
		if (zoom <= 1) pan = { x: 0, y: 0 };
	}
	let dragging: { x: number; y: number; panX: number; panY: number } | null = null;
	function onPanStart(e: PointerEvent) {
		if (zoom <= 1) return;
		dragging = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function onPanMove(e: PointerEvent) {
		if (!dragging) return;
		pan = {
			x: dragging.panX + (e.clientX - dragging.x),
			y: dragging.panY + (e.clientY - dragging.y)
		};
	}
	function onCanvasKey(e: KeyboardEvent) {
		if (zoom <= 1) return;
		const step = e.shiftKey ? 48 : 16;
		const moves: Record<string, { x: number; y: number }> = {
			ArrowLeft: { x: step, y: 0 },
			ArrowRight: { x: -step, y: 0 },
			ArrowUp: { x: 0, y: step },
			ArrowDown: { x: 0, y: -step }
		};
		const move = moves[e.key];
		if (!move) return;
		e.preventDefault();
		pan = { x: pan.x + move.x, y: pan.y + move.y };
	}

	function saveBlob(blob: Blob, name: string) {
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = name;
		// Sebagian browser hanya menghormati klik unduhan pada anchor yang
		// benar-benar ada di dokumen.
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 4000);
	}
	// Dua unduhan dalam tick yang sama diblokir browser sebagai unduhan
	// berganda otomatis (varian Keduanya hanya menghasilkan satu berkas).
	// Beri jeda antar-berkas agar keduanya benar-benar terunduh.
	const jedaUnduh = () => new Promise((r) => setTimeout(r, 700));
	// Satu operasi ekspor terkunci dengan snapshot: klik ganda tidak
	// menduplikasi, dan mengganti desain/ukuran/varian selama jeda
	// Keduanya tidak mengubah pasangan berkas yang sedang dibuat.
	// Kegagalan dicatat per varian, tidak tertimpa sukses varian lain.
	interface ExportSnapshot {
		design: Design;
		width: number;
		height: number;
		format: 'png' | 'svg';
		variants: Variant[];
	}
	function exportSnapshot(
		formatSnap: 'png' | 'svg',
		width: number,
		height: number,
		variants: Variant[]
	): ExportSnapshot {
		return {
			design: {
				...app.design,
				params: { ...app.design.params },
				colors: app.design.colors ? [...app.design.colors] : undefined,
				effects: app.design.effects ? { ...app.design.effects } : undefined
			},
			width,
			height,
			format: formatSnap,
			variants: [...variants]
		};
	}
	async function downloadPng(snap: ExportSnapshot, variant: Variant) {
		await ensurePattern(snap.design.pattern);
		const svg = renderDesign(snap.design, variant, snap.width, snap.height);
		const img = new Image();
		const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
		try {
			await new Promise<void>((resolvePromise, reject) => {
				img.onload = () => resolvePromise();
				img.onerror = () => reject(new Error('svg load'));
				img.src = url;
			});
		} finally {
			URL.revokeObjectURL(url);
		}
		const canvas = document.createElement('canvas');
		canvas.width = snap.width;
		canvas.height = snap.height;
		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('no ctx');
		ctx.drawImage(img, 0, 0, snap.width, snap.height);
		const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
		if (!blob) throw new Error('toBlob null');
		saveBlob(blob, downloadName(snap.design, variant, snap.width, snap.height, 'png'));
	}
	async function downloadSvg(snap: ExportSnapshot, variant: Variant) {
		// Seluruh jalur SVG di dalam try pemanggil (runExport): muat
		// pola, render, dan simpan sama-sama bisa gagal per varian.
		await ensurePattern(snap.design.pattern);
		const svg = renderDesign(snap.design, variant, snap.width, snap.height);
		saveBlob(
			new Blob([svg], { type: 'image/svg+xml' }),
			downloadName(snap.design, variant, snap.width, snap.height, 'svg')
		);
	}
	async function runExport(snap: ExportSnapshot) {
		if (exporting || customInvalid) return;
		exporting = true;
		processing = true;
		exportErrors = [];
		lastExportFormat = snap.format;
		statusMessage = t().createPage.processing;
		const failed: Variant[] = [];
		try {
			for (const [i, variant] of snap.variants.entries()) {
				if (i > 0) await jedaUnduh();
				try {
					if (snap.format === 'svg') await downloadSvg(snap, variant);
					else await downloadPng(snap, variant);
				} catch {
					failed.push(variant);
				}
			}
		} finally {
			exportErrors = failed;
			if (failed.length && snap.format === 'png') failScale *= Math.sqrt(0.5);
			exporting = false;
			processing = false;
			statusMessage = failed.length
				? `${snap.format === 'svg' ? (app.lang === 'id' ? 'SVG gagal dibuat' : "Couldn't create the SVG") : t().createPage.exportFailed}: ${failed
						.map((v) => (v === 'dark' ? t().studio.dark : t().studio.light))
						.join(', ')}`
				: app.lang === 'id'
					? 'Unduhan dibuat.'
					: 'Download created.';
		}
	}
	// Percobaan ulang dari peringatan hanya mengulang varian yang gagal.
	const retryVariants = () => (exportErrors.length ? [...exportErrors] : [...chosenVariants]);
	function downloadSvgAll() {
		void runExport(exportSnapshot('svg', size.width, size.height, retryVariants()));
	}
	function download() {
		if (exporting || tooLarge || customInvalid) return;
		void runExport(exportSnapshot(format, size.width, size.height, [...chosenVariants]));
	}
	function downloadSmaller(width: number, height: number) {
		void runExport(exportSnapshot('png', width, height, retryVariants()));
	}
	async function copyText(text: string, kind: string) {
		try {
			await navigator.clipboard.writeText(text);
			copied = kind;
			statusMessage = t().createPage.copied;
			setTimeout(() => (copied = null), 2000);
		} catch {
			// Clipboard ditolak: kode tetap bisa disalin manual dari kotak kode.
		}
	}
	const sections = $derived([
		{
			id: 'device' as Section,
			label: t().createPage.device,
			summary: deviceId === 'custom' ? `${size.width}×${size.height}` : deviceLabel
		},
		{ id: 'pattern' as Section, label: t().createPage.pattern, summary: patternName },
		{ id: 'color' as Section, label: t().createPage.color, summary: paletteName },
		{
			id: 'export' as Section,
			label: t().createPage.export,
			summary: `${formatLabel}, ${variantLabel}`
		}
	]);
</script>

{#snippet clockOverlay(variant: Variant)}
	<div class="clock clock-{category}" class:on-dark={variant === 'dark'} aria-hidden="true">
		<div class="clock-group">
			<div class="clock-date">{clock.date}</div>
			<div class="clock-time">{clock.time}</div>
		</div>
		{#if category === 'phone' || category === 'tablet'}
			<div class="clock-home"></div>
		{/if}
	</div>
{/snippet}

{#snippet sectionBody(id: Section, prefix: string)}
	{#if id === 'device'}
		<div class="segmented wrap-seg" role="group" aria-label={t().createPage.device}>
			{#each DEVICE_CATEGORIES as c (c)}
				<button
					type="button"
					aria-pressed={deviceCategory === c}
					onclick={() => chooseDeviceCategory(c)}
				>
					{c === 'custom' ? t().createPage.custom : t().createPage.categories[c]}
				</button>
			{/each}
		</div>
		<div class="device-content">
			{#if deviceCategory === 'custom'}
				<div class="custom-size">
					<label>
						{t().createPage.width}
						<input
							type="number"
							min={MIN_SIDE}
							max={MAX_SIDE}
							step="1"
							bind:value={customWidth}
							oninput={() => (customTouched = true)}
							aria-invalid={!validSide(customWidth)}
						/>
					</label>
					<button
						type="button"
						class="swap-btn"
						aria-label={t().createPage.swapOrientation}
						title={t().createPage.swapOrientation}
						onclick={() => {
							customTouched = true;
							[customWidth, customHeight] = [customHeight, customWidth];
						}}
					>
						⇄
					</button>
					<label>
						{t().createPage.height}
						<input
							type="number"
							min={MIN_SIDE}
							max={MAX_SIDE}
							step="1"
							bind:value={customHeight}
							oninput={() => (customTouched = true)}
							aria-invalid={!validSide(customHeight)}
						/>
					</label>
					<span>{t().createPage.px}</span>
				</div>
				<p class="custom-size-hint">{t().createPage.customSizeHint}</p>
				{#if !customValid}
					<p class="bg-warning custom-size-warning" role="alert">
						{t().createPage.customSizeWarning}
					</p>
				{/if}
			{:else}
				<div class="device-list">
					{#if detectedId === 'this-screen' && thisScreen && detectedCategory === deviceCategory}
						<button
							type="button"
							class="device-card"
							aria-pressed={deviceId === 'this-screen'}
							onclick={() => (deviceId = 'this-screen')}
						>
							<b title={t().createPage.detectedHint}>
								{t().createPage.thisScreen} · {t().createPage.detected}
							</b>
							<span class="device-size">{thisScreen.width}×{thisScreen.height}</span>
						</button>
					{/if}
					{#each DEVICE_PRESETS.filter((d) => d.category === deviceCategory) as d (d.id)}
						<button
							type="button"
							class="device-card"
							aria-pressed={deviceId === d.id}
							onclick={() => (deviceId = d.id)}
						>
							<b title={detectedId === d.id ? t().createPage.detectedHint : undefined}>
								{d.label[app.lang]}{detectedId === d.id ? ` · ${t().createPage.detected}` : ''}
							</b>
							<span class="device-size">{d.width}×{d.height}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{:else if id === 'pattern'}
		<div class="pattern-grid">
			{#each featured as p (p.id)}
				<button
					type="button"
					class="pattern-card"
					aria-pressed={app.design.pattern === p.id}
					onclick={() => choosePattern(p.id)}
				>
					<span class="pattern-thumb">
						<Wallpaper
							design={{
								...app.design,
								pattern: p.id,
								params: p.thumbParams ?? {},
								effects: undefined
							}}
							variant="light"
							width={240}
							height={300}
							cover
						/>
					</span>
					<span>{app.lang === 'en' ? p.name.replace(',', '.') : p.name}</span>
				</button>
			{/each}
		</div>
		<button
			class="see-all"
			type="button"
			aria-haspopup="dialog"
			aria-expanded={pickerOpen}
			onclick={() => (pickerOpen = true)}
		>
			{t().studio.picker.seeAll} ({PATTERN_LIST.length})
		</button>
		{#each Object.entries(schema) as [key, def] (key)}
			{#if def.type === 'number'}
				{@const value = Number(app.design.params[key] ?? def.default)}
				<div class="param-row">
					<label for="{prefix}-param-{key}">
						{paramLabel(key)}<b>{paramDisplay(key, value)}</b>
					</label>
					<input
						id="{prefix}-param-{key}"
						type="range"
						min={def.min}
						max={def.max}
						step={def.step}
						{value}
						aria-valuetext={paramDisplay(key, value)}
						oninput={(e) => setParam(key, Number(e.currentTarget.value))}
					/>
				</div>
			{:else}
				<div class="param-row">
					<span class="param-label">{paramLabel(key)}</span>
					<div class="segmented" role="group" aria-label={paramLabel(key)}>
						{#each def.options as option (option)}
							<button
								type="button"
								aria-pressed={(app.design.params[key] ?? def.default) === option}
								onclick={() => setParam(key, option)}
							>
								{(t().createPage.choices as Record<string, string>)[option] ?? option}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		{/each}
		<div class="seed-row">
			<label for="{prefix}-seed">{t().studio.seedLabel}</label>
			<input
				id="{prefix}-seed"
				type="text"
				inputmode="numeric"
				value={app.design.seed}
				onchange={(e) =>
					(app.design = { ...app.design, seed: e.currentTarget.value.trim() || app.design.seed })}
			/>
		</div>
		<div class="effects">
			<span class="param-label">{t().createPage.effects.title}</span>
			{#each EFFECTS as fx (fx.id)}
				{@const strength = app.design.effects?.[fx.id]}
				<div class="effect-row">
					<button
						type="button"
						aria-pressed={strength !== undefined}
						onclick={() => toggleEffect(fx.id)}
					>
						{(t().createPage.effects.names as Record<string, string>)[fx.id] ?? fx.name}
					</button>
					{#if strength !== undefined}
						<input
							type="range"
							min="0.05"
							max="1"
							step="0.05"
							value={strength}
							aria-label="{t().createPage.effects.strength} {(
								t().createPage.effects.names as Record<string, string>
							)[fx.id] ?? fx.name}"
							aria-valuetext="{Math.round(strength * 100)}%"
							oninput={(e) => setEffect(fx.id, Number(e.currentTarget.value))}
						/>
						<b>{Math.round(strength * 100)}%</b>
					{/if}
				</div>
			{/each}
		</div>
	{:else if id === 'color'}
		<div class="palette-grid">
			{#each shownPalettes as pal (pal.id)}
				<button
					type="button"
					class="palette-card"
					aria-pressed={!app.design.colors && app.design.paletteId === pal.id}
					onclick={() => choosePalette(pal.id)}
				>
					<span class="palette-strip">
						{#each pal.colors as c (c)}<i style="background:#{c}"></i>{/each}
					</span>
					<span>{pal.name[app.lang]}</span>
				</button>
			{/each}
		</div>
		<button
			class="see-all"
			type="button"
			aria-haspopup="dialog"
			aria-expanded={palettePickerOpen}
			onclick={() => (palettePickerOpen = true)}
		>
			{t().studio.palettePicker.seeAll} ({PALETTES.length})
		</button>
		<div class="harmony-row">
			<div class="harmony-select">
				<button
					type="button"
					id="{prefix}-harmony-btn"
					class="harmony-btn"
					aria-haspopup="listbox"
					aria-expanded={harmonyOpenFor === prefix}
					aria-controls="{prefix}-harmony-list"
					aria-label="{t().createPage.harmony}: {t().createPage.harmonies[harmony]}"
					onclick={() => toggleHarmony(prefix)}
					onkeydown={(e) => onHarmonyButtonKey(e, prefix)}
				>
					{t().createPage.harmonies[harmony]}
					<Icon name="chevron-down" />
				</button>
				{#if harmonyOpenFor === prefix}
					<div
						id="{prefix}-harmony-list"
						class="harmony-list"
						role="listbox"
						tabindex="-1"
						aria-label={t().createPage.harmony}
						onkeydown={(e) => onHarmonyListKey(e, prefix)}
					>
						{#each HARMONIES as h (h)}
							<button
								type="button"
								role="option"
								tabindex="-1"
								aria-selected={harmony === h}
								onclick={() => pickHarmony(prefix, h)}
							>
								{t().createPage.harmonies[h]}
							</button>
						{/each}
					</div>
				{/if}
			</div>
			<button type="button" class="random-palette" onclick={randomPalette}>
				<Icon name="shuffle" />
				{t().createPage.randomPalette}
			</button>
		</div>
		<div class="slots" role="group" aria-label={t().createPage.slots}>
			{#each colors as c, i (i)}
				{@const pair = slotPair(c)}
				<button
					type="button"
					class="slot"
					style="background:linear-gradient(to bottom right, {pair.light} 50%, {pair.dark} 50%)"
					aria-pressed={selectedSlot === i}
					aria-label="{t().createPage.slot} {i + 1}: #{c}"
					onclick={() => (selectedSlot = i)}
				></button>
			{/each}
			{#if colors.length < 5}
				<button
					type="button"
					class="slot-add"
					aria-label={t().createPage.addSlot}
					onclick={addSlot}
				>
					<Icon name="plus" />
				</button>
			{/if}
		</div>
		<div class="slot-editor">
			<input
				type="color"
				value="#{colors[selectedSlot]}"
				aria-label="{t().createPage.slot} {selectedSlot + 1}: #{colors[selectedSlot]}"
				oninput={(e) => setSlotColor(e.currentTarget.value)}
			/>
			<div class="hex-field">
				<label for="{prefix}-hex-slot-{selectedSlot}">{t().createPage.hex}</label>
				<input
					id="{prefix}-hex-slot-{selectedSlot}"
					type="text"
					value={hexDrafts[`${prefix}-slot-${selectedSlot}`] ?? colors[selectedSlot]}
					maxlength="7"
					spellcheck="false"
					aria-invalid={hexErrors[`${prefix}-slot-${selectedSlot}`] || undefined}
					aria-describedby={hexErrors[`${prefix}-slot-${selectedSlot}`]
						? `${prefix}-hex-slot-${selectedSlot}-error`
						: undefined}
					onchange={(e) =>
						submitHex(`${prefix}-slot-${selectedSlot}`, e.currentTarget.value, setSlotColor)}
				/>
				{#if hexErrors[`${prefix}-slot-${selectedSlot}`]}
					<p class="hex-error" id="{prefix}-hex-slot-{selectedSlot}-error" role="alert">
						{hexErrorText()}
					</p>
				{/if}
			</div>
			{#if colors.length > 1}
				<button type="button" class="remove-slot" onclick={removeSlot}>
					{t().createPage.removeSlot}
				</button>
			{/if}
		</div>
		<div class="param-row">
			<span class="param-label">{t().createPage.background}</span>
			<div class="segmented" role="group" aria-label={t().createPage.background}>
				<button
					type="button"
					aria-pressed={bgMode === 'auto'}
					onclick={() => (app.design = { ...app.design, background: undefined })}
				>
					{t().createPage.bgAuto}
				</button>
				<button
					type="button"
					aria-pressed={bgMode === 'manual'}
					onclick={() =>
						(app.design = {
							...app.design,
							background: app.design.background ?? colors[0]
						})}
				>
					{t().createPage.bgManual}
				</button>
			</div>
		</div>
		<div class="bg-manual">
			{#if bgMode === 'manual'}
				<div class="slot-editor">
					<input
						type="color"
						value="#{app.design.background}"
						aria-label="{t().createPage.background}: #{app.design.background}"
						oninput={(e) => setBackground(e.currentTarget.value)}
					/>
					<div class="hex-field">
						<label for="{prefix}-hex-background">{t().createPage.hex}</label>
						<input
							id="{prefix}-hex-background"
							type="text"
							value={hexDrafts[`${prefix}-background`] ?? app.design.background}
							maxlength="7"
							spellcheck="false"
							aria-invalid={hexErrors[`${prefix}-background`] || undefined}
							aria-describedby={hexErrors[`${prefix}-background`]
								? `${prefix}-hex-background-error`
								: undefined}
							onchange={(e) =>
								submitHex(`${prefix}-background`, e.currentTarget.value, setBackground)}
						/>
						{#if hexErrors[`${prefix}-background`]}
							<p class="hex-error" id="{prefix}-hex-background-error" role="alert">
								{hexErrorText()}
							</p>
						{/if}
					</div>
				</div>
				{#if bgWarn}<p class="bg-warning" role="alert">{t().createPage.bgWarning}</p>{/if}
			{/if}
		</div>
	{:else}
		<div class="param-row">
			<span class="param-label">{t().createPage.format}</span>
			<div class="segmented format-seg" role="group" aria-label={t().createPage.format}>
				{#each ['png', 'svg'] as f (f)}
					<button
						type="button"
						aria-pressed={format === f}
						onclick={() => {
							format = f as 'png' | 'svg';
							exportErrors = [];
						}}
					>
						{f.toUpperCase()}
					</button>
				{/each}
			</div>
		</div>
		<div class="param-row">
			<span class="param-label">{t().createPage.variant}</span>
			<div class="segmented variant-seg" role="group" aria-label={t().createPage.variant}>
				{#each ['light', 'dark', 'both'] as v (v)}
					<button
						type="button"
						aria-pressed={exportVariant === v}
						onclick={() => (exportVariant = v as Variant | 'both')}
					>
						{v === 'both' ? t().createPage.both : v === 'dark' ? t().studio.dark : t().studio.light}
					</button>
				{/each}
			</div>
		</div>
		<p class="export-note">
			{deviceLabel} · {size.width}×{size.height}
			{t().createPage.px} · {formatLabel} · {variantLabel}
		</p>
		<div class="export-extra">
			{#if tooLarge || exportError}
				{@const small = exportError
					? {
							width: Math.floor(size.width * failScale),
							height: Math.floor(size.height * failScale)
						}
					: smallerSize(size.width, size.height)}
				<div class="export-alert" role="alert">
					<b>
						{exportError
							? lastExportFormat === 'svg'
								? app.lang === 'id'
									? 'SVG gagal dibuat'
									: "Couldn't create the SVG"
								: t().createPage.exportFailed
							: t()
									.createPage.pngTooLarge.replace('{w}', String(size.width))
									.replace('{h}', String(size.height))}
					</b>
					{#if exportError}
						<p>
							{app.lang === 'id' ? 'Gagal' : 'Failed'}: {exportErrors
								.map((v) => (v === 'dark' ? t().studio.dark : t().studio.light))
								.join(', ')}. {lastExportFormat === 'svg'
								? app.lang === 'id'
									? 'Coba unduh lagi.'
									: 'Try downloading again.'
								: t().createPage.exportFailedBody}
						</p>
					{:else}
						<p>{t().createPage.pngTooLargeBody}</p>
					{/if}
					<div class="alert-actions">
						{#if Math.min(small.width, small.height) >= 320}
							<button
								type="button"
								disabled={exporting}
								onclick={() => downloadSmaller(small.width, small.height)}
							>
								{t().createPage.downloadSmaller} ({small.width}×{small.height})
							</button>
						{/if}
						<button type="button" disabled={exporting} onclick={downloadSvgAll}>
							{t().createPage.downloadSvg}
						</button>
					</div>
				</div>
			{/if}
			{#if format === 'svg'}
				<div class="code-group">
					<span class="code-title" id="{prefix}-svg-code-title">{t().createPage.svgCode}</span>
					{#each codeTexts as code (code.variant)}
						<div class="code-item">
							{#if exportVariant === 'both'}
								<span class="code-variant">
									{code.variant === 'dark' ? t().studio.dark : t().studio.light}
								</span>
							{/if}
							<textarea
								id="{prefix}-svg-code-{code.variant}"
								class="code-box"
								readonly
								rows="6"
								value={code.text}
								aria-label="{t().createPage.svgCode} — {code.variant === 'dark'
									? t().studio.dark
									: t().studio.light}"></textarea>
							<button
								type="button"
								class="wide-btn code-copy"
								onclick={() => copyText(code.text, `code-${code.variant}`)}
							>
								{copied === `code-${code.variant}`
									? t().createPage.copied
									: t().createPage.copyCode}
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
{/snippet}

<svelte:head>
	<title>{t().createPage.title}</title>
	<meta name="description" content={t().createPage.description} />
	<!-- Alamat resmi valchora.vercel.app. -->
	<link
		rel="canonical"
		href={app.lang === 'en'
			? 'https://valchora.vercel.app/en/create/'
			: 'https://valchora.vercel.app/create/'}
	/>
	<link rel="alternate" hreflang="id" href="https://valchora.vercel.app/create/" />
	<link rel="alternate" hreflang="en" href="https://valchora.vercel.app/en/create/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Valchora" />
	<meta property="og:title" content={t().createPage.title} />
	<meta property="og:description" content={t().createPage.description} />
	<meta
		property="og:url"
		content={app.lang === 'en'
			? 'https://valchora.vercel.app/en/create/'
			: 'https://valchora.vercel.app/create/'}
	/>
	<meta
		property="og:image"
		content="https://valchora.vercel.app/{app.lang === 'en' ? 'og-en.png' : 'og.png'}"
	/>
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:locale" content={app.lang === 'id' ? 'id_ID' : 'en_US'} />
	<meta property="og:locale:alternate" content={app.lang === 'id' ? 'en_US' : 'id_ID'} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={t().createPage.title} />
	<meta name="twitter:description" content={t().createPage.description} />
	<meta
		name="twitter:image"
		content="https://valchora.vercel.app/{app.lang === 'en' ? 'og-en.png' : 'og.png'}"
	/>
</svelte:head>

<svelte:window bind:innerWidth={viewportW} />

<div class="create" class:sheet-open={sheetSection !== null} bind:this={createRoot}>
	<h1 class="sr-only">{t().createPage.title}</h1>
	<section class="create-stage" aria-label="Create">
		<div class="create-toolbar">
			<div class="zoom-group" role="group" aria-label={t().studio.zoom}>
				<button
					type="button"
					aria-label={t().createPage.zoomOut}
					onclick={() => setZoom(zoom - 0.25)}
				>
					<Icon name="minus" />
				</button>
				<button
					type="button"
					class="zoom-value"
					aria-label="{t().createPage.zoomReset}: {Math.round(zoom * 100)}%"
					onclick={() => setZoom(1)}
				>
					{Math.round(zoom * 100)}%
				</button>
				<button
					type="button"
					aria-label={t().createPage.zoomIn}
					onclick={() => setZoom(zoom + 0.25)}
				>
					<Icon name="plus" />
				</button>
			</div>
			<div class="mode-switch create-modes" role="group" aria-label={t().studio.modeLabel}>
				{#each modes as m (m)}
					<!-- Mode pratinjau tidak menimpa varian ekspor (termasuk Keduanya). -->
					<button type="button" aria-pressed={app.mode === m} onclick={() => (app.mode = m)}>
						{#if m === 'light'}<Icon name="sun" />{:else if m === 'dark'}<Icon name="moon" />{/if}
						{modeLabel(m)}
					</button>
				{/each}
			</div>
		</div>

		<!-- Kanvas zoom bisa digeser keyboard (panah) saat fokus di sini. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			class="create-canvas"
			class:zoomed={zoom > 1}
			bind:clientWidth={canvasW}
			bind:clientHeight={canvasH}
			onpointerdown={onPanStart}
			onpointermove={onPanMove}
			onpointerup={() => (dragging = null)}
			onkeydown={onCanvasKey}
			role="group"
			aria-label={t().createPage.panHint}
			tabindex={zoom > 1 ? 0 : -1}
		>
			<div
				class="create-sheets"
				class:stacked={sheet.stacked}
				style="transform: translate({pan.x}px, {pan.y}px) scale({zoom})"
			>
				{#each app.mode === 'compare' ? (['light', 'dark'] as Variant[]) : [app.mode as Variant] as variant (variant)}
					<figure class="create-sheet">
						<div class="sheet-frame" style="width:{sheet.w}px;height:{sheet.h}px">
							<Wallpaper design={app.design} {variant} width={size.width} height={size.height} />
							{@render clockOverlay(variant)}
						</div>
						<figcaption class:hidden={zoom > 1}>
							{variant === 'dark' ? t().studio.dark : t().studio.light}
						</figcaption>
					</figure>
				{/each}
			</div>
			{#if zoom > 1}
				{#each app.mode === 'compare' ? (['light', 'dark'] as Variant[]) : [app.mode as Variant] as variant (variant)}
					<span class="zoom-label" class:right={variant === 'dark'}>
						{variant === 'dark' ? t().studio.dark : t().studio.light}
					</span>
				{/each}
				<p class="pan-hint">{t().createPage.panHint}</p>
			{/if}
		</div>

		<div class="summary-bar">
			{#each sections as section (section.id)}
				<button
					type="button"
					class="summary-card"
					aria-haspopup="dialog"
					aria-expanded={sheetSection === section.id}
					onclick={(e) => openSheet(section.id, e)}
				>
					<span
						class="summary-visual"
						class:summary-visual-bare={section.id === 'device' || section.id === 'export'}
					>
						{#if section.id === 'color'}
							<span class="summary-strip">
								{#each colors as c (c)}<i style="background:#{c}"></i>{/each}
							</span>
						{:else if section.id === 'pattern'}
							<span class="summary-pattern">
								<Wallpaper
									design={app.design}
									variant="light"
									width={168}
									height={102}
									cover
									align="bottom"
								/>
							</span>
						{:else if section.id === 'device'}
							<span class="summary-icon"><Icon name={deviceIcon} /></span>
						{:else}
							<span class="summary-icon"><Icon name="download" /></span>
						{/if}
					</span>
					<b>{section.label}</b>
					<span>{section.summary}</span>
				</button>
			{/each}
		</div>
		<div class="create-footer mobile-footer">
			<button type="button" class="btn-random" onclick={randomSeed}>
				<Icon name="shuffle" />{t().createPage.random}
			</button>
			<button
				type="button"
				class="btn-download"
				disabled={processing || tooLarge || customInvalid}
				aria-disabled={processing || tooLarge || customInvalid}
				onclick={download}
			>
				{#if processing}<span>{t().createPage.processing}</span>{:else}<Icon
						name="download"
					/><span>
						{downloadLabel}
					</span>{/if}
			</button>
		</div>
	</section>

	<aside class="create-panel">
		<div
			class="create-sections"
			bind:this={panelScroll}
			data-open={sections.findIndex((x) => x.id === openSection)}
		>
			{#each sections as section, i (section.id)}
				<div class="section-row" style="--i:{i}">
					<h2>
						<button
							class="section-head"
							data-section-head={section.id}
							type="button"
							aria-expanded={openSection === section.id}
							onclick={() => toggleSection(section.id)}
						>
							<span class="section-chevron" class:open={openSection === section.id}>
								<Icon name="chevron-down" />
							</span>
							<span class="section-label">{section.label}</span>
							<span class="section-summary">{section.summary}</span>
						</button>
					</h2>
					{#if openSection === section.id}
						<div class="section-body">{@render sectionBody(section.id, 'panel')}</div>
					{/if}
				</div>
			{/each}
		</div>
		<div class="create-footer">
			<button
				type="button"
				class="btn-random"
				onclick={randomSeed}
				title={t().createPage.random}
				aria-keyshortcuts="R"
			>
				<Icon name="shuffle" /><span>{t().createPage.random}</span>
			</button>
			<button
				type="button"
				class="btn-download"
				disabled={processing || tooLarge || customInvalid}
				aria-disabled={processing || tooLarge || customInvalid}
				onclick={download}
			>
				{#if processing}<span>{t().createPage.processing}</span>{:else}<Icon
						name="download"
					/><span>
						{downloadLabel}
					</span>{/if}
			</button>
		</div>
	</aside>
</div>

{#if sheetSection}
	{@const active = sections.find((s) => s.id === sheetSection)!}
	<div class="sheet-backdrop" role="presentation" onclick={() => closeSheet()}></div>
	<div
		class="bottom-sheet"
		role="dialog"
		aria-modal="true"
		aria-label={active.label}
		tabindex="-1"
		bind:this={sheetEl}
		onkeydown={onSheetKeydown}
	>
		<div class="sheet-handle"></div>
		<div class="sheet-head">
			<b>{active.label}</b>
			<button type="button" data-sheet-done onclick={() => closeSheet()}>
				{t().createPage.done}
			</button>
		</div>
		<div class="sheet-body">{@render sectionBody(active.id, 'sheet')}</div>
	</div>
{/if}

<p class="sr-only" role="status" aria-live="polite">{statusMessage}</p>

<PatternPicker
	bind:open={pickerOpen}
	patterns={PATTERN_LIST}
	design={app.design}
	onselect={choosePattern}
/>

<PalettePicker
	bind:open={palettePickerOpen}
	selected={app.design.colors?.length ? undefined : app.design.paletteId}
	onselect={choosePalette}
/>

<style>
	/* Create gaya lama Swiss-Memphis utuh: token --old-* ter-scope Create di
	   app.css, radius hanya 0/999, bayangan keras 4/6/10px. Tanpa token Home. */
	.create {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 380px;
		grid-template-rows: minmax(0, 1fr);
		gap: 24px;
		max-width: 1440px;
		margin-inline: auto;
		/* Header Create 76px di >640px (padding atas 12 + navbar 64):
		   sisa viewport persis, tanpa scroll halaman. */
		height: calc(100dvh - 76px);
		padding: 24px 32px 32px;
		box-sizing: border-box;
		background: var(--old-bg);
		color: var(--old-body);
		font-family: 'Manrope Variable', Manrope, system-ui, sans-serif;
	}
	.create button,
	.create input,
	.create textarea {
		font-family: inherit;
		border-radius: 0;
	}
	.sr-only {
		/* top/left eksplisit: tanpa itu posisi statis live-region di luar
		   .create jatuh tepat sesudahnya di dasar viewport dan
		   memperluas area scroll halaman. */
		position: absolute;
		top: 0;
		left: 0;
		margin: 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.create-stage {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		/* Bukan section Home: tanpa padding section global, agar toolbar
		   sejajar atas panel dan kanvas berakhir sejajar bawah panel. */
		padding: 0;
		background: var(--old-bg);
	}
	/* Toolbar di luar panel: zoom kiri, mode Terang/Gelap/Bandingkan kanan. */
	.create-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		padding: 0 0 16px;
	}
	.zoom-group {
		display: flex;
		align-items: stretch;
		background: var(--old-surface);
		border: 1px solid var(--old-strong);
	}
	.zoom-group button {
		min-width: 44px;
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--old-text);
		font-weight: 800;
		display: grid;
		place-items: center;
		cursor: pointer;
	}
	.zoom-group button:hover {
		background: var(--old-sunken);
	}
	.zoom-group .zoom-value {
		min-width: 64px;
		border-inline: 1px solid var(--old-border);
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.create .mode-switch {
		margin-left: auto;
		display: flex;
		gap: 0;
		padding: 0;
		background: var(--old-surface);
		border: 1px solid var(--old-strong);
		border-radius: 0;
	}
	.create .mode-switch button {
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--old-text);
		padding: 0 14px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		white-space: nowrap;
	}
	.create .mode-switch button + button {
		border-left: 1px solid var(--old-border);
	}
	.create .mode-switch button:hover {
		background: var(--old-sunken);
	}
	.create .mode-switch button[aria-pressed='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
	}
	.create .mode-switch button :global(.icon) {
		width: 14px;
		height: 14px;
	}
	/* Kanvas: sunken, padding 28, jarak antar-lembar 48. */
	.create-canvas {
		position: relative;
		flex: 1;
		min-height: 0;
		background: var(--old-sunken);
		border: 1px solid var(--old-strong);
		overflow: hidden;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 28px;
		box-sizing: border-box;
		touch-action: pan-y;
	}
	.create-sheets {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 48px;
		max-width: 100%;
		/* Kompensasi bayangan keras 6px di kanan frame: margin ini menggeser
		   lembar 3px ke kiri, jadi frame + bayangan + label tepat di tengah. */
		margin-right: 6px;
	}
	.create-sheets.stacked {
		flex-direction: column;
		gap: 32px;
	}
	.create-canvas.zoomed {
		cursor: grab;
		touch-action: none;
	}
	.create-canvas.zoomed:active {
		cursor: grabbing;
	}
	.pan-hint {
		position: absolute;
		left: 50%;
		top: 14px;
		transform: translateX(-50%);
		margin: 0;
		padding: 8px 14px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.create-sheet {
		margin: 0;
	}
	.sheet-frame {
		position: relative;
		border: 4px solid var(--old-strong);
		padding: 2px;
		background: var(--old-sunken);
		box-shadow: 6px 6px 0 var(--old-shadow);
		overflow: hidden;
		container-type: inline-size;
		box-sizing: content-box;
	}
	.create-sheet figcaption {
		margin-top: 12px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-text);
	}
	.create-sheet figcaption.hidden {
		visibility: hidden;
	}
	.zoom-label {
		position: absolute;
		left: 16px;
		bottom: 14px;
		z-index: 2;
		padding: 6px 10px;
		border: 2px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		pointer-events: none;
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.zoom-label.right {
		left: auto;
		right: 16px;
	}
	.clock {
		position: absolute;
		inset: 0;
		color: #000;
		pointer-events: none;
		font-family: 'Manrope Variable', Manrope, system-ui, sans-serif;
	}
	.clock.on-dark {
		color: #fff;
	}
	.clock-group {
		display: flex;
		flex-direction: column;
	}
	.clock-phone .clock-group,
	.clock-tablet .clock-group {
		/* Tanggal + jam di sepertiga atas seperti lock screen sungguhan;
		   patokannya tinggi layar, bukan lebar, agar tidak mepet tepi atas. */
		position: absolute;
		top: 13%;
		left: 0;
		width: 100%;
		padding-inline: 6%;
		box-sizing: border-box;
		align-items: center;
		gap: clamp(2px, 1cqw, 8px);
	}
	.clock-phone .clock-date,
	.clock-tablet .clock-date {
		max-width: 100%;
		text-align: center;
		font-weight: 700;
		font-size: min(20px, 4.5cqw);
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.clock-phone .clock-time,
	.clock-tablet .clock-time {
		text-align: center;
		font-size: min(92px, 16cqw);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}
	.clock-home {
		position: absolute;
		left: 50%;
		bottom: 2.5%;
		transform: translateX(-50%);
		width: 36%;
		height: 5px;
		border-radius: 999px;
		background: currentColor;
		opacity: 0.85;
	}
	.clock-laptop .clock-group,
	.clock-desktop .clock-group {
		position: absolute;
		left: 6%;
		bottom: 5%;
		max-width: 88%;
		align-items: flex-start;
		gap: clamp(2px, 0.8cqw, 8px);
	}
	.clock-laptop .clock-date,
	.clock-desktop .clock-date {
		max-width: 100%;
		font-weight: 700;
		font-size: min(22px, 2.4cqw);
		line-height: 1.2;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.clock-laptop .clock-time,
	.clock-desktop .clock-time {
		font-size: min(96px, 9cqw);
		font-weight: 800;
		line-height: 1;
	}
	/* Panel lama: 380, border 2 keliling, satu area gulir, kepala sticky
	   menumpuk di tepi atas dan bawah area gulir (ControlPanel lama). */
	.create-panel {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--old-surface);
		border: 1px solid var(--old-strong);
		color: var(--old-body);
	}
	.create-sections {
		--hp: 57px;
		--oi: 0;
		flex: 1 1 0;
		min-height: 0;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: var(--old-strong) transparent;
		scroll-padding-block: calc(var(--hp) * (var(--oi) + 1)) calc(var(--hp) * (3 - var(--oi)));
	}
	.create-sections[data-open='1'] {
		--oi: 1;
	}
	.create-sections[data-open='2'] {
		--oi: 2;
	}
	.create-sections[data-open='3'] {
		--oi: 3;
	}
	.section-row {
		display: contents;
	}
	.section-row h2 {
		position: sticky;
		z-index: 2;
		inset-block: calc(var(--hp) * var(--i)) calc(var(--hp) * (3 - var(--i)));
		margin: 0;
		border-top: 1px solid var(--old-strong);
		background: var(--old-surface);
	}
	.section-row:first-child h2 {
		border-top-color: transparent;
	}
	.section-head {
		width: 100%;
		min-height: 56px;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 0 16px;
		border: 0;
		background: transparent;
		color: var(--old-text);
		font: inherit;
		cursor: pointer;
		text-align: left;
		box-sizing: border-box;
		transition: background-color 150ms ease-out;
	}
	.section-head:hover {
		background: var(--old-sunken);
	}
	.section-chevron {
		flex: none;
		display: grid;
		place-items: center;
		rotate: -90deg;
	}
	.section-chevron.open {
		rotate: none;
	}
	.section-label {
		flex: none;
		font-size: 13px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-wrap: balance;
	}
	.section-summary {
		margin-left: auto;
		min-width: 0;
		font-size: 14px;
		font-weight: 400;
		color: var(--old-muted);
		text-align: right;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.section-body {
		padding: 4px 16px 24px;
	}
	@media (max-height: 879px) {
		.create-sections {
			--hp: 49px;
		}
		.section-head {
			min-height: 48px;
		}
		.section-body {
			padding: 0 16px 12px;
		}
	}
	@media (max-height: 699px) {
		.create-sections {
			--hp: 45px;
		}
		.section-head {
			min-height: 44px;
		}
	}
	/* FRAME kartu pola/palet/preset/ringkasan: siku, border hitam,
	   terpilih kuning #feca57 (grape di gelap), bayangan keras. */
	/* Tinggi isi Perangkat tetap di semua kategori: setara daftar
	   terpanjang (margin 14 + 6 baris 44 + 5 celah 8, termasuk baris
	   "Layar ini"), jadi Custom yang pendek tidak mengubah tinggi
	   panel/sheet saat ganti kategori. */
	.device-content {
		display: flow-root;
		min-height: calc(14px + 6 * 44px + 5 * 8px);
	}
	.device-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: 14px;
	}
	.device-card,
	.pattern-card,
	.palette-card,
	.summary-card {
		border: 1px solid var(--old-strong);
		border-radius: 0;
		background: var(--old-surface);
		color: var(--old-text);
		cursor: pointer;
		font-family: inherit;
		text-align: left;
	}
	.device-card:hover,
	.pattern-card:hover,
	.palette-card:hover,
	.summary-card:hover {
		background: var(--old-sunken);
	}
	.device-card[aria-pressed='true'],
	.pattern-card[aria-pressed='true'],
	.palette-card[aria-pressed='true'],
	.summary-card[aria-expanded='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
		border-width: 1px;
	}
	/* Item terpilih Perangkat/Pola/Warna: bayangan keras. */
	.device-card[aria-pressed='true'],
	.pattern-card[aria-pressed='true'],
	.palette-card[aria-pressed='true'] {
		box-shadow: 4px 4px 0 var(--old-shadow);
	}
	.device-card {
		padding: 10px 12px;
		text-align: left;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		height: 44px;
		font-size: 14px;
	}
	.device-card b {
		min-width: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.device-size {
		color: var(--old-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.device-card[aria-pressed='true'] .device-size {
		color: inherit;
	}
	.custom-size {
		display: flex;
		align-items: end;
		gap: 10px;
		margin-top: 14px;
		flex-wrap: wrap;
	}
	.custom-size-hint {
		margin: 10px 0 0;
		font-size: 13px;
		color: var(--old-muted);
	}
	.custom-size-warning {
		margin: 12px 0 0;
	}
	.custom-size label,
	.seed-row label,
	.slot-editor label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-text);
	}
	.custom-size input,
	.seed-row input,
	.slot-editor input[type='text'] {
		width: 110px;
		min-height: 44px;
		border: 1px solid var(--old-control);
		border-radius: 0;
		padding: 8px 10px;
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 14px;
		font-weight: 700;
		background: var(--old-surface);
		color: var(--old-text);
		box-sizing: border-box;
	}
	.swap-btn {
		min-width: 44px;
		min-height: 44px;
		border: 1px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 18px;
		cursor: pointer;
	}
	.swap-btn:hover {
		background: var(--old-blue);
		color: #000;
	}
	.pattern-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	.pattern-card {
		padding: 5px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-weight: 800;
		font-size: 12px;
		text-align: left;
	}
	.pattern-thumb {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border: 1px solid var(--old-border);
		border-radius: 0;
		background: var(--old-sunken);
	}
	.see-all,
	.wide-btn {
		width: 100%;
		margin-top: 14px;
		min-height: 44px;
		border: 1px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 14px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
	}
	.see-all {
		border-style: dashed;
	}
	.see-all:hover,
	.wide-btn:hover {
		background: var(--old-sunken);
	}
	.param-row {
		margin-top: 8px;
	}
	.param-row label,
	.param-label {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		color: var(--old-text);
	}
	.param-row label b {
		color: var(--old-muted);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	.param-row input[type='range'] {
		width: 100%;
		height: 44px;
		margin: 0;
		accent-color: var(--old-strong);
		cursor: pointer;
	}
	.segmented {
		display: flex;
		margin-top: 6px;
	}
	.segmented.wrap-seg {
		flex-wrap: wrap;
	}
	.segmented button {
		flex: 1;
		min-height: 44px;
		padding: 0 8px;
		border: 1px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-family: inherit;
		font-size: 14px;
		font-weight: 700;
		line-height: 1.2;
		cursor: pointer;
	}
	.segmented button + button {
		border-left-width: 0;
	}
	.segmented.wrap-seg button + button {
		border-left-width: 1px;
		margin-left: -2px;
	}
	.segmented button:hover {
		background: var(--old-sunken);
	}
	.segmented button[aria-pressed='true'] {
		background: var(--old-strong);
		color: var(--old-bg);
	}
	.seed-row {
		display: flex;
		align-items: end;
		gap: 10px;
		margin-top: 18px;
	}
	.effects {
		margin-top: 18px;
	}
	.effect-row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 6px;
	}
	.effect-row button {
		flex: 0 0 42%;
		min-height: 44px;
		padding: 0 8px;
		border: 1px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-family: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.effect-row button[aria-pressed='true'] {
		background: var(--old-strong);
		color: var(--old-bg);
	}
	.effect-row input[type='range'] {
		flex: 1;
		min-width: 0;
		height: 44px;
		margin: 0;
		accent-color: var(--old-strong);
		cursor: pointer;
	}
	.effect-row b {
		color: var(--old-muted);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}
	/* Semua baris panel Warna satu tepi kiri/kanan: grid palet, tombol
	   Lihat semua, Analog/Acak, strip slot, dan editor HEX sama-sama
	   lebar penuh wadahnya dengan celah 8px yang sama. */
	.palette-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		width: 100%;
		box-sizing: border-box;
	}
	.palette-card {
		width: 100%;
		box-sizing: border-box;
		padding: 5px;
		display: flex;
		flex-direction: column;
		gap: 5px;
		font-size: 11px;
		font-weight: 800;
		min-height: 64px;
		text-align: left;
	}
	.palette-card > span:last-child {
		max-width: 100%;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.palette-strip {
		display: flex;
		width: 100%;
		box-sizing: border-box;
		height: 26px;
		border: 1px solid var(--old-border);
		border-radius: 0;
		overflow: hidden;
	}
	/* Tiap warna tepat seperlima lebar strip: tanpa garis pemisah yang
	   memakan 1px dari warna sesudahnya, jadi tidak ada ruang kosong
	   atau warna yang lebih sempit di kanan/kiri. */
	.palette-strip i {
		flex: 1 1 0;
		min-width: 0;
	}
	.harmony-row {
		display: flex;
		gap: 8px;
		margin-top: 16px;
		width: 100%;
		box-sizing: border-box;
	}
	.harmony-select {
		position: relative;
		flex: 1;
		min-width: 0;
	}
	.harmony-btn,
	.random-palette {
		width: 100%;
		min-height: 44px;
		border: 1px solid var(--old-strong);
		background: var(--old-surface);
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.02em;
		text-transform: uppercase;
		white-space: nowrap;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		padding: 8px;
	}
	.harmony-btn :global(.icon),
	.random-palette :global(.icon) {
		flex: none;
	}
	@media (max-width: 380px) {
		.harmony-row {
			flex-direction: column;
		}
	}
	.random-palette {
		flex: 1;
	}
	.harmony-btn:hover {
		background: var(--old-sunken);
	}
	.random-palette:hover {
		background: var(--old-sunken);
	}
	.harmony-list {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(100% + 8px);
		z-index: 20;
		background: var(--old-surface);
		border: 1px solid var(--old-strong);
		display: flex;
		flex-direction: column;
	}
	.harmony-list button {
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--old-text);
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-align: left;
		padding: 8px 12px;
		cursor: pointer;
	}
	.harmony-list button:hover {
		background: var(--old-sunken);
	}
	.harmony-list button[aria-selected='true'] {
		background: var(--old-selected);
		color: var(--old-on-selected);
	}
	.slots {
		display: flex;
		width: 100%;
		box-sizing: border-box;
		margin-top: 18px;
		border: 1px solid var(--old-strong);
		overflow: hidden;
		background: var(--old-surface);
	}
	.slot {
		flex: 1 1 0;
		min-width: 0;
		height: 48px;
		min-height: 48px;
		border: 0;
		border-right: 1px solid var(--old-strong);
		cursor: pointer;
		padding: 0;
	}
	.slot:last-child {
		border-right: 0;
	}
	.slot-add {
		width: 48px;
		border: 0;
		background: var(--old-sunken);
		color: var(--old-text);
		cursor: pointer;
		display: grid;
		place-items: center;
	}
	.slot-add:hover {
		background: var(--old-mint);
		color: #000;
	}
	.slot[aria-pressed='true'] {
		box-shadow:
			inset 0 0 0 1px var(--old-surface),
			inset 0 0 0 2px var(--old-strong);
	}
	.slot-editor {
		display: flex;
		align-items: end;
		gap: 8px;
		width: 100%;
		box-sizing: border-box;
		margin-top: 16px;
		/* Tidak membungkus: tombol Hapus slot muncul/hilang mengikuti
		   jumlah slot, tinggi editor tidak boleh ikut berubah. */
		flex-wrap: nowrap;
	}
	/* Label HEX mengisi sisa lebar agar tombol Hapus slot menempel di
	   tepi kanan yang sama dengan baris lain di panel Warna. */
	.slot-editor label {
		flex: 1 1 110px;
		min-width: 0;
	}
	.slot-editor .hex-field {
		flex: 1 1 110px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.slot-editor .hex-field label {
		flex: none;
	}
	.hex-error {
		margin: 0;
		font-size: 12px;
		font-weight: 700;
		color: var(--old-text);
		text-transform: none;
		letter-spacing: normal;
	}
	.slot-editor input[aria-invalid='true'] {
		border-color: var(--old-coral);
		box-shadow: inset 0 0 0 1px var(--old-coral);
	}
	.slot-editor input[type='text'] {
		width: 100%;
	}
	.slot-editor input[type='color'] {
		flex: none;
		width: 56px;
		height: 44px;
		border: 1px solid var(--old-strong);
		border-radius: 0;
		padding: 2px;
		background: var(--old-surface);
		cursor: pointer;
	}
	.remove-slot {
		flex: none;
		white-space: nowrap;
		min-height: 44px;
		border: 1px solid var(--old-strong);
		background: var(--old-coral);
		color: #000;
		font-size: 14px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		padding: 8px 12px;
	}
	.bg-warning {
		border: 2px solid var(--old-strong);
		background: var(--old-pink);
		color: #000;
		box-shadow: 4px 4px 0 var(--old-shadow);
		padding: 10px 12px;
		font-size: 13px;
		font-weight: 700;
	}
	/* Cadangan ruang bawah Warna dipotong separuh (178/199px jadi 89px)
	   atas permintaan Naufal: cukup untuk editor Latar Manual, ruang
	   kosong saat Otomatis tidak lagi selebar sebelumnya. Peringatan
	   kontras yang muncul boleh menambah tinggi — ruang kosongnya yang
	   dipotong, bukan kontrolnya. */
	.bg-manual {
		display: flow-root;
		min-height: 89px;
	}
	.export-note {
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 12px;
		font-weight: 700;
		color: var(--old-muted);
		margin: 16px 0 0;
		/* Dua baris selalu dicadangkan: label varian Keduanya yang lebih
		   panjang tidak menambah tinggi saat catatan membungkus. */
		min-height: calc(2 * 1.6em);
	}
	/* Tinggi isi Ekspor tetap di semua format/varian: ruang setinggi
	   pilihan tertinggi (SVG + Keduanya, dua kotak kode) selalu
	   dicadangkan — margin 16 + border 2 + padding 24 + judul 19,2 +
	   2 × (margin 12 + label varian 19,2 + celah 6 + kotak kode
	   128,3 + celah 8 + tombol salin 44) = 496,2, dibulatkan 497.
	   Peringatan PNG terlalu besar/gagal lebih pendek dari itu, jadi
	   PNG atau SVG satu varian tidak mengubah tinggi panel/sheet. */
	.export-extra {
		display: flow-root;
		min-height: 497px;
	}
	.export-alert {
		border: 3px solid var(--old-strong);
		box-shadow: 6px 6px 0 var(--old-shadow);
		padding: 14px;
		margin-top: 16px;
		background: var(--old-pink);
		color: #000;
	}
	.export-alert p {
		margin: 6px 0 12px;
		font-size: 13.5px;
	}
	.alert-actions {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
	}
	.alert-actions button {
		flex: 1;
		min-height: 44px;
		border: 2px solid #000;
		background: #feca57;
		color: #000;
		box-shadow: 4px 4px 0 #000;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		padding: 8px;
	}
	.alert-actions button:last-child {
		background: #48dbfb;
	}
	.alert-actions button:disabled {
		opacity: 0.55;
		cursor: default;
	}
	.code-group {
		margin-top: 16px;
		border: 1px solid var(--old-strong);
		background: var(--old-surface);
		padding: 12px;
	}
	.code-title {
		display: block;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-text);
	}
	.code-item {
		margin-top: 12px;
	}
	.code-variant {
		display: block;
		margin-bottom: 6px;
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--old-muted);
	}
	.code-box {
		display: block;
		width: 100%;
		box-sizing: border-box;
		border: 1px solid var(--old-control);
		border-radius: 0;
		background: var(--old-sunken);
		color: var(--old-text);
		font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		font-size: 11px;
		line-height: 1.55;
		padding: 12px;
		resize: vertical;
		overflow: auto;
		white-space: pre;
	}
	.code-copy {
		margin-top: 8px;
	}
	/* ActionBar lama: padding ruang bayangan, gap 16, tanpa garis pemisah
	   dari panel/bilah ringkasan di atasnya. */
	.create-footer {
		display: flex;
		gap: 16px;
		padding: 16px 20px 20px 16px;
		background: var(--old-surface);
	}
	.btn-random,
	.btn-download {
		flex: 1 1 0;
		min-width: 0;
		overflow: hidden;
		height: 52px;
		border: 1px solid var(--old-strong);
		border-radius: 0;
		font-family: inherit;
		font-size: 14px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 0 10px;
		transition:
			background-color 150ms ease-out,
			box-shadow 150ms ease-out,
			transform 150ms ease-out;
	}
	.btn-random :global(.icon),
	.btn-download :global(.icon) {
		flex: none;
	}
	.btn-random > span,
	.btn-download > span {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.btn-random {
		background: var(--old-bg);
		color: var(--old-text);
	}
	.btn-download {
		flex: 1.25 1 0;
		background: var(--old-coral);
		color: #000;
	}
	/* Footer panel desktop saja: label Inggris terpanjang
	   ("DOWNLOAD SVG ×2") utuh di panel 380px. Footer ponsel/tablet
	   di luar .create-panel, jadi rasio 50/50-nya tidak berubah. */
	.create-panel .create-footer .btn-random,
	.create-panel .create-footer .btn-download {
		font-size: 13px;
		letter-spacing: 0.06em;
		gap: 6px;
		padding: 0 8px;
	}
	.btn-random:hover,
	.btn-random:focus-visible,
	.btn-download:hover:not(:disabled),
	.btn-download:focus-visible:not(:disabled) {
		background: var(--old-selected);
		color: #000;
		box-shadow: 4px 4px 0 var(--old-shadow);
		transform: translate(-2px, -2px);
	}
	.btn-random:active,
	.btn-download:active:not(:disabled) {
		box-shadow: 0 0 0 var(--old-shadow);
		transform: translate(2px, 2px);
	}
	.btn-download:disabled {
		background: var(--old-sunken);
		color: var(--old-muted);
		border-color: var(--old-control);
		box-shadow: none;
		transform: none;
		cursor: default;
	}
	.summary-bar,
	.mobile-footer {
		display: none;
	}
	.sheet-backdrop,
	.bottom-sheet {
		display: none;
	}
	@media (max-width: 1023px) {
		.create {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(0, 1fr);
			/* Satu layar persis: kanvas menyusut, panel+Acak/Unduh
			   menempel di dasar, tanpa scroll halaman. */
			height: calc(100dvh - 76px);
			padding: 0;
			gap: 0;
		}
		.create-toolbar {
			padding: 12px 16px;
		}
		.create-canvas {
			border: 0;
			background: transparent;
			padding: 8px 20px;
		}
		.create.sheet-open .create-canvas {
			/* Kanvas menyusut ke area yang masih terlihat di atas
			   sheet; min-height ponsel tidak boleh menimpanya. */
			min-height: 0;
			max-height: 30dvh;
		}
		.create-canvas {
			flex: 1;
			min-height: 0;
		}
		.create-sheets {
			gap: 24px;
		}
		.create-panel {
			display: none;
		}
		.summary-bar {
			/* Menempel di dasar layar bersama Acak/Unduh: bilah ringkasan
			   sticky tepat di atas footer (tinggi footer 84px + safe-area). */
			position: sticky;
			bottom: calc(84px + env(safe-area-inset-bottom, 0px));
			z-index: 29;
			flex: none;
			margin-top: auto;
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			/* Padding samping dan gap sama dengan baris Acak/Unduh:
			   tepi kedua baris sejajar, celah tengah sejajar. */
			gap: 8px;
			padding: 8px 16px;
			background: var(--old-surface);
		}
		.summary-card {
			/* Empat kotak panel sama lebar: masing-masing 25%. */
			width: 100%;
			box-sizing: border-box;
			min-width: 0;
			min-height: 96px;
			padding: 8px 0;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 4px;
			font-size: 12px;
			text-align: center;
		}
		.summary-card:hover {
			background: var(--old-sunken);
		}
		.summary-card[aria-expanded='true'] {
			border-width: 1px;
			background: var(--old-surface);
		}
		.summary-card > b {
			font-size: 12px;
			font-weight: 700;
		}
		.summary-card > span:last-child {
			color: var(--old-muted);
			font-size: 12px;
			line-height: 1.25;
			text-align: center;
			text-wrap: balance;
			overflow-wrap: anywhere;
			max-width: 100%;
		}
		.summary-card[aria-expanded='true'] > span:last-child {
			color: inherit;
			opacity: 0.75;
		}
		.summary-visual {
			width: 40px;
			height: 28px;
			display: grid;
			place-items: center;
			overflow: hidden;
			border: 1px solid var(--old-border);
			border-radius: 0;
			background: var(--old-sunken);
			font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		}
		/* Ikon Perangkat dan Ekspor tanpa frame dan latar. */
		.summary-visual-bare {
			border: 0;
			background: none;
		}
		/* Strip Warna memenuhi kotak visual, tanpa latar atas-bawah. */
		.summary-strip {
			display: flex;
			width: 100%;
			height: 100%;
			border-radius: 0;
			overflow: hidden;
		}
		.summary-strip i {
			flex: 1;
		}
		/* Thumbnail pola diperbesar dari tepi bawah agar motif memenuhi kotak
		   visual seperti strip Warna; engine-nya tidak rusak, motif Arcs pada
		   seed/landscape memang kecil di tengah latar. */
		.summary-pattern {
			display: block;
			width: 100%;
			height: 100%;
			transform: scale(1.9);
			transform-origin: 50% 100%;
		}
		.summary-icon {
			display: grid;
			place-items: center;
			font-size: 20px;
			line-height: 0;
		}
		.mobile-footer .btn-random,
		.mobile-footer .btn-download {
			/* Acak dan Unduh sama lebar: masing-masing 50%. */
			flex: 1 1 0;
		}
		.mobile-footer {
			display: flex;
			position: sticky;
			bottom: 0;
			z-index: 30;
			flex: none;
			/* Padding samping dan gap sama dengan bilah ringkasan. */
			gap: 8px;
			padding-inline: 16px;
			/* Padding bawah normal kecil, safe-area tetap dihormati. */
			padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
		}
		.sheet-backdrop {
			display: block;
			position: fixed;
			inset: 0;
			background: rgba(0, 0, 0, 0.55);
			z-index: 40;
		}
		/* Bottom sheet ponsel gaya lama: siku, garis atas tebal, bayangan keras. */
		.bottom-sheet {
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			/* 54dvh: sheet tidak lagi menutupi ~130px kanvas ponsel. */
			max-height: 54dvh;
			z-index: 41;
			background: var(--old-surface);
			color: var(--old-body);
			font-family: 'Manrope Variable', Manrope, system-ui, sans-serif;
			border-top: 1px solid var(--old-strong);
			display: flex;
			flex-direction: column;
		}
		.bottom-sheet button,
		.bottom-sheet input,
		.bottom-sheet textarea {
			font-family: inherit;
			border-radius: 0;
		}
		.sheet-handle {
			width: 36px;
			height: 4px;
			border-radius: 0;
			background: var(--old-strong);
			margin: 10px auto 4px;
			flex: none;
		}
		.sheet-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
			padding: 8px 16px;
			border-bottom: 1px solid var(--old-border);
			text-transform: uppercase;
			letter-spacing: 0.08em;
			font-size: 12px;
			color: var(--old-text);
		}
		.sheet-head button {
			min-height: 44px;
			padding: 0 12px;
			border: 0;
			background: transparent;
			color: var(--old-text);
			font-size: 12px;
			font-weight: 700;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 5px;
			cursor: pointer;
		}
		.bottom-sheet .harmony-list {
			top: auto;
			bottom: calc(100% + 8px);
		}
		.sheet-body {
			/* Flex item tanpa min-height:0 tidak mau menyusut di bawah
			   tinggi isinya: panel terpanjang (Warna/Ekspor) melewati
			   batas sheet dan memicu scroll yang tidak diperlukan. */
			min-height: 0;
			overflow-y: auto;
			/* Padding bawah normal kecil, safe-area tetap dihormati. */
			padding: 4px 16px calc(16px + env(safe-area-inset-bottom, 0px));
			scrollbar-width: thin;
			scrollbar-color: var(--old-strong) var(--old-sunken);
		}
		/* Input teks/angka 16px di sheet: iOS tidak auto-zoom. */
		.bottom-sheet input[type='text'],
		.bottom-sheet input[type='number'] {
			font-size: 16px;
		}
	}
	@media (min-width: 641px) and (max-width: 1023px) {
		/* Grid sheet tablet: kartu tidak lagi 178-244px selebar
		   seperempat layar; enam kolom pola/palet, dua kolom device. */
		.bottom-sheet .pattern-grid,
		.bottom-sheet .palette-grid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.bottom-sheet .device-list {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.bottom-sheet .device-content {
			min-height: calc(14px + 3 * 44px + 2 * 8px);
		}
	}
	@media (max-width: 1023px) and (max-height: 500px) {
		/* Landscape pendek: toolbar/ringkasan/footer dipadatkan agar
		   kanvas tidak terpotong sampai ~50px; tetap satu layar. */
		.create-toolbar {
			padding: 6px 12px;
		}
		.zoom-group button,
		.create .mode-switch button {
			min-height: 36px;
		}
		.create-canvas {
			min-height: 0;
			padding: 4px 12px;
		}
		.summary-bar {
			bottom: calc(56px + env(safe-area-inset-bottom, 0px));
			padding: 4px 16px;
		}
		.summary-card {
			min-height: 52px;
			padding: 4px 0;
		}
		.summary-visual {
			display: none;
		}
		.mobile-footer {
			padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
		}
		.mobile-footer .btn-random,
		.mobile-footer .btn-download {
			height: 40px;
		}
		.bottom-sheet {
			max-height: calc(100dvh - 88px);
		}
		.create.sheet-open .create-canvas {
			height: auto;
			max-height: 24dvh;
		}
	}
	@media (max-width: 640px) {
		.create {
			/* Header ponsel 74px (navbar 62px). */
			height: calc(100dvh - 74px);
		}
		.create-canvas {
			min-height: 38dvh;
			/* Padding kecil agar pratinjau memakai ruang kosong di bawah
			   label; bawah 8px supaya celah ke bilah ringkasan sekecil
			   tablet. Rumus ukuran lembar mengikuti angka ini. */
			padding: 20px 8px 8px;
		}
		.create.sheet-open .create-canvas {
			min-height: 0;
			height: 30dvh;
		}
		.create-toolbar {
			padding: 12px;
			flex-wrap: nowrap;
			gap: 8px;
		}
		.zoom-group button {
			min-width: 36px;
		}
		.zoom-group .zoom-value {
			min-width: 50px;
			font-size: 12px;
		}
		.create .mode-switch {
			flex: 1;
			min-width: 0;
		}
		.create .mode-switch button {
			flex: 1;
			padding: 0 4px;
			font-size: 11px;
			letter-spacing: 0.02em;
		}
		.create .mode-switch button:nth-child(3) {
			flex: 1.6;
		}
		.create .mode-switch button :global(.icon) {
			display: none;
		}
	}
	@media (max-width: 640px) and (max-height: 500px) {
		/* Landscape pendek: min-height 38dvh di atas menimpa aturan
		   landscape (urutan berkas), kanvas tidak mau menyusut dan
		   bilah ringkasan+footer meluber melewati satu layar. */
		.create-canvas {
			min-height: 0;
		}
		.create.sheet-open .create-canvas {
			height: auto;
			max-height: 24dvh;
		}
	}
	@media (max-width: 480px) {
		.palette-grid {
			grid-template-columns: repeat(3, 1fr);
		}
		.pattern-grid {
			grid-template-columns: repeat(2, 1fr);
		}
		.create-sheets {
			gap: 16px;
		}
		.summary-bar {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			/* Samping tetap 16px agar sejajar baris Acak/Unduh. */
			padding: 12px 16px;
		}
	}
</style>
