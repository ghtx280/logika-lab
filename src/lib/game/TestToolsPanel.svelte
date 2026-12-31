<script lang="ts">
	import {
		LIGHTING_PRESET_LABELS,
		type InspectInfo,
		type InspectorSettings,
		type LightingParams,
		type LightingPresetId,
		type TestProgress,
		type TestStats
	} from './lightingParams';

	let {
		open = false,
		lighting,
		onLighting,
		onPreset,
		inspector,
		onInspector,
		info = null,
		progress = null,
		stats = null,
		noClip = false,
		moveMode = false,
		onToggleNoClip,
		onToggleMove,
		onTeleportTest,
		onClose
	}: {
		open?: boolean;
		lighting: LightingParams;
		onLighting: (next: LightingParams) => void;
		onPreset: (id: LightingPresetId) => void;
		inspector: InspectorSettings;
		onInspector: (next: InspectorSettings) => void;
		info?: InspectInfo | null;
		progress?: TestProgress | null;
		stats?: TestStats | null;
		noClip?: boolean;
		moveMode?: boolean;
		onToggleNoClip?: () => void;
		onToggleMove?: () => void;
		onTeleportTest?: () => void;
		onClose?: () => void;
	} = $props();

	let tab = $state<'light' | 'inspect'>('light');

	const rangeCls = 'w-full accent-[#e39a62]';
	const labelCls = 'flex items-baseline justify-between gap-2 text-[11px] font-extrabold text-cocoa';
	const cardCls = 'grid gap-2.5 rounded-panel border-2 border-crust/80 bg-cream-tint/60 p-3';

	function num(e: Event): number {
		return Number((e.currentTarget as HTMLInputElement).value);
	}
	function str(e: Event): string {
		return (e.currentTarget as HTMLInputElement).value;
	}
	function checked(e: Event): boolean {
		return (e.currentTarget as HTMLInputElement).checked;
	}

	function patchSun<K extends keyof LightingParams['sun']>(key: K, value: LightingParams['sun'][K]) {
		onLighting({ ...lighting, sun: { ...lighting.sun, [key]: value } });
	}
	function patchFill<K extends keyof LightingParams['fill']>(key: K, value: LightingParams['fill'][K]) {
		onLighting({ ...lighting, fill: { ...lighting.fill, [key]: value } });
	}
	function patchLamp(id: keyof LightingParams['lamps'], key: string, value: unknown) {
		onLighting({
			...lighting,
			lamps: {
				...lighting.lamps,
				[id]: { ...lighting.lamps[id], [key]: value }
			}
		});
	}
	function patchInspector<K extends keyof InspectorSettings>(key: K, value: InspectorSettings[K]) {
		onInspector({ ...inspector, [key]: value });
	}
	function resetLighting() {
		onPreset('day');
	}
	function kb(bytes?: number): string {
		if (!bytes) return '—';
		if (bytes < 1024) return bytes + ' Б';
		if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
		return (bytes / 1048576).toFixed(2) + ' МБ';
	}
	const lampLabels: Record<string, string> = {
		tableLamp: 'Вітальня · настільна лампа',
		floorLamp: 'Вітальня · торшер',
		monitor: 'Кабінет · екран комп’ютера',
		kitchenCeiling: 'Кухня · стельовий світильник'
	};
	const presetButtons: Array<{ id: LightingPresetId; label: string; hint: string }> = [
		{ id: 'morning', label: 'Ранок', hint: 'сонце в кабінеті' },
		{ id: 'day', label: 'День', hint: 'сонце на кухні' },
		{ id: 'evening', label: 'Вечір', hint: 'сонце у вітальні + лампи' },
		{ id: 'night', label: 'Ніч', hint: 'темно + лампи' }
	];
</script>

{#if open}
	<aside
		class="pointer-events-auto fixed bottom-3 right-3 top-[4.7rem] z-[30] flex w-[min(380px,calc(100vw_-_1.5rem))] flex-col overflow-hidden rounded-panel border-2 border-crust bg-paper/95 font-sans text-ink-soft shadow-plush backdrop-blur-sm"
		aria-label="Тестові інструменти"
	>
		<div class="flex shrink-0 items-center justify-between gap-2 border-b-2 border-crust/70 bg-cream-tint px-3.5 py-2.5">
			<div class="min-w-0">
				<div class="font-display text-base font-bold leading-tight text-ink">Тест · Інспектор</div>
				<div class="text-[11px] font-bold text-cocoa">T — тест · P — згорнути · H — шорткати · Esc — курсор</div>
			</div>
			<div class="flex items-center gap-1.5">
				<button
					type="button"
					class={'min-h-8 rounded-full border-2 px-3 text-xs font-extrabold transition active:translate-y-px ' +
						(noClip ? 'border-mint-ink/30 bg-mint text-mint-ink' : 'border-crust bg-paper text-cocoa hover:border-peach')}
					onclick={() => onToggleNoClip?.()}
					title="No Clip (N), Q/E — вниз/вгору"
				>
					No Clip {noClip ? 'ON' : 'OFF'}
				</button>
				<button
					type="button"
					class="grid h-8 w-8 place-items-center rounded-full border-2 border-peach bg-lemon text-lg font-extrabold leading-none text-peach-ink transition hover:bg-peach-light active:translate-y-px"
					onclick={() => onClose?.()}
					aria-label="Згорнути панель (P) — тест-режим залишиться"
					title="Згорнути панель — тест-режим залишиться увімкненим"
				>–</button>
			</div>
		</div>

		<div class="flex shrink-0 gap-1.5 border-b-2 border-crust/50 px-3 py-2">
			<button
				type="button"
				class={'min-h-8 flex-1 rounded-control border-2 px-3 text-xs font-extrabold transition ' +
					(tab === 'light' ? 'border-peach bg-lemon text-peach-ink' : 'border-crust bg-paper text-cocoa hover:bg-cream-tint')}
				onclick={() => (tab = 'light')}
			>Світло</button>
			<button
				type="button"
				class={'min-h-8 flex-1 rounded-control border-2 px-3 text-xs font-extrabold transition ' +
					(tab === 'inspect' ? 'border-peach bg-lemon text-peach-ink' : 'border-crust bg-paper text-cocoa hover:bg-cream-tint')}
				onclick={() => (tab = 'inspect')}
			>Інспектор</button>
		</div>

		{#if progress}
			<div class="shrink-0 border-b-2 border-crust/40 px-3.5 py-2 text-[11px] font-bold text-cocoa">
				<div class="flex items-center justify-between gap-2">
					<span>{progress.label}</span>
					<span class="tabular-nums">{progress.loaded} / {progress.total}</span>
				</div>
				<div class="mt-1 h-1.5 overflow-hidden rounded-full bg-crust/30">
					<div
						class="h-full rounded-full bg-mint-ink/60 transition-[width] duration-200"
						style={`width: ${progress.total ? Math.round((progress.loaded / progress.total) * 100) : 100}%`}
					></div>
				</div>
				{#if progress.failed > 0}
					<div class="mt-0.5 text-danger-ink">не завантажено: {progress.failed}</div>
				{/if}
			</div>
		{/if}

		<div class="min-h-0 flex-1 overflow-auto p-3.5">
			{#if tab === 'light'}
				<div class="grid gap-3">
					<div class={cardCls}>
						<div class="flex items-center justify-between gap-2">
							<span class="text-xs font-extrabold text-ink">Пресети освітлення</span>
							<span class="text-[10px] font-extrabold uppercase text-cocoa">зараз: {lighting.preset === 'custom' ? 'власне' : LIGHTING_PRESET_LABELS[lighting.preset]}</span>
						</div>
						<div class="grid grid-cols-4 gap-1.5">
							{#each presetButtons as preset (preset.id)}
								<button
									type="button"
									class={'min-h-9 rounded-control border-2 px-2 text-[11px] font-extrabold transition active:translate-y-px ' +
										(lighting.preset === preset.id
											? 'border-peach bg-lemon text-peach-ink shadow-chip'
											: 'border-crust bg-paper text-cocoa hover:border-peach hover:bg-cream-tint')}
									title={preset.hint}
									onclick={() => onPreset(preset.id)}
								>{preset.label}</button>
							{/each}
						</div>
						<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
							Вдень — одне спільне сонце (DirectionalLight) світить крізь вікна; лампи вимкнені. Уночі — сонце вимкнене, світять лише лампи. Азимут/висота задають, які вікна сонячні.
						</p>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<button type="button" class="btn-soft-sm" onclick={resetLighting}>Скинути на «День»</button>
						<span class="text-[11px] font-bold text-cocoa">
							Сонце {lighting.sun.enabled ? lighting.sun.intensity.toFixed(2) : 'OFF'} · az {lighting.sun.azimuth.toFixed(0)}° el {lighting.sun.elevation.toFixed(0)}° · Заповнення {lighting.fill.intensity.toFixed(2)}
						</span>
					</div>

					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Сонце · DirectionalLight (одне для всіх кімнат)</div>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={lighting.sun.enabled} onchange={(e) => patchSun('enabled', checked(e))} />
							Увімкнути сонце
						</label>
						<div class={labelCls}>Інтенсивність <span class="tabular-nums">{lighting.sun.intensity.toFixed(2)}</span></div>
						<input class={rangeCls} type="range" min="0" max="8" step="0.05" value={lighting.sun.intensity} oninput={(e) => patchSun('intensity', num(e))} />
						<div class="flex items-center justify-between gap-2 text-[11px] font-extrabold text-cocoa">
							<span>Колір сонця</span>
							<input type="color" class="h-8 w-14 cursor-pointer rounded border-2 border-crust bg-paper" value={lighting.sun.color} oninput={(e) => patchSun('color', str(e))} />
						</div>
						<div class={labelCls}>Азимут <span class="tabular-nums">{lighting.sun.azimuth.toFixed(0)}°</span></div>
						<input class={rangeCls} type="range" min="-180" max="180" step="1" value={lighting.sun.azimuth} oninput={(e) => patchSun('azimuth', num(e))} />
						<div class={labelCls}>Висота <span class="tabular-nums">{lighting.sun.elevation.toFixed(0)}°</span></div>
						<input class={rangeCls} type="range" min="2" max="88" step="1" value={lighting.sun.elevation} oninput={(e) => patchSun('elevation', num(e))} />
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={lighting.sun.castShadow} onchange={(e) => patchSun('castShadow', checked(e))} />
							Тіні (вікна + лампи)
						</label>
						<div class="flex items-center justify-between gap-2 text-[11px] font-extrabold text-cocoa">
							<span>Shadow map</span>
							<select
								class="rounded border-2 border-crust bg-paper px-2 py-1 text-xs font-bold text-ink"
								value={String(lighting.sun.shadowMapSize)}
								onchange={(e) => patchSun('shadowMapSize', Number((e.currentTarget as HTMLSelectElement).value) as 512 | 1024 | 2048)}
							>
								<option value="512">512</option>
								<option value="1024">1024</option>
								<option value="2048">2048</option>
							</select>
						</div>
						<div class={labelCls}>Bias <span class="tabular-nums">{lighting.sun.shadowBias.toFixed(4)}</span></div>
						<input class={rangeCls} type="range" min="-0.005" max="0.005" step="0.0001" value={lighting.sun.shadowBias} oninput={(e) => patchSun('shadowBias', num(e))} />
						<div class={labelCls}>Normal bias <span class="tabular-nums">{lighting.sun.shadowNormalBias.toFixed(3)}</span></div>
						<input class={rangeCls} type="range" min="0" max="0.1" step="0.001" value={lighting.sun.shadowNormalBias} oninput={(e) => patchSun('shadowNormalBias', num(e))} />
						<div class={labelCls}>Radius <span class="tabular-nums">{lighting.sun.shadowRadius.toFixed(1)}</span></div>
						<input class={rangeCls} type="range" min="0" max="8" step="0.5" value={lighting.sun.shadowRadius} oninput={(e) => patchSun('shadowRadius', num(e))} />
					</div>

					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Заповнення · HemisphereLight</div>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={lighting.fill.enabled} onchange={(e) => patchFill('enabled', checked(e))} />
							Увімкнути загальне заповнення
						</label>
						<div class="flex items-center justify-between gap-2 text-[11px] font-extrabold text-cocoa">
							<span>Небо / підлога</span>
							<span class="flex gap-1.5">
								<input type="color" class="h-7 w-12 cursor-pointer rounded border-2 border-crust bg-paper" value={lighting.fill.sky} oninput={(e) => patchFill('sky', str(e))} />
								<input type="color" class="h-7 w-12 cursor-pointer rounded border-2 border-crust bg-paper" value={lighting.fill.ground} oninput={(e) => patchFill('ground', str(e))} />
							</span>
						</div>
						<div class={labelCls}>Інтенсивність <span class="tabular-nums">{lighting.fill.intensity.toFixed(2)}</span></div>
						<input class={rangeCls} type="range" min="0" max="1.5" step="0.01" value={lighting.fill.intensity} oninput={(e) => patchFill('intensity', num(e))} />
						<div class={labelCls}>Exposure <span class="tabular-nums">{lighting.exposure.toFixed(2)}</span></div>
						<input class={rangeCls} type="range" min="0.2" max="2.5" step="0.01" value={lighting.exposure} oninput={(e) => onLighting({ ...lighting, exposure: num(e) })} />
						<div class={labelCls}>Яскравість неба <span class="tabular-nums">{lighting.skyBrightness.toFixed(2)}</span></div>
						<input class={rangeCls} type="range" min="0" max="1" step="0.01" value={lighting.skyBrightness} oninput={(e) => onLighting({ ...lighting, skyBrightness: num(e) })} />
					</div>

					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Локальні лампи · SpotLight/PointLight</div>
						<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
							Уночі світло має йти лише від ламп. Лампа світить локально біля моделі, з тінню.
						</p>
						{#each ['tableLamp', 'floorLamp', 'monitor', 'kitchenCeiling'] as const as id}
							<div class="grid gap-1.5 rounded-control border-2 border-crust/60 bg-paper p-2.5">
								<label class="flex items-center gap-2 text-[11px] font-extrabold text-cocoa">
									<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={lighting.lamps[id].enabled} onchange={(e) => patchLamp(id, 'enabled', checked(e))} />
									{lampLabels[id]}
								</label>
								<div class={labelCls}>Інтенсивність <span class="tabular-nums">{lighting.lamps[id].intensity.toFixed(2)}</span></div>
								<input class={rangeCls} type="range" min="0" max="15" step="0.1" value={lighting.lamps[id].intensity} oninput={(e) => patchLamp(id, 'intensity', num(e))} />
								<div class={labelCls}>Distance <span class="tabular-nums">{lighting.lamps[id].distance.toFixed(1)}</span></div>
								<input class={rangeCls} type="range" min="0" max="12" step="0.2" value={lighting.lamps[id].distance} oninput={(e) => patchLamp(id, 'distance', num(e))} />
								<div class="flex items-center justify-between gap-2 text-[11px] font-extrabold text-cocoa">
									<span>Колір</span>
									<input type="color" class="h-7 w-12 cursor-pointer rounded border-2 border-crust bg-paper" value={lighting.lamps[id].color} oninput={(e) => patchLamp(id, 'color', str(e))} />
								</div>
							</div>
						{/each}
					</div>

					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Пил у повітрі (кабінет)</div>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={lighting.dust.visible} onchange={(e) => onLighting({ ...lighting, dust: { ...lighting.dust, visible: checked(e) } })} />
							Показувати пил
						</label>
						<div class={labelCls}>Прозорість <span class="tabular-nums">{lighting.dust.opacity.toFixed(2)}</span></div>
						<input class={rangeCls} type="range" min="0" max="1" step="0.01" value={lighting.dust.opacity} oninput={(e) => onLighting({ ...lighting, dust: { ...lighting.dust, opacity: num(e) } })} />
					</div>
				</div>
			{:else}
				<div class="grid gap-3">
					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Режим візуалізації</div>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={inspector.showBounds} onchange={(e) => patchInspector('showBounds', checked(e))} />
							Рамки всіх об’єктів (bounds)
						</label>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={inspector.showColliders} onchange={(e) => patchInspector('showColliders', checked(e))} />
							Колайдери (червоні призми)
						</label>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={inspector.highlightHovered} onchange={(e) => patchInspector('highlightHovered', checked(e))} />
							Виділяти об’єкт під прицілом
						</label>
						<label class="flex items-center gap-2 text-xs font-extrabold text-cocoa">
							<input type="checkbox" class="h-4 w-4 accent-[#e39a62]" checked={inspector.showStats} onchange={(e) => patchInspector('showStats', checked(e))} />
							Статистика кадру
						</label>
					</div>

					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Переміщення</div>
						<div class="flex flex-wrap gap-1.5">
							<button type="button" class="btn-plush-sm" onclick={() => onToggleNoClip?.()}>
								{noClip ? 'Вийти з No Clip (N)' : 'Увімкнути No Clip (N)'}
							</button>
							<button
								type="button"
								class={'min-h-8 rounded-control border-2 px-3 text-xs font-extrabold transition active:translate-y-px ' +
									(moveMode ? 'border-peach bg-lemon text-peach-ink shadow-chip' : 'border-crust bg-paper text-cocoa hover:border-peach')}
								onclick={() => onToggleMove?.()}
								title="Режим переміщення будь-яких об'єктів (M)"
							>{moveMode ? 'Режим переміщення: ON (M)' : 'Режим переміщення (M)'}</button>
							<button type="button" class="btn-soft-sm" onclick={() => onTeleportTest?.()}>
								До тестових стендів
							</button>
						</div>
						<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
							No Clip: WASD + миша, Q — вниз, E — вгору, Shift — швидше, Ctrl — дуже швидко. Після вимкнення персонаж впаде на найближчу підлогу.
						</p>
						<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
							Переміщення (M): наведи приціл на об'єкт і <b>ЛКМ</b> — взяти; рухай прицілом, ще <b>ЛКМ</b> — поставити; <b>R</b>/колесо — обернути; <b>Esc</b>/ПКМ — скасувати. Працює для меблів, декору, ламп і поставлених предметів. Колесо мишки без переміщення — зум.
						</p>
					</div>

					{#if stats && inspector.showStats}
						<div class={cardCls}>
							<div class="text-xs font-extrabold text-ink">Кадр</div>
							<div class="grid grid-cols-3 gap-1.5 text-[11px] font-bold text-cocoa tabular-nums">
								<span class="rounded-full bg-mint px-2 py-0.5 text-center font-extrabold text-mint-ink">FPS {stats.fps}</span>
								<span class="rounded-full bg-paper px-2 py-0.5 text-center">calls {stats.drawCalls}</span>
								<span class="rounded-full bg-paper px-2 py-0.5 text-center">tris {stats.triangles.toLocaleString('uk-UA')}</span>
								<span class="rounded-full bg-paper px-2 py-0.5 text-center">geo {stats.geometries}</span>
								<span class="rounded-full bg-paper px-2 py-0.5 text-center">tex {stats.textures}</span>
								<span class="rounded-full bg-paper px-2 py-0.5 text-center">{noClip ? '✈ noclip' : '🚶 walk'}</span>
							</div>
							<div class="font-mono text-[11px] font-semibold text-cocoa/90 tabular-nums">
								x {stats.x.toFixed(2)} · y {stats.y.toFixed(2)} · z {stats.z.toFixed(2)}<br />
								yaw {stats.yaw.toFixed(2)} · pitch {stats.pitch.toFixed(2)}<br />
								frame {stats.frameMs}ms · max {stats.frameMaxMs}ms · freezes {stats.freezeLog.length}<br />
								zone {stats.zone} · booths {stats.boothsVisible}/{stats.boothsTotal}<br />
								roots {stats.rootsVisible}/{stats.rootsTotal}{stats.memoryMB !== null ? ` · heap ${stats.memoryMB}MB` : ''}
							</div>
						</div>
					{/if}

					<div class={cardCls}>
						<div class="text-xs font-extrabold text-ink">Об’єкт під прицілом</div>
						{#if info}
							<div class="grid gap-1.5 text-[11px] font-bold leading-relaxed text-cocoa">
								<div class="break-words font-display text-sm font-bold text-ink">{info.name}</div>
								<div class="flex flex-wrap gap-1">
									<span class="rounded-full bg-lemon px-2 py-0.5 text-peach-ink">{info.kind}</span>
									{#if info.interactive}<span class="rounded-full bg-mint px-2 py-0.5 text-mint-ink">інтерактивний</span>{/if}
									{#if info.id}<span class="rounded-full bg-paper px-2 py-0.5 font-mono">{info.id}</span>{/if}
								</div>
								{#if info.group}<div>Група: {info.group}</div>{/if}
								<div class="tabular-nums">
									Позиція: x {info.position[0].toFixed(2)} · y {info.position[1].toFixed(2)} · z {info.position[2].toFixed(2)}
								</div>
								<div class="tabular-nums">
									Розмір: {info.size[0].toFixed(2)} × {info.size[1].toFixed(2)} × {info.size[2].toFixed(2)} м
								</div>
								<div class="tabular-nums">Поворот Y: {info.rotationY.toFixed(2)} · масштаб {info.scale[0].toFixed(2)} / {info.scale[1].toFixed(2)} / {info.scale[2].toFixed(2)}</div>
								<div class="tabular-nums">Трикутники: {info.triangles.toLocaleString('uk-UA')} · мешів: {info.meshes}</div>
								<div class="tabular-nums">Матеріали: {info.materials} · текстури: {info.textures} · вага: {kb(info.bytes)}</div>
								<div class="tabular-nums">Відстань: {info.distance.toFixed(2)} м</div>
							</div>
						{:else}
							<p class="m-0 text-[11px] font-semibold leading-relaxed text-cocoa">
								Наведи приціл або курсор на 3D-об’єкт, щоб побачити його параметри.
							</p>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</aside>
{/if}
