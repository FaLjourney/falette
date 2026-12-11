<script lang="ts">
	import { onMount } from 'svelte';

	const CREATE_URL = 'https://falette.vercel.app/create/';
	const mainLinks = [
		{ href: '#studio', label: 'Studio' },
		{ href: '#galeri', label: 'Galeri' },
		{ href: '#features', label: 'Features' },
		{ href: '#faq', label: 'FAQ' }
	];
	const moreLinks = [
		{ href: '#atas', label: 'Home' },
		{ href: '#preview', label: 'Preview' },
		{ href: '#jelajahi', label: 'Jelajahi' },
		{ href: '#galeri', label: 'Pola' },
		{ href: '#cara-kerja', label: 'Cara Kerja' }
	];

	let theme = $state<'light' | 'dark'>('light');
	let menuOpen = $state(false);
	let moreOpen = $state(false);
	let active = $state('');

	function toggleTheme() {
		theme = theme === 'light' ? 'dark' : 'light';
		document.documentElement.dataset.theme = theme;
		try {
			localStorage.setItem('falette-theme', theme);
		} catch {
			/* penyimpanan tidak tersedia */
		}
	}

	onMount(() => {
		const saved = (() => {
			try {
				return localStorage.getItem('falette-theme');
			} catch {
				return null;
			}
		})();
		theme =
			saved === 'dark' || saved === 'light'
				? saved
				: window.matchMedia('(prefers-color-scheme: dark)').matches
					? 'dark'
					: 'light';
		document.documentElement.dataset.theme = theme;

		const sections = ['studio', 'preview', 'jelajahi', 'galeri', 'features', 'cara-kerja', 'faq'];
		const observer = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) active = `#${e.target.id}`;
			},
			{ rootMargin: '-38% 0px -55% 0px' }
		);
		for (const id of sections) {
			const el = document.getElementById(id);
			if (el) observer.observe(el);
		}
		return () => observer.disconnect();
	});
</script>

<header class="nav-shell">
	<nav class="nav" aria-label="Utama">
		<a class="logo" href="#atas" aria-label="Falette — Home">
			Falette<span aria-hidden="true">.</span>
		</a>
		<button
			class="burger"
			aria-expanded={menuOpen}
			aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
			onclick={() => (menuOpen = !menuOpen)}
		>
			☰
		</button>
		<div class="links" class:open={menuOpen}>
			{#each mainLinks as link (link.href + link.label)}
				<a
					href={link.href}
					class:active={active === link.href}
					aria-current={active === link.href ? 'true' : undefined}
					onclick={() => (menuOpen = false)}
				>
					{link.label}
				</a>
			{/each}
			<div class="more">
				<button
					class="more-btn"
					aria-expanded={moreOpen}
					aria-haspopup="true"
					onclick={() => (moreOpen = !moreOpen)}
				>
					Jelajahi <span aria-hidden="true">▾</span>
				</button>
				{#if moreOpen}
					<div class="more-menu">
						{#each moreLinks as link (link.label)}
							<a
								href={link.href}
								class:active={active === link.href}
								aria-current={active === link.href ? 'true' : undefined}
								onclick={() => {
									moreOpen = false;
									menuOpen = false;
								}}
							>
								{link.label}
							</a>
						{/each}
					</div>
				{/if}
			</div>
		</div>
		<button
			class="theme-btn"
			onclick={toggleTheme}
			aria-label={theme === 'light'
				? 'Aktifkan tema gelap website'
				: 'Aktifkan tema terang website'}
		>
			{theme === 'light' ? '☾' : '☀'}
		</button>
		<a class="cta" href={CREATE_URL}>Mulai Create →</a>
	</nav>
</header>

<style>
	.nav-shell {
		position: fixed;
		inset: 0.85rem 0 auto;
		z-index: 50;
		pointer-events: none;
	}
	.nav {
		pointer-events: auto;
		width: min(1180px, 100% - 1.5rem);
		margin-inline: auto;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.5rem 0.6rem 0.5rem 1.1rem;
		background: color-mix(in srgb, var(--surface) 88%, transparent);
		backdrop-filter: blur(14px);
		border: 2px solid var(--border);
		border-radius: 999px;
		box-shadow: var(--shadow);
	}
	.logo {
		font-family: var(--font-display);
		font-weight: 900;
		font-size: 1.15rem;
		text-decoration: none;
		margin-right: auto;
	}
	.logo span {
		color: var(--coral);
	}
	.links {
		display: flex;
		align-items: center;
		gap: 0.15rem;
	}
	.links a,
	.more-btn {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0.45rem 0.8rem;
		border-radius: 999px;
		border: 0;
		background: transparent;
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
	}
	.links a:hover,
	.more-btn:hover {
		background: var(--surface-2);
	}
	.links a.active {
		background: var(--purple);
		color: #fff;
	}
	.more {
		position: relative;
	}
	.more-menu {
		position: absolute;
		top: calc(100% + 0.6rem);
		right: 0;
		display: grid;
		min-width: 180px;
		padding: 0.45rem;
		background: var(--surface);
		border: 2px solid var(--border);
		border-radius: 16px;
		box-shadow: var(--shadow);
	}
	.theme-btn,
	.burger {
		width: 44px;
		height: 44px;
		flex: none;
		border-radius: 999px;
		border: 2px solid var(--border);
		background: var(--surface);
		color: var(--text);
		font-size: 1.05rem;
	}
	.burger {
		display: none;
	}
	.cta {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0.55rem 1.1rem;
		border-radius: 999px;
		background: var(--grad);
		color: #fff;
		font-weight: 800;
		text-decoration: none;
		white-space: nowrap;
	}
	@media (max-width: 900px) {
		.burger {
			display: block;
			order: 3;
		}
		.theme-btn {
			order: 2;
		}
		.cta {
			order: 1;
			padding: 0.45rem 0.75rem;
			font-size: 0.82rem;
		}
		.links {
			display: none;
			position: absolute;
			top: calc(100% + 0.6rem);
			left: 0.75rem;
			right: 0.75rem;
			flex-direction: column;
			align-items: stretch;
			padding: 0.6rem;
			background: var(--surface);
			border: 2px solid var(--border);
			border-radius: 20px;
			box-shadow: var(--shadow);
		}
		.links.open {
			display: flex;
		}
		.more-menu {
			position: static;
			box-shadow: none;
			border: 0;
			padding-left: 1rem;
		}
	}
</style>
