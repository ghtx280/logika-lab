<script lang="ts">
	import {
		FPS_LIMIT_OPTIONS,
		GRAPHICS_PRESETS,
		effectivePixelRatio,
		loadGraphicsSettings,
		saveGraphicsSettings,
		type GraphicsSettings
	} from '#lib/game/graphicsSettings';

	let { onClose }: { onClose: () => void } = $props();
	let settings = $state<GraphicsSettings>(loadGraphicsSettings());
	let antialiasDirty = $state(false);
	const ratioPercent = $derived(Math.round(effectivePixelRatio(settings) * 100));

	const presetMeta: Array<{ id: 'low' | 'medium' | 'high'; title: string; desc: string }> = [
		{ id: 'low', title: 'Низька', desc: 'Для слабких ПК: менша роздільність, без тіней, пилу й згладжування' },
		{ id: 'medium', title: 'Середня', desc: 'Баланс якості й швидкодії, MSAA увімкнено' },
		{ id: 'high', title: 'Висока', desc: 'Повна деталізація, тіні 2048, пил і MSAA' }
	];

	function applyPreset(preset: 'low' | 'medium' | 'high') {
		settings = saveGraphicsSettings({ ...GRAPHICS_PRESETS[preset] });
	}

	function patch(update: Partial<GraphicsSettings>) {
		// Беремо актуальний стан із localStorage, щоб швидкі кліки по чекбоксах не губилися
		const merged: GraphicsSettings = { ...loadGraphicsSettings(), quality: 'custom' };
		if (typeof update.renderScale === 'number' && Number.isFinite(update.renderScale)) {
			merged.renderScale = update.renderScale;
		}
		if (typeof update.pixelCap === 'number' && Number.isFinite(update.pixelCap)) {
			merged.pixelCap = update.pixelCap;
		}
		if (typeof update.shadows === 'boolean') merged.shadows = update.shadows;
		if (typeof update.dust === 'boolean') merged.dust = update.dust;
		if (typeof update.antialias === 'boolean') merged.antialias = update.antialias;
		if (typeof update.vsync === 'boolean') merged.vsync = update.vsync;
		if (typeof update.fpsLimit === 'number' && (FPS_LIMIT_OPTIONS as readonly number[]).includes(update.fpsLimit)) {
			merged.fpsLimit = update.fpsLimit;
		}
		if (update.shadowMapSize === 512 || update.shadowMapSize === 1024 || update.shadowMapSize === 2048) {
			merged.shadowMapSize = update.shadowMapSize;
		}
		settings = saveGraphicsSettings(merged);
	}

	function restartApp() {
		if (typeof window !== 'undefined') window.location.reload();
	}
</script>

<div class="fixed inset-0 z-[60] grid place-items-center bg-[rgba(68,44,28,0.38)] p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Налаштування графіки">
	<section class="grid max-h-[calc(100dvh_-_2rem)] w-full max-w-[520px] gap-4 overflow-auto rounded-panel border-2 border-crust bg-paper p-5 text-ink shadow-plush">
		<div class="flex items-start justify-between gap-3">
			<div>
				<h2 class="m-0 font-display text-xl font-bold leading-tight">Налаштування графіки</h2>
				<p class="m-0 mt-1 text-xs font-semibold leading-relaxed text-cocoa">
					Зміни застосовуються одразу. Згладжування (MSAA) — після перезапуску гри. Якщо «підвисає» — перемкни на «Низьку».
				</p>
			</div>
			<button
				type="button"
				class="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-coral bg-coral/70 text-lg font-extrabold leading-none text-danger-ink transition hover:bg-coral active:translate-y-px"
				onclick={onClose}
				aria-label="Закрити налаштування графіки"
			>×</button>
		</div>

		<div class="grid gap-2">
			{#each presetMeta as preset (preset.id)}
				<button
					type="button"
					class={'flex items-start justify-between gap-3 rounded-control border-2 px-3.5 py-2.5 text-left transition active:translate-y-px ' +
						(settings.quality === preset.id
							? 'border-peach bg-lemon shadow-chip'
							: 'border-crust bg-paper hover:border-peach/70 hover:bg-cream-tint')}
					onclick={() => applyPreset(preset.id)}
					aria-pressed={settings.quality === preset.id}
				>
					<span class="grid gap-0.5">
						<span class="text-sm font-extrabold text-ink">{preset.title}</span>
						<span class="text-xs font-semibold leading-relaxed text-cocoa">{preset.desc}</span>
					</span>
					{#if settings.quality === preset.id}
						<span class="mt-0.5 shrink-0 rounded-full bg-mint px-2 py-0.5 text-[11px] font-extrabold text-mint-ink">Обрано</span>
					{/if}
				</button>
			{/each}
		</div>

		<div class="grid gap-3 rounded-panel border-2 border-crust/70 bg-cream/50 p-3.5">
			<div class="flex items-center justify-between gap-3 text-xs font-extrabold text-ink">
				<span>Роздільна здатність рендера</span>
				<span class="tabular-nums text-cocoa">{Math.round(settings.renderScale * 100)}% · {ratioPercent}% від екрана</span>
			</div>
			<input
				type="range"
				min="50"
				max="100"
				step="5"
				value={Math.round(settings.renderScale * 100)}
				oninput={(event) => patch({ renderScale: Number((event.currentTarget as HTMLInputElement).value) / 100 })}
				aria-label="Роздільна здатність рендера"
				class="w-full accent-[#e39a62]"
			/>
			<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
				<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-ink">
					<input
						type="checkbox"
						class="h-4 w-4 accent-[#e39a62]"
						checked={settings.shadows}
						onchange={(event) => patch({ shadows: (event.currentTarget as HTMLInputElement).checked })}
					/>
					Тіні
				</label>
				<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-ink">
					<input
						type="checkbox"
						class="h-4 w-4 accent-[#e39a62]"
						checked={settings.dust}
						onchange={(event) => patch({ dust: (event.currentTarget as HTMLInputElement).checked })}
					/>
					Пил у повітрі
				</label>
				<label class="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
					Тіні:
					<select
						class="min-h-8 rounded-control border-2 border-crust bg-white px-2 text-xs font-extrabold text-ink outline-none focus:border-peach"
						value={String(settings.shadowMapSize)}
						onchange={(event) => patch({ shadowMapSize: Number((event.currentTarget as HTMLSelectElement).value) as 512 | 1024 | 2048 })}
						disabled={!settings.shadows}
					>
						<option value="512">512</option>
						<option value="1024">1024</option>
						<option value="2048">2048</option>
					</select>
				</label>
			</div>
			<div class="grid gap-2 border-t-2 border-crust/50 pt-3">
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-ink">
						<input
							type="checkbox"
							class="h-4 w-4 accent-[#e39a62]"
							checked={settings.antialias}
							onchange={(event) => {
								patch({ antialias: (event.currentTarget as HTMLInputElement).checked });
								antialiasDirty = true;
							}}
						/>
						Згладжування (MSAA)
					</label>
					<label class="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
						Макс. DPR:
						<select
							class="min-h-8 rounded-control border-2 border-crust bg-white px-2 text-xs font-extrabold text-ink outline-none focus:border-peach"
							value={String(settings.pixelCap)}
							onchange={(event) => patch({ pixelCap: Number((event.currentTarget as HTMLSelectElement).value) })}
						>
							<option value="1">1.0</option>
							<option value="1.25">1.25</option>
							<option value="1.5">1.5</option>
							<option value="2">2.0</option>
						</select>
					</label>
				</div>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
					<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-extrabold text-ink">
						<input
							type="checkbox"
							class="h-4 w-4 accent-[#e39a62]"
							checked={settings.vsync}
							onchange={(event) => patch({ vsync: (event.currentTarget as HTMLInputElement).checked })}
						/>
						VSync (синхронізація з екраном)
					</label>
					<label class="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
						Ліміт FPS:
						<select
							class="min-h-8 rounded-control border-2 border-crust bg-white px-2 text-xs font-extrabold text-ink outline-none focus:border-peach"
							value={String(settings.fpsLimit)}
							onchange={(event) => patch({ fpsLimit: Number((event.currentTarget as HTMLSelectElement).value) })}
						>
							{#each FPS_LIMIT_OPTIONS as limit (limit)}
								<option value={limit}>{limit === 0 ? 'Без обмежень' : limit}</option>
							{/each}
						</select>
					</label>
				</div>
				<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
					VSync привʼязує кадри до оновлення екрана (зазвичай 60 Гц). Вимкнений VSync + «Без обмежень» знімає обмеження 60 FPS у грі (системний композитор екрана все одно може обмежувати на 60 Гц).
				</p>
				{#if antialiasDirty}
					<div class="flex flex-wrap items-center justify-between gap-2 rounded-control border-2 border-peach/70 bg-lemon/70 px-3 py-2 text-[11px] font-extrabold text-peach-ink">
						<span>Згладжування змінено — потрібен перезапуск гри.</span>
						<button type="button" class="btn-soft-sm" onclick={restartApp}>Перезапустити</button>
					</div>
				{/if}
			</div>
			<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
				Порада для слабких ноутбуків: пресет «Низька» + вимкнені тіні. Якщо все одно повільно — зменш роздільну здатність до 50–60%.
			</p>
		</div>

		<div class="flex flex-wrap justify-end gap-2">
			<button
				type="button"
				class="min-h-10 rounded-full border-2 border-crust bg-paper px-3.5 text-sm font-extrabold text-cocoa transition hover:border-peach hover:bg-cream-tint active:translate-y-px"
				onclick={restartApp}
			>Перезапустити гру</button>
			<button
				type="button"
				class="min-h-10 rounded-full border-2 border-crust bg-paper px-3.5 text-sm font-extrabold text-cocoa transition hover:border-peach hover:bg-cream-tint active:translate-y-px"
				onclick={() => applyPreset('high')}
			>Скинути до «Високої»</button>
		</div>
	</section>
</div>
