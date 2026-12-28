<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { ensureSession, saveSession } from '#lib/session.svelte';
	import { getNativeBridge, hasNativeBridge } from '#lib/client/nativePython';
	import type { SessionData } from '#lib/types';

	let login = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');
	let shake = $state(false);
	let mounted = $state(false);
	let nativeLabel = $state('');

	const floaters = [
		{ text: 'print("hi")', left: '7%', top: '14%', delay: '0s', size: '1.05rem' },
		{ text: '</>', left: '84%', top: '12%', delay: '-2s', size: '1.7rem' },
		{ text: '{ }', left: '13%', top: '74%', delay: '-4s', size: '1.5rem' },
		{ text: 'def start():', left: '72%', top: '78%', delay: '-1s', size: '0.95rem' },
		{ text: '>>>', left: '91%', top: '46%', delay: '-3s', size: '1.35rem' },
		{ text: 'for i in range(5)', left: '4%', top: '45%', delay: '-5s', size: '0.88rem' },
		{ text: 'if ready:', left: '58%', top: '7%', delay: '-6s', size: '0.9rem' },
		{ text: '[]', left: '36%', top: '88%', delay: '-2.5s', size: '1.2rem' }
	];

	onMount(async () => {
		mounted = true;
		if (hasNativeBridge()) {
			try {
				const info = await getNativeBridge()!.info();
				nativeLabel = 'Застосунок Logika Lab · ' + (info.platform === 'windows' ? 'Windows' : 'Linux');
			} catch {
				nativeLabel = 'Застосунок Logika Lab';
			}
		}
		const current = await ensureSession();
		if (current) goto('/app', { replaceState: true });
	});

	async function submit() {
		if (loading) return;
		error = '';
		if (!login.trim() || !password) {
			error = 'Введи логін і пароль';
			triggerShake();
			return;
		}
		loading = true;
		try {
			const data = await apiFetch<SessionData>('/api/auth/login', {
				method: 'POST',
				body: JSON.stringify({ login: login.trim(), password })
			});
			const groups = data.groups ?? [];
			const preferred =
				groups.find((g) => g.courseName.toLowerCase().includes('python start')) ?? groups[0] ?? null;
			saveSession({ ...data, selectedGroupId: preferred?.groupId ?? null });
			await goto('/app');
		} catch (err) {
			error = err instanceof Error ? err.message : 'Не вдалося увійти';
			triggerShake();
		} finally {
			loading = false;
		}
	}

	function triggerShake() {
		shake = false;
		setTimeout(() => (shake = true), 10);
		setTimeout(() => (shake = false), 450);
	}
</script>

<svelte:head>
	<title>Вхід · Logika Lab</title>
</svelte:head>

<main class="portal">
	<div class="aurora aurora-a" aria-hidden="true"></div>
	<div class="aurora aurora-b" aria-hidden="true"></div>
	<div class="grid-glow" aria-hidden="true"></div>
	{#if mounted}
		{#each floaters as item, i (i)}
			<span
				class="floater code-font"
				style={`left:${item.left};top:${item.top};animation-delay:${item.delay};font-size:${item.size}`}
				aria-hidden="true"
				>{item.text}</span
			>
		{/each}
	{/if}

	<section class={`login-card ${shake ? 'shake' : ''}`} aria-label="Вхід у Logika Lab">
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
					type="text" aria-label="Логін"
					autocomplete="username"
					placeholder="Наприклад, ymetrytsanyuk"
					bind:value={login}
					disabled={loading}
				/>
			</label>
			<label class="field">
				<span>Пароль</span>
				<input
					type="password" aria-label="Пароль"
					autocomplete="current-password"
					placeholder="••••••••"
					bind:value={password}
					disabled={loading}
				/>
			</label>

			{#if error}
				<p class="error" role="alert">{error}</p>
			{/if}

			<button class="submit" type="submit" disabled={loading}>
				<span class="sheen" aria-hidden="true"></span>
				{#if loading}
					<span class="spinner" aria-hidden="true"></span>
					Входимо…
				{:else}
					Увійти <span class="arrow" aria-hidden="true">→</span>
				{/if}
			</button>
		</form>

		{#if nativeLabel}
			<p class="native-label">{nativeLabel}</p>
		{/if}
		<p class="footnote">Пароль не зберігається — він іде лише для входу в Logika.</p>
		{#if mounted && !nativeLabel}
			<div class="download-row">
				<div class="download-links">
					<a
						class="download-link"
						href="https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-linux-x64"
						rel="noopener noreferrer"
					>Завантажити для Linux</a
					>
					<a
						class="download-link"
						href="https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-win-x64.exe"
						rel="noopener noreferrer"
					>Завантажити для Windows</a
					>
				</div>
				<span class="download-note">Один файл — Python, Tkinter і pygame всередині</span>
			</div>
		{/if}
	</section>
</main>

<style>
	.portal {
		position: relative;
		min-height: 100vh;
		overflow: hidden;
		display: grid;
		place-items: center;
		padding: 28px 18px;
		background: var(--bg);
	}

	.aurora {
		display: none;
	}

	@keyframes floatAurora {
		to {
			transform: translate3d(4%, 3%, 0) scale(1.08);
		}
	}

	.grid-glow {
		display: none;
	}

	.floater {
		position: absolute;
		color: var(--muted);
		user-select: none;
		pointer-events: none;
		animation: drift 9s ease-in-out infinite alternate;
		
	}

	@keyframes drift {
		0% {
			transform: translateY(0) rotate(-2deg);
		}
		100% {
			transform: translateY(-22px) rotate(3deg);
		}
	}

	.login-card {
		position: relative;
		z-index: 1;
		width: min(480px, 100%);
		padding: clamp(26px, 5vw, 42px);
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--surface);
		box-shadow:
			0 30px 80px rgba(0, 0, 0, 0.45),
			inset 0 1px 0 var(--line);
		backdrop-filter: blur(18px);
		animation: cardIn 0.55s cubic-bezier(0.2, 0.9, 0.25, 1.1) both;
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
		animation: shake 0.42s ease;
	}

	@keyframes shake {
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
		background: linear-gradient(135deg, var(--brand), var(--brand-2));
		font-weight: 900;
		font-size: 1.25rem;
		box-shadow: none;
	}

	.brand {
		font-weight: 800;
		letter-spacing: 0.04em;
		color: var(--text);
	}

	h1 {
		margin: 0 0 10px;
		font-size: clamp(1.9rem, 5vw, 2.5rem);
		letter-spacing: -0.04em;
		line-height: 1.08;
	}

	.lead {
		margin: 0 0 28px;
		color: var(--muted);
		line-height: 1.5;
	}

	form {
		display: grid;
		gap: 16px;
	}

	.field {
		display: grid;
		gap: 8px;
		font-size: 0.82rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.field input {
		height: 48px;
		width: 100%;
		padding: 0 18px;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--surface);
		color: var(--text);
		font-size: 1.04rem;
		font-weight: 500;
		letter-spacing: 0;
		text-transform: none;
		outline: none;
		transition:
			border-color 0.2s ease,
			box-shadow 0.2s ease,
			transform 0.2s ease,
			background 0.2s ease;
	}

	.field input::placeholder {
		color: var(--muted);
	}

	.field input:hover:not(:disabled) {
		border-color: var(--accent-border);
	}

	.field input:focus {
		border-color: var(--brand);
		background: var(--surface);
		box-shadow: none;
	}

	.error {
		margin: -4px 0 0;
		padding: 11px 14px;
		border: 1px solid var(--bad);
		border-radius: 10px;
		background: var(--surface-2);
		color: var(--bad);
		font-size: 0.9rem;
	}

	.submit {
		position: relative;
		overflow: hidden;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		height: 60px;
		margin-top: 6px;
		border: 0;
		border-radius: 10px;
		background: linear-gradient(135deg, var(--brand), #5a8dff 55%, #4fc7ff);
		color: var(--accent-text);
		font-size: 1.05rem;
		font-weight: 800;
		letter-spacing: 0.01em;
		box-shadow: none;
		transition:
			transform 0.18s cubic-bezier(0.2, 0.9, 0.25, 1.4),
			box-shadow 0.18s ease,
			filter 0.18s ease;
	}

	.submit:hover:not(:disabled) {
		filter: brightness(1.1);
	}

	.submit:active:not(:disabled) {
		transform: scale(0.97);
	}

	.submit:disabled {
		filter: saturate(0.8);
		opacity: 0.85;
	}

	.sheen {
		display: none;
	}

	@keyframes sheen {
		50%,
		100% {
			transform: translateX(120%);
		}
	}

	.arrow {
		transition: transform 0.18s ease;
	}

	.submit:hover .arrow {
		transform: translateX(4px);
	}

	.spinner {
		width: 18px;
		height: 18px;
		border: 2px solid var(--line-strong);
		border-top-color: var(--accent-text);
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.download-row {
		display: grid;
		gap: 8px;
		margin-top: 18px;
		padding-top: 16px;
		border-top: 1px solid var(--line);
		text-align: center;
	}

	.download-links {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	justify-content: center;
}

.download-link {
		display: inline-flex;
		justify-content: center;
		padding: 10px 14px;
		border: 1px solid var(--line-strong);
		border-radius: 10px;
		background: var(--surface-2);
		color: var(--text);
		font-weight: 600;
		font-size: 0.88rem;
		text-decoration: none;
	}

	.download-link:hover {
		border-color: var(--brand);
	}

	.download-note {
		color: var(--muted);
		font-size: 0.78rem;
	}

	.native-label {
		margin: 14px 0 0;
		text-align: center;
		color: var(--muted);
		font-size: 0.8rem;
		font-weight: 600;
	}

	.footnote {
		margin: 18px 0 0;
		text-align: center;
		color: var(--muted);
		font-size: 0.8rem;
		line-height: 1.45;
	}
</style>
