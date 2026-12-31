import type { ApartmentRoomId, DoorSlotId } from './apartment';

export type PackDoorSlotId = DoorSlotId | 'entrance';

export type PackRoomId = 'living' | 'kitchen' | 'bath';
export type WallSide = 'back' | 'left' | 'right' | 'front';

export type RoomPropPlacement = {
	asset: string;
	label?: string;
	collide?: boolean;
	wall?: WallSide;
	/** Для wall: x для back/front, z для left/right. */
	along?: number;
	x?: number;
	y?: number;
	z?: number;
	rot?: number;
	scale?: number;
	source?: 'room' | 'pack';
};

export type RoomDoorway = {
	slot: PackDoorSlotId;
	wall: WallSide;
	along: number;
	width: number;
	height: number;
	target?: ApartmentRoomId;
	label: string;
};

export type PackRoomLayout = {
	id: PackRoomId;
	title: string;
	width: number;
	depth: number;
	height: number;
	wallColor: string;
	backWallColor: string;
	ceilingColor: string;
	floor: 'wood' | 'bathTiles';
	start: { x: number; z: number; yaw: number; pitch: number };
	window: { wall: WallSide; along: number; y: number; width: number; height: number };
	wainscot?: { color: string; line: string; top: number };
	backsplash?: { along: number; y: number; width: number; height: number; color: string; line: string };
	doorways: RoomDoorway[];
	props: RoomPropPlacement[];
};

export const PACK_ROOM_LAYOUTS: Record<PackRoomId, PackRoomLayout> = {
	living: {
		id: 'living',
		title: 'Вітальня',
		width: 5.8,
		depth: 4.6,
		height: 2.7,
		wallColor: '#e7dac8',
		backWallColor: '#ddd1bf',
		ceilingColor: '#f1ebe1',
		floor: 'wood',
		start: { x: 0.2, z: 1.35, yaw: 0, pitch: -0.04 },
		window: { wall: 'front', along: -1.65, y: 1.75, width: 1.7, height: 1.4 },
		doorways: [
			{ slot: 'office-living', wall: 'left', along: 0.78, width: 0.94, height: 2.05, target: 'office', label: 'Кабінет' },
			{ slot: 'living-kitchen', wall: 'back', along: -0.7, width: 0.94, height: 2.05, target: 'kitchen', label: 'Кухня' },
			{ slot: 'living-bath', wall: 'right', along: 0.5, width: 0.94, height: 2.05, target: 'bath', label: 'Ванна' },
			{ slot: 'entrance', wall: 'front', along: 2.25, width: 0.94, height: 2.05, label: 'Вхідні двері' }
		],
		props: [
			{ asset: 'home__sofa_1', source: 'pack', wall: 'back', along: 1.45, label: 'Диван', collide: true },
			{ asset: 'home__rug_1', source: 'pack', x: 1.35, y: 0.002, z: -1.05, scale: 2.2, label: 'Килим' },
			{ asset: 'home__coffee_table', source: 'pack', x: 1.45, z: -0.62, label: 'Журнальний столик', collide: true },
			{ asset: 'home__controller_tv', source: 'pack', x: 1.35, y: 0.536, z: -0.58, rot: 0.4, label: 'Пульт' },
			{ asset: 'home__tv_2_curved_wall_mounted', source: 'pack', wall: 'front', along: 0.6, y: 1.0, label: 'Телевізор' },
			{ asset: 'home__drawer_a', source: 'pack', wall: 'left', along: -1.15, label: 'Комод', collide: true },
			{ asset: 'home__vase_1', source: 'pack', x: -2.45, y: 0.952, z: -1.55, label: 'Ваза' },
			{ asset: 'home__table_lamp_1', source: 'pack', x: -2.45, y: 0.952, z: -0.85, label: 'Настільна лампа' },
			{ asset: 'home__book', source: 'pack', x: -2.4, y: 0.952, z: -0.55, rot: 0.3, label: 'Книжка' },
			{ asset: 'home__plant_deco_1', source: 'pack', x: -1.75, z: -1.95, label: 'Рослина', collide: true },
			{ asset: 'home__lamp_1', source: 'pack', x: 2.5, z: -1.0, label: 'Торшер', collide: true }
		]
	},
	kitchen: {
		id: 'kitchen',
		title: 'Кухня',
		width: 6.4,
		depth: 4.4,
		height: 2.7,
		wallColor: '#e8dbc9',
		backWallColor: '#d9e2d2',
		ceilingColor: '#f2ece2',
		floor: 'wood',
		start: { x: 0.35, z: 1.7, yaw: 0.04, pitch: -0.06 },
		window: { wall: 'back', along: -1.45, y: 1.86, width: 1.35, height: 0.95 },
		doorways: [{ slot: 'living-kitchen', wall: 'front', along: -0.7, width: 0.94, height: 2.05, target: 'living', label: 'Вітальня' }],
		backsplash: { along: -0.91, y: 1.125, width: 3.03, height: 0.45, color: '#f8f1e4', line: '#d9c8b3' },
		props: [
			{ asset: 'kitchen_cupboard_sink', wall: 'back', along: -1.95, label: 'Мийка', collide: true },
			{ asset: 'kitchen_cupboard_e', wall: 'back', along: -1.0, label: 'Кухонна тумба', collide: true },
			{ asset: 'kitchen_oven', wall: 'back', along: -0.165, label: 'Плита з духовкою', collide: true },
			{ asset: 'kitchen_cupboard_c', wall: 'back', along: 0.67, label: 'Тумба з мікрохвильовкою', collide: true },
			{ asset: 'kitchen_fridge_b', wall: 'back', along: 1.545, label: 'Холодильник', collide: true },
			{ asset: 'kitchen_kitchen_roll', x: -2.28, y: 0.9, z: -1.97, label: 'Паперові рушники' },
			{ asset: 'kitchen_knife_block', x: -1.57, y: 0.9, z: -1.95, label: 'Блок ножів' },
			{ asset: 'kitchen_kettle', x: -1.27, y: 0.9, z: -1.92, label: 'Чайник' },
			{ asset: 'kitchen_toaster', x: -0.73, y: 0.9, z: -1.91, label: 'Тостер' },
			{ asset: 'kitchen_microwave', x: 0.67, y: 0.9, z: -1.94, label: 'Мікрохвильовка' },
			{ asset: 'misc_pot', x: -0.17, y: 0.9, z: -1.9, label: 'Каструля' },
			{ asset: 'kitchen_blender', x: 1.08, y: 0.8, z: 0.5, label: 'Блендер' },
			{ asset: 'dining_table', x: 0.55, z: 0.65, label: 'Обідній стіл', collide: true },
			{ asset: 'dining_chair_a', x: -0.66, z: 0.65, rot: Math.PI / 2, label: 'Стілець', collide: true },
			{ asset: 'dining_chair_b', x: 1.7, z: 0.65, rot: -Math.PI / 2, label: 'Стілець', collide: true },
			{ asset: 'misc_bowl', x: 0.42, y: 0.8, z: 0.55, label: 'Миска' },
			{ asset: 'misc_plate', x: 0.82, y: 0.8, z: 0.73, label: 'Тарілка' },
			{ asset: 'misc_mug', x: 0.3, y: 0.8, z: 0.84, label: 'Кружка' },
			{ asset: 'misc_bin', x: -2.78, z: 1.55, label: 'Смітник', collide: true },
			{ asset: 'misc_plant_a', x: 2.75, z: -1.65, label: 'Фікус', collide: true },
			{ asset: 'misc_radiator_a', wall: 'right', along: 0.5, y: 0.12, scale: 0.68, label: 'Радіатор' },
			{ asset: 'misc_light_switch', wall: 'left', along: 1.35, y: 1.12, label: 'Вимикач' }
		]
	},
	bath: {
		id: 'bath',
		title: 'Ванна',
		width: 4.8,
		depth: 3.8,
		height: 2.6,
		wallColor: '#c8dcda',
		backWallColor: '#d4e6e2',
		ceilingColor: '#f2eee6',
		floor: 'bathTiles',
		start: { x: 0.0, z: 1.18, yaw: 0, pitch: -0.08 },
		window: { wall: 'right', along: 0.35, y: 1.7, width: 1.2, height: 0.95 },
		doorways: [{ slot: 'living-bath', wall: 'left', along: 0.5, width: 0.94, height: 2.05, target: 'living', label: 'Вітальня' }],
		wainscot: { color: '#f6f3ea', line: '#cfddd9', top: 1.2 },
		props: [
			{ asset: 'bath_bath', wall: 'back', along: -1.665, label: 'Ванна', collide: true },
			{ asset: 'bath_washing_machine', wall: 'back', along: -0.575, label: 'Пральна машина', collide: true },
			{ asset: 'bath_sink', wall: 'back', along: 0.05, label: 'Раковина', collide: true },
			{ asset: 'bath_toilet', wall: 'back', along: 0.62, label: 'Унітаз', collide: true },
			{ asset: 'bath_shower', wall: 'back', along: 2.0, label: 'Душова кабіна', collide: true },
			{ asset: 'bath_bin', x: 1.25, z: -1.65, label: 'Смітник', collide: true },
			{ asset: 'bath_mirror_b', wall: 'back', along: 0.05, y: 1.25, label: 'Дзеркало' },
			{ asset: 'bath_towel_holder', wall: 'left', along: 1.45, y: 1.25, label: 'Рушник' },
			{ asset: 'bath_toilet_roll_holder', wall: 'right', along: -0.75, y: 0.72, label: 'Тримач для паперу' },
			{ asset: 'bath_toilet_rolls', x: -0.47, y: 0.87, z: -1.55, label: 'Туалетний папір' },
			{ asset: 'bath_radiator_b', wall: 'right', along: 0.35, y: 0.14, label: 'Радіатор' },
			{ asset: 'bath_plant_b', x: 2.02, z: 1.5, label: 'Кактус' },
			{ asset: 'misc_light_switch', wall: 'left', along: -0.85, y: 1.35, label: 'Вимикач' }
		]
	}
};
