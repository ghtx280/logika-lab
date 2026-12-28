<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { apiFetch } from '#lib/api';
	import { ensureSession, saveSession } from '#lib/session.svelte';
	import type { SessionData } from '#lib/types';

	let login = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');
	let shake = $state(false);
	let mounted = $state(false);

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
					type="text"
					autocomplete="username"
					placeholder="Наприклад, ymetrytsanyuk"
					bind:value={login}
					disabled={loading}
				/>
			</label>
			<label class="field">
				<span>Пароль</span>
				<input
					type="password"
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

		<p class="footnote">Пароль не зберігається — він іде лише для входу в Logika.</p>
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
		background:
			radial-gradient(circle at 50% 110%, rgba(89, 216, 255, 0.12), transparent 42%),
			linear-gradient(160deg, #090c14, #101728 60%, #0b0f19);
	}

	.aurora {
		position: absolute;
		width: 48vw;
		height: 48vw;
		min-width: 320px;
		min-height: 320px;
		border-radius: 50%;
		filter: blur(70px);
		opacity: 0.35;
		pointer-events: none;
		animation: floatAurora 12s ease-in-out infinite alternate;
	}

	.aurora-a {
		top: -18%;
		left: -12%;
		background: #6c56ff;
	}

	.aurora-b {
		right: -14%;
		bottom: -22%;
		background: #1fa9dc;
		animation-delay: -5s;
	}

	@keyframes floatAurora {
		to {
			transform: translate3d(4%, 3%, 0) scale(1.08);
		}
	}

	.grid-glow {
		position: absolute;
		inset: 0;
		opacity: 0.16;
		background-image:
			linear-gradient(rgba(139, 124, 246, 0.22) 1px, transparent 1px),
			linear-gradient(90deg, rgba(139, 124, 246, 0.22) 1px, transparent 1px);
		background-size: 54px 54px;
		mask-image: radial-gradient(circle at 50% 50%, black, transparent 72%);
		pointer-events: none;
	}

	.floater {
		position: absolute;
		color: rgba(178, 184, 255, 0.38);
		user-select: none;
		pointer-events: none;
		animation: drift 9s ease-in-out infinite alternate;
		text-shadow: 0 0 18px rgba(139, 124, 246, 0.25);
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
		border: 1px solid rgba(136, 149, 194, 0.24);
		border-radius: 28px;
		background: rgba(16, 22, 37, 0.78);
		box-shadow:
			0 30px 80px rgba(0, 0, 0, 0.45),
			inset 0 1px 0 rgba(255, 255, 255, 0.05);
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
		background: linear-gradient(135deg, #9b8dff, #4fb8ff);
		font-weight: 900;
		font-size: 1.25rem;
		box-shadow: 0 8px 24px rgba(139, 124, 246, 0.45);
	}

	.brand {
		font-weight: 800;
		letter-spacing: 0.04em;
		color: #cfd5ef;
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
		color: #aeb8d4;
	}

	.field input {
		height: 58px;
		width: 100%;
		padding: 0 18px;
		border: 1.5px solid rgba(143, 158, 203, 0.25);
		border-radius: 16px;
		background: rgba(9, 13, 24, 0.62);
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
		color: #56617d;
	}

	.field input:hover:not(:disabled) {
		border-color: rgba(139, 124, 246, 0.45);
	}

	.field input:focus {
		border-color: var(--brand);
		background: rgba(12, 17, 31, 0.9);
		box-shadow: 0 0 0 4px rgba(139, 124, 246, 0.16);
		transform: translateY(-1px);
	}

	.error {
		margin: -4px 0 0;
		padding: 11px 14px;
		border: 1px solid rgba(255, 107, 125, 0.35);
		border-radius: 12px;
		background: rgba(255, 107, 125, 0.12);
		color: #ffb3bd;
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
		border-radius: 16px;
		background: linear-gradient(135deg, #8b7cf6, #5a8dff 55%, #4fc7ff);
		color: #fff;
		font-size: 1.05rem;
		font-weight: 800;
		letter-spacing: 0.01em;
		box-shadow: 0 14px 34px rgba(100, 120, 255, 0.35);
		transition:
			transform 0.18s cubic-bezier(0.2, 0.9, 0.25, 1.4),
			box-shadow 0.18s ease,
			filter 0.18s ease;
	}

	.submit:hover:not(:disabled) {
		transform: translateY(-2px) scale(1.015);
		box-shadow: 0 20px 40px rgba(100, 120, 255, 0.48);
		filter: saturate(1.12) brightness(1.06);
	}

	.submit:active:not(:disabled) {
		transform: scale(0.97);
	}

	.submit:disabled {
		filter: saturate(0.8);
		opacity: 0.85;
	}

	.sheen {
		position: absolute;
		inset: 0;
		background: linear-gradient(110deg, transparent 30%, rgba(255, 255, 255, 0.32) 50%, transparent 70%);
		transform: translateX(-120%);
		animation: sheen 3.4s ease-in-out infinite;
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
		width: 19px;
		height: 19px;
		border: 3px solid rgba(255, 255, 255, 0.35);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.footnote {
		margin: 18px 0 0;
		text-align: center;
		color: #67728e;
		font-size: 0.8rem;
		line-height: 1.45;
	}
</style>
