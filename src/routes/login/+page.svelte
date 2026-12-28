<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { clearSession, ensureSession, patchSession, saveSession, session } from '#lib/session.svelte';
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
	let overlayMounted = $state(true);
	let fading = $state(false);
	let entering = $state(false);
	let loginInput: HTMLInputElement | undefined = $state();
	let fadeTimer: ReturnType<typeof setTimeout> | null = null;
	let profiles = $state<SavedProfile[]>([]);
	let activeProfileLogin = $state<string | null>(null);

	type SavedProfile = { login: string; password: string; name: string };
	const PROFILES_KEY = 'logika-lab-profiles-v1';

	const user = $derived(session.current?.user ?? null);
	const groups = $derived(session.current?.groups ?? []);
	const selectedGroupId = $derived(session.current?.selectedGroupId ?? null);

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
		if (fadeTimer) clearTimeout(fadeTimer);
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
		if (loading || fading || entering) return;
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
			fading = true;
			if (motionRaf) {
				cancelAnimationFrame(motionRaf);
				motionRaf = 0;
			}
			fadeTimer = setTimeout(() => {
				overlayMounted = false;
				entering = true;
			}, 480);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Не вдалося увійти';
			loading = false;
			activeProfileLogin = null;
			triggerShake();
		}
	}

	async function submit() {
		if (loading || fading || entering) return;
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
		if (loading || fading || entering) return;
		error = '';
		login = profile.login;
		password = profile.password;
		activeProfileLogin = profile.login;
		await loginWithCredentials(profile.login, profile.password);
	}

	async function handleEntered() {
		entering = false;
		await goto('/app', { replace: true });
	}

	function chooseGroup(group: SessionGroup) {
		patchSession({ selectedGroupId: group.groupId });
	}

	async function logout() {
		try {
			await apiFetch('/api/auth/logout', { method: 'POST' });
		} catch {
			/* все одно чистимо локальну сесію */
		}
		clearSession();
		await goto('/login', { replace: true });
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
	<main class="boot" aria-label="Завантаження Logika Lab">
		<span class="boot-dot">G</span>
		<span class="boot-name">Logika Lab</span>
	</main>
{:else}
	<main class="door-screen">
		<Room3D
			entryMode
			{entering}
			{user}
			{groups}
			{selectedGroupId}
			onChooseGroup={chooseGroup}
			onLogout={logout}
			onEntered={handleEntered}
		/>

		{#if overlayMounted}
			<div class={fading ? 'login-overlay fading' : 'login-overlay'}>
				<div class="float-layer" bind:this={floatLayerEl} aria-hidden="true">
					{#each floaters as item, i (i)}
						<span
							class="float-text"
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

				<section class={shake ? 'login-card shake' : 'login-card'} aria-label="Вхід у Logika Lab">
					<div class="logo-row">
						<span class="logo">G</span>
						<span class="brand">Logika Lab</span>
					</div>
					<h1>Заходь у свій світ</h1>
					<p class="lead">Введи логін і пароль Logika — і продовжимо навчання.</p>

					<form
						onsubmit={(event) => {
							event.preventDefault();
							submit();
						}}
					>
						<label class="field">
							<span>Логін</span>
							<input
								bind:this={loginInput}
								type="text"
								autocomplete="username"
								placeholder="Наприклад, ymetrytsanyuk"
								bind:value={login}
								disabled={loading || fading}
							/>
						</label>
						<label class="field">
							<span>Пароль</span>
							<input
								type="password"
								autocomplete="current-password"
								placeholder="••••••••"
								bind:value={password}
								disabled={loading || fading}
							/>
						</label>

						{#if error}
							<p class="error" role="alert">{error}</p>
						{/if}

						<button class="submit" type="submit" disabled={loading || fading}>
							{#if loading}
								<span class="spinner" aria-hidden="true"></span>
								<span>Входимо…</span>
							{:else}
								<span>Увійти</span>
								<span class="arrow" aria-hidden="true">→</span>
							{/if}
						</button>
					</form>

					{#if profiles.length > 0}
						<div class="quick-login" aria-label="Швидкий вхід">
							<div class="quick-title">
								<span>Швидкий вхід</span>
								<span class="quick-hint">без пароля</span>
							</div>
							<div class="profile-list">
								{#each profiles as profile, i (profile.login.toLowerCase())}
									<div class="profile-row">
										<button
											type="button"
											class="profile-btn"
											onclick={() => quickLogin(profile)}
											disabled={loading || fading}
										>
											<span class={'profile-avatar tone-' + (i % 4)} aria-hidden="true">{profileInitial(profile)}</span>
											<span class="profile-text">
												<span class="profile-name">{profile.name}</span>
												<span class="profile-login">{profile.login}</span>
											</span>
											<span class="profile-action" aria-hidden="true">
												{#if loading && activeProfileLogin === profile.login}
													<span class="spinner dark" aria-hidden="true"></span>
												{:else}
													Увійти →
												{/if}
											</span>
										</button>
										<button
											type="button"
											class="profile-forget"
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
						<p class="native-label">{nativeLabel}</p>
					{/if}
					<p class="footnote">Пароль зберігається лише локально на цьому пристрої для швидкого входу.</p>
					{#if !nativeLabel}
						<div class="download-row">
							<div class="download-links">
								<a
									class="download-link"
									href="https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-linux-x64"
									rel="noopener noreferrer"
								>
									Завантажити для Linux
								</a>
								<a
									class="download-link"
									href="https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-win-x64.exe"
									rel="noopener noreferrer"
								>
									Завантажити для Windows
								</a>
							</div>
							<span class="download-note">Один файл — Python, Tkinter і pygame всередині</span>
						</div>
					{/if}
				</section>
			</div>
		{/if}
	</main>
{/if}

<style>
	.boot {
		position: fixed;
		inset: 0;
		display: grid;
		grid-auto-flow: column;
		place-items: center;
		place-content: center;
		gap: 12px;
		background: radial-gradient(circle at 50% 40%, #332743, #1c1626 70%);
		color: #f5e7d8;
		font-weight: 700;
		letter-spacing: 0.02em;
	}

	.boot-dot {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 14px;
		background: #ffbd73;
		color: #5a3824;
		font-size: 1.15rem;
		font-weight: 900;
		box-shadow: 0 4px 0 #d99555;
	}

	.boot-name {
		font-size: 1.1rem;
	}

	.door-screen {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background: #1c1626;
		color: #4a3a31;
		font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	}

	.login-overlay {
		position: absolute;
		inset: 0;
		z-index: 20;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		overflow: hidden auto;
		padding: 24px 18px;
		background: radial-gradient(circle at 50% 42%, rgba(16, 11, 26, 0.6), rgba(5, 4, 11, 0.87));
		-webkit-backdrop-filter: blur(10px) saturate(1.03) brightness(0.72);
		backdrop-filter: blur(10px) saturate(1.03) brightness(0.72);
		transition: opacity 0.45s ease;
	}

	.login-overlay.fading {
		opacity: 0;
		pointer-events: none;
	}

	.float-layer {
		position: absolute;
		inset: 0;
		z-index: 1;
		overflow: hidden;
		pointer-events: none;
	}

	.float-text {
		position: absolute;
		font-family: 'Berkeley Mono', ui-monospace, SFMono-Regular, Consolas, monospace;
		font-weight: 500;
		letter-spacing: -0.01em;
		white-space: nowrap;
		text-shadow: 0 2px 14px rgba(12, 7, 20, 0.55);
		user-select: none;
		will-change: transform;
	}

	.login-card {
		position: relative;
		z-index: 2;
		flex: 0 0 auto;
		margin: auto 0;
		width: min(470px, 100%);
		padding: clamp(26px, 4.5vw, 40px);
		border: 2px solid rgba(188, 132, 96, 0.42);
		border-radius: 28px;
		background: #fff8ee;
		box-shadow:
			0 28px 80px rgba(15, 9, 22, 0.55),
			inset 0 2px 0 rgba(255, 255, 255, 0.9);
		animation: cardIn 0.5s cubic-bezier(0.2, 0.9, 0.25, 1.08) both;
	}

	@keyframes cardIn {
		from {
			opacity: 0;
			transform: translateY(18px) scale(0.97);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	.shake {
		animation: shakeCard 0.42s ease;
	}

	@keyframes shakeCard {
		20% {
			transform: translateX(-8px);
		}
		40% {
			transform: translateX(7px);
		}
		60% {
			transform: translateX(-5px);
		}
		80% {
			transform: translateX(4px);
		}
	}

	.logo-row {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-bottom: 22px;
	}

	.logo {
		display: grid;
		place-items: center;
		width: 42px;
		height: 42px;
		border-radius: 14px;
		background: #ffbd73;
		color: #523321;
		font-size: 1.25rem;
		font-weight: 900;
		box-shadow: 0 3px 0 #d99555;
	}

	.brand {
		color: #4a3a31;
		font-size: 1rem;
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	h1 {
		margin: 0 0 10px;
		color: #42332b;
		font-size: clamp(1.8rem, 4.6vw, 2.25rem);
		letter-spacing: -0.04em;
		line-height: 1.08;
	}

	.lead {
		margin: 0 0 24px;
		color: #7d6253;
		font-size: 0.95rem;
		line-height: 1.5;
	}

	form {
		display: grid;
		gap: 14px;
	}

	.field {
		display: grid;
		gap: 7px;
	}

	.field span {
		padding-left: 4px;
		color: #8d6d5a;
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.field input {
		box-sizing: border-box;
		width: 100%;
		height: 48px;
		padding: 0 16px;
		border: 2px solid #ead6c2;
		border-radius: 14px;
		background: #fffdf8;
		color: #4a3a31;
		font: inherit;
		font-size: 1rem;
		font-weight: 600;
		outline: none;
		transition:
			border-color 0.2s ease,
			box-shadow 0.2s ease,
			background 0.2s ease;
	}

	.field input::placeholder {
		color: #b39c8a;
		font-weight: 500;
	}

	.field input:hover:not(:disabled) {
		border-color: #e2bd9c;
	}

	.field input:focus-visible {
		border-color: #e39a62;
		background: #ffffff;
		box-shadow: 0 0 0 4px rgba(227, 154, 98, 0.25);
	}

	.field input:disabled {
		opacity: 0.65;
	}

	.field input:-webkit-autofill {
		-webkit-box-shadow: 0 0 0 1000px #fffdf8 inset;
		-webkit-text-fill-color: #4a3a31;
	}

	.error {
		margin: -2px 0 0;
		padding: 10px 13px;
		border: 2px solid #e58e7f;
		border-radius: 12px;
		background: #ffe6df;
		color: #8f352b;
		font-size: 0.88rem;
		font-weight: 600;
	}

	.submit {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		width: 100%;
		height: 52px;
		margin-top: 4px;
		border: 0;
		border-radius: 14px;
		background: #ffbf73;
		color: #523321;
		font: inherit;
		font-size: 1.03rem;
		font-weight: 800;
		cursor: pointer;
		box-shadow: 0 4px 0 #d6934d;
		transition:
			transform 0.15s ease,
			background 0.15s ease,
			box-shadow 0.15s ease;
	}

	.submit:hover:not(:disabled) {
		background: #ffca87;
		transform: translateY(-1px);
	}

	.submit:active:not(:disabled) {
		transform: translateY(2px);
		box-shadow: 0 2px 0 #d6934d;
	}

	.submit:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 3px;
	}

	.submit:disabled {
		cursor: default;
		opacity: 0.82;
	}

	.arrow {
		font-size: 1.1em;
		line-height: 1;
	}

	.spinner {
		width: 17px;
		height: 17px;
		border: 2.5px solid rgba(82, 51, 33, 0.25);
		border-top-color: #523321;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.quick-login {
		margin-top: 20px;
		padding-top: 16px;
		border-top: 1px solid rgba(188, 132, 96, 0.24);
	}

	.quick-title {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		margin-bottom: 10px;
		padding: 0 2px;
		color: #8d6d5a;
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.quick-hint {
		color: #aa9383;
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		text-transform: none;
	}

	.profile-list {
		display: grid;
		gap: 8px;
	}

	.profile-row {
		display: flex;
		gap: 8px;
	}

	.profile-btn {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		padding: 8px 12px 8px 9px;
		border: 2px solid #ead6c2;
		border-radius: 14px;
		background: #fffdf8;
		color: #4a3a31;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background 0.15s ease,
			transform 0.15s ease;
	}

	.profile-btn:hover:not(:disabled) {
		border-color: #e39a62;
		background: #ffffff;
		transform: translateY(-1px);
	}

	.profile-btn:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 2px;
	}

	.profile-btn:disabled {
		cursor: default;
		opacity: 0.75;
	}

	.profile-avatar {
		display: grid;
		place-items: center;
		flex: 0 0 34px;
		width: 34px;
		height: 34px;
		border-radius: 11px;
		color: #523321;
		font-size: 0.95rem;
		font-weight: 900;
	}

	.profile-avatar.tone-0 {
		background: #ffe1b3;
	}

	.profile-avatar.tone-1 {
		background: #cfeee3;
	}

	.profile-avatar.tone-2 {
		background: #e6def5;
	}

	.profile-avatar.tone-3 {
		background: #ffdcd0;
	}

	.profile-text {
		display: grid;
		gap: 1px;
		flex: 1;
		min-width: 0;
	}

	.profile-name {
		overflow: hidden;
		color: #42332b;
		font-size: 0.92rem;
		font-weight: 800;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.profile-login {
		overflow: hidden;
		color: #9a8372;
		font-size: 0.75rem;
		font-weight: 600;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.profile-action {
		display: inline-flex;
		align-items: center;
		flex: 0 0 auto;
		color: #a2674a;
		font-size: 0.76rem;
		font-weight: 800;
		white-space: nowrap;
	}

	.profile-forget {
		display: grid;
		place-items: center;
		flex: 0 0 38px;
		width: 38px;
		border: 2px solid #ead6c2;
		border-radius: 14px;
		background: #fffdf8;
		color: #a58c7a;
		font: inherit;
		font-size: 1.15rem;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.profile-forget:hover:not(:disabled) {
		border-color: #e58e7f;
		background: #ffe6df;
		color: #8f352b;
	}

	.profile-forget:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 2px;
	}

	.profile-forget:disabled {
		cursor: default;
		opacity: 0.6;
	}

	.spinner.dark {
		width: 14px;
		height: 14px;
		border: 2.25px solid rgba(162, 103, 74, 0.25);
		border-top-color: #a2674a;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	.native-label {
		margin: 16px 0 0;
		color: #8d6d5a;
		font-size: 0.78rem;
		font-weight: 600;
		text-align: center;
	}

	.footnote {
		margin: 16px 0 0;
		color: #947d6c;
		font-size: 0.78rem;
		line-height: 1.45;
		text-align: center;
	}

	.download-row {
		display: grid;
		gap: 6px;
		margin-top: 16px;
		padding-top: 14px;
		border-top: 1px solid rgba(188, 132, 96, 0.24);
		text-align: center;
	}

	.download-links {
		display: flex;
		justify-content: center;
		gap: 16px;
		flex-wrap: wrap;
	}

	.download-link {
		color: #8a5d3e;
		font-size: 0.84rem;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.download-link:hover {
		color: #5f3d27;
	}

	.download-link:focus-visible {
		outline: 3px solid #6d4a37;
		outline-offset: 3px;
		border-radius: 4px;
	}

	.download-note {
		color: #9a8372;
		font-size: 0.75rem;
	}

	@media (max-width: 900px) {
		.float-layer {
			display: none;
		}
	}

	@media (max-width: 520px) {
		.login-overlay {
			padding: 14px 12px;
		}

		.login-card {
			padding: 24px 20px;
			border-radius: 24px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.login-card,
		.shake,
		.submit,
		.spinner {
			animation: none;
		}
	}
</style>
