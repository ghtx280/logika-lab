<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { ENTER_AFTER_LOGIN_KEY, ensureSession, saveSession } from '#lib/session.svelte';
	import { getNativeBridge, hasNativeBridge } from '#lib/client/nativePython';
	import Room3D from '#lib/game/Room3D.svelte';
	import type { SessionData, SessionGroup } from '#lib/types';

	let login = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');
	let shake = $state(false);
	let nativeLabel = $state('');
	let checking = $state(true);
	let fading = $state(false);
	let loginInput: HTMLInputElement | undefined = $state();
	let profiles = $state<SavedProfile[]>([]);
	let activeProfileLogin = $state<string | null>(null);

	type SavedProfile = { login: string; password: string; name: string };
	const PROFILES_KEY = 'logika-lab-profiles-v1';

	type Floater = {
		text: string;
		x: number;
		y: number;
		rot: number;
		size: number;
		opacity: number;
		ampX: number;
		ampY: number;
		zoneX: number;
		zoneY: number;
		speed: number;
		phase: number;
		radius: number;
	};

	// Фіксовані позиції: текст не випадковий і не накладається на картку входу
	const floaters: Floater[] = [
		{ text: 'print("Привіт!")', x: 11, y: 13, rot: -4, size: 0.92, opacity: 0.44, ampX: 11, ampY: 8, zoneX: 34, zoneY: 26, speed: 0.54, phase: 0.2, radius: 125 },
		{ text: 'Ctrl + C', x: 19, y: 27, rot: 3, size: 0.82, opacity: 0.34, ampX: 8, ampY: 7, zoneX: 30, zoneY: 24, speed: 0.71, phase: 1.7, radius: 105 },
		{ text: 'for i in range(5):', x: 12, y: 42, rot: -3, size: 0.84, opacity: 0.38, ampX: 10, ampY: 8, zoneX: 32, zoneY: 26, speed: 0.47, phase: 3.1, radius: 120 },
		{ text: 'Hello!', x: 17, y: 58, rot: 4, size: 0.98, opacity: 0.46, ampX: 12, ampY: 9, zoneX: 34, zoneY: 26, speed: 0.62, phase: 4.4, radius: 115 },
		{ text: 'коли прапорець натиснуто', x: 13, y: 74, rot: -2, size: 0.78, opacity: 0.34, ampX: 9, ampY: 7, zoneX: 28, zoneY: 22, speed: 0.49, phase: 5.2, radius: 135 },
		{ text: '0101 1100', x: 15, y: 88, rot: 2, size: 0.8, opacity: 0.34, ampX: 8, ampY: 6, zoneX: 26, zoneY: 20, speed: 0.58, phase: 0.9, radius: 105 },
		{ text: 'while lives > 0:', x: 37, y: 7, rot: -2, size: 0.78, opacity: 0.34, ampX: 8, ampY: 6, zoneX: 26, zoneY: 20, speed: 0.51, phase: 2.2, radius: 105 },
		{ text: 'Good morning!', x: 63, y: 93, rot: 2, size: 0.82, opacity: 0.36, ampX: 8, ampY: 6, zoneX: 26, zoneY: 20, speed: 0.56, phase: 3.3, radius: 105 },
		{ text: 'def start():', x: 88, y: 14, rot: 3, size: 0.92, opacity: 0.44, ampX: 11, ampY: 8, zoneX: 34, zoneY: 26, speed: 0.52, phase: 1.2, radius: 125 },
		{ text: 'повторити 10 разів', x: 83, y: 28, rot: -3, size: 0.8, opacity: 0.34, ampX: 9, ampY: 7, zoneX: 28, zoneY: 22, speed: 0.67, phase: 2.5, radius: 120 },
		{ text: "What's your name?", x: 87, y: 43, rot: 4, size: 0.9, opacity: 0.42, ampX: 10, ampY: 8, zoneX: 32, zoneY: 24, speed: 0.46, phase: 3.8, radius: 125 },
		{ text: 'x = 7 // 2', x: 85, y: 58, rot: -2, size: 0.84, opacity: 0.36, ampX: 9, ampY: 7, zoneX: 30, zoneY: 24, speed: 0.6, phase: 4.9, radius: 115 },
		{ text: 'Present Simple', x: 89, y: 73, rot: 3, size: 0.82, opacity: 0.36, ampX: 8, ampY: 7, zoneX: 28, zoneY: 22, speed: 0.55, phase: 0.6, radius: 115 },
		{ text: 'return True', x: 84, y: 88, rot: -4, size: 0.84, opacity: 0.36, ampX: 9, ampY: 7, zoneX: 28, zoneY: 22, speed: 0.64, phase: 5.6, radius: 115 }
	];

	let floatLayerEl = $state<HTMLElement | null>(null);
	const floatMotion = floaters.map(() => ({ x: 0, y: 0 }));
	let motionRaf = 0;
	let lastMotionTime = 0;
	let mouseX = -9999;
	let mouseY = -9999;
	let mouseActive = false;

	const onPointerMove = (event: PointerEvent) => {
		mouseX = event.clientX;
		mouseY = event.clientY;
		mouseActive = true;
	};

	const onPointerLeave = () => {
		mouseActive = false;
	};

	function animateFloaters(now: number) {
		if (fading) {
			motionRaf = 0;
			return;
		}
		motionRaf = requestAnimationFrame(animateFloaters);
		const layer = floatLayerEl;
		if (!layer) return;
		const dt = lastMotionTime ? Math.min((now - lastMotionTime) / 1000, 0.05) : 0.016;
		lastMotionTime = now;
		const t = now / 1000;
		const width = layer.clientWidth;
		const height = layer.clientHeight;
		const nodes = layer.querySelectorAll<HTMLElement>('.float-text');
		nodes.forEach((node, i) => {
			const item = floaters[i];
			const state = floatMotion[i];
			if (!item || !state) return;
			const homeX = (width * item.x) / 100;
			const homeY = (height * item.y) / 100;
			let tx = Math.sin(t * item.speed + item.phase) * item.ampX;
			let ty = Math.cos(t * item.speed * 0.83 + item.phase * 1.6) * item.ampY;
			if (mouseActive) {
				const dx = homeX + state.x - mouseX;
				const dy = homeY + state.y - mouseY;
				const dist = Math.hypot(dx, dy);
				if (dist < item.radius) {
					const push = (1 - dist / item.radius) * 58;
					const ux = dist > 0.001 ? dx / dist : 1;
					const uy = dist > 0.001 ? dy / dist : 0;
					tx += ux * push;
					ty += uy * push;
				}
			}
			tx = Math.max(-item.zoneX, Math.min(item.zoneX, tx));
			ty = Math.max(-item.zoneY, Math.min(item.zoneY, ty));
			const ease = 1 - Math.exp(-dt * 5.2);
			state.x += (tx - state.x) * ease;
			state.y += (ty - state.y) * ease;
			node.style.transform =
				'translate(calc(-50% + ' +
				state.x.toFixed(2) +
				'px), calc(-50% + ' +
				state.y.toFixed(2) +
				'px)) rotate(' +
				item.rot +
				'deg)';
		});
	}

	function loadProfiles(): SavedProfile[] {
		if (typeof window === 'undefined') return [];
		try {
			const raw = window.localStorage.getItem(PROFILES_KEY);
			const parsed: unknown = JSON.parse(raw ?? '[]');
			if (!Array.isArray(parsed)) return [];
			return parsed
				.filter(
					(p): p is SavedProfile =>
						!!p &&
						typeof (p as SavedProfile).login === 'string' &&
						typeof (p as SavedProfile).password === 'string' &&
						(p as SavedProfile).login.trim().length > 0 &&
						(p as SavedProfile).password.length > 0
				)
				.map((p) => ({
					login: p.login.trim(),
					password: p.password,
					name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : p.login.trim()
				}))
				.slice(0, 5);
		} catch {
			return [];
		}
	}

	function persistProfiles(list: SavedProfile[]) {
		profiles = list;
		try {
			window.localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
		} catch {
			/* приватний режим або сховище недоступне */
		}
	}

	function rememberProfile(loginValue: string, passwordValue: string, data: SessionData) {
		const cleanLogin = loginValue.trim();
		if (!cleanLogin || !passwordValue) return;
		const key = cleanLogin.toLowerCase();
		const name = (data.user.firstName || data.user.fullName || cleanLogin).trim();
		const existing = profiles.find((p) => p.login.toLowerCase() === key);
		const profile: SavedProfile = { login: existing?.login ?? cleanLogin, password: passwordValue, name };
		const next = [profile, ...profiles.filter((p) => p.login.toLowerCase() !== key)].slice(0, 5);
		persistProfiles(next);
	}

	function forgetProfile(loginValue: string) {
		const key = loginValue.toLowerCase();
		persistProfiles(profiles.filter((p) => p.login.toLowerCase() !== key));
	}

	function profileInitial(profile: SavedProfile): string {
		const src = (profile.name || profile.login).trim();
		return src ? src.charAt(0).toUpperCase() : '?';
	}

	onDestroy(() => {
		if (motionRaf) cancelAnimationFrame(motionRaf);
		if (typeof window !== 'undefined') {
			window.removeEventListener('pointermove', onPointerMove);
			document.documentElement.removeEventListener('pointerleave', onPointerLeave);
		}
	});

	onMount(async () => {
		window.addEventListener('pointermove', onPointerMove);
		document.documentElement.addEventListener('pointerleave', onPointerLeave);
		if (hasNativeBridge()) {
			try {
				const info = await getNativeBridge()!.info();
				nativeLabel = 'Застосунок Logika Lab · ' + (info.platform === 'windows' ? 'Windows' : 'Linux');
			} catch {
				nativeLabel = 'Застосунок Logika Lab';
			}
		}
		const current = await ensureSession();
		if (current) {
			try {
				sessionStorage.removeItem(ENTER_AFTER_LOGIN_KEY);
			} catch {
				/* приватний режим */
			}
			await goto('/app', { replace: true });
			return;
		}
		profiles = loadProfiles();
		checking = false;
		await tick();
		loginInput?.focus({ preventScroll: true });
		if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			lastMotionTime = 0;
			motionRaf = requestAnimationFrame(animateFloaters);
		}
	});

	async function loginWithCredentials(loginValue: string, passwordValue: string) {
		if (loading || fading) return;
		error = '';
		loading = true;
		try {
			const data = await apiFetch<SessionData>('/api/auth/login', {
				method: 'POST',
				body: JSON.stringify({ login: loginValue.trim(), password: passwordValue })
			});
			rememberProfile(loginValue, passwordValue, data);
			const nextGroups = data.groups ?? [];
			const preferred =
				nextGroups.find((g) => g.courseName.toLowerCase().includes('python start')) ?? nextGroups[0] ?? null;
			saveSession({ ...data, selectedGroupId: preferred?.groupId ?? null });
			try {
				sessionStorage.setItem(ENTER_AFTER_LOGIN_KEY, '1');
			} catch {
				/* приватний режим */
			}
			fading = true;
			if (motionRaf) {
				cancelAnimationFrame(motionRaf);
				motionRaf = 0;
			}
			await goto('/app', { replace: true });
		} catch (err) {
			fading = false;
			loading = false;
			error = err instanceof Error ? err.message : 'Не вдалося увійти';
			activeProfileLogin = null;
			triggerShake();
		}
	}

	async function submit() {
		if (loading || fading) return;
		error = '';
		if (!login.trim() || !password) {
			error = 'Введи логін і пароль';
			triggerShake();
			return;
		}
		activeProfileLogin = null;
		await loginWithCredentials(login, password);
	}

	async function quickLogin(profile: SavedProfile) {
		if (loading || fading) return;
		error = '';
		login = profile.login;
		password = profile.password;
		activeProfileLogin = profile.login;
		await loginWithCredentials(profile.login, profile.password);
	}

	function triggerShake() {
		shake = false;
		setTimeout(() => (shake = true), 10);
		setTimeout(() => (shake = false), 480);
	}
</script>

<svelte:head>
	<title>Вхід · Logika Lab</title>
</svelte:head>

{#if checking}
	<main class="fixed inset-0 grid grid-flow-col place-content-center items-center gap-3 bg-[radial-gradient(circle_at_50%_40%,#332743,#1c1626_70%)] font-display font-bold tracking-wide text-[#f5e7d8]" aria-label="Завантаження Logika Lab">
		<span class="grid h-10 w-10 place-items-center rounded-[14px] bg-[#ffbd73] text-[1.15rem] font-black text-[#5a3824] shadow-[0_4px_0_#d99555]">G</span>
		<span class="text-[1.1rem]">Logika Lab</span>
	</main>
{:else}
	<main class="fixed inset-0 overflow-hidden bg-[#1c1626] font-sans text-ink-soft">
		<Room3D
			entryMode
			apartment
			osOpen={true}
		/>

			<div
				class={`absolute inset-0 z-20 flex items-start justify-center overflow-y-auto px-4 py-6 bg-[radial-gradient(circle_at_50%_42%,rgba(16,11,26,0.6),rgba(5,4,11,0.87))] backdrop-blur-[10px] backdrop-saturate-150 backdrop-brightness-[0.72] transition-opacity duration-500 ${fading ? 'pointer-events-none opacity-0' : ''}`}
			>
				<div class="pointer-events-none absolute inset-0 z-[1] overflow-hidden" bind:this={floatLayerEl} aria-hidden="true">
					{#each floaters as item, i (i)}
						<span
							class="float-text absolute select-none whitespace-nowrap font-mono font-medium tracking-tight drop-shadow-[0_2px_14px_rgba(12,7,20,0.55)] will-change-transform"
							style={'left:' +
								item.x +
								'%;top:' +
								item.y +
								'%;font-size:' +
								item.size +
								'rem;color:rgba(255,244,228,' +
								item.opacity +
								');transform:translate(-50%, -50%) rotate(' +
								item.rot +
								'deg);'}
						>
							{item.text}
						</span>
					{/each}
				</div>

				<section
					class={`relative z-[2] my-auto w-[min(470px,100%)] rounded-[28px] border-2 border-[rgba(188,132,96,0.42)] bg-[#fff8ee] px-[clamp(26px,4.5vw,40px)] py-[clamp(26px,4.5vw,40px)] font-sans shadow-[0_28px_80px_rgba(15,9,22,0.55),inset_0_2px_0_rgba(255,255,255,0.9)] ${shake ? 'animate-[shakeCard_0.42s_ease]' : 'animate-[cardIn_0.5s_cubic-bezier(0.2,0.9,0.25,1.08)_both]'}`}
					aria-label="Вхід у Logika Lab"
				>
					<div class="mb-5 flex items-center gap-3">
						<span class="grid h-[42px] w-[42px] place-items-center rounded-[14px] bg-[#ffbd73] text-[1.25rem] font-black text-[#523321] shadow-[0_3px_0_#d99555]">G</span>
						<span class="text-base font-extrabold tracking-wide text-[#4a3a31]">Logika Lab</span>
					</div>
					<h1 class="mb-2.5 mt-0 font-display text-[clamp(1.8rem,4.6vw,2.25rem)] font-bold leading-[1.08] tracking-[-0.04em] text-[#42332b]">
						Заходь у свій світ
					</h1>
					<p class="mb-6 mt-0 text-[0.95rem] font-semibold leading-normal text-[#7d6253]">
						Введи логін і пароль Logika — і продовжимо навчання.
					</p>

					<form
						class="grid gap-3.5"
						onsubmit={(event) => {
							event.preventDefault();
							submit();
						}}
					>
						<label class="grid gap-1.5">
							<span class="pl-1 text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-[#8d6d5a]">Логін</span>
							<input
								class="box-border h-12 w-full rounded-[14px] border-2 border-[#ead6c2] bg-[#fffdf8] px-4 text-base font-semibold text-[#4a3a31] outline-none transition placeholder:font-medium placeholder:text-[#b39c8a] hover:border-[#e2bd9c] focus:border-[#e39a62] focus:bg-white focus:shadow-[0_0_0_4px_rgba(227,154,98,0.25)] disabled:opacity-65"
								bind:this={loginInput}
								type="text"
								autocomplete="username"
								placeholder="Наприклад, ymetrytsanyuk"
								bind:value={login}
								disabled={loading || fading}
							/>
						</label>
						<label class="grid gap-1.5">
							<span class="pl-1 text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-[#8d6d5a]">Пароль</span>
							<input
								class="box-border h-12 w-full rounded-[14px] border-2 border-[#ead6c2] bg-[#fffdf8] px-4 text-base font-semibold text-[#4a3a31] outline-none transition placeholder:font-medium placeholder:text-[#b39c8a] hover:border-[#e2bd9c] focus:border-[#e39a62] focus:bg-white focus:shadow-[0_0_0_4px_rgba(227,154,98,0.25)] disabled:opacity-65"
								type="password"
								autocomplete="current-password"
								placeholder="••••••••"
								bind:value={password}
								disabled={loading || fading}
							/>
						</label>

						{#if error}
							<p class="-mt-0.5 mb-0 rounded-[12px] border-2 border-[#e58e7f] bg-[#ffe6df] px-3.5 py-2.5 text-sm font-bold text-[#8f352b]" role="alert">{error}</p>
						{/if}

						<button
							class="mt-1 flex h-[52px] w-full items-center justify-center gap-2.5 rounded-[14px] border-0 bg-[#ffbd73] text-[1.03rem] font-extrabold text-[#523321] shadow-[0_4px_0_#d6934d] transition hover:-translate-y-px hover:bg-[#ffca87] active:translate-y-0.5 active:shadow-[0_2px_0_#d6934d] disabled:cursor-default disabled:opacity-80 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#6d4a37]"
							type="submit"
							disabled={loading || fading}
						>
							{#if loading}
								<span class="h-[17px] w-[17px] animate-spin rounded-full border-[2.5px] border-[rgba(82,51,33,0.25)] border-t-[#523321]" aria-hidden="true"></span>
								<span>Входимо…</span>
							{:else}
								<span>Увійти</span>
								<span class="text-[1.1em] leading-none" aria-hidden="true">→</span>
							{/if}
						</button>
					</form>

					{#if profiles.length > 0}
						<div class="mt-5 border-t border-[rgba(188,132,96,0.24)] pt-4" aria-label="Швидкий вхід">
							<div class="mb-2.5 flex items-baseline justify-between gap-2 px-0.5 text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-[#8d6d5a]">
								<span>Швидкий вхід</span>
								<span class="text-[0.68rem] font-semibold normal-case tracking-normal text-[#aa9383]">без пароля</span>
							</div>
							<div class="grid gap-2">
								{#each profiles as profile, i (profile.login.toLowerCase())}
									<div class="flex gap-2">
										<button
											type="button"
											class="flex min-w-0 flex-1 items-center gap-2.5 rounded-[14px] border-2 border-[#ead6c2] bg-[#fffdf8] py-2 pl-[9px] pr-3 text-left text-[#4a3a31] transition hover:-translate-y-px hover:border-[#e39a62] hover:bg-white active:translate-y-px disabled:cursor-default disabled:opacity-75 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#6d4a37]"
											onclick={() => quickLogin(profile)}
											disabled={loading || fading}
										>
											<span
												class={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[11px] text-[0.95rem] font-black text-[#523321] ${
													['bg-[#ffe1b3]', 'bg-[#cfeee3]', 'bg-[#e6def5]', 'bg-[#ffdcd0]'][i % 4]
												}`}
												aria-hidden="true">{profileInitial(profile)}</span>
											<span class="grid min-w-0 flex-1 gap-px">
												<span class="truncate text-[0.92rem] font-extrabold leading-tight text-[#42332b]">{profile.name}</span>
												<span class="truncate text-xs font-semibold text-[#9a8372]">{profile.login}</span>
											</span>
											<span class="shrink-0 whitespace-nowrap text-xs font-extrabold text-[#a2674a]" aria-hidden="true">
												{#if loading && activeProfileLogin === profile.login}
													<span class="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#8d6d5a]/30 border-t-[#8d6d5a]" aria-hidden="true"></span>
												{:else}
													Увійти →
												{/if}
											</span>
										</button>
										<button
											type="button"
											class="grid w-12 shrink-0 place-items-center rounded-[14px] border-2 border-[#ead6c2] bg-[#fffdf8] text-lg font-extrabold text-[#8d6d5a] transition hover:border-[#e39a62] hover:bg-[#ffe6df] hover:text-[#8f352b] active:translate-y-px disabled:cursor-default disabled:opacity-75 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#6d4a37]"
											aria-label={'Забути профіль ' + profile.name}
											title="Забути профіль"
											onclick={() => forgetProfile(profile.login)}
											disabled={loading || fading}
										>
											×
										</button>
									</div>
								{/each}
							</div>
						</div>
					{/if}

					{#if nativeLabel}
						<p class="mb-0 mt-4 text-center text-xs font-extrabold text-[#8d6d5a]">{nativeLabel}</p>
					{/if}
					<p class="mb-0 mt-4 text-center text-xs font-semibold leading-relaxed text-[#9a8372]">
						Пароль зберігається лише локально на цьому пристрої для швидкого входу.
					</p>
					{#if !nativeLabel}
						<div class="mt-4 border-t border-[rgba(188,132,96,0.24)] pt-4 text-center">
							<div class="flex flex-wrap justify-center gap-2">
								<a
									class="inline-flex min-h-9 items-center rounded-full border-2 border-[#ffbd73] bg-[#ffbd73]/70 px-3 text-xs font-extrabold text-[#523321] no-underline transition hover:-translate-y-px hover:bg-[#ffbd73]"
									href="https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-linux-x64"
									rel="noopener noreferrer"
								>
									Завантажити для Linux
								</a>
								<a
									class="inline-flex min-h-9 items-center rounded-full border-2 border-[#ffbd73] bg-[#ffbd73]/70 px-3 text-xs font-extrabold text-[#523321] no-underline transition hover:-translate-y-px hover:bg-[#ffbd73]"
									href="https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-win-x64.exe"
									rel="noopener noreferrer"
								>
									Завантажити для Windows
								</a>
							</div>
							<span class="mt-2 block text-[0.7rem] font-semibold text-[#9a8372]">Один файл — Python, Tkinter і pygame всередині</span>
						</div>
					{/if}
				</section>
			</div>
	</main>
{/if}
