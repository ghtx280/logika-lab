export type ItemCategory = 'wall' | 'table' | 'floor' | 'surface' | 'seasonal' | 'door';
export type ItemPlacement = 'wall' | 'desk' | 'floor' | 'none';

export type UnlockRule =
	| { type: 'lessons'; count: number }
	| { type: 'modules'; count: number }
	| { type: 'course' };

export type ItemDef = {
	id: string;
	title: string;
	hint: string;
	category: ItemCategory;
	/** reward — тематична нагорода за навчання; shop — меблі/скіни за коїни; seasonal — святкові; secret — приховані. */
	kind: 'reward' | 'shop' | 'seasonal' | 'secret';
	placement: ItemPlacement;
	courseId?: number;
	price?: number;
	unlock?: UnlockRule;
	hidden?: boolean;
	seasonalLabel?: string;
	skinSlot?: 'wall' | 'floor' | 'ceiling' | 'window';
	skinValue?: string;
	icon: string;
	/** Габарити для валідації розстановки (м). */
	size?: { w: number; d: number; h?: number };
	/** Меблі з поличкою/столиком під нагороди (інформативно/для слотів). */
	slots?: number;
	/** Горизонтальні поверхні меблів (y — висота від підлоги, w/d — доступна зона), куди можна ставити дрібні нагороди. */
	horizTops?: Array<{ y: number; w: number; d: number }>;
};

export const ITEM_CATALOG: ItemDef[] = [
	// ----- Тематичні нагороди курсу Python Start (1508) -----
	{
		id: 'mug-python',
		title: 'Кружка «Python»',
		hint: 'Тепла кава після першого коду',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'lessons', count: 3 },
		icon: 'mug',
		size: { w: 0.14, d: 0.14 }
	},
	{
		id: 'ruler',
		title: 'Лінійка програміста',
		hint: 'Точність — теж суперсила',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'lessons', count: 6 },
		icon: 'ruler',
		size: { w: 0.3, d: 0.06 }
	},
	{
		id: 'poster-python',
		title: 'Постер Python',
		hint: 'На стіну — щоб надихав щодня',
		category: 'wall',
		kind: 'reward',
		placement: 'wall',
		courseId: 1508,
		unlock: { type: 'lessons', count: 9 },
		icon: 'poster',
		size: { w: 0.62, d: 0.9, h: 0.9 }
	},
	{
		id: 'books',
		title: 'Стіс книжок «Про Python»',
		hint: 'Знання, складене у стос',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'lessons', count: 12 },
		icon: 'books',
		size: { w: 0.3, d: 0.22 }
	},
	{
		id: 'logo-python',
		title: '3D-логотип Python',
		hint: 'Змійка, що прийшла з першого модуля',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'lessons', count: 15 },
		icon: 'logo',
		size: { w: 0.24, d: 0.24 }
	},
	{
		id: 'headphones',
		title: 'Навушники для коду',
		hint: 'Фокус-режим на вушках',
		category: 'wall',
		kind: 'reward',
		placement: 'wall',
		courseId: 1508,
		unlock: { type: 'lessons', count: 18 },
		icon: 'headphones',
		size: { w: 0.36, d: 0.36 }
	},
	{
		id: 'poster-zen',
		title: 'Постер «Zen of Python»',
		hint: 'Красиве краще за потворне',
		category: 'wall',
		kind: 'reward',
		placement: 'wall',
		courseId: 1508,
		unlock: { type: 'lessons', count: 21 },
		icon: 'poster',
		size: { w: 0.62, d: 0.9 }
	},
	{
		id: 'trophy-star',
		title: 'Зірка першого модуля',
		hint: 'За перший пройдений модуль',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'modules', count: 1 },
		icon: 'trophy',
		size: { w: 0.22, d: 0.22 }
	},
	{
		id: 'trophy-silver',
		title: 'Срібний кубок',
		hint: 'За другий пройдений модуль',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'modules', count: 2 },
		icon: 'trophy',
		size: { w: 0.22, d: 0.22 }
	},
	{
		id: 'golden-cup-python',
		title: 'Золотий кубок Python',
		hint: 'Нагорода за весь пройдений курс',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1508,
		unlock: { type: 'course' },
		icon: 'cup',
		size: { w: 0.34, d: 0.34 }
	},
	// ----- Тизери інших курсів / секретні -----
	{
		id: 'keyboard-key',
		title: 'Клавіша Enter із комп’ютерної грамотності',
		hint: 'Заверши перший модуль курсу комп’ютерної грамотності',
		category: 'table',
		kind: 'reward',
		placement: 'desk',
		courseId: 1516,
		unlock: { type: 'modules', count: 1 },
		icon: 'key'
	},
	{
		id: 'rubber-duck',
		title: '🌐 ???',
		hint: 'Крякає лише той, хто читає документацію',
		category: 'table',
		kind: 'secret',
		placement: 'desk',
		hidden: true,
		icon: 'secret'
	},
	// ----- Меблі за коїни -----
	{
		id: 'rug-round',
		title: 'Килимок «М’ята хвиля»',
		hint: 'Затишок починається з килимка',
		category: 'floor',
		kind: 'shop',
		placement: 'floor',
		price: 40,
		icon: 'rug',
		size: { w: 1.3, d: 1.3 }
	},
	{
		id: 'nightstand',
		title: 'Тумбочка',
		hint: 'Сюди можна поставити нагороди',
		category: 'floor',
		kind: 'shop',
		placement: 'floor',
		price: 80,
		icon: 'nightstand',
		size: { w: 0.55, d: 0.45 },
		slots: 2,
		horizTops: [{ y: 0.4975, w: 0.46, d: 0.36 }]
	},
	{
		id: 'small-table',
		title: 'Журнальний столик',
		hint: 'Місце для улюблених дрібниць',
		category: 'floor',
		kind: 'shop',
		placement: 'floor',
		price: 100,
		icon: 'table',
		size: { w: 0.8, d: 0.55 },
		slots: 2,
		horizTops: [{ y: 0.415, w: 0.68, d: 0.42 }]
	},
	{
		id: 'floor-lamp',
		title: 'Торшер',
		hint: 'Тепле світло для вечірнього коду',
		category: 'floor',
		kind: 'shop',
		placement: 'floor',
		price: 110,
		icon: 'lamp',
		size: { w: 0.36, d: 0.36 }
	},
	{
		id: 'shelf',
		title: 'Стелаж із поличками',
		hint: 'Для книжок, кубків і мрій',
		category: 'floor',
		kind: 'shop',
		placement: 'floor',
		price: 150,
		icon: 'shelf',
		size: { w: 0.9, d: 0.34 },
		slots: 3,
		horizTops: [
			{ y: 1.32, w: 0.76, d: 0.26 },
			{ y: 1.07, w: 0.76, d: 0.26 },
			{ y: 0.74, w: 0.76, d: 0.26 },
			{ y: 0.42, w: 0.76, d: 0.26 }
		]
	},
	{
		id: 'trophy-stand',
		title: 'Спеціальний стенд для кубків',
		hint: 'Кожен кубок — на почесному місці',
		category: 'floor',
		kind: 'shop',
		placement: 'floor',
		price: 260,
		icon: 'stand',
		size: { w: 0.5, d: 0.4 },
		slots: 4,
		horizTops: [{ y: 0.415, w: 0.34, d: 0.26 }]
	},
	// ----- Скіни стін -----
	{
		id: 'wall-paint-sky',
		title: 'Фарба «Небо»',
		hint: 'Спокійний блакитно-сірий відтінок',
		category: 'surface',
		kind: 'shop',
		placement: 'none',
		price: 70,
		skinSlot: 'wall',
		skinValue: '#8ea7bf',
		icon: 'paint'
	},
	{
		id: 'wall-paint-sage',
		title: 'Фарба «Шавлія»',
		hint: 'М’який зелений відтінок',
		category: 'surface',
		kind: 'shop',
		placement: 'none',
		price: 70,
		skinSlot: 'wall',
		skinValue: '#95aa96',
		icon: 'paint'
	},
	{
		id: 'wall-paint-warm',
		title: 'Фарба «Тепла глина»',
		hint: 'Затишний бежево-пісочний тон',
		category: 'surface',
		kind: 'shop',
		placement: 'none',
		price: 70,
		skinSlot: 'wall',
		skinValue: '#b3a08d',
		icon: 'paint'
	},
	// ----- Двері квартири -----
	{
		id: 'door-classic',
		title: 'Міжкімнатні двері',
		hint: 'Обери пройом між кімнатами, куди їх поставити',
		category: 'door',
		kind: 'reward',
		placement: 'none',
		icon: 'door'
	},
	// ----- Сезонні / тематичні -----
	{
		id: 'pumpkin',
		title: 'Гарбузик',
		hint: 'З’являється на Хелловін',
		category: 'seasonal',
		kind: 'seasonal',
		placement: 'desk',
		seasonalLabel: 'Хелловін',
		icon: 'pumpkin',
		size: { w: 0.24, d: 0.24 }
	},
	{
		id: 'holiday-star',
		title: 'Святкова зірка',
		hint: 'З’являється на Новий рік',
		category: 'seasonal',
		kind: 'seasonal',
		placement: 'wall',
		seasonalLabel: 'Новий рік',
		icon: 'star',
		size: { w: 0.3, d: 0.3 }
	}
];

export function itemById(id: string): ItemDef | null {
	return ITEM_CATALOG.find((item) => item.id === id) ?? null;
}

export function unlockRequirementText(item: ItemDef): string {
	if (!item.unlock) return '';
	if (item.unlock.type === 'lessons') {
		return `Пройди ${item.unlock.count} уроків (усі завдання)`;
	}
	if (item.unlock.type === 'modules') {
		return `Заверши ${item.unlock.count} модуль`;
	}
	if (item.unlock.type === 'course') return 'Заверши курс повністю';
	return '';
}

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
	wall: 'На стіну',
	table: 'На стіл',
	floor: 'Меблі та підлога',
	surface: 'Стіни та поверхні',
	seasonal: 'Тематичні',
	door: 'Двері'
};
