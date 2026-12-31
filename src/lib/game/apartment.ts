export type ApartmentRoomId = 'office' | 'living' | 'kitchen' | 'bath';
export type DoorSlotId = 'office-living' | 'living-kitchen' | 'living-bath';

export type ApartmentSpawn = { x: number; z: number; yaw: number; pitch?: number };

// Вхід у квартиру — через справжні вхідні двері у вітальні (front-стіна, праворуч).
export const APARTMENT_ENTRY_OUTSIDE: ApartmentSpawn = { x: 8.21, z: 3.61, yaw: 0, pitch: 0.015 };
export const APARTMENT_ENTRY_INSIDE: ApartmentSpawn = { x: 8.21, z: 1.35, yaw: 0, pitch: -0.04 };

export type DoorSlotInfo = {
	id: DoorSlotId;
	title: string;
	short: string;
	rooms: [ApartmentRoomId, ApartmentRoomId];
};

export const APARTMENT_ROOM_TITLES: Record<ApartmentRoomId, string> = {
	office: 'Кабінет',
	living: 'Вітальня',
	kitchen: 'Кухня',
	bath: 'Ванна'
};

export const DOOR_SLOTS: DoorSlotInfo[] = [
	{ id: 'office-living', title: 'Кабінет ↔ Вітальня', short: 'Кабінет–Вітальня', rooms: ['office', 'living'] },
	{ id: 'living-kitchen', title: 'Вітальня ↔ Кухня', short: 'Вітальня–Кухня', rooms: ['living', 'kitchen'] },
	{ id: 'living-bath', title: 'Вітальня ↔ Ванна', short: 'Вітальня–Ванна', rooms: ['living', 'bath'] }
];

const SPAWNS: Record<ApartmentRoomId, { default: ApartmentSpawn; from?: Partial<Record<ApartmentRoomId, ApartmentSpawn>> }> = {
	office: {
		default: { x: 2.05, z: 0.72, yaw: 1.08, pitch: -0.05 },
		from: {
			living: { x: 2.0, z: 0.78, yaw: Math.PI / 2, pitch: -0.04 }
		}
	},
	living: {
		default: { x: 0.2, z: 1.35, yaw: 0, pitch: -0.04 },
		from: {
			office: { x: -2.0, z: 0.8, yaw: -Math.PI / 2, pitch: -0.04 },
			kitchen: { x: -0.7, z: -1.45, yaw: Math.PI, pitch: -0.04 },
			bath: { x: 2.05, z: 0.5, yaw: Math.PI / 2, pitch: -0.04 }
		}
	},
	kitchen: {
		default: { x: -1.5, z: 1.3, yaw: 0, pitch: -0.05 },
		from: {
			living: { x: -1.5, z: 1.3, yaw: 0, pitch: -0.05 }
		}
	},
	bath: {
		default: { x: -1.5, z: 0.5, yaw: -Math.PI / 2, pitch: -0.05 },
		from: {
			living: { x: -1.5, z: 0.5, yaw: -Math.PI / 2, pitch: -0.05 }
		}
	}
};

export function spawnFor(room: ApartmentRoomId, from: ApartmentRoomId | null = null): ApartmentSpawn {
	const entry = SPAWNS[room];
	if (from && entry.from?.[from]) return { ...entry.from[from]! };
	return { ...entry.default };
}

export function slotInfo(slot: DoorSlotId): DoorSlotInfo {
	return DOOR_SLOTS.find((entry) => entry.id === slot) ?? DOOR_SLOTS[0];
}
