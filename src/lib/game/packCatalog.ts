export type PackCatalogEntry = {
	id: string;
	name: string;
	pack: 'home' | 'gaming' | 'office' | 'xmas';
	packTitle: string;
	category: string;
	tris: number;
	dims: [number, number, number];
	bytes?: number;
	url: string;
};

export const PACK_CATALOG: PackCatalogEntry[] = [
  {
    "id": "gaming__plant_1",
    "name": "Plant_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 318,
    "dims": [
      0.411,
      0.411,
      1.006
    ],
    "url": "/api/client/pack-assets/gaming__plant_1",
    "bytes": 17212
  },
  {
    "id": "gaming__plant_2",
    "name": "Plant_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 320,
    "dims": [
      0.643,
      0.631,
      0.885
    ],
    "url": "/api/client/pack-assets/gaming__plant_2",
    "bytes": 19524
  },
  {
    "id": "gaming__plant_3",
    "name": "Plant_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 244,
    "dims": [
      0.685,
      0.685,
      0.633
    ],
    "url": "/api/client/pack-assets/gaming__plant_3",
    "bytes": 314240
  },
  {
    "id": "gaming__plant_4",
    "name": "Plant_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 300,
    "dims": [
      0.879,
      0.879,
      0.383
    ],
    "url": "/api/client/pack-assets/gaming__plant_4",
    "bytes": 314160
  },
  {
    "id": "gaming__plant_5",
    "name": "Plant_5",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 342,
    "dims": [
      0.298,
      0.288,
      1.757
    ],
    "url": "/api/client/pack-assets/gaming__plant_5",
    "bytes": 16328
  },
  {
    "id": "gaming__poster",
    "name": "Poster",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 36,
    "dims": [
      0.407,
      0.035,
      0.582
    ],
    "url": "/api/client/pack-assets/gaming__poster",
    "bytes": 304520
  },
  {
    "id": "gaming__soda",
    "name": "Soda",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 156,
    "dims": [
      0.085,
      0.089,
      0.166
    ],
    "url": "/api/client/pack-assets/gaming__soda",
    "bytes": 616868
  },
  {
    "id": "gaming__soda_alt",
    "name": "Soda_Alt",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Декор",
    "tris": 156,
    "dims": [
      0.085,
      0.089,
      0.166
    ],
    "url": "/api/client/pack-assets/gaming__soda_alt",
    "bytes": 9136
  },
  {
    "id": "gaming__console_mintendo_dx",
    "name": "Console_Mintendo_DX",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 222,
    "dims": [
      0.282,
      0.139,
      0.022
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_dx",
    "bytes": 15636
  },
  {
    "id": "gaming__console_mintendo_dx_stylus",
    "name": "Console_Mintendo_DX_Stylus",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 32,
    "dims": [
      0.007,
      0.008,
      0.196
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_dx_stylus",
    "bytes": 5092
  },
  {
    "id": "gaming__console_mintendo_dx_top",
    "name": "Console_Mintendo_DX_Top",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 126,
    "dims": [
      0.282,
      0.146,
      0.015
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_dx_top",
    "bytes": 10008
  },
  {
    "id": "gaming__console_mintendo_gamedud_adv",
    "name": "Console_Mintendo_GameDud_ADV",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 334,
    "dims": [
      0.297,
      0.164,
      0.038
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_gamedud_adv",
    "bytes": 19304
  },
  {
    "id": "gaming__console_mintendo_nez",
    "name": "Console_Mintendo_NEZ",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 248,
    "dims": [
      0.385,
      0.37,
      0.134
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_nez",
    "bytes": 16688
  },
  {
    "id": "gaming__console_mintendo_nez_controller",
    "name": "Console_Mintendo_NEZ_Controller",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 214,
    "dims": [
      0.227,
      0.098,
      0.033
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_nez_controller",
    "bytes": 12988
  },
  {
    "id": "gaming__console_mintendo_wee",
    "name": "Console_Mintendo_Wee",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 71,
    "dims": [
      0.094,
      0.369,
      0.38
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_wee",
    "bytes": 7780
  },
  {
    "id": "gaming__console_mintendo_wee_controller",
    "name": "Console_Mintendo_Wee_Controller",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 212,
    "dims": [
      0.061,
      0.24,
      0.032
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_wee_controller",
    "bytes": 12972
  },
  {
    "id": "gaming__console_mintendo_znez",
    "name": "Console_Mintendo_ZNEZ",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 178,
    "dims": [
      0.387,
      0.407,
      0.143
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_znez",
    "bytes": 13132
  },
  {
    "id": "gaming__console_mintendo_znez_controller",
    "name": "Console_Mintendo_ZNEZ_Controller",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 320,
    "dims": [
      0.236,
      0.107,
      0.041
    ],
    "url": "/api/client/pack-assets/gaming__console_mintendo_znez_controller",
    "bytes": 17496
  },
  {
    "id": "gaming__console_polystation_1",
    "name": "Console_PolyStation_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 284,
    "dims": [
      0.487,
      0.358,
      0.107
    ],
    "url": "/api/client/pack-assets/gaming__console_polystation_1",
    "bytes": 18024
  },
  {
    "id": "gaming__console_polystation_3",
    "name": "Console_PolyStation_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 360,
    "dims": [
      0.527,
      0.475,
      0.112
    ],
    "url": "/api/client/pack-assets/gaming__console_polystation_3",
    "bytes": 20244
  },
  {
    "id": "gaming__console_polystation_4",
    "name": "Console_PolyStation_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 186,
    "dims": [
      0.115,
      0.482,
      0.463
    ],
    "url": "/api/client/pack-assets/gaming__console_polystation_4",
    "bytes": 14108
  },
  {
    "id": "gaming__console_polystation_5",
    "name": "Console_PolyStation_5",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 342,
    "dims": [
      0.144,
      0.45,
      0.518
    ],
    "url": "/api/client/pack-assets/gaming__console_polystation_5",
    "bytes": 22568
  },
  {
    "id": "gaming__console_polystation_controller",
    "name": "Console_PolyStation_Controller",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 1056,
    "dims": [
      0.26,
      0.171,
      0.088
    ],
    "url": "/api/client/pack-assets/gaming__console_polystation_controller",
    "bytes": 46972
  },
  {
    "id": "gaming__console_polystation_controller_2",
    "name": "Console_PolyStation_Controller_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 962,
    "dims": [
      0.254,
      0.169,
      0.091
    ],
    "url": "/api/client/pack-assets/gaming__console_polystation_controller_2",
    "bytes": 40452
  },
  {
    "id": "gaming__console_zbox_one",
    "name": "Console_ZBox_One",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 90,
    "dims": [
      0.621,
      0.513,
      0.122
    ],
    "url": "/api/client/pack-assets/gaming__console_zbox_one",
    "bytes": 8880
  },
  {
    "id": "gaming__console_zbox_1",
    "name": "Console_Zbox_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 138,
    "dims": [
      0.52,
      0.394,
      0.107
    ],
    "url": "/api/client/pack-assets/gaming__console_zbox_1",
    "bytes": 11724
  },
  {
    "id": "gaming__console_zbox_720",
    "name": "Console_Zbox_720",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 346,
    "dims": [
      0.147,
      0.429,
      0.474
    ],
    "url": "/api/client/pack-assets/gaming__console_zbox_720",
    "bytes": 19832
  },
  {
    "id": "gaming__console_zbox_controller",
    "name": "Console_Zbox_Controller",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 1090,
    "dims": [
      0.247,
      0.173,
      0.076
    ],
    "url": "/api/client/pack-assets/gaming__console_zbox_controller",
    "bytes": 39032
  },
  {
    "id": "gaming__expositor_1x1_a",
    "name": "Expositor_1x1_A",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 92,
    "dims": [
      0.737,
      0.475,
      0.832
    ],
    "url": "/api/client/pack-assets/gaming__expositor_1x1_a",
    "bytes": 9016
  },
  {
    "id": "gaming__expositor_1x1_b",
    "name": "Expositor_1x1_B",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 68,
    "dims": [
      0.711,
      0.453,
      0.832
    ],
    "url": "/api/client/pack-assets/gaming__expositor_1x1_b",
    "bytes": 6688
  },
  {
    "id": "gaming__expositor_1x1_c",
    "name": "Expositor_1x1_C",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 76,
    "dims": [
      0.711,
      0.453,
      0.832
    ],
    "url": "/api/client/pack-assets/gaming__expositor_1x1_c",
    "bytes": 7188
  },
  {
    "id": "gaming__expositor_1x1_glass",
    "name": "Expositor_1x1_Glass",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 16,
    "dims": [
      0.685,
      0.387,
      0.779
    ],
    "url": "/api/client/pack-assets/gaming__expositor_1x1_glass",
    "bytes": 2244
  },
  {
    "id": "gaming__expositor_2x1_a",
    "name": "Expositor_2x1_A",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 92,
    "dims": [
      1.383,
      0.475,
      0.832
    ],
    "url": "/api/client/pack-assets/gaming__expositor_2x1_a",
    "bytes": 9012
  },
  {
    "id": "gaming__expositor_2x1_b",
    "name": "Expositor_2x1_B",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 68,
    "dims": [
      1.365,
      0.453,
      0.832
    ],
    "url": "/api/client/pack-assets/gaming__expositor_2x1_b",
    "bytes": 6688
  },
  {
    "id": "gaming__expositor_2x1_c",
    "name": "Expositor_2x1_C",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 108,
    "dims": [
      1.365,
      0.453,
      0.857
    ],
    "url": "/api/client/pack-assets/gaming__expositor_2x1_c",
    "bytes": 9432
  },
  {
    "id": "gaming__expositor_2x1_glass",
    "name": "Expositor_2x1_Glass",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 16,
    "dims": [
      1.325,
      0.387,
      0.779
    ],
    "url": "/api/client/pack-assets/gaming__expositor_2x1_glass",
    "bytes": 2240
  },
  {
    "id": "gaming__expositor_door_1",
    "name": "Expositor_Door_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 30,
    "dims": [
      0.662,
      0.074,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_door_1",
    "bytes": 5436
  },
  {
    "id": "gaming__expositor_door_2",
    "name": "Expositor_Door_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 36,
    "dims": [
      0.662,
      0.072,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_door_2",
    "bytes": 5732
  },
  {
    "id": "gaming__expositor_door_3",
    "name": "Expositor_Door_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 36,
    "dims": [
      0.33,
      0.072,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_door_3",
    "bytes": 5732
  },
  {
    "id": "gaming__expositor_door_4",
    "name": "Expositor_Door_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 68,
    "dims": [
      0.33,
      0.072,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_door_4",
    "bytes": 7660
  },
  {
    "id": "gaming__expositor_glass_door_1",
    "name": "Expositor_Glass_Door_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 64,
    "dims": [
      0.662,
      0.074,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_glass_door_1",
    "bytes": 8116
  },
  {
    "id": "gaming__expositor_glass_door_2",
    "name": "Expositor_Glass_Door_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 24,
    "dims": [
      0.662,
      0.067,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_glass_door_2",
    "bytes": 5952
  },
  {
    "id": "gaming__expositor_glass_door_3",
    "name": "Expositor_Glass_Door_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 64,
    "dims": [
      0.329,
      0.074,
      0.769
    ],
    "url": "/api/client/pack-assets/gaming__expositor_glass_door_3",
    "bytes": 8120
  },
  {
    "id": "gaming__game_cartrigde_dz",
    "name": "Game_Cartrigde_DZ",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 44,
    "dims": [
      0.066,
      0.009,
      0.066
    ],
    "url": "/api/client/pack-assets/gaming__game_cartrigde_dz",
    "bytes": 108080
  },
  {
    "id": "gaming__game_cartrigde_gamebox_adv",
    "name": "Game_Cartrigde_GameBox_ADV",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 52,
    "dims": [
      0.081,
      0.009,
      0.045
    ],
    "url": "/api/client/pack-assets/gaming__game_cartrigde_gamebox_adv",
    "bytes": 108500
  },
  {
    "id": "gaming__game_cartrigde_nez",
    "name": "Game_Cartrigde_NEZ",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 64,
    "dims": [
      0.12,
      0.015,
      0.124
    ],
    "url": "/api/client/pack-assets/gaming__game_cartrigde_nez",
    "bytes": 109196
  },
  {
    "id": "gaming__game_cartrigde_znez",
    "name": "Game_Cartrigde_ZNEZ",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 80,
    "dims": [
      0.162,
      0.019,
      0.095
    ],
    "url": "/api/client/pack-assets/gaming__game_cartrigde_znez",
    "bytes": 110392
  },
  {
    "id": "gaming__game_case",
    "name": "Game_Case",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 60,
    "dims": [
      0.216,
      0.304,
      0.034
    ],
    "url": "/api/client/pack-assets/gaming__game_case",
    "bytes": 109908
  },
  {
    "id": "gaming__game_disk",
    "name": "Game_Disk",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Консолі та ігри",
    "tris": 192,
    "dims": [
      0.194,
      0.194,
      0.005
    ],
    "url": "/api/client/pack-assets/gaming__game_disk",
    "bytes": 113028
  },
  {
    "id": "gaming__desk_alter",
    "name": "Desk_Alter",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 340,
    "dims": [
      2.14,
      0.774,
      0.995
    ],
    "url": "/api/client/pack-assets/gaming__desk_alter",
    "bytes": 17792
  },
  {
    "id": "gaming__desk_l",
    "name": "Desk_L",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 156,
    "dims": [
      2.548,
      1.926,
      0.995
    ],
    "url": "/api/client/pack-assets/gaming__desk_l",
    "bytes": 12644
  },
  {
    "id": "gaming__desk_lamp",
    "name": "Desk_Lamp",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 86,
    "dims": [
      0.153,
      0.153,
      0.479
    ],
    "url": "/api/client/pack-assets/gaming__desk_lamp",
    "bytes": 9504
  },
  {
    "id": "gaming__desk_mechanical_base",
    "name": "Desk_Mechanical_Base",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      2.315,
      0.523,
      0.586
    ],
    "url": "/api/client/pack-assets/gaming__desk_mechanical_base",
    "bytes": 9024
  },
  {
    "id": "gaming__desk_mechanical_top",
    "name": "Desk_Mechanical_Top",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 64,
    "dims": [
      2.381,
      0.873,
      0.552
    ],
    "url": "/api/client/pack-assets/gaming__desk_mechanical_top",
    "bytes": 7768
  },
  {
    "id": "gaming__desk_modern",
    "name": "Desk_Modern",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 54,
    "dims": [
      2.198,
      0.873,
      0.995
    ],
    "url": "/api/client/pack-assets/gaming__desk_modern",
    "bytes": 6148
  },
  {
    "id": "gaming__drawer_mini_1",
    "name": "Drawer_Mini_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 60,
    "dims": [
      0.471,
      0.443,
      0.243
    ],
    "url": "/api/client/pack-assets/gaming__drawer_mini_1",
    "bytes": 6576
  },
  {
    "id": "gaming__drawer_mini_1_base",
    "name": "Drawer_Mini_1_Base",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 64,
    "dims": [
      0.531,
      0.484,
      0.34
    ],
    "url": "/api/client/pack-assets/gaming__drawer_mini_1_base",
    "bytes": 7060
  },
  {
    "id": "gaming__drawer_mini_2",
    "name": "Drawer_Mini_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 60,
    "dims": [
      0.471,
      0.443,
      0.16
    ],
    "url": "/api/client/pack-assets/gaming__drawer_mini_2",
    "bytes": 6576
  },
  {
    "id": "gaming__drawer_mini_2_base",
    "name": "Drawer_Mini_2_Base",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 64,
    "dims": [
      0.531,
      0.484,
      0.252
    ],
    "url": "/api/client/pack-assets/gaming__drawer_mini_2_base",
    "bytes": 7060
  },
  {
    "id": "gaming__gaming_chair_ac_1",
    "name": "Gaming_Chair_Ac_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 212,
    "dims": [
      0.327,
      0.103,
      0.128
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_ac_1",
    "bytes": 17428
  },
  {
    "id": "gaming__gaming_chair_ac_2",
    "name": "Gaming_Chair_Ac_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 108,
    "dims": [
      0.339,
      0.076,
      0.289
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_ac_2",
    "bytes": 10268
  },
  {
    "id": "gaming__gaming_chair_arms_1",
    "name": "Gaming_Chair_Arms_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 168,
    "dims": [
      0.731,
      0.184,
      0.188
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_arms_1",
    "bytes": 14860
  },
  {
    "id": "gaming__gaming_chair_arms_2",
    "name": "Gaming_Chair_Arms_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 104,
    "dims": [
      0.73,
      0.198,
      0.19
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_arms_2",
    "bytes": 10120
  },
  {
    "id": "gaming__gaming_chair_arms_3",
    "name": "Gaming_Chair_Arms_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 156,
    "dims": [
      0.734,
      0.168,
      0.19
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_arms_3",
    "bytes": 13760
  },
  {
    "id": "gaming__gaming_chair_arms_base_1",
    "name": "Gaming_Chair_Arms_Base_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 152,
    "dims": [
      0.683,
      0.056,
      0.314
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_arms_base_1",
    "bytes": 10548
  },
  {
    "id": "gaming__gaming_chair_arms_base_2",
    "name": "Gaming_Chair_Arms_Base_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 152,
    "dims": [
      0.701,
      0.049,
      0.329
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_arms_base_2",
    "bytes": 10032
  },
  {
    "id": "gaming__gaming_chair_back_1",
    "name": "Gaming_Chair_Back_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 296,
    "dims": [
      0.544,
      0.229,
      0.999
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_back_1",
    "bytes": 25548
  },
  {
    "id": "gaming__gaming_chair_back_2",
    "name": "Gaming_Chair_Back_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 304,
    "dims": [
      0.605,
      0.223,
      0.997
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_back_2",
    "bytes": 26368
  },
  {
    "id": "gaming__gaming_chair_back_3",
    "name": "Gaming_Chair_Back_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 264,
    "dims": [
      0.562,
      0.431,
      1.047
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_back_3",
    "bytes": 30220
  },
  {
    "id": "gaming__gaming_chair_base_bottom_1",
    "name": "Gaming_Chair_Base_Bottom_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 235,
    "dims": [
      0.706,
      0.671,
      0.428
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_base_bottom_1",
    "bytes": 15152
  },
  {
    "id": "gaming__gaming_chair_base_bottom_2",
    "name": "Gaming_Chair_Base_Bottom_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 248,
    "dims": [
      0.706,
      0.671,
      0.428
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_base_bottom_2",
    "bytes": 15476
  },
  {
    "id": "gaming__gaming_chair_seat_base_1",
    "name": "Gaming_Chair_Seat_Base_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 466,
    "dims": [
      0.633,
      0.529,
      0.331
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_seat_base_1",
    "bytes": 34488
  },
  {
    "id": "gaming__gaming_chair_seat_base_2",
    "name": "Gaming_Chair_Seat_Base_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 654,
    "dims": [
      0.637,
      0.537,
      0.36
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_seat_base_2",
    "bytes": 45540
  },
  {
    "id": "gaming__gaming_chair_seat_base_3",
    "name": "Gaming_Chair_Seat_Base_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 636,
    "dims": [
      0.665,
      0.525,
      0.331
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_seat_base_3",
    "bytes": 45460
  },
  {
    "id": "gaming__gaming_chair_wheel",
    "name": "Gaming_Chair_Wheel",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      0.042,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/gaming__gaming_chair_wheel",
    "bytes": 8064
  },
  {
    "id": "gaming__simple_library",
    "name": "Simple_Library",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 104,
    "dims": [
      0.918,
      0.453,
      2.02
    ],
    "url": "/api/client/pack-assets/gaming__simple_library",
    "bytes": 8640
  },
  {
    "id": "gaming__wall_shelf_1",
    "name": "Wall_Shelf_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 56,
    "dims": [
      1.365,
      0.453,
      0.398
    ],
    "url": "/api/client/pack-assets/gaming__wall_shelf_1",
    "bytes": 6036
  },
  {
    "id": "gaming__wall_shelf_2",
    "name": "Wall_Shelf_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 52,
    "dims": [
      1.342,
      0.424,
      0.049
    ],
    "url": "/api/client/pack-assets/gaming__wall_shelf_2",
    "bytes": 6204
  },
  {
    "id": "gaming__wall_shelf_3",
    "name": "Wall_Shelf_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 20,
    "dims": [
      0.824,
      0.424,
      0.058
    ],
    "url": "/api/client/pack-assets/gaming__wall_shelf_3",
    "bytes": 4472
  },
  {
    "id": "gaming__wall_shelf_4",
    "name": "Wall_Shelf_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 44,
    "dims": [
      1.435,
      0.424,
      0.363
    ],
    "url": "/api/client/pack-assets/gaming__wall_shelf_4",
    "bytes": 5772
  },
  {
    "id": "gaming__wall_shelf_5",
    "name": "Wall_Shelf_5",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 96,
    "dims": [
      0.905,
      0.384,
      0.371
    ],
    "url": "/api/client/pack-assets/gaming__wall_shelf_5",
    "bytes": 9036
  },
  {
    "id": "gaming__wall_shelf_support",
    "name": "Wall_Shelf_Support",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "Меблі",
    "tris": 56,
    "dims": [
      0.027,
      0.361,
      0.116
    ],
    "url": "/api/client/pack-assets/gaming__wall_shelf_support",
    "bytes": 6692
  },
  {
    "id": "gaming__green_screen",
    "name": "Green_Screen",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 172,
    "dims": [
      2.0,
      0.638,
      2.0
    ],
    "url": "/api/client/pack-assets/gaming__green_screen",
    "bytes": 11680
  },
  {
    "id": "gaming__headset_1",
    "name": "Headset_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 876,
    "dims": [
      0.305,
      0.104,
      0.259
    ],
    "url": "/api/client/pack-assets/gaming__headset_1",
    "bytes": 37400
  },
  {
    "id": "gaming__headset_2",
    "name": "Headset_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 1068,
    "dims": [
      0.302,
      0.101,
      0.272
    ],
    "url": "/api/client/pack-assets/gaming__headset_2",
    "bytes": 43832
  },
  {
    "id": "gaming__headset_mic_1",
    "name": "Headset_Mic_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 84,
    "dims": [
      0.153,
      0.197,
      0.031
    ],
    "url": "/api/client/pack-assets/gaming__headset_mic_1",
    "bytes": 9032
  },
  {
    "id": "gaming__headset_mic_2",
    "name": "Headset_Mic_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 180,
    "dims": [
      0.155,
      0.201,
      0.034
    ],
    "url": "/api/client/pack-assets/gaming__headset_mic_2",
    "bytes": 15372
  },
  {
    "id": "gaming__headset_mic_3",
    "name": "Headset_Mic_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 202,
    "dims": [
      0.18,
      0.205,
      0.025
    ],
    "url": "/api/client/pack-assets/gaming__headset_mic_3",
    "bytes": 12240
  },
  {
    "id": "gaming__lamp_support_1",
    "name": "Lamp_Support_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 140,
    "dims": [
      0.091,
      0.152,
      0.601
    ],
    "url": "/api/client/pack-assets/gaming__lamp_support_1",
    "bytes": 11420
  },
  {
    "id": "gaming__lamp_support_2",
    "name": "Lamp_Support_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 140,
    "dims": [
      0.091,
      0.152,
      0.922
    ],
    "url": "/api/client/pack-assets/gaming__lamp_support_2",
    "bytes": 11420
  },
  {
    "id": "gaming__mic_ac",
    "name": "Mic_Ac",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 336,
    "dims": [
      0.072,
      0.072,
      0.15
    ],
    "url": "/api/client/pack-assets/gaming__mic_ac",
    "bytes": 16392
  },
  {
    "id": "gaming__mic_base",
    "name": "Mic_Base",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 260,
    "dims": [
      0.118,
      0.118,
      0.134
    ],
    "url": "/api/client/pack-assets/gaming__mic_base",
    "bytes": 13248
  },
  {
    "id": "gaming__monitor_1",
    "name": "Monitor_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 72,
    "dims": [
      0.821,
      0.153,
      0.528
    ],
    "url": "/api/client/pack-assets/gaming__monitor_1",
    "bytes": 437876
  },
  {
    "id": "gaming__monitor_2",
    "name": "Monitor_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 116,
    "dims": [
      0.939,
      0.142,
      0.588
    ],
    "url": "/api/client/pack-assets/gaming__monitor_2",
    "bytes": 439616
  },
  {
    "id": "gaming__monitor_3",
    "name": "Monitor_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 72,
    "dims": [
      1.049,
      0.125,
      0.643
    ],
    "url": "/api/client/pack-assets/gaming__monitor_3",
    "bytes": 437428
  },
  {
    "id": "gaming__monitor_4_curved",
    "name": "Monitor_4_Curved",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 216,
    "dims": [
      0.98,
      0.139,
      0.6
    ],
    "url": "/api/client/pack-assets/gaming__monitor_4_curved",
    "bytes": 491764
  },
  {
    "id": "gaming__pc_case_1",
    "name": "PC_Case_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 311,
    "dims": [
      0.227,
      0.477,
      0.527
    ],
    "url": "/api/client/pack-assets/gaming__pc_case_1",
    "bytes": 19832
  },
  {
    "id": "gaming__pc_case_3",
    "name": "PC_Case_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 192,
    "dims": [
      0.227,
      0.499,
      0.479
    ],
    "url": "/api/client/pack-assets/gaming__pc_case_3",
    "bytes": 623244
  },
  {
    "id": "gaming__pc_case_4",
    "name": "PC_Case_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 371,
    "dims": [
      0.255,
      0.482,
      0.48
    ],
    "url": "/api/client/pack-assets/gaming__pc_case_4",
    "bytes": 325632
  },
  {
    "id": "gaming__pc_case_7",
    "name": "PC_Case_7",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 431,
    "dims": [
      0.211,
      0.486,
      0.491
    ],
    "url": "/api/client/pack-assets/gaming__pc_case_7",
    "bytes": 329128
  },
  {
    "id": "gaming__pc_case_8",
    "name": "PC_Case_8",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 546,
    "dims": [
      0.211,
      0.493,
      0.462
    ],
    "url": "/api/client/pack-assets/gaming__pc_case_8",
    "bytes": 334964
  },
  {
    "id": "gaming__pc_keyboard_1",
    "name": "PC_Keyboard_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 108,
    "dims": [
      0.462,
      0.199,
      0.03
    ],
    "url": "/api/client/pack-assets/gaming__pc_keyboard_1",
    "bytes": 10580
  },
  {
    "id": "gaming__pc_keyboard_2_mini",
    "name": "PC_Keyboard_2_Mini",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 80,
    "dims": [
      0.31,
      0.142,
      0.03
    ],
    "url": "/api/client/pack-assets/gaming__pc_keyboard_2_mini",
    "bytes": 8760
  },
  {
    "id": "gaming__pc_keyboard_3",
    "name": "PC_Keyboard_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 160,
    "dims": [
      0.449,
      0.179,
      0.03
    ],
    "url": "/api/client/pack-assets/gaming__pc_keyboard_3",
    "bytes": 14188
  },
  {
    "id": "gaming__pc_mouse_1",
    "name": "PC_Mouse_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 218,
    "dims": [
      0.094,
      0.171,
      0.05
    ],
    "url": "/api/client/pack-assets/gaming__pc_mouse_1",
    "bytes": 13160
  },
  {
    "id": "gaming__pc_mouse_2",
    "name": "PC_Mouse_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 296,
    "dims": [
      0.094,
      0.172,
      0.054
    ],
    "url": "/api/client/pack-assets/gaming__pc_mouse_2",
    "bytes": 16888
  },
  {
    "id": "gaming__pc_mouse_pad_1",
    "name": "PC_Mouse_Pad_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 60,
    "dims": [
      0.367,
      0.271,
      0.007
    ],
    "url": "/api/client/pack-assets/gaming__pc_mouse_pad_1",
    "bytes": 613488
  },
  {
    "id": "gaming__ring_lamp",
    "name": "Ring_Lamp",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 192,
    "dims": [
      0.353,
      0.056,
      0.353
    ],
    "url": "/api/client/pack-assets/gaming__ring_lamp",
    "bytes": 13016
  },
  {
    "id": "gaming__speaker_2",
    "name": "Speaker_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 134,
    "dims": [
      0.11,
      0.114,
      0.176
    ],
    "url": "/api/client/pack-assets/gaming__speaker_2",
    "bytes": 9260
  },
  {
    "id": "gaming__speaker_3",
    "name": "Speaker_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 170,
    "dims": [
      0.11,
      0.106,
      0.125
    ],
    "url": "/api/client/pack-assets/gaming__speaker_3",
    "bytes": 12060
  },
  {
    "id": "gaming__speaker_4",
    "name": "Speaker_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 290,
    "dims": [
      0.091,
      0.068,
      0.274
    ],
    "url": "/api/client/pack-assets/gaming__speaker_4",
    "bytes": 17272
  },
  {
    "id": "gaming__tv_1",
    "name": "TV_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 94,
    "dims": [
      1.322,
      0.132,
      0.753
    ],
    "url": "/api/client/pack-assets/gaming__tv_1",
    "bytes": 479124
  },
  {
    "id": "gaming__tv_2",
    "name": "TV_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 258,
    "dims": [
      1.318,
      0.178,
      0.751
    ],
    "url": "/api/client/pack-assets/gaming__tv_2",
    "bytes": 485720
  },
  {
    "id": "gaming__tv_3_curved_mounted",
    "name": "TV_3_Curved_Mounted",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 164,
    "dims": [
      1.322,
      0.115,
      0.689
    ],
    "url": "/api/client/pack-assets/gaming__tv_3_curved_mounted",
    "bytes": 480992
  },
  {
    "id": "gaming__tv_4_mounted",
    "name": "TV_4_Mounted",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 112,
    "dims": [
      1.309,
      0.056,
      0.692
    ],
    "url": "/api/client/pack-assets/gaming__tv_4_mounted",
    "bytes": 479924
  },
  {
    "id": "gaming__tv_5_mounted",
    "name": "TV_5_Mounted",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 78,
    "dims": [
      1.535,
      0.061,
      0.67
    ],
    "url": "/api/client/pack-assets/gaming__tv_5_mounted",
    "bytes": 478344
  },
  {
    "id": "gaming__tv_old",
    "name": "TV_Old",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 186,
    "dims": [
      0.885,
      0.514,
      0.67
    ],
    "url": "/api/client/pack-assets/gaming__tv_old",
    "bytes": 1191292
  },
  {
    "id": "gaming__tripod_light_1",
    "name": "Tripod_Light_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 66,
    "dims": [
      0.043,
      0.073,
      0.886
    ],
    "url": "/api/client/pack-assets/gaming__tripod_light_1",
    "bytes": 8160
  },
  {
    "id": "gaming__tripod_light_a_1",
    "name": "Tripod_Light_A_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 28,
    "dims": [
      0.338,
      0.052,
      0.287
    ],
    "url": "/api/client/pack-assets/gaming__tripod_light_a_1",
    "bytes": 6092
  },
  {
    "id": "gaming__tripod_light_a_base",
    "name": "Tripod_Light_A_Base",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 96,
    "dims": [
      0.368,
      0.096,
      0.028
    ],
    "url": "/api/client/pack-assets/gaming__tripod_light_a_base",
    "bytes": 9308
  },
  {
    "id": "gaming__tripod_support",
    "name": "Tripod_Support",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 74,
    "dims": [
      0.046,
      0.068,
      1.394
    ],
    "url": "/api/client/pack-assets/gaming__tripod_support",
    "bytes": 7888
  },
  {
    "id": "gaming__tripod_support_base_1",
    "name": "Tripod_Support_Base_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 126,
    "dims": [
      0.434,
      0.383,
      0.701
    ],
    "url": "/api/client/pack-assets/gaming__tripod_support_base_1",
    "bytes": 11028
  },
  {
    "id": "gaming__tripod_support_base_2",
    "name": "Tripod_Support_Base_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 126,
    "dims": [
      0.634,
      0.554,
      0.463
    ],
    "url": "/api/client/pack-assets/gaming__tripod_support_base_2",
    "bytes": 11024
  },
  {
    "id": "gaming__tube_lamp",
    "name": "Tube_Lamp",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 36,
    "dims": [
      0.555,
      0.04,
      0.063
    ],
    "url": "/api/client/pack-assets/gaming__tube_lamp",
    "bytes": 3304
  },
  {
    "id": "gaming__wall_light_1",
    "name": "Wall_Light_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 26,
    "dims": [
      0.989,
      0.161,
      0.276
    ],
    "url": "/api/client/pack-assets/gaming__wall_light_1",
    "bytes": 5872
  },
  {
    "id": "gaming__wall_light_2",
    "name": "Wall_Light_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 26,
    "dims": [
      0.271,
      0.175,
      0.53
    ],
    "url": "/api/client/pack-assets/gaming__wall_light_2",
    "bytes": 5868
  },
  {
    "id": "gaming__wall_light_3",
    "name": "Wall_Light_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 22,
    "dims": [
      0.989,
      0.116,
      0.111
    ],
    "url": "/api/client/pack-assets/gaming__wall_light_3",
    "bytes": 5856
  },
  {
    "id": "gaming__wall_light_4",
    "name": "Wall_Light_4",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 38,
    "dims": [
      0.989,
      0.116,
      0.354
    ],
    "url": "/api/client/pack-assets/gaming__wall_light_4",
    "bytes": 6980
  },
  {
    "id": "gaming__web_cam_1",
    "name": "Web_Cam_1",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 194,
    "dims": [
      0.102,
      0.051,
      0.049
    ],
    "url": "/api/client/pack-assets/gaming__web_cam_1",
    "bytes": 12888
  },
  {
    "id": "gaming__web_cam_2",
    "name": "Web_Cam_2",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 251,
    "dims": [
      0.081,
      0.058,
      0.047
    ],
    "url": "/api/client/pack-assets/gaming__web_cam_2",
    "bytes": 14384
  },
  {
    "id": "gaming__web_cam_3",
    "name": "Web_Cam_3",
    "pack": "gaming",
    "packTitle": "Gaming Set",
    "category": "ПК та стрім",
    "tris": 247,
    "dims": [
      0.048,
      0.046,
      0.058
    ],
    "url": "/api/client/pack-assets/gaming__web_cam_3",
    "bytes": 13720
  },
  {
    "id": "home__counter_door_1",
    "name": "Counter Door 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 126,
    "dims": [
      0.466,
      0.094,
      0.817
    ],
    "url": "/api/client/pack-assets/home__counter_door_1",
    "bytes": 8468
  },
  {
    "id": "home__counter_door_2",
    "name": "Counter Door 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 385,
    "dims": [
      0.485,
      0.122,
      0.818
    ],
    "url": "/api/client/pack-assets/home__counter_door_2",
    "bytes": 21360
  },
  {
    "id": "home__door_1",
    "name": "Door 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 148,
    "dims": [
      1.015,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/home__door_1",
    "bytes": 11432
  },
  {
    "id": "home__door_2",
    "name": "Door 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 50,
    "dims": [
      1.003,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/home__door_2",
    "bytes": 6228
  },
  {
    "id": "home__door_3",
    "name": "Door 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 76,
    "dims": [
      1.015,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/home__door_3",
    "bytes": 7668
  },
  {
    "id": "home__door_4",
    "name": "Door 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 204,
    "dims": [
      1.003,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/home__door_4",
    "bytes": 14072
  },
  {
    "id": "home__door_frame_1",
    "name": "Door Frame 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.136,
      0.277,
      2.101
    ],
    "url": "/api/client/pack-assets/home__door_frame_1",
    "bytes": 4932
  },
  {
    "id": "home__door_frame_2",
    "name": "Door Frame 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 96,
    "dims": [
      1.209,
      0.277,
      2.139
    ],
    "url": "/api/client/pack-assets/home__door_frame_2",
    "bytes": 9596
  },
  {
    "id": "home__door_frame_3",
    "name": "Door Frame 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 316,
    "dims": [
      1.185,
      0.277,
      2.293
    ],
    "url": "/api/client/pack-assets/home__door_frame_3",
    "bytes": 20456
  },
  {
    "id": "home__door_handle_1",
    "name": "Door Handle 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 34,
    "dims": [
      0.217,
      0.117,
      0.046
    ],
    "url": "/api/client/pack-assets/home__door_handle_1",
    "bytes": 5188
  },
  {
    "id": "home__door_handle_2",
    "name": "Door Handle 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 76,
    "dims": [
      0.116,
      0.139,
      0.134
    ],
    "url": "/api/client/pack-assets/home__door_handle_2",
    "bytes": 6368
  },
  {
    "id": "home__door_handle_3",
    "name": "Door Handle 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 72,
    "dims": [
      0.072,
      0.101,
      0.331
    ],
    "url": "/api/client/pack-assets/home__door_handle_3",
    "bytes": 6828
  },
  {
    "id": "home__door_handle_4",
    "name": "Door Handle 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 26,
    "dims": [
      0.086,
      0.038,
      0.276
    ],
    "url": "/api/client/pack-assets/home__door_handle_4",
    "bytes": 4948
  },
  {
    "id": "home__doorbell_monitor",
    "name": "Doorbell-Monitor",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 88,
    "dims": [
      0.261,
      0.048,
      0.341
    ],
    "url": "/api/client/pack-assets/home__doorbell_monitor",
    "bytes": 9368
  },
  {
    "id": "home__drawer_door_1",
    "name": "Drawer Door 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      0.483,
      0.04,
      0.769
    ],
    "url": "/api/client/pack-assets/home__drawer_door_1",
    "bytes": 5496
  },
  {
    "id": "home__drawer_door_2_old",
    "name": "Drawer Door 2 Old",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 278,
    "dims": [
      0.541,
      0.115,
      0.736
    ],
    "url": "/api/client/pack-assets/home__drawer_door_2_old",
    "bytes": 17104
  },
  {
    "id": "home__drawer_door_2_old_small",
    "name": "Drawer Door 2 Old - Small",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 208,
    "dims": [
      0.26,
      0.1,
      0.731
    ],
    "url": "/api/client/pack-assets/home__drawer_door_2_old_small",
    "bytes": 13040
  },
  {
    "id": "home__drawer_door_3_old",
    "name": "Drawer Door 3 Old",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 165,
    "dims": [
      0.485,
      0.114,
      0.744
    ],
    "url": "/api/client/pack-assets/home__drawer_door_3_old",
    "bytes": 11240
  },
  {
    "id": "home__drawer_simple_door_clothes",
    "name": "Drawer Simple Door Clothes",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 54,
    "dims": [
      0.557,
      0.361,
      0.81
    ],
    "url": "/api/client/pack-assets/home__drawer_simple_door_clothes",
    "bytes": 6940
  },
  {
    "id": "home__floor",
    "name": "Floor",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      2.0,
      0.04
    ],
    "url": "/api/client/pack-assets/home__floor",
    "bytes": 39904
  },
  {
    "id": "home__floor_alt",
    "name": "Floor (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      2.0,
      2.0,
      0.08
    ],
    "url": "/api/client/pack-assets/home__floor_alt",
    "bytes": 76676
  },
  {
    "id": "home__floor_1x1",
    "name": "Floor 1x1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.0,
      1.0,
      0.04
    ],
    "url": "/api/client/pack-assets/home__floor_1x1",
    "bytes": 39912
  },
  {
    "id": "home__flower_wall_pot",
    "name": "Flower Wall Pot",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      0.947,
      0.234,
      0.243
    ],
    "url": "/api/client/pack-assets/home__flower_wall_pot",
    "bytes": 5092
  },
  {
    "id": "home__flower_wall_pot_2",
    "name": "Flower Wall Pot 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 272,
    "dims": [
      1.046,
      0.586,
      0.296
    ],
    "url": "/api/client/pack-assets/home__flower_wall_pot_2",
    "bytes": 18796
  },
  {
    "id": "home__flower_wall_pot_3",
    "name": "Flower Wall Pot 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 264,
    "dims": [
      0.653,
      0.554,
      0.326
    ],
    "url": "/api/client/pack-assets/home__flower_wall_pot_3",
    "bytes": 19132
  },
  {
    "id": "home__fridge_freezer_door",
    "name": "Fridge Freezer Door",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 106,
    "dims": [
      0.911,
      0.151,
      0.447
    ],
    "url": "/api/client/pack-assets/home__fridge_freezer_door",
    "bytes": 9800
  },
  {
    "id": "home__fridge_main_door",
    "name": "Fridge Main Door",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 136,
    "dims": [
      0.911,
      0.144,
      1.398
    ],
    "url": "/api/client/pack-assets/home__fridge_main_door",
    "bytes": 11828
  },
  {
    "id": "home__microwave_door",
    "name": "Microwave Door",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 132,
    "dims": [
      0.606,
      0.055,
      0.452
    ],
    "url": "/api/client/pack-assets/home__microwave_door",
    "bytes": 14868
  },
  {
    "id": "home__oven_door",
    "name": "Oven Door",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 124,
    "dims": [
      0.864,
      0.086,
      0.777
    ],
    "url": "/api/client/pack-assets/home__oven_door",
    "bytes": 8860
  },
  {
    "id": "home__roof",
    "name": "Roof",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.048,
      2.0,
      1.564
    ],
    "url": "/api/client/pack-assets/home__roof",
    "bytes": 373468
  },
  {
    "id": "home__roof_1x1",
    "name": "Roof 1x1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.048,
      1.0,
      0.814
    ],
    "url": "/api/client/pack-assets/home__roof_1x1",
    "bytes": 373480
  },
  {
    "id": "home__roof_1x1_45deg",
    "name": "Roof 1x1 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.057,
      1.0,
      1.057
    ],
    "url": "/api/client/pack-assets/home__roof_1x1_45deg",
    "bytes": 373508
  },
  {
    "id": "home__roof_45deg",
    "name": "Roof 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.057,
      2.0,
      2.057
    ],
    "url": "/api/client/pack-assets/home__roof_45deg",
    "bytes": 373480
  },
  {
    "id": "home__roof_border_1",
    "name": "Roof Border 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.084,
      0.4,
      1.612
    ],
    "url": "/api/client/pack-assets/home__roof_border_1",
    "bytes": 4216
  },
  {
    "id": "home__roof_border_1_1x1",
    "name": "Roof Border 1 1x1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.084,
      0.4,
      0.862
    ],
    "url": "/api/client/pack-assets/home__roof_border_1_1x1",
    "bytes": 4224
  },
  {
    "id": "home__roof_border_1_1x1_45deg",
    "name": "Roof Border 1 1x1 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.099,
      0.4,
      1.099
    ],
    "url": "/api/client/pack-assets/home__roof_border_1_1x1_45deg",
    "bytes": 4236
  },
  {
    "id": "home__roof_border_1_45deg",
    "name": "Roof Border 1 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.099,
      0.4,
      2.099
    ],
    "url": "/api/client/pack-assets/home__roof_border_1_45deg",
    "bytes": 4228
  },
  {
    "id": "home__roof_border_2",
    "name": "Roof Border 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.368,
      2.0,
      0.374
    ],
    "url": "/api/client/pack-assets/home__roof_border_2",
    "bytes": 4180
  },
  {
    "id": "home__roof_border_2_1x1",
    "name": "Roof Border 2 1x1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.368,
      1.0,
      0.374
    ],
    "url": "/api/client/pack-assets/home__roof_border_2_1x1",
    "bytes": 4196
  },
  {
    "id": "home__roof_border_2_end",
    "name": "Roof Border 2 End",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.368,
      2.2,
      0.374
    ],
    "url": "/api/client/pack-assets/home__roof_border_2_end",
    "bytes": 4224
  },
  {
    "id": "home__roof_border_2_end_1x1",
    "name": "Roof Border 2 End 1x1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.368,
      1.2,
      0.374
    ],
    "url": "/api/client/pack-assets/home__roof_border_2_end_1x1",
    "bytes": 4232
  },
  {
    "id": "home__tv_2_curved_wall_mounted",
    "name": "TV 2 Curved Wall-mounted",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 166,
    "dims": [
      1.467,
      0.207,
      0.816
    ],
    "url": "/api/client/pack-assets/home__tv_2_curved_wall_mounted",
    "bytes": 156144
  },
  {
    "id": "home__terrain_1",
    "name": "Terrain 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 10,
    "dims": [
      2.0,
      2.0,
      0.04
    ],
    "url": "/api/client/pack-assets/home__terrain_1",
    "bytes": 69748
  },
  {
    "id": "home__terrain_2",
    "name": "Terrain 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 74,
    "dims": [
      2.0,
      2.0,
      0.12
    ],
    "url": "/api/client/pack-assets/home__terrain_2",
    "bytes": 73728
  },
  {
    "id": "home__wall_column",
    "name": "Wall Column",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 34,
    "dims": [
      0.258,
      0.27,
      3.036
    ],
    "url": "/api/client/pack-assets/home__wall_column",
    "bytes": 5504
  },
  {
    "id": "home__wall_column_2",
    "name": "Wall Column 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 13,
    "dims": [
      0.258,
      0.27,
      3.036
    ],
    "url": "/api/client/pack-assets/home__wall_column_2",
    "bytes": 4256
  },
  {
    "id": "home__wall_column_3",
    "name": "Wall Column 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 44,
    "dims": [
      0.266,
      0.266,
      3.036
    ],
    "url": "/api/client/pack-assets/home__wall_column_3",
    "bytes": 5952
  },
  {
    "id": "home__wall_column_4",
    "name": "Wall Column 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 93,
    "dims": [
      0.455,
      0.455,
      3.036
    ],
    "url": "/api/client/pack-assets/home__wall_column_4",
    "bytes": 9228
  },
  {
    "id": "home__wall_standard",
    "name": "Wall Standard",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard",
    "bytes": 227980
  },
  {
    "id": "home__wall_standard_1x3",
    "name": "Wall Standard 1x3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3",
    "bytes": 227988
  },
  {
    "id": "home__wall_standard_1x3_b",
    "name": "Wall Standard 1x3 B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.9,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_b",
    "bytes": 227976
  },
  {
    "id": "home__wall_standard_1x3_border_b",
    "name": "Wall Standard 1x3 Border B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.9,
      0.26,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_border_b",
    "bytes": 4244
  },
  {
    "id": "home__wall_standard_1x3_corner",
    "name": "Wall Standard 1x3 Corner",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 20,
    "dims": [
      1.1,
      1.1,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_corner",
    "bytes": 228560
  },
  {
    "id": "home__wall_standard_1x3_corner_border",
    "name": "Wall Standard 1x3 Corner Border",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      1.13,
      1.13,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_corner_border",
    "bytes": 5372
  },
  {
    "id": "home__wall_standard_1x3_corner_border_x",
    "name": "Wall Standard 1x3 Corner Border X",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 44,
    "dims": [
      2.0,
      2.0,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_corner_border_x",
    "bytes": 6208
  },
  {
    "id": "home__wall_standard_1x3_window_1",
    "name": "Wall Standard 1x3 Window 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_window_1",
    "bytes": 228812
  },
  {
    "id": "home__wall_standard_1x3_window_3",
    "name": "Wall Standard 1x3 Window 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_window_3",
    "bytes": 228820
  },
  {
    "id": "home__wall_standard_1x3_window_3_b",
    "name": "Wall Standard 1x3 Window 3 - B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_window_3_b",
    "bytes": 228792
  },
  {
    "id": "home__wall_standard_1x3_window_4",
    "name": "Wall Standard 1x3 Window 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 40,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_window_4",
    "bytes": 229400
  },
  {
    "id": "home__wall_standard_1x3_window_5",
    "name": "Wall Standard 1x3 Window 5",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_window_5",
    "bytes": 228812
  },
  {
    "id": "home__wall_standard_1x3_window_5_b",
    "name": "Wall Standard 1x3 Window 5 - B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_window_5_b",
    "bytes": 228792
  },
  {
    "id": "home__wall_standard_1x3_x",
    "name": "Wall Standard 1x3 X",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 44,
    "dims": [
      2.0,
      2.0,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_x",
    "bytes": 43208
  },
  {
    "id": "home__wall_standard_1x3_x3",
    "name": "Wall Standard 1x3 X3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      2.0,
      1.1,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_1x3_x3",
    "bytes": 229244
  },
  {
    "id": "home__wall_standard_border",
    "name": "Wall Standard Border",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      0.26,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_border",
    "bytes": 4232
  },
  {
    "id": "home__wall_standard_border_1x3",
    "name": "Wall Standard Border 1x3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.0,
      0.26,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_border_1x3",
    "bytes": 4240
  },
  {
    "id": "home__wall_standard_corner_alt",
    "name": "Wall Standard Corner (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 20,
    "dims": [
      2.1,
      2.1,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_corner_alt",
    "bytes": 228496
  },
  {
    "id": "home__wall_standard_corner_border",
    "name": "Wall Standard Corner Border",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      2.13,
      2.13,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_corner_border",
    "bytes": 5044
  },
  {
    "id": "home__wall_standard_corner_border_x3",
    "name": "Wall Standard Corner Border X3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 36,
    "dims": [
      2.0,
      1.13,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_corner_border_x3",
    "bytes": 5708
  },
  {
    "id": "home__wall_standard_door",
    "name": "Wall Standard Door",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_door",
    "bytes": 228856
  },
  {
    "id": "home__wall_standard_door_border",
    "name": "Wall Standard Door Border",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      2.0,
      0.26,
      0.145
    ],
    "url": "/api/client/pack-assets/home__wall_standard_door_border",
    "bytes": 5084
  },
  {
    "id": "home__wall_standard_half",
    "name": "Wall Standard Half",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      0.2,
      1.5
    ],
    "url": "/api/client/pack-assets/home__wall_standard_half",
    "bytes": 227992
  },
  {
    "id": "home__wall_standard_half_1x3",
    "name": "Wall Standard Half 1x3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.0,
      0.2,
      1.5
    ],
    "url": "/api/client/pack-assets/home__wall_standard_half_1x3",
    "bytes": 228000
  },
  {
    "id": "home__wall_standard_roof_1x3",
    "name": "Wall Standard Roof 1x3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.0,
      0.2,
      0.75
    ],
    "url": "/api/client/pack-assets/home__wall_standard_roof_1x3",
    "bytes": 228000
  },
  {
    "id": "home__wall_standard_roof_1x3_45deg",
    "name": "Wall Standard Roof 1x3 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      1.0,
      0.2,
      1.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_roof_1x3_45deg",
    "bytes": 228008
  },
  {
    "id": "home__wall_standard_roof_triangle_1x3",
    "name": "Wall Standard Roof triangle 1x3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 8,
    "dims": [
      1.0,
      0.2,
      0.75
    ],
    "url": "/api/client/pack-assets/home__wall_standard_roof_triangle_1x3",
    "bytes": 227804
  },
  {
    "id": "home__wall_standard_roof_triangle_1x3_45deg",
    "name": "Wall Standard Roof triangle 1x3 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 8,
    "dims": [
      1.0,
      0.2,
      1.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_roof_triangle_1x3_45deg",
    "bytes": 227812
  },
  {
    "id": "home__wall_standard_triangle",
    "name": "Wall Standard Triangle",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 8,
    "dims": [
      2.0,
      0.2,
      1.5
    ],
    "url": "/api/client/pack-assets/home__wall_standard_triangle",
    "bytes": 227788
  },
  {
    "id": "home__wall_standard_triangle_45deg",
    "name": "Wall Standard Triangle 45deg",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 8,
    "dims": [
      2.0,
      0.2,
      2.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_triangle_45deg",
    "bytes": 227796
  },
  {
    "id": "home__wall_standard_window_1",
    "name": "Wall Standard Window 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_window_1",
    "bytes": 228888
  },
  {
    "id": "home__wall_standard_window_2",
    "name": "Wall Standard Window 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_window_2",
    "bytes": 228864
  },
  {
    "id": "home__wall_standard_window_3",
    "name": "Wall Standard Window 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_window_3",
    "bytes": 228888
  },
  {
    "id": "home__wall_standard_window_4",
    "name": "Wall Standard Window 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 60,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_window_4",
    "bytes": 230156
  },
  {
    "id": "home__wall_standard_window_5",
    "name": "Wall Standard Window 5",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_window_5",
    "bytes": 228888
  },
  {
    "id": "home__wall_standard_window_5_b",
    "name": "Wall Standard Window 5 - B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/home__wall_standard_window_5_b",
    "bytes": 228844
  },
  {
    "id": "home__wallshelf_rect_long_a",
    "name": "WallShelf Rect-Long A",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      2.0,
      0.441,
      0.475
    ],
    "url": "/api/client/pack-assets/home__wallshelf_rect_long_a",
    "bytes": 5092
  },
  {
    "id": "home__wallshelf_rect_long_b",
    "name": "WallShelf Rect-Long B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 50,
    "dims": [
      2.0,
      0.441,
      0.475
    ],
    "url": "/api/client/pack-assets/home__wallshelf_rect_long_b",
    "bytes": 6356
  },
  {
    "id": "home__wallshelf_rect_short",
    "name": "WallShelf Rect-Short",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      1.0,
      0.441,
      0.475
    ],
    "url": "/api/client/pack-assets/home__wallshelf_rect_short",
    "bytes": 5092
  },
  {
    "id": "home__wardrobe_door",
    "name": "Wardrobe Door",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 30,
    "dims": [
      0.582,
      0.081,
      2.238
    ],
    "url": "/api/client/pack-assets/home__wardrobe_door",
    "bytes": 5288
  },
  {
    "id": "home__window_frame_1",
    "name": "Window Frame 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      1.399,
      0.277,
      1.32
    ],
    "url": "/api/client/pack-assets/home__window_frame_1",
    "bytes": 5240
  },
  {
    "id": "home__window_frame_1_b",
    "name": "Window Frame 1 B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 64,
    "dims": [
      1.399,
      0.277,
      1.32
    ],
    "url": "/api/client/pack-assets/home__window_frame_1_b",
    "bytes": 6720
  },
  {
    "id": "home__window_frame_1_c",
    "name": "Window Frame 1 C",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 64,
    "dims": [
      1.399,
      0.277,
      1.32
    ],
    "url": "/api/client/pack-assets/home__window_frame_1_c",
    "bytes": 7104
  },
  {
    "id": "home__window_frame_2",
    "name": "Window Frame 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.662,
      0.277,
      1.63
    ],
    "url": "/api/client/pack-assets/home__window_frame_2",
    "bytes": 4932
  },
  {
    "id": "home__window_frame_2_b",
    "name": "Window Frame 2 B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 48,
    "dims": [
      1.662,
      0.277,
      1.63
    ],
    "url": "/api/client/pack-assets/home__window_frame_2_b",
    "bytes": 6492
  },
  {
    "id": "home__window_frame_3",
    "name": "Window Frame 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      1.17,
      0.277,
      1.63
    ],
    "url": "/api/client/pack-assets/home__window_frame_3",
    "bytes": 5236
  },
  {
    "id": "home__window_frame_3_b",
    "name": "Window Frame 3 B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 64,
    "dims": [
      1.17,
      0.277,
      1.63
    ],
    "url": "/api/client/pack-assets/home__window_frame_3_b",
    "bytes": 6716
  },
  {
    "id": "home__window_frame_3_c",
    "name": "Window Frame 3 C",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 64,
    "dims": [
      1.17,
      0.277,
      1.63
    ],
    "url": "/api/client/pack-assets/home__window_frame_3_c",
    "bytes": 7104
  },
  {
    "id": "home__window_frame_4",
    "name": "Window Frame 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 80,
    "dims": [
      1.17,
      0.277,
      2.07
    ],
    "url": "/api/client/pack-assets/home__window_frame_4",
    "bytes": 7836
  },
  {
    "id": "home__window_frame_4_b",
    "name": "Window Frame 4 B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 180,
    "dims": [
      1.461,
      0.445,
      2.129
    ],
    "url": "/api/client/pack-assets/home__window_frame_4_b",
    "bytes": 13692
  },
  {
    "id": "home__window_frame_5",
    "name": "Window Frame 5",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 48,
    "dims": [
      0.999,
      0.277,
      2.78
    ],
    "url": "/api/client/pack-assets/home__window_frame_5",
    "bytes": 5716
  },
  {
    "id": "home__window_frame_ac_1",
    "name": "Window Frame Ac 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 16,
    "dims": [
      1.337,
      0.062,
      1.288
    ],
    "url": "/api/client/pack-assets/home__window_frame_ac_1",
    "bytes": 4508
  },
  {
    "id": "home__window_frame_ac_2",
    "name": "Window Frame Ac 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.107,
      0.062,
      1.594
    ],
    "url": "/api/client/pack-assets/home__window_frame_ac_2",
    "bytes": 5072
  },
  {
    "id": "home__window_frame_ac_3",
    "name": "Window Frame Ac 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 16,
    "dims": [
      1.107,
      0.062,
      1.594
    ],
    "url": "/api/client/pack-assets/home__window_frame_ac_3",
    "bytes": 4508
  },
  {
    "id": "home__window_frame_ac_4",
    "name": "Window Frame Ac 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.107,
      0.062,
      1.993
    ],
    "url": "/api/client/pack-assets/home__window_frame_ac_4",
    "bytes": 5068
  },
  {
    "id": "home__window_frame_ac_5",
    "name": "Window Frame Ac 5",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      1.107,
      0.062,
      1.993
    ],
    "url": "/api/client/pack-assets/home__window_frame_ac_5",
    "bytes": 5628
  },
  {
    "id": "home__bathtub",
    "name": "Bathtub",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 124,
    "dims": [
      0.942,
      2.024,
      0.597
    ],
    "url": "/api/client/pack-assets/home__bathtub",
    "bytes": 8340
  },
  {
    "id": "home__faucet_1",
    "name": "Faucet 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 50,
    "dims": [
      0.105,
      0.214,
      0.113
    ],
    "url": "/api/client/pack-assets/home__faucet_1",
    "bytes": 6748
  },
  {
    "id": "home__faucet_2",
    "name": "Faucet 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 240,
    "dims": [
      0.094,
      0.165,
      0.227
    ],
    "url": "/api/client/pack-assets/home__faucet_2",
    "bytes": 10104
  },
  {
    "id": "home__faucet_3",
    "name": "Faucet 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 272,
    "dims": [
      0.083,
      0.18,
      0.332
    ],
    "url": "/api/client/pack-assets/home__faucet_3",
    "bytes": 11060
  },
  {
    "id": "home__faucet_ac_1_base",
    "name": "Faucet Ac 1 - Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 62,
    "dims": [
      0.063,
      0.063,
      0.073
    ],
    "url": "/api/client/pack-assets/home__faucet_ac_1_base",
    "bytes": 6452
  },
  {
    "id": "home__faucet_ac_1_top",
    "name": "Faucet Ac 1 - Top",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 28,
    "dims": [
      0.035,
      0.097,
      0.016
    ],
    "url": "/api/client/pack-assets/home__faucet_ac_1_top",
    "bytes": 5092
  },
  {
    "id": "home__faucet_ac_2_base",
    "name": "Faucet Ac 2 - Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 106,
    "dims": [
      0.063,
      0.063,
      0.056
    ],
    "url": "/api/client/pack-assets/home__faucet_ac_2_base",
    "bytes": 7360
  },
  {
    "id": "home__faucet_ac_2_top",
    "name": "Faucet Ac 2 - Top",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 564,
    "dims": [
      0.105,
      0.106,
      0.027
    ],
    "url": "/api/client/pack-assets/home__faucet_ac_2_top",
    "bytes": 23940
  },
  {
    "id": "home__faucet_ac_3_top",
    "name": "Faucet Ac 3 - Top",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 140,
    "dims": [
      0.074,
      0.064,
      0.054
    ],
    "url": "/api/client/pack-assets/home__faucet_ac_3_top",
    "bytes": 11692
  },
  {
    "id": "home__faucet_ac_4_top",
    "name": "Faucet Ac 4 - Top",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 156,
    "dims": [
      0.07,
      0.07,
      0.055
    ],
    "url": "/api/client/pack-assets/home__faucet_ac_4_top",
    "bytes": 8940
  },
  {
    "id": "home__mirror",
    "name": "Mirror",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 28,
    "dims": [
      0.655,
      0.077,
      0.867
    ],
    "url": "/api/client/pack-assets/home__mirror",
    "bytes": 5072
  },
  {
    "id": "home__mirror_2",
    "name": "Mirror 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 52,
    "dims": [
      0.655,
      0.111,
      1.017
    ],
    "url": "/api/client/pack-assets/home__mirror_2",
    "bytes": 6244
  },
  {
    "id": "home__simple_shower",
    "name": "Simple Shower",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 134,
    "dims": [
      0.503,
      0.579,
      2.052
    ],
    "url": "/api/client/pack-assets/home__simple_shower",
    "bytes": 11172
  },
  {
    "id": "home__toilet",
    "name": "Toilet",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 514,
    "dims": [
      0.481,
      0.711,
      1.108
    ],
    "url": "/api/client/pack-assets/home__toilet",
    "bytes": 17856
  },
  {
    "id": "home__toilet_ac1",
    "name": "Toilet Ac1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 112,
    "dims": [
      0.394,
      0.499,
      0.016
    ],
    "url": "/api/client/pack-assets/home__toilet_ac1",
    "bytes": 5844
  },
  {
    "id": "home__toilet_ac2",
    "name": "Toilet Ac2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 108,
    "dims": [
      0.379,
      0.487,
      0.028
    ],
    "url": "/api/client/pack-assets/home__toilet_ac2",
    "bytes": 5820
  },
  {
    "id": "home__toilet_paper",
    "name": "Toilet Paper",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 184,
    "dims": [
      0.166,
      0.173,
      0.17
    ],
    "url": "/api/client/pack-assets/home__toilet_paper",
    "bytes": 12496
  },
  {
    "id": "home__toilet_paper_base",
    "name": "Toilet Paper Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 112,
    "dims": [
      0.206,
      0.173,
      0.021
    ],
    "url": "/api/client/pack-assets/home__toilet_paper_base",
    "bytes": 6368
  },
  {
    "id": "home__toothbrush",
    "name": "Toothbrush",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 48,
    "dims": [
      0.012,
      0.018,
      0.179
    ],
    "url": "/api/client/pack-assets/home__toothbrush",
    "bytes": 6552
  },
  {
    "id": "home__towel_1",
    "name": "Towel 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 60,
    "dims": [
      0.459,
      0.06,
      0.423
    ],
    "url": "/api/client/pack-assets/home__towel_1",
    "bytes": 6808
  },
  {
    "id": "home__towel_2",
    "name": "Towel 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 124,
    "dims": [
      0.459,
      0.06,
      0.423
    ],
    "url": "/api/client/pack-assets/home__towel_2",
    "bytes": 11292
  },
  {
    "id": "home__towel_base",
    "name": "Towel Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 96,
    "dims": [
      0.565,
      0.084,
      0.021
    ],
    "url": "/api/client/pack-assets/home__towel_base",
    "bytes": 5876
  },
  {
    "id": "home__towel_pile",
    "name": "Towel Pile",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 122,
    "dims": [
      0.436,
      0.431,
      0.21
    ],
    "url": "/api/client/pack-assets/home__towel_pile",
    "bytes": 10964
  },
  {
    "id": "home__washing_product",
    "name": "Washing Product",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Ванна",
    "tris": 342,
    "dims": [
      0.18,
      0.071,
      0.234
    ],
    "url": "/api/client/pack-assets/home__washing_product",
    "bytes": 47596
  },
  {
    "id": "home__box",
    "name": "Box",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.65,
      0.65,
      0.652
    ],
    "url": "/api/client/pack-assets/home__box",
    "bytes": 5064
  },
  {
    "id": "home__box_ac",
    "name": "Box Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 12,
    "dims": [
      0.347,
      0.65,
      0.006
    ],
    "url": "/api/client/pack-assets/home__box_ac",
    "bytes": 4208
  },
  {
    "id": "home__mailbox",
    "name": "Mailbox",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 172,
    "dims": [
      0.488,
      0.508,
      1.145
    ],
    "url": "/api/client/pack-assets/home__mailbox",
    "bytes": 16060
  },
  {
    "id": "home__mailbox_2",
    "name": "Mailbox 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 584,
    "dims": [
      0.488,
      0.508,
      1.145
    ],
    "url": "/api/client/pack-assets/home__mailbox_2",
    "bytes": 35948
  },
  {
    "id": "home__mailbox_ac",
    "name": "Mailbox Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 100,
    "dims": [
      0.285,
      0.226,
      0.312
    ],
    "url": "/api/client/pack-assets/home__mailbox_ac",
    "bytes": 8912
  },
  {
    "id": "home__painting",
    "name": "Painting",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 44,
    "dims": [
      0.884,
      0.057,
      0.456
    ],
    "url": "/api/client/pack-assets/home__painting",
    "bytes": 207412
  },
  {
    "id": "home__painting_2",
    "name": "Painting 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 100,
    "dims": [
      0.923,
      0.062,
      0.504
    ],
    "url": "/api/client/pack-assets/home__painting_2",
    "bytes": 178444
  },
  {
    "id": "home__painting_3",
    "name": "Painting 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 76,
    "dims": [
      0.921,
      0.047,
      0.475
    ],
    "url": "/api/client/pack-assets/home__painting_3",
    "bytes": 223224
  },
  {
    "id": "home__painting_small_1",
    "name": "Painting Small 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 52,
    "dims": [
      0.252,
      0.061,
      0.252
    ],
    "url": "/api/client/pack-assets/home__painting_small_1",
    "bytes": 208384
  },
  {
    "id": "home__painting_small_2",
    "name": "Painting Small 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 458,
    "dims": [
      0.222,
      0.034,
      0.338
    ],
    "url": "/api/client/pack-assets/home__painting_small_2",
    "bytes": 244488
  },
  {
    "id": "home__painting_small_3",
    "name": "Painting Small 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 234,
    "dims": [
      0.252,
      0.03,
      0.384
    ],
    "url": "/api/client/pack-assets/home__painting_small_3",
    "bytes": 184404
  },
  {
    "id": "home__painting_small_4",
    "name": "Painting Small 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 36,
    "dims": [
      0.291,
      0.023,
      0.291
    ],
    "url": "/api/client/pack-assets/home__painting_small_4",
    "bytes": 220432
  },
  {
    "id": "home__painting_small_5",
    "name": "Painting Small 5",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 46,
    "dims": [
      0.208,
      0.134,
      0.246
    ],
    "url": "/api/client/pack-assets/home__painting_small_5",
    "bytes": 221640
  },
  {
    "id": "home__plant_deco_1",
    "name": "Plant Deco 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 316,
    "dims": [
      0.408,
      0.408,
      0.843
    ],
    "url": "/api/client/pack-assets/home__plant_deco_1",
    "bytes": 13220
  },
  {
    "id": "home__plastic_basket",
    "name": "Plastic Basket",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 220,
    "dims": [
      0.524,
      0.524,
      0.197
    ],
    "url": "/api/client/pack-assets/home__plastic_basket",
    "bytes": 9896
  },
  {
    "id": "home__poster_1",
    "name": "Poster 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 44,
    "dims": [
      0.381,
      0.031,
      0.55
    ],
    "url": "/api/client/pack-assets/home__poster_1",
    "bytes": 21772
  },
  {
    "id": "home__poster_2",
    "name": "Poster 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 76,
    "dims": [
      0.381,
      0.076,
      0.499
    ],
    "url": "/api/client/pack-assets/home__poster_2",
    "bytes": 45612
  },
  {
    "id": "home__rug_1",
    "name": "Rug 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 10,
    "dims": [
      1.0,
      1.0,
      0.006
    ],
    "url": "/api/client/pack-assets/home__rug_1",
    "bytes": 433164
  },
  {
    "id": "home__simple_cereal_box",
    "name": "Simple Cereal Box",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 12,
    "dims": [
      0.192,
      0.067,
      0.287
    ],
    "url": "/api/client/pack-assets/home__simple_cereal_box",
    "bytes": 45040
  },
  {
    "id": "home__simplesmall_box",
    "name": "SimpleSmall Box",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 44,
    "dims": [
      0.296,
      0.169,
      0.109
    ],
    "url": "/api/client/pack-assets/home__simplesmall_box",
    "bytes": 6212
  },
  {
    "id": "home__simplesmall_box_top",
    "name": "SimpleSmall Box Top",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 36,
    "dims": [
      0.31,
      0.184,
      0.023
    ],
    "url": "/api/client/pack-assets/home__simplesmall_box_top",
    "bytes": 5404
  },
  {
    "id": "home__toolbox_base",
    "name": "Toolbox Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 68,
    "dims": [
      0.61,
      0.245,
      0.175
    ],
    "url": "/api/client/pack-assets/home__toolbox_base",
    "bytes": 7380
  },
  {
    "id": "home__toolbox_handle",
    "name": "Toolbox Handle",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 140,
    "dims": [
      0.616,
      0.249,
      0.162
    ],
    "url": "/api/client/pack-assets/home__toolbox_handle",
    "bytes": 10500
  },
  {
    "id": "home__toy_car_1",
    "name": "Toy Car 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 380,
    "dims": [
      0.126,
      0.241,
      0.126
    ],
    "url": "/api/client/pack-assets/home__toy_car_1",
    "bytes": 23332
  },
  {
    "id": "home__toy_car_2",
    "name": "Toy Car 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 412,
    "dims": [
      0.141,
      0.238,
      0.081
    ],
    "url": "/api/client/pack-assets/home__toy_car_2",
    "bytes": 23908
  },
  {
    "id": "home__toy_figure_1",
    "name": "Toy Figure 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 76,
    "dims": [
      0.071,
      0.046,
      0.111
    ],
    "url": "/api/client/pack-assets/home__toy_figure_1",
    "bytes": 8456
  },
  {
    "id": "home__toy_figure_2",
    "name": "Toy Figure 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 104,
    "dims": [
      0.071,
      0.045,
      0.123
    ],
    "url": "/api/client/pack-assets/home__toy_figure_2",
    "bytes": 10416
  },
  {
    "id": "home__toy_figure_3",
    "name": "Toy Figure 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 104,
    "dims": [
      0.061,
      0.04,
      0.117
    ],
    "url": "/api/client/pack-assets/home__toy_figure_3",
    "bytes": 10604
  },
  {
    "id": "home__toy_figure_4",
    "name": "Toy Figure 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 106,
    "dims": [
      0.061,
      0.04,
      0.116
    ],
    "url": "/api/client/pack-assets/home__toy_figure_4",
    "bytes": 10616
  },
  {
    "id": "home__toy_house",
    "name": "Toy House",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 144,
    "dims": [
      0.187,
      0.187,
      0.234
    ],
    "url": "/api/client/pack-assets/home__toy_house",
    "bytes": 12568
  },
  {
    "id": "home__toy_plane",
    "name": "Toy Plane",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 512,
    "dims": [
      0.33,
      0.276,
      0.095
    ],
    "url": "/api/client/pack-assets/home__toy_plane",
    "bytes": 21756
  },
  {
    "id": "home__vase_1",
    "name": "Vase 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 604,
    "dims": [
      0.262,
      0.262,
      0.46
    ],
    "url": "/api/client/pack-assets/home__vase_1",
    "bytes": 20608
  },
  {
    "id": "home__vase_2",
    "name": "Vase 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Декор",
    "tris": 508,
    "dims": [
      0.252,
      0.252,
      0.522
    ],
    "url": "/api/client/pack-assets/home__vase_2",
    "bytes": 17884
  },
  {
    "id": "home__air_conditioner",
    "name": "Air Conditioner",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 84,
    "dims": [
      1.111,
      0.28,
      0.263
    ],
    "url": "/api/client/pack-assets/home__air_conditioner",
    "bytes": 7992
  },
  {
    "id": "home__air_conditioner_b",
    "name": "Air Conditioner B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 12,
    "dims": [
      0.945,
      0.065,
      0.075
    ],
    "url": "/api/client/pack-assets/home__air_conditioner_b",
    "bytes": 4224
  },
  {
    "id": "home__big_tree_1",
    "name": "Big Tree 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 118,
    "dims": [
      1.486,
      1.563,
      6.189
    ],
    "url": "/api/client/pack-assets/home__big_tree_1",
    "bytes": 14072
  },
  {
    "id": "home__big_tree_2",
    "name": "Big Tree 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 118,
    "dims": [
      1.522,
      1.562,
      5.997
    ],
    "url": "/api/client/pack-assets/home__big_tree_2",
    "bytes": 13944
  },
  {
    "id": "home__bush",
    "name": "Bush",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 64,
    "dims": [
      0.783,
      0.771,
      0.551
    ],
    "url": "/api/client/pack-assets/home__bush",
    "bytes": 9896
  },
  {
    "id": "home__crayon",
    "name": "Crayon",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 60,
    "dims": [
      0.011,
      0.011,
      0.092
    ],
    "url": "/api/client/pack-assets/home__crayon",
    "bytes": 7324
  },
  {
    "id": "home__glass_empty",
    "name": "Glass Empty",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 124,
    "dims": [
      0.085,
      0.085,
      0.155
    ],
    "url": "/api/client/pack-assets/home__glass_empty",
    "bytes": 7712
  },
  {
    "id": "home__glass_empty_alt",
    "name": "Glass Empty (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 380,
    "dims": [
      0.085,
      0.085,
      0.173
    ],
    "url": "/api/client/pack-assets/home__glass_empty_alt",
    "bytes": 14320
  },
  {
    "id": "home__glass_filled",
    "name": "Glass Filled",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 124,
    "dims": [
      0.085,
      0.085,
      0.155
    ],
    "url": "/api/client/pack-assets/home__glass_filled",
    "bytes": 8228
  },
  {
    "id": "home__glass_filled_alt",
    "name": "Glass Filled (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 284,
    "dims": [
      0.085,
      0.085,
      0.173
    ],
    "url": "/api/client/pack-assets/home__glass_filled_alt",
    "bytes": 12368
  },
  {
    "id": "home__hair_brush",
    "name": "Hair Brush",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 120,
    "dims": [
      0.049,
      0.227,
      0.025
    ],
    "url": "/api/client/pack-assets/home__hair_brush",
    "bytes": 9868
  },
  {
    "id": "home__hammer",
    "name": "Hammer",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 346,
    "dims": [
      0.153,
      0.364,
      0.031
    ],
    "url": "/api/client/pack-assets/home__hammer",
    "bytes": 19604
  },
  {
    "id": "home__modern_shelves",
    "name": "Modern Shelves",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 166,
    "dims": [
      1.245,
      0.276,
      1.562
    ],
    "url": "/api/client/pack-assets/home__modern_shelves",
    "bytes": 12196
  },
  {
    "id": "home__outside_umbrella",
    "name": "Outside Umbrella",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 370,
    "dims": [
      1.133,
      1.133,
      1.788
    ],
    "url": "/api/client/pack-assets/home__outside_umbrella",
    "bytes": 22132
  },
  {
    "id": "home__pen",
    "name": "Pen",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 140,
    "dims": [
      0.008,
      0.008,
      0.133
    ],
    "url": "/api/client/pack-assets/home__pen",
    "bytes": 11896
  },
  {
    "id": "home__perfume_1",
    "name": "Perfume 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 134,
    "dims": [
      0.063,
      0.063,
      0.218
    ],
    "url": "/api/client/pack-assets/home__perfume_1",
    "bytes": 8412
  },
  {
    "id": "home__perfume_2",
    "name": "Perfume 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 48,
    "dims": [
      0.078,
      0.078,
      0.197
    ],
    "url": "/api/client/pack-assets/home__perfume_2",
    "bytes": 6740
  },
  {
    "id": "home__perfume_acc",
    "name": "Perfume Acc",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 114,
    "dims": [
      0.027,
      0.031,
      0.034
    ],
    "url": "/api/client/pack-assets/home__perfume_acc",
    "bytes": 7468
  },
  {
    "id": "home__printer",
    "name": "Printer",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 332,
    "dims": [
      0.733,
      0.45,
      0.322
    ],
    "url": "/api/client/pack-assets/home__printer",
    "bytes": 14716
  },
  {
    "id": "home__printer_acc1",
    "name": "Printer Acc1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 28,
    "dims": [
      0.572,
      0.071,
      0.163
    ],
    "url": "/api/client/pack-assets/home__printer_acc1",
    "bytes": 5084
  },
  {
    "id": "home__printer_acc2",
    "name": "Printer Acc2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 76,
    "dims": [
      0.696,
      0.381,
      0.018
    ],
    "url": "/api/client/pack-assets/home__printer_acc2",
    "bytes": 5948
  },
  {
    "id": "home__puff",
    "name": "Puff",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 480,
    "dims": [
      0.833,
      0.8,
      0.666
    ],
    "url": "/api/client/pack-assets/home__puff",
    "bytes": 28208
  },
  {
    "id": "home__rock_1",
    "name": "Rock 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 28,
    "dims": [
      0.38,
      0.452,
      0.172
    ],
    "url": "/api/client/pack-assets/home__rock_1",
    "bytes": 6032
  },
  {
    "id": "home__rock_2",
    "name": "Rock 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 18,
    "dims": [
      0.261,
      0.282,
      0.125
    ],
    "url": "/api/client/pack-assets/home__rock_2",
    "bytes": 5076
  },
  {
    "id": "home__rock_3",
    "name": "Rock 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 14,
    "dims": [
      0.432,
      0.285,
      0.103
    ],
    "url": "/api/client/pack-assets/home__rock_3",
    "bytes": 4664
  },
  {
    "id": "home__rock_path_1",
    "name": "Rock Path 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 16,
    "dims": [
      0.275,
      0.213,
      0.032
    ],
    "url": "/api/client/pack-assets/home__rock_path_1",
    "bytes": 4432
  },
  {
    "id": "home__rock_path_2",
    "name": "Rock Path 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 16,
    "dims": [
      0.257,
      0.213,
      0.032
    ],
    "url": "/api/client/pack-assets/home__rock_path_2",
    "bytes": 4432
  },
  {
    "id": "home__rock_path_3",
    "name": "Rock Path 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 16,
    "dims": [
      0.311,
      0.206,
      0.032
    ],
    "url": "/api/client/pack-assets/home__rock_path_3",
    "bytes": 4428
  },
  {
    "id": "home__rock_path_4",
    "name": "Rock Path 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 16,
    "dims": [
      0.252,
      0.278,
      0.032
    ],
    "url": "/api/client/pack-assets/home__rock_path_4",
    "bytes": 4432
  },
  {
    "id": "home__screwdriver_1",
    "name": "Screwdriver 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 168,
    "dims": [
      0.025,
      0.252,
      0.025
    ],
    "url": "/api/client/pack-assets/home__screwdriver_1",
    "bytes": 14776
  },
  {
    "id": "home__screwdriver_2",
    "name": "Screwdriver 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 142,
    "dims": [
      0.025,
      0.27,
      0.025
    ],
    "url": "/api/client/pack-assets/home__screwdriver_2",
    "bytes": 13080
  },
  {
    "id": "home__separator",
    "name": "Separator",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 226,
    "dims": [
      1.199,
      0.535,
      2.0
    ],
    "url": "/api/client/pack-assets/home__separator",
    "bytes": 513700
  },
  {
    "id": "home__simple_hot_cake",
    "name": "Simple Hot Cake",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 92,
    "dims": [
      0.126,
      0.126,
      0.014
    ],
    "url": "/api/client/pack-assets/home__simple_hot_cake",
    "bytes": 8044
  },
  {
    "id": "home__simple_spatula",
    "name": "Simple Spatula",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 70,
    "dims": [
      0.059,
      0.189,
      0.01
    ],
    "url": "/api/client/pack-assets/home__simple_spatula",
    "bytes": 7784
  },
  {
    "id": "home__sink",
    "name": "Sink",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 289,
    "dims": [
      0.907,
      0.654,
      0.949
    ],
    "url": "/api/client/pack-assets/home__sink",
    "bytes": 15348
  },
  {
    "id": "home__soap",
    "name": "Soap",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 156,
    "dims": [
      0.05,
      0.073,
      0.023
    ],
    "url": "/api/client/pack-assets/home__soap",
    "bytes": 7764
  },
  {
    "id": "home__soap_dispenser_acc",
    "name": "Soap Dispenser Acc",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 114,
    "dims": [
      0.031,
      0.061,
      0.049
    ],
    "url": "/api/client/pack-assets/home__soap_dispenser_acc",
    "bytes": 7480
  },
  {
    "id": "home__soap_dispenser_base",
    "name": "Soap Dispenser Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 60,
    "dims": [
      0.084,
      0.084,
      0.165
    ],
    "url": "/api/client/pack-assets/home__soap_dispenser_base",
    "bytes": 5804
  },
  {
    "id": "home__stray_1",
    "name": "Stray 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 28,
    "dims": [
      0.488,
      0.197,
      0.026
    ],
    "url": "/api/client/pack-assets/home__stray_1",
    "bytes": 5072
  },
  {
    "id": "home__stray_2",
    "name": "Stray 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 68,
    "dims": [
      0.488,
      0.197,
      0.037
    ],
    "url": "/api/client/pack-assets/home__stray_2",
    "bytes": 6852
  },
  {
    "id": "home__stray_3",
    "name": "Stray 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 28,
    "dims": [
      0.488,
      0.279,
      0.026
    ],
    "url": "/api/client/pack-assets/home__stray_3",
    "bytes": 5076
  },
  {
    "id": "home__switch",
    "name": "Switch",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Дім",
    "tris": 54,
    "dims": [
      0.166,
      0.064,
      0.269
    ],
    "url": "/api/client/pack-assets/home__switch",
    "bytes": 6640
  },
  {
    "id": "home__calculator",
    "name": "Calculator",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 378,
    "dims": [
      0.156,
      0.28,
      0.052
    ],
    "url": "/api/client/pack-assets/home__calculator",
    "bytes": 28572
  },
  {
    "id": "home__controller_ac",
    "name": "Controller AC",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 150,
    "dims": [
      0.084,
      0.199,
      0.025
    ],
    "url": "/api/client/pack-assets/home__controller_ac",
    "bytes": 12128
  },
  {
    "id": "home__controller_tv",
    "name": "Controller TV",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 312,
    "dims": [
      0.092,
      0.379,
      0.028
    ],
    "url": "/api/client/pack-assets/home__controller_tv",
    "bytes": 24404
  },
  {
    "id": "home__laptop_base",
    "name": "Laptop Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 232,
    "dims": [
      0.483,
      0.36,
      0.038
    ],
    "url": "/api/client/pack-assets/home__laptop_base",
    "bytes": 18416
  },
  {
    "id": "home__laptop_screen",
    "name": "Laptop Screen",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 54,
    "dims": [
      0.483,
      0.35,
      0.018
    ],
    "url": "/api/client/pack-assets/home__laptop_screen",
    "bytes": 32356
  },
  {
    "id": "home__radio",
    "name": "Radio",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 344,
    "dims": [
      0.561,
      0.249,
      0.262
    ],
    "url": "/api/client/pack-assets/home__radio",
    "bytes": 24000
  },
  {
    "id": "home__smartphone_1",
    "name": "Smartphone 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 50,
    "dims": [
      0.105,
      0.217,
      0.014
    ],
    "url": "/api/client/pack-assets/home__smartphone_1",
    "bytes": 52476
  },
  {
    "id": "home__smartphone_2",
    "name": "Smartphone 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 98,
    "dims": [
      0.105,
      0.216,
      0.014
    ],
    "url": "/api/client/pack-assets/home__smartphone_2",
    "bytes": 54188
  },
  {
    "id": "home__tv_1",
    "name": "TV 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 72,
    "dims": [
      0.909,
      0.153,
      0.617
    ],
    "url": "/api/client/pack-assets/home__tv_1",
    "bytes": 153296
  },
  {
    "id": "home__wifi",
    "name": "Wifi",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Електроніка",
    "tris": 206,
    "dims": [
      0.04,
      0.129,
      0.18
    ],
    "url": "/api/client/pack-assets/home__wifi",
    "bytes": 15748
  },
  {
    "id": "home__bread",
    "name": "Bread",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 110,
    "dims": [
      0.184,
      0.126,
      0.124
    ],
    "url": "/api/client/pack-assets/home__bread",
    "bytes": 9988
  },
  {
    "id": "home__bread_slice",
    "name": "Bread Slice",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 72,
    "dims": [
      0.018,
      0.126,
      0.124
    ],
    "url": "/api/client/pack-assets/home__bread_slice",
    "bytes": 7404
  },
  {
    "id": "home__coffee_machine",
    "name": "Coffee Machine",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 416,
    "dims": [
      0.288,
      0.288,
      0.366
    ],
    "url": "/api/client/pack-assets/home__coffee_machine",
    "bytes": 16520
  },
  {
    "id": "home__coffee_table",
    "name": "Coffee Table",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 74,
    "dims": [
      1.469,
      0.6,
      0.535
    ],
    "url": "/api/client/pack-assets/home__coffee_table",
    "bytes": 8308
  },
  {
    "id": "home__counter_connected",
    "name": "Counter Connected",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 83,
    "dims": [
      1.0,
      0.654,
      0.949
    ],
    "url": "/api/client/pack-assets/home__counter_connected",
    "bytes": 7928
  },
  {
    "id": "home__counter_connected_b",
    "name": "Counter Connected - B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 87,
    "dims": [
      1.0,
      0.991,
      0.949
    ],
    "url": "/api/client/pack-assets/home__counter_connected_b",
    "bytes": 8148
  },
  {
    "id": "home__counter_connected_sink",
    "name": "Counter Connected - Sink",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 192,
    "dims": [
      1.0,
      0.654,
      0.949
    ],
    "url": "/api/client/pack-assets/home__counter_connected_sink",
    "bytes": 14480
  },
  {
    "id": "home__counter_drawer",
    "name": "Counter Drawer",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 126,
    "dims": [
      0.455,
      0.566,
      0.192
    ],
    "url": "/api/client/pack-assets/home__counter_drawer",
    "bytes": 8500
  },
  {
    "id": "home__counter_separated",
    "name": "Counter separated",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 107,
    "dims": [
      1.047,
      0.668,
      0.949
    ],
    "url": "/api/client/pack-assets/home__counter_separated",
    "bytes": 9736
  },
  {
    "id": "home__cup_empty",
    "name": "Cup Empty",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 180,
    "dims": [
      0.167,
      0.113,
      0.117
    ],
    "url": "/api/client/pack-assets/home__cup_empty",
    "bytes": 29308
  },
  {
    "id": "home__cup_filled",
    "name": "Cup Filled",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 180,
    "dims": [
      0.167,
      0.113,
      0.117
    ],
    "url": "/api/client/pack-assets/home__cup_filled",
    "bytes": 29308
  },
  {
    "id": "home__cutting_board",
    "name": "Cutting Board",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 220,
    "dims": [
      0.315,
      0.184,
      0.018
    ],
    "url": "/api/client/pack-assets/home__cutting_board",
    "bytes": 14504
  },
  {
    "id": "home__dryer_machine",
    "name": "Dryer Machine",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 496,
    "dims": [
      0.864,
      0.74,
      0.962
    ],
    "url": "/api/client/pack-assets/home__dryer_machine",
    "bytes": 30432
  },
  {
    "id": "home__dryer_machine_ac",
    "name": "Dryer Machine Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 12,
    "dims": [
      0.648,
      0.63,
      0.023
    ],
    "url": "/api/client/pack-assets/home__dryer_machine_ac",
    "bytes": 4224
  },
  {
    "id": "home__flower_pot_ac",
    "name": "Flower Pot Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 36,
    "dims": [
      0.163,
      0.164,
      0.027
    ],
    "url": "/api/client/pack-assets/home__flower_pot_ac",
    "bytes": 4880
  },
  {
    "id": "home__fork_simple",
    "name": "Fork Simple",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 240,
    "dims": [
      0.032,
      0.229,
      0.009
    ],
    "url": "/api/client/pack-assets/home__fork_simple",
    "bytes": 18400
  },
  {
    "id": "home__fridge",
    "name": "Fridge",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 96,
    "dims": [
      0.928,
      0.724,
      1.9
    ],
    "url": "/api/client/pack-assets/home__fridge",
    "bytes": 8816
  },
  {
    "id": "home__kitchen_knob",
    "name": "Kitchen Knob",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 92,
    "dims": [
      0.078,
      0.078,
      0.073
    ],
    "url": "/api/client/pack-assets/home__kitchen_knob",
    "bytes": 7040
  },
  {
    "id": "home__kitchen_knob_001",
    "name": "Kitchen Knob 001",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 92,
    "dims": [
      0.078,
      0.078,
      0.073
    ],
    "url": "/api/client/pack-assets/home__kitchen_knob_001",
    "bytes": 7048
  },
  {
    "id": "home__kitchen_knob_002",
    "name": "Kitchen Knob 002",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 92,
    "dims": [
      0.078,
      0.078,
      0.073
    ],
    "url": "/api/client/pack-assets/home__kitchen_knob_002",
    "bytes": 7048
  },
  {
    "id": "home__kitchen_knob_003",
    "name": "Kitchen Knob 003",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 92,
    "dims": [
      0.078,
      0.078,
      0.073
    ],
    "url": "/api/client/pack-assets/home__kitchen_knob_003",
    "bytes": 7048
  },
  {
    "id": "home__knife_big",
    "name": "Knife Big",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 136,
    "dims": [
      0.042,
      0.35,
      0.013
    ],
    "url": "/api/client/pack-assets/home__knife_big",
    "bytes": 11432
  },
  {
    "id": "home__knife_med",
    "name": "Knife Med",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 140,
    "dims": [
      0.04,
      0.263,
      0.019
    ],
    "url": "/api/client/pack-assets/home__knife_med",
    "bytes": 11460
  },
  {
    "id": "home__knife_simple",
    "name": "Knife Simple",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 96,
    "dims": [
      0.021,
      0.229,
      0.009
    ],
    "url": "/api/client/pack-assets/home__knife_simple",
    "bytes": 9216
  },
  {
    "id": "home__microwave",
    "name": "Microwave",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 266,
    "dims": [
      0.725,
      0.506,
      0.472
    ],
    "url": "/api/client/pack-assets/home__microwave",
    "bytes": 20136
  },
  {
    "id": "home__oven",
    "name": "Oven",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 446,
    "dims": [
      0.864,
      0.666,
      1.011
    ],
    "url": "/api/client/pack-assets/home__oven",
    "bytes": 29348
  },
  {
    "id": "home__oven_grill_stray",
    "name": "Oven Grill Stray",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 432,
    "dims": [
      0.781,
      0.472,
      0.017
    ],
    "url": "/api/client/pack-assets/home__oven_grill_stray",
    "bytes": 29544
  },
  {
    "id": "home__oven_stray",
    "name": "Oven Stray",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 44,
    "dims": [
      0.772,
      0.526,
      0.013
    ],
    "url": "/api/client/pack-assets/home__oven_stray",
    "bytes": 5688
  },
  {
    "id": "home__plate_big",
    "name": "Plate Big",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 140,
    "dims": [
      0.375,
      0.375,
      0.048
    ],
    "url": "/api/client/pack-assets/home__plate_big",
    "bytes": 7292
  },
  {
    "id": "home__plate_small",
    "name": "Plate Small",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 140,
    "dims": [
      0.256,
      0.256,
      0.018
    ],
    "url": "/api/client/pack-assets/home__plate_small",
    "bytes": 7292
  },
  {
    "id": "home__simple_coffee",
    "name": "Simple Coffee",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 352,
    "dims": [
      0.148,
      0.184,
      0.154
    ],
    "url": "/api/client/pack-assets/home__simple_coffee",
    "bytes": 14180
  },
  {
    "id": "home__simple_coffee_glass",
    "name": "Simple Coffee Glass",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 56,
    "dims": [
      0.148,
      0.152,
      0.109
    ],
    "url": "/api/client/pack-assets/home__simple_coffee_glass",
    "bytes": 5076
  },
  {
    "id": "home__simple_coffee_handle",
    "name": "Simple Coffee Handle",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 294,
    "dims": [
      0.148,
      0.184,
      0.154
    ],
    "url": "/api/client/pack-assets/home__simple_coffee_handle",
    "bytes": 12532
  },
  {
    "id": "home__simple_milk_box",
    "name": "Simple Milk Box",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 100,
    "dims": [
      0.079,
      0.079,
      0.255
    ],
    "url": "/api/client/pack-assets/home__simple_milk_box",
    "bytes": 12508
  },
  {
    "id": "home__simple_pan",
    "name": "Simple Pan",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 204,
    "dims": [
      0.366,
      0.233,
      0.029
    ],
    "url": "/api/client/pack-assets/home__simple_pan",
    "bytes": 12228
  },
  {
    "id": "home__small_flower_pot",
    "name": "Small Flower Pot",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 28,
    "dims": [
      0.146,
      0.147,
      0.132
    ],
    "url": "/api/client/pack-assets/home__small_flower_pot",
    "bytes": 5092
  },
  {
    "id": "home__spoon_simple",
    "name": "Spoon Simple",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 230,
    "dims": [
      0.04,
      0.227,
      0.012
    ],
    "url": "/api/client/pack-assets/home__spoon_simple",
    "bytes": 13924
  },
  {
    "id": "home__toaster",
    "name": "Toaster",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 268,
    "dims": [
      0.255,
      0.151,
      0.139
    ],
    "url": "/api/client/pack-assets/home__toaster",
    "bytes": 17408
  },
  {
    "id": "home__washing_machine",
    "name": "Washing Machine",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 188,
    "dims": [
      0.864,
      0.77,
      0.952
    ],
    "url": "/api/client/pack-assets/home__washing_machine",
    "bytes": 14248
  },
  {
    "id": "home__washing_machine_ac",
    "name": "Washing Machine Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Кухня",
    "tris": 128,
    "dims": [
      0.647,
      0.049,
      0.647
    ],
    "url": "/api/client/pack-assets/home__washing_machine_ac",
    "bytes": 8264
  },
  {
    "id": "home__bed_1_ac",
    "name": "Bed 1 Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 60,
    "dims": [
      1.173,
      2.439,
      0.246
    ],
    "url": "/api/client/pack-assets/home__bed_1_ac",
    "bytes": 6036
  },
  {
    "id": "home__bed_1_sheets",
    "name": "Bed 1 Sheets",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 348,
    "dims": [
      1.301,
      1.987,
      0.502
    ],
    "url": "/api/client/pack-assets/home__bed_1_sheets",
    "bytes": 523140
  },
  {
    "id": "home__bed_1_sheets_alt",
    "name": "Bed 1 Sheets (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 268,
    "dims": [
      1.304,
      0.948,
      0.539
    ],
    "url": "/api/client/pack-assets/home__bed_1_sheets_alt",
    "bytes": 517872
  },
  {
    "id": "home__bed_2_ac",
    "name": "Bed 2 Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 60,
    "dims": [
      2.076,
      2.439,
      0.246
    ],
    "url": "/api/client/pack-assets/home__bed_2_ac",
    "bytes": 6036
  },
  {
    "id": "home__bed_2_sheets",
    "name": "Bed 2 Sheets",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 348,
    "dims": [
      2.33,
      1.987,
      0.502
    ],
    "url": "/api/client/pack-assets/home__bed_2_sheets",
    "bytes": 523268
  },
  {
    "id": "home__bed_2_sheets_alt",
    "name": "Bed 2 Sheets (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 268,
    "dims": [
      2.335,
      0.948,
      0.539
    ],
    "url": "/api/client/pack-assets/home__bed_2_sheets_alt",
    "bytes": 517808
  },
  {
    "id": "home__bed_ac_1",
    "name": "Bed Ac 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 216,
    "dims": [
      1.099,
      0.065,
      0.996
    ],
    "url": "/api/client/pack-assets/home__bed_ac_1",
    "bytes": 13704
  },
  {
    "id": "home__bed_ac_2",
    "name": "Bed Ac 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 248,
    "dims": [
      1.848,
      0.065,
      0.996
    ],
    "url": "/api/client/pack-assets/home__bed_ac_2",
    "bytes": 15944
  },
  {
    "id": "home__bed_ac_2_alt",
    "name": "Bed Ac 2 (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 200,
    "dims": [
      2.212,
      0.12,
      1.085
    ],
    "url": "/api/client/pack-assets/home__bed_ac_2_alt",
    "bytes": 15472
  },
  {
    "id": "home__bed_base_1_1",
    "name": "Bed Base 1 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 570,
    "dims": [
      1.211,
      2.513,
      0.354
    ],
    "url": "/api/client/pack-assets/home__bed_base_1_1",
    "bytes": 41888
  },
  {
    "id": "home__bed_base_1_2",
    "name": "Bed Base 1 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 570,
    "dims": [
      2.113,
      2.513,
      0.354
    ],
    "url": "/api/client/pack-assets/home__bed_base_1_2",
    "bytes": 41888
  },
  {
    "id": "home__bed_base_2_1",
    "name": "Bed Base 2 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 196,
    "dims": [
      1.205,
      2.5,
      0.354
    ],
    "url": "/api/client/pack-assets/home__bed_base_2_1",
    "bytes": 14520
  },
  {
    "id": "home__bed_base_2_2",
    "name": "Bed Base 2 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 196,
    "dims": [
      2.107,
      2.5,
      0.354
    ],
    "url": "/api/client/pack-assets/home__bed_base_2_2",
    "bytes": 14520
  },
  {
    "id": "home__bed_table",
    "name": "Bed Table",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 174,
    "dims": [
      0.715,
      0.773,
      0.974
    ],
    "url": "/api/client/pack-assets/home__bed_table",
    "bytes": 14476
  },
  {
    "id": "home__bed_table_ac",
    "name": "Bed Table Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 136,
    "dims": [
      0.428,
      0.693,
      0.223
    ],
    "url": "/api/client/pack-assets/home__bed_table_ac",
    "bytes": 9388
  },
  {
    "id": "home__book",
    "name": "Book",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 80,
    "dims": [
      0.066,
      0.273,
      0.334
    ],
    "url": "/api/client/pack-assets/home__book",
    "bytes": 8080
  },
  {
    "id": "home__book_open",
    "name": "Book Open",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 100,
    "dims": [
      0.566,
      0.334,
      0.051
    ],
    "url": "/api/client/pack-assets/home__book_open",
    "bytes": 8656
  },
  {
    "id": "home__chair",
    "name": "Chair",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 120,
    "dims": [
      0.577,
      0.522,
      1.299
    ],
    "url": "/api/client/pack-assets/home__chair",
    "bytes": 11776
  },
  {
    "id": "home__chair_2",
    "name": "Chair 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 160,
    "dims": [
      0.577,
      0.521,
      1.13
    ],
    "url": "/api/client/pack-assets/home__chair_2",
    "bytes": 14068
  },
  {
    "id": "home__chair_3",
    "name": "Chair 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 666,
    "dims": [
      0.581,
      0.658,
      1.374
    ],
    "url": "/api/client/pack-assets/home__chair_3",
    "bytes": 21584
  },
  {
    "id": "home__chair_ac",
    "name": "Chair Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 296,
    "dims": [
      0.577,
      0.504,
      0.064
    ],
    "url": "/api/client/pack-assets/home__chair_ac",
    "bytes": 9956
  },
  {
    "id": "home__chair_outside",
    "name": "Chair Outside",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 584,
    "dims": [
      0.597,
      0.598,
      1.142
    ],
    "url": "/api/client/pack-assets/home__chair_outside",
    "bytes": 20940
  },
  {
    "id": "home__dining_table",
    "name": "Dining Table",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 566,
    "dims": [
      2.716,
      1.021,
      0.997
    ],
    "url": "/api/client/pack-assets/home__dining_table",
    "bytes": 40968
  },
  {
    "id": "home__drawer_1",
    "name": "Drawer 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 220,
    "dims": [
      1.0,
      0.6,
      2.475
    ],
    "url": "/api/client/pack-assets/home__drawer_1",
    "bytes": 13884
  },
  {
    "id": "home__drawer_1_small",
    "name": "Drawer 1 Small",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 110,
    "dims": [
      1.0,
      0.6,
      1.796
    ],
    "url": "/api/client/pack-assets/home__drawer_1_small",
    "bytes": 9552
  },
  {
    "id": "home__drawer_2_old",
    "name": "Drawer 2 Old",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 218,
    "dims": [
      1.125,
      0.632,
      1.847
    ],
    "url": "/api/client/pack-assets/home__drawer_2_old",
    "bytes": 17304
  },
  {
    "id": "home__drawer_a",
    "name": "Drawer A",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      1.477,
      0.698,
      0.951
    ],
    "url": "/api/client/pack-assets/home__drawer_a",
    "bytes": 9048
  },
  {
    "id": "home__drawer_a_ac",
    "name": "Drawer A Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 54,
    "dims": [
      1.257,
      0.666,
      0.241
    ],
    "url": "/api/client/pack-assets/home__drawer_a_ac",
    "bytes": 6648
  },
  {
    "id": "home__drawer_ac_1",
    "name": "Drawer Ac 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 84,
    "dims": [
      0.93,
      0.589,
      0.209
    ],
    "url": "/api/client/pack-assets/home__drawer_ac_1",
    "bytes": 8052
  },
  {
    "id": "home__drawer_ac_1_small",
    "name": "Drawer Ac 1 Small",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 64,
    "dims": [
      0.561,
      0.589,
      0.209
    ],
    "url": "/api/client/pack-assets/home__drawer_ac_1_small",
    "bytes": 7300
  },
  {
    "id": "home__drawer_ac_2_old",
    "name": "Drawer Ac 2 Old",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 254,
    "dims": [
      0.536,
      0.638,
      0.201
    ],
    "url": "/api/client/pack-assets/home__drawer_ac_2_old",
    "bytes": 17396
  },
  {
    "id": "home__drawer_ac_3_old",
    "name": "Drawer Ac 3 Old",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 254,
    "dims": [
      0.467,
      0.638,
      0.201
    ],
    "url": "/api/client/pack-assets/home__drawer_ac_3_old",
    "bytes": 17400
  },
  {
    "id": "home__drawer_b",
    "name": "Drawer B",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 302,
    "dims": [
      1.556,
      0.77,
      0.949
    ],
    "url": "/api/client/pack-assets/home__drawer_b",
    "bytes": 17668
  },
  {
    "id": "home__drawer_b_ac",
    "name": "Drawer B Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 414,
    "dims": [
      1.272,
      0.679,
      0.241
    ],
    "url": "/api/client/pack-assets/home__drawer_b_ac",
    "bytes": 15408
  },
  {
    "id": "home__drawer_cabinet",
    "name": "Drawer-Cabinet",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 46,
    "dims": [
      0.6,
      0.6,
      2.024
    ],
    "url": "/api/client/pack-assets/home__drawer_cabinet",
    "bytes": 6348
  },
  {
    "id": "home__drawer_cabinet_alt_ernative",
    "name": "Drawer-Cabinet (alt)ernative",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 58,
    "dims": [
      0.6,
      0.6,
      2.024
    ],
    "url": "/api/client/pack-assets/home__drawer_cabinet_alt_ernative",
    "bytes": 7220
  },
  {
    "id": "home__gamer_chair_ac",
    "name": "Gamer Chair Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 260,
    "dims": [
      0.441,
      0.125,
      0.172
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_ac",
    "bytes": 10708
  },
  {
    "id": "home__gamer_chair_arms",
    "name": "Gamer Chair Arms",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 272,
    "dims": [
      0.729,
      0.248,
      0.163
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_arms",
    "bytes": 21032
  },
  {
    "id": "home__gamer_chair_arms_base",
    "name": "Gamer Chair Arms Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 104,
    "dims": [
      0.687,
      0.077,
      0.224
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_arms_base",
    "bytes": 10236
  },
  {
    "id": "home__gamer_chair_back",
    "name": "Gamer Chair Back",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 1168,
    "dims": [
      0.655,
      0.272,
      0.958
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_back",
    "bytes": 49612
  },
  {
    "id": "home__gamer_chair_base",
    "name": "Gamer Chair Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 494,
    "dims": [
      0.628,
      0.502,
      0.368
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_base",
    "bytes": 22012
  },
  {
    "id": "home__gamer_chair_base_bottom",
    "name": "Gamer Chair Base Bottom",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 210,
    "dims": [
      0.706,
      0.671,
      0.382
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_base_bottom",
    "bytes": 14976
  },
  {
    "id": "home__gamer_chair_wheel",
    "name": "Gamer Chair Wheel",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      0.042,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_wheel",
    "bytes": 8108
  },
  {
    "id": "home__gamer_chair_wheel_002",
    "name": "Gamer Chair Wheel 002",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      0.042,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_wheel_002",
    "bytes": 8124
  },
  {
    "id": "home__gamer_chair_wheel_003",
    "name": "Gamer Chair Wheel 003",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      0.042,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_wheel_003",
    "bytes": 8116
  },
  {
    "id": "home__gamer_chair_wheel_004",
    "name": "Gamer Chair Wheel 004",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      0.042,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_wheel_004",
    "bytes": 8124
  },
  {
    "id": "home__gamer_chair_wheel_005",
    "name": "Gamer Chair Wheel 005",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      0.042,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/home__gamer_chair_wheel_005",
    "bytes": 8124
  },
  {
    "id": "home__outside_sofa",
    "name": "Outside Sofa",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 280,
    "dims": [
      1.85,
      0.771,
      0.648
    ],
    "url": "/api/client/pack-assets/home__outside_sofa",
    "bytes": 12876
  },
  {
    "id": "home__outside_sofa_alt",
    "name": "Outside Sofa (alt)",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 496,
    "dims": [
      1.85,
      0.771,
      0.648
    ],
    "url": "/api/client/pack-assets/home__outside_sofa_alt",
    "bytes": 21864
  },
  {
    "id": "home__pillow_bed",
    "name": "Pillow Bed",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 174,
    "dims": [
      0.835,
      0.382,
      0.195
    ],
    "url": "/api/client/pack-assets/home__pillow_bed",
    "bytes": 12492
  },
  {
    "id": "home__pillow_sofa",
    "name": "Pillow Sofa",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 160,
    "dims": [
      0.5,
      0.412,
      0.237
    ],
    "url": "/api/client/pack-assets/home__pillow_sofa",
    "bytes": 7320
  },
  {
    "id": "home__round_table",
    "name": "Round Table",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 136,
    "dims": [
      1.289,
      1.289,
      0.647
    ],
    "url": "/api/client/pack-assets/home__round_table",
    "bytes": 9896
  },
  {
    "id": "home__simple_book",
    "name": "Simple Book",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 44,
    "dims": [
      0.046,
      0.192,
      0.259
    ],
    "url": "/api/client/pack-assets/home__simple_book",
    "bytes": 6200
  },
  {
    "id": "home__simple_shelf",
    "name": "Simple Shelf",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 40,
    "dims": [
      1.0,
      0.289,
      0.154
    ],
    "url": "/api/client/pack-assets/home__simple_shelf",
    "bytes": 5896
  },
  {
    "id": "home__simple_table_outside",
    "name": "Simple Table Outside",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 96,
    "dims": [
      2.032,
      0.78,
      0.956
    ],
    "url": "/api/client/pack-assets/home__simple_table_outside",
    "bytes": 10124
  },
  {
    "id": "home__simple_table_outside_acc",
    "name": "Simple Table Outside - Acc",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 108,
    "dims": [
      0.769,
      0.717,
      0.026
    ],
    "url": "/api/client/pack-assets/home__simple_table_outside_acc",
    "bytes": 9436
  },
  {
    "id": "home__simple_table_outside_small",
    "name": "Simple Table Outside - Small",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 336,
    "dims": [
      0.832,
      0.78,
      0.922
    ],
    "url": "/api/client/pack-assets/home__simple_table_outside_small",
    "bytes": 20540
  },
  {
    "id": "home__sofa_1",
    "name": "Sofa 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 664,
    "dims": [
      1.849,
      0.899,
      0.918
    ],
    "url": "/api/client/pack-assets/home__sofa_1",
    "bytes": 22148
  },
  {
    "id": "home__sofa_2",
    "name": "Sofa 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 448,
    "dims": [
      1.841,
      0.83,
      0.775
    ],
    "url": "/api/client/pack-assets/home__sofa_2",
    "bytes": 17200
  },
  {
    "id": "home__stool",
    "name": "Stool",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 136,
    "dims": [
      0.595,
      0.595,
      0.762
    ],
    "url": "/api/client/pack-assets/home__stool",
    "bytes": 11932
  },
  {
    "id": "home__table_curved",
    "name": "Table Curved",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 316,
    "dims": [
      1.556,
      0.596,
      0.507
    ],
    "url": "/api/client/pack-assets/home__table_curved",
    "bytes": 17316
  },
  {
    "id": "home__wardrobe",
    "name": "Wardrobe",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Меблі",
    "tris": 66,
    "dims": [
      1.192,
      0.512,
      2.271
    ],
    "url": "/api/client/pack-assets/home__wardrobe",
    "bytes": 7420
  },
  {
    "id": "home__ladder_1",
    "name": "Ladder 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 64,
    "dims": [
      0.448,
      0.061,
      1.5
    ],
    "url": "/api/client/pack-assets/home__ladder_1",
    "bytes": 7848
  },
  {
    "id": "home__ladder_1_base",
    "name": "Ladder 1 Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 84,
    "dims": [
      0.469,
      0.082,
      1.5
    ],
    "url": "/api/client/pack-assets/home__ladder_1_base",
    "bytes": 9256
  },
  {
    "id": "home__ladder_2",
    "name": "Ladder 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 196,
    "dims": [
      0.505,
      0.072,
      1.5
    ],
    "url": "/api/client/pack-assets/home__ladder_2",
    "bytes": 16576
  },
  {
    "id": "home__tape",
    "name": "Tape",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 172,
    "dims": [
      0.129,
      0.127,
      0.042
    ],
    "url": "/api/client/pack-assets/home__tape",
    "bytes": 10552
  },
  {
    "id": "home__tire",
    "name": "Tire",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 256,
    "dims": [
      0.773,
      0.773,
      0.222
    ],
    "url": "/api/client/pack-assets/home__tire",
    "bytes": 19248
  },
  {
    "id": "home__trashbin",
    "name": "TrashBin",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 94,
    "dims": [
      0.29,
      0.353,
      0.532
    ],
    "url": "/api/client/pack-assets/home__trashbin",
    "bytes": 8996
  },
  {
    "id": "home__trashbin_ac",
    "name": "TrashBin Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 68,
    "dims": [
      0.29,
      0.301,
      0.019
    ],
    "url": "/api/client/pack-assets/home__trashbin_ac",
    "bytes": 7632
  },
  {
    "id": "home__wrench",
    "name": "Wrench",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 220,
    "dims": [
      0.411,
      0.108,
      0.045
    ],
    "url": "/api/client/pack-assets/home__wrench",
    "bytes": 14620
  },
  {
    "id": "home__wrench_2",
    "name": "Wrench 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 368,
    "dims": [
      0.328,
      0.059,
      0.017
    ],
    "url": "/api/client/pack-assets/home__wrench_2",
    "bytes": 17692
  },
  {
    "id": "home__wrench_ac",
    "name": "Wrench Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Різне",
    "tris": 34,
    "dims": [
      0.082,
      0.034,
      0.035
    ],
    "url": "/api/client/pack-assets/home__wrench_ac",
    "bytes": 5436
  },
  {
    "id": "home__blinds_closed",
    "name": "Blinds Closed",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 266,
    "dims": [
      1.732,
      0.208,
      1.755
    ],
    "url": "/api/client/pack-assets/home__blinds_closed",
    "bytes": 21756
  },
  {
    "id": "home__blinds_open",
    "name": "Blinds Open",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 98,
    "dims": [
      1.732,
      0.208,
      0.379
    ],
    "url": "/api/client/pack-assets/home__blinds_open",
    "bytes": 9988
  },
  {
    "id": "home__ceiling_fan_a",
    "name": "Ceiling Fan A",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 320,
    "dims": [
      1.751,
      1.748,
      0.014
    ],
    "url": "/api/client/pack-assets/home__ceiling_fan_a",
    "bytes": 17088
  },
  {
    "id": "home__ceiling_fan_base",
    "name": "Ceiling Fan Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 528,
    "dims": [
      0.237,
      0.231,
      0.249
    ],
    "url": "/api/client/pack-assets/home__ceiling_fan_base",
    "bytes": 19372
  },
  {
    "id": "home__ceiling_lamp_1",
    "name": "Ceiling Lamp 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 92,
    "dims": [
      0.092,
      0.092,
      0.119
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_1",
    "bytes": 7224
  },
  {
    "id": "home__ceiling_lamp_1_base",
    "name": "Ceiling Lamp 1 Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 54,
    "dims": [
      0.107,
      0.103,
      0.066
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_1_base",
    "bytes": 6152
  },
  {
    "id": "home__ceiling_lamp_1_base_clone",
    "name": "Ceiling Lamp 1 Base Clone",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 54,
    "dims": [
      0.107,
      0.103,
      0.066
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_1_base_clone",
    "bytes": 6164
  },
  {
    "id": "home__ceiling_lamp_1_clone",
    "name": "Ceiling Lamp 1 Clone",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 92,
    "dims": [
      0.092,
      0.092,
      0.119
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_1_clone",
    "bytes": 7236
  },
  {
    "id": "home__ceiling_lamp_1_main_base",
    "name": "Ceiling Lamp 1 Main Base",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 10,
    "dims": [
      0.275,
      0.123,
      0.069
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_1_main_base",
    "bytes": 4100
  },
  {
    "id": "home__ceiling_lamp_2",
    "name": "Ceiling Lamp 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 270,
    "dims": [
      0.332,
      0.332,
      0.158
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_2",
    "bytes": 13940
  },
  {
    "id": "home__ceiling_lamp_3",
    "name": "Ceiling Lamp 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 182,
    "dims": [
      0.336,
      0.336,
      0.266
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_3",
    "bytes": 11396
  },
  {
    "id": "home__ceiling_lamp_4",
    "name": "Ceiling Lamp 4",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 188,
    "dims": [
      0.216,
      0.216,
      0.092
    ],
    "url": "/api/client/pack-assets/home__ceiling_lamp_4",
    "bytes": 10616
  },
  {
    "id": "home__curtains_ac",
    "name": "Curtains Ac",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 84,
    "dims": [
      1.796,
      0.087,
      0.087
    ],
    "url": "/api/client/pack-assets/home__curtains_ac",
    "bytes": 8496
  },
  {
    "id": "home__lamp_1",
    "name": "Lamp 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 276,
    "dims": [
      0.354,
      0.354,
      1.619
    ],
    "url": "/api/client/pack-assets/home__lamp_1",
    "bytes": 13228
  },
  {
    "id": "home__lamp_2",
    "name": "Lamp 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 1422,
    "dims": [
      0.354,
      0.354,
      1.619
    ],
    "url": "/api/client/pack-assets/home__lamp_2",
    "bytes": 46352
  },
  {
    "id": "home__lamp_3",
    "name": "Lamp 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 324,
    "dims": [
      0.154,
      0.154,
      0.943
    ],
    "url": "/api/client/pack-assets/home__lamp_3",
    "bytes": 15564
  },
  {
    "id": "home__simple_curtains_closed",
    "name": "Simple Curtains Closed",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 216,
    "dims": [
      1.783,
      0.215,
      1.68
    ],
    "url": "/api/client/pack-assets/home__simple_curtains_closed",
    "bytes": 18212
  },
  {
    "id": "home__simple_curtains_open",
    "name": "Simple Curtains Open",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 178,
    "dims": [
      0.445,
      0.225,
      1.706
    ],
    "url": "/api/client/pack-assets/home__simple_curtains_open",
    "bytes": 15740
  },
  {
    "id": "home__table_lamp_1",
    "name": "Table Lamp 1",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 260,
    "dims": [
      0.211,
      0.211,
      0.347
    ],
    "url": "/api/client/pack-assets/home__table_lamp_1",
    "bytes": 12376
  },
  {
    "id": "home__table_lamp_2",
    "name": "Table Lamp 2",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 878,
    "dims": [
      0.211,
      0.211,
      0.383
    ],
    "url": "/api/client/pack-assets/home__table_lamp_2",
    "bytes": 30072
  },
  {
    "id": "home__table_lamp_3",
    "name": "Table Lamp 3",
    "pack": "home",
    "packTitle": "Home Set",
    "category": "Світло",
    "tris": 678,
    "dims": [
      0.154,
      0.154,
      0.454
    ],
    "url": "/api/client/pack-assets/home__table_lamp_3",
    "bytes": 24872
  },
  {
    "id": "office__door_a",
    "name": "Door_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      0.966,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/office__door_a",
    "bytes": 4196
  },
  {
    "id": "office__door_b",
    "name": "Door_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      0.966,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/office__door_b",
    "bytes": 5088
  },
  {
    "id": "office__door_c",
    "name": "Door_C",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 32,
    "dims": [
      0.966,
      0.087,
      2.025
    ],
    "url": "/api/client/pack-assets/office__door_c",
    "bytes": 5088
  },
  {
    "id": "office__door_frame",
    "name": "Door_Frame",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      1.136,
      0.252,
      2.101
    ],
    "url": "/api/client/pack-assets/office__door_frame",
    "bytes": 4924
  },
  {
    "id": "office__door_handle1",
    "name": "Door_Handle1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 18,
    "dims": [
      0.213,
      0.101,
      0.046
    ],
    "url": "/api/client/pack-assets/office__door_handle1",
    "bytes": 4512
  },
  {
    "id": "office__door_handle2",
    "name": "Door_Handle2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 24,
    "dims": [
      0.773,
      0.093,
      0.046
    ],
    "url": "/api/client/pack-assets/office__door_handle2",
    "bytes": 4800
  },
  {
    "id": "office__floor",
    "name": "Floor",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      2.0,
      0.038
    ],
    "url": "/api/client/pack-assets/office__floor",
    "bytes": 4196
  },
  {
    "id": "office__wall_medium",
    "name": "Wall_Medium",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      0.08,
      2.5
    ],
    "url": "/api/client/pack-assets/office__wall_medium",
    "bytes": 4192
  },
  {
    "id": "office__wall_medium_door",
    "name": "Wall_Medium_Door",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      2.0,
      0.08,
      2.5
    ],
    "url": "/api/client/pack-assets/office__wall_medium_door",
    "bytes": 5072
  },
  {
    "id": "office__wall_small",
    "name": "Wall_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      0.08,
      1.75
    ],
    "url": "/api/client/pack-assets/office__wall_small",
    "bytes": 4196
  },
  {
    "id": "office__wall_standard",
    "name": "Wall_Standard",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 12,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/office__wall_standard",
    "bytes": 4196
  },
  {
    "id": "office__wall_standard_alt_1",
    "name": "Wall_Standard_Alt_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 206,
    "dims": [
      2.0,
      0.395,
      3.0
    ],
    "url": "/api/client/pack-assets/office__wall_standard_alt_1",
    "bytes": 15628
  },
  {
    "id": "office__wall_standard_alt_2",
    "name": "Wall_Standard_Alt_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 306,
    "dims": [
      2.0,
      0.395,
      3.0
    ],
    "url": "/api/client/pack-assets/office__wall_standard_alt_2",
    "bytes": 21316
  },
  {
    "id": "office__wall_standard_door",
    "name": "Wall_Standard_Door",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 28,
    "dims": [
      2.0,
      0.2,
      3.0
    ],
    "url": "/api/client/pack-assets/office__wall_standard_door",
    "bytes": 5072
  },
  {
    "id": "office__wall_standard_sep",
    "name": "Wall_Standard_Sep",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 10,
    "dims": [
      0.148,
      0.27,
      3.036
    ],
    "url": "/api/client/pack-assets/office__wall_standard_sep",
    "bytes": 4080
  },
  {
    "id": "office__wall_standard_sep_2",
    "name": "Wall_Standard_Sep_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 58,
    "dims": [
      0.309,
      0.384,
      3.02
    ],
    "url": "/api/client/pack-assets/office__wall_standard_sep_2",
    "bytes": 7456
  },
  {
    "id": "office__wall_tv",
    "name": "Wall_TV",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 78,
    "dims": [
      1.049,
      0.045,
      0.558
    ],
    "url": "/api/client/pack-assets/office__wall_tv",
    "bytes": 115536
  },
  {
    "id": "office__whiteboard_big",
    "name": "WhiteBoard_Big",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 52,
    "dims": [
      2.058,
      0.16,
      1.042
    ],
    "url": "/api/client/pack-assets/office__whiteboard_big",
    "bytes": 88220
  },
  {
    "id": "office__whiteboard_stand",
    "name": "WhiteBoard_Stand",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 52,
    "dims": [
      0.828,
      0.136,
      1.042
    ],
    "url": "/api/client/pack-assets/office__whiteboard_stand",
    "bytes": 88224
  },
  {
    "id": "office__whiteboard_stand_1",
    "name": "WhiteBoard_Stand_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 64,
    "dims": [
      0.043,
      0.045,
      1.029
    ],
    "url": "/api/client/pack-assets/office__whiteboard_stand_1",
    "bytes": 5056
  },
  {
    "id": "office__whiteboard_stand_2",
    "name": "WhiteBoard_Stand_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 64,
    "dims": [
      0.043,
      0.045,
      1.153
    ],
    "url": "/api/client/pack-assets/office__whiteboard_stand_2",
    "bytes": 5056
  },
  {
    "id": "office__whiteboard_stand_base",
    "name": "WhiteBoard_Stand_Base",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Будівництво",
    "tris": 40,
    "dims": [
      0.1,
      0.065,
      0.1
    ],
    "url": "/api/client/pack-assets/office__whiteboard_stand_base",
    "bytes": 4980
  },
  {
    "id": "office__fruit_apple",
    "name": "Fruit_Apple",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 110,
    "dims": [
      0.104,
      0.11,
      0.117
    ],
    "url": "/api/client/pack-assets/office__fruit_apple",
    "bytes": 7144
  },
  {
    "id": "office__fruit_banana",
    "name": "Fruit_Banana",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 206,
    "dims": [
      0.045,
      0.077,
      0.256
    ],
    "url": "/api/client/pack-assets/office__fruit_banana",
    "bytes": 9008
  },
  {
    "id": "office__fruit_banana_b",
    "name": "Fruit_Banana_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 142,
    "dims": [
      0.045,
      0.077,
      0.256
    ],
    "url": "/api/client/pack-assets/office__fruit_banana_b",
    "bytes": 7600
  },
  {
    "id": "office__fruit_orange",
    "name": "Fruit_Orange",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 126,
    "dims": [
      0.1,
      0.105,
      0.105
    ],
    "url": "/api/client/pack-assets/office__fruit_orange",
    "bytes": 7504
  },
  {
    "id": "office__fruit_plate",
    "name": "Fruit_Plate",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 188,
    "dims": [
      0.514,
      0.302,
      0.19
    ],
    "url": "/api/client/pack-assets/office__fruit_plate",
    "bytes": 9120
  },
  {
    "id": "office__fruit_plate2",
    "name": "Fruit_Plate2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 140,
    "dims": [
      0.375,
      0.375,
      0.048
    ],
    "url": "/api/client/pack-assets/office__fruit_plate2",
    "bytes": 7292
  },
  {
    "id": "office__nature_deco",
    "name": "Nature_Deco",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.375,
      1.275,
      0.968
    ],
    "url": "/api/client/pack-assets/office__nature_deco",
    "bytes": 5052
  },
  {
    "id": "office__nature_deco_2",
    "name": "Nature_Deco_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 124,
    "dims": [
      0.31,
      0.31,
      0.92
    ],
    "url": "/api/client/pack-assets/office__nature_deco_2",
    "bytes": 8288
  },
  {
    "id": "office__nature_deco_2_small",
    "name": "Nature_Deco_2_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 124,
    "dims": [
      0.27,
      0.27,
      0.573
    ],
    "url": "/api/client/pack-assets/office__nature_deco_2_small",
    "bytes": 8300
  },
  {
    "id": "office__nature_deco_3",
    "name": "Nature_Deco_3",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 356,
    "dims": [
      0.795,
      0.77,
      0.834
    ],
    "url": "/api/client/pack-assets/office__nature_deco_3",
    "bytes": 22552
  },
  {
    "id": "office__nature_deco_bamboo1",
    "name": "Nature_Deco_Bamboo1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 470,
    "dims": [
      0.156,
      1.002,
      2.431
    ],
    "url": "/api/client/pack-assets/office__nature_deco_bamboo1",
    "bytes": 21584
  },
  {
    "id": "office__nature_deco_bamboo2",
    "name": "Nature_Deco_Bamboo2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 470,
    "dims": [
      0.167,
      1.037,
      2.436
    ],
    "url": "/api/client/pack-assets/office__nature_deco_bamboo2",
    "bytes": 21580
  },
  {
    "id": "office__nature_deco_small",
    "name": "Nature_Deco_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.375,
      1.275,
      0.655
    ],
    "url": "/api/client/pack-assets/office__nature_deco_small",
    "bytes": 5064
  },
  {
    "id": "office__office_deco",
    "name": "Office_Deco",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 60,
    "dims": [
      0.4,
      0.4,
      0.762
    ],
    "url": "/api/client/pack-assets/office__office_deco",
    "bytes": 5848
  },
  {
    "id": "office__painting",
    "name": "Painting",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.868,
      0.029,
      0.444
    ],
    "url": "/api/client/pack-assets/office__painting",
    "bytes": 105824
  },
  {
    "id": "office__painting_small",
    "name": "Painting_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.252,
      0.039,
      0.252
    ],
    "url": "/api/client/pack-assets/office__painting_small",
    "bytes": 105832
  },
  {
    "id": "office__painting_small2",
    "name": "Painting_Small2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 38,
    "dims": [
      0.208,
      0.131,
      0.246
    ],
    "url": "/api/client/pack-assets/office__painting_small2",
    "bytes": 106532
  },
  {
    "id": "office__rug_a",
    "name": "Rug_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 2,
    "dims": [
      0.946,
      0.503,
      0.0
    ],
    "url": "/api/client/pack-assets/office__rug_a",
    "bytes": 870284
  },
  {
    "id": "office__rug_b",
    "name": "Rug_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 16,
    "dims": [
      0.946,
      0.503,
      0.022
    ],
    "url": "/api/client/pack-assets/office__rug_b",
    "bytes": 870952
  },
  {
    "id": "office__trashbin",
    "name": "TrashBin",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.364,
      0.313,
      0.629
    ],
    "url": "/api/client/pack-assets/office__trashbin",
    "bytes": 5072
  },
  {
    "id": "office__trashbin_small",
    "name": "TrashBin_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Декор",
    "tris": 28,
    "dims": [
      0.311,
      0.276,
      0.367
    ],
    "url": "/api/client/pack-assets/office__trashbin_small",
    "bytes": 5084
  },
  {
    "id": "office__book_big",
    "name": "Book_Big",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 44,
    "dims": [
      0.059,
      0.245,
      0.311
    ],
    "url": "/api/client/pack-assets/office__book_big",
    "bytes": 5940
  },
  {
    "id": "office__book_fat",
    "name": "Book_Fat",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 44,
    "dims": [
      0.093,
      0.245,
      0.261
    ],
    "url": "/api/client/pack-assets/office__book_fat",
    "bytes": 5936
  },
  {
    "id": "office__book_filearchive",
    "name": "Book_FileArchive",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 66,
    "dims": [
      0.037,
      0.262,
      0.363
    ],
    "url": "/api/client/pack-assets/office__book_filearchive",
    "bytes": 7372
  },
  {
    "id": "office__book_folder",
    "name": "Book_Folder",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 64,
    "dims": [
      0.067,
      0.307,
      0.344
    ],
    "url": "/api/client/pack-assets/office__book_folder",
    "bytes": 7156
  },
  {
    "id": "office__book_small",
    "name": "Book_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 68,
    "dims": [
      0.059,
      0.204,
      0.247
    ],
    "url": "/api/client/pack-assets/office__book_small",
    "bytes": 6988
  },
  {
    "id": "office__book_st",
    "name": "Book_St",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 54,
    "dims": [
      0.129,
      0.217,
      0.186
    ],
    "url": "/api/client/pack-assets/office__book_st",
    "bytes": 6700
  },
  {
    "id": "office__marker",
    "name": "Marker",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 166,
    "dims": [
      0.018,
      0.018,
      0.117
    ],
    "url": "/api/client/pack-assets/office__marker",
    "bytes": 10900
  },
  {
    "id": "office__markereraser",
    "name": "MarkerEraser",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 70,
    "dims": [
      0.134,
      0.054,
      0.03
    ],
    "url": "/api/client/pack-assets/office__markereraser",
    "bytes": 7520
  },
  {
    "id": "office__notepad",
    "name": "Notepad",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 40,
    "dims": [
      0.177,
      0.27,
      0.018
    ],
    "url": "/api/client/pack-assets/office__notepad",
    "bytes": 5784
  },
  {
    "id": "office__office_files_a",
    "name": "Office_Files_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 60,
    "dims": [
      0.256,
      0.364,
      0.138
    ],
    "url": "/api/client/pack-assets/office__office_files_a",
    "bytes": 7588
  },
  {
    "id": "office__office_files_b",
    "name": "Office_Files_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 104,
    "dims": [
      0.256,
      0.426,
      0.121
    ],
    "url": "/api/client/pack-assets/office__office_files_b",
    "bytes": 10156
  },
  {
    "id": "office__office_files_c",
    "name": "Office_Files_C",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 32,
    "dims": [
      0.241,
      0.365,
      0.022
    ],
    "url": "/api/client/pack-assets/office__office_files_c",
    "bytes": 5620
  },
  {
    "id": "office__office_files_d_custom",
    "name": "Office_Files_D_Custom",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 12,
    "dims": [
      0.234,
      0.35,
      0.011
    ],
    "url": "/api/client/pack-assets/office__office_files_d_custom",
    "bytes": 85812
  },
  {
    "id": "office__office_files_e",
    "name": "Office_Files_E",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 60,
    "dims": [
      0.237,
      0.138,
      0.325
    ],
    "url": "/api/client/pack-assets/office__office_files_e",
    "bytes": 7588
  },
  {
    "id": "office__office_files_f",
    "name": "Office_Files_F",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 108,
    "dims": [
      0.245,
      0.139,
      0.394
    ],
    "url": "/api/client/pack-assets/office__office_files_f",
    "bytes": 10692
  },
  {
    "id": "office__paper_stray",
    "name": "Paper_Stray",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 100,
    "dims": [
      0.27,
      0.404,
      0.061
    ],
    "url": "/api/client/pack-assets/office__paper_stray",
    "bytes": 7884
  },
  {
    "id": "office__pen",
    "name": "Pen",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 200,
    "dims": [
      0.016,
      0.021,
      0.13
    ],
    "url": "/api/client/pack-assets/office__pen",
    "bytes": 10972
  },
  {
    "id": "office__pencil_1",
    "name": "Pencil_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 46,
    "dims": [
      0.008,
      0.008,
      0.139
    ],
    "url": "/api/client/pack-assets/office__pencil_1",
    "bytes": 6728
  },
  {
    "id": "office__pencil_2",
    "name": "Pencil_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 78,
    "dims": [
      0.008,
      0.008,
      0.15
    ],
    "url": "/api/client/pack-assets/office__pencil_2",
    "bytes": 8972
  },
  {
    "id": "office__stapler",
    "name": "Stapler",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 136,
    "dims": [
      0.142,
      0.041,
      0.041
    ],
    "url": "/api/client/pack-assets/office__stapler",
    "bytes": 8352
  },
  {
    "id": "office__sticknote_1",
    "name": "StickNote_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 36,
    "dims": [
      0.118,
      0.144,
      0.027
    ],
    "url": "/api/client/pack-assets/office__sticknote_1",
    "bytes": 5516
  },
  {
    "id": "office__sticknote_2",
    "name": "StickNote_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 36,
    "dims": [
      0.118,
      0.144,
      0.037
    ],
    "url": "/api/client/pack-assets/office__sticknote_2",
    "bytes": 5516
  },
  {
    "id": "office__tape",
    "name": "Tape",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Канцелярія",
    "tris": 168,
    "dims": [
      0.047,
      0.174,
      0.122
    ],
    "url": "/api/client/pack-assets/office__tape",
    "bytes": 11356
  },
  {
    "id": "office__bookshelf",
    "name": "Bookshelf",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      1.158,
      0.64,
      2.048
    ],
    "url": "/api/client/pack-assets/office__bookshelf",
    "bytes": 8660
  },
  {
    "id": "office__chair_a",
    "name": "Chair_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 242,
    "dims": [
      0.611,
      0.679,
      1.112
    ],
    "url": "/api/client/pack-assets/office__chair_a",
    "bytes": 15068
  },
  {
    "id": "office__chair_b",
    "name": "Chair_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 212,
    "dims": [
      0.72,
      0.62,
      0.913
    ],
    "url": "/api/client/pack-assets/office__chair_b",
    "bytes": 14884
  },
  {
    "id": "office__chair_office_base_a",
    "name": "Chair_Office_Base_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 392,
    "dims": [
      0.596,
      0.49,
      0.739
    ],
    "url": "/api/client/pack-assets/office__chair_office_base_a",
    "bytes": 17592
  },
  {
    "id": "office__chair_office_base_b",
    "name": "Chair_Office_Base_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 204,
    "dims": [
      0.716,
      0.566,
      0.735
    ],
    "url": "/api/client/pack-assets/office__chair_office_base_b",
    "bytes": 12428
  },
  {
    "id": "office__chair_office_base_c",
    "name": "Chair_Office_Base_C",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 256,
    "dims": [
      0.716,
      0.596,
      0.954
    ],
    "url": "/api/client/pack-assets/office__chair_office_base_c",
    "bytes": 14792
  },
  {
    "id": "office__chair_office_bottom",
    "name": "Chair_Office_Bottom",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 170,
    "dims": [
      0.706,
      0.671,
      0.286
    ],
    "url": "/api/client/pack-assets/office__chair_office_bottom",
    "bytes": 12804
  },
  {
    "id": "office__chair_office_wheel",
    "name": "Chair_Office_Wheel",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 68,
    "dims": [
      0.061,
      0.108,
      0.095
    ],
    "url": "/api/client/pack-assets/office__chair_office_wheel",
    "bytes": 7200
  },
  {
    "id": "office__chair_office_wheel_copy",
    "name": "Chair_Office_Wheel_Copy",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 68,
    "dims": [
      0.061,
      0.108,
      0.095
    ],
    "url": "/api/client/pack-assets/office__chair_office_wheel_copy",
    "bytes": 7208
  },
  {
    "id": "office__chair_office_wheel_copy_001",
    "name": "Chair_Office_Wheel_Copy_001",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 68,
    "dims": [
      0.061,
      0.108,
      0.095
    ],
    "url": "/api/client/pack-assets/office__chair_office_wheel_copy_001",
    "bytes": 7216
  },
  {
    "id": "office__chair_office_wheel_copy_002",
    "name": "Chair_Office_Wheel_Copy_002",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 68,
    "dims": [
      0.061,
      0.108,
      0.095
    ],
    "url": "/api/client/pack-assets/office__chair_office_wheel_copy_002",
    "bytes": 7216
  },
  {
    "id": "office__chair_office_wheel_copy_003",
    "name": "Chair_Office_Wheel_Copy_003",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 68,
    "dims": [
      0.061,
      0.108,
      0.095
    ],
    "url": "/api/client/pack-assets/office__chair_office_wheel_copy_003",
    "bytes": 7216
  },
  {
    "id": "office__coffeetable",
    "name": "CoffeeTable",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 88,
    "dims": [
      1.463,
      0.63,
      0.511
    ],
    "url": "/api/client/pack-assets/office__coffeetable",
    "bytes": 9028
  },
  {
    "id": "office__filecabinet_small",
    "name": "FileCabinet_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 46,
    "dims": [
      0.275,
      0.602,
      1.05
    ],
    "url": "/api/client/pack-assets/office__filecabinet_small",
    "bytes": 6352
  },
  {
    "id": "office__filecabinet_small_drawer_a",
    "name": "FileCabinet_Small_Drawer_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 40,
    "dims": [
      0.224,
      0.584,
      0.158
    ],
    "url": "/api/client/pack-assets/office__filecabinet_small_drawer_a",
    "bytes": 5952
  },
  {
    "id": "office__filecabinet_small_drawer_b",
    "name": "FileCabinet_Small_Drawer_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.224,
      0.584,
      0.324
    ],
    "url": "/api/client/pack-assets/office__filecabinet_small_drawer_b",
    "bytes": 5808
  },
  {
    "id": "office__filecabinet_standard",
    "name": "FileCabinet_Standard",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 46,
    "dims": [
      0.568,
      0.531,
      1.05
    ],
    "url": "/api/client/pack-assets/office__filecabinet_standard",
    "bytes": 6360
  },
  {
    "id": "office__filecabinet_standard_drawer",
    "name": "FileCabinet_Standard_Drawer",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.51,
      0.534,
      0.324
    ],
    "url": "/api/client/pack-assets/office__filecabinet_standard_drawer",
    "bytes": 5812
  },
  {
    "id": "office__lamp_1",
    "name": "Lamp_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 340,
    "dims": [
      0.35,
      0.35,
      1.514
    ],
    "url": "/api/client/pack-assets/office__lamp_1",
    "bytes": 13608
  },
  {
    "id": "office__lamp_1_small",
    "name": "Lamp_1_Small",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 204,
    "dims": [
      0.213,
      0.213,
      0.413
    ],
    "url": "/api/client/pack-assets/office__lamp_1_small",
    "bytes": 10244
  },
  {
    "id": "office__office_countera1",
    "name": "Office_CounterA1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 46,
    "dims": [
      1.0,
      0.659,
      0.949
    ],
    "url": "/api/client/pack-assets/office__office_countera1",
    "bytes": 6348
  },
  {
    "id": "office__office_countera2",
    "name": "Office_CounterA2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 46,
    "dims": [
      1.0,
      0.998,
      0.949
    ],
    "url": "/api/client/pack-assets/office__office_countera2",
    "bytes": 6352
  },
  {
    "id": "office__office_counterb1",
    "name": "Office_CounterB1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 40,
    "dims": [
      1.0,
      0.659,
      0.949
    ],
    "url": "/api/client/pack-assets/office__office_counterb1",
    "bytes": 6052
  },
  {
    "id": "office__office_counterb2",
    "name": "Office_CounterB2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 40,
    "dims": [
      1.0,
      0.998,
      0.949
    ],
    "url": "/api/client/pack-assets/office__office_counterb2",
    "bytes": 6052
  },
  {
    "id": "office__office_counter_door",
    "name": "Office_Counter_Door",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 22,
    "dims": [
      0.52,
      0.066,
      0.831
    ],
    "url": "/api/client/pack-assets/office__office_counter_door",
    "bytes": 4928
  },
  {
    "id": "office__office_counter_drawer",
    "name": "Office_Counter_Drawer",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.414,
      0.489,
      0.192
    ],
    "url": "/api/client/pack-assets/office__office_counter_drawer",
    "bytes": 5800
  },
  {
    "id": "office__office_desk_1",
    "name": "Office_Desk_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 54,
    "dims": [
      1.477,
      0.75,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_1",
    "bytes": 6620
  },
  {
    "id": "office__office_desk_1_sep",
    "name": "Office_Desk_1_Sep",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 18,
    "dims": [
      1.366,
      0.627,
      0.511
    ],
    "url": "/api/client/pack-assets/office__office_desk_1_sep",
    "bytes": 4640
  },
  {
    "id": "office__office_desk_1_sep2",
    "name": "Office_Desk_1_Sep2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 12,
    "dims": [
      1.378,
      0.608,
      0.021
    ],
    "url": "/api/client/pack-assets/office__office_desk_1_sep2",
    "bytes": 4224
  },
  {
    "id": "office__office_desk_2",
    "name": "Office_Desk_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 86,
    "dims": [
      1.479,
      0.75,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_2",
    "bytes": 8736
  },
  {
    "id": "office__office_desk_2_drawer",
    "name": "Office_Desk_2_drawer",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.626,
      0.738,
      0.159
    ],
    "url": "/api/client/pack-assets/office__office_desk_2_drawer",
    "bytes": 5796
  },
  {
    "id": "office__office_desk_3",
    "name": "Office_Desk_3",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 100,
    "dims": [
      2.369,
      0.75,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_3",
    "bytes": 9908
  },
  {
    "id": "office__office_desk_3_alt",
    "name": "Office_Desk_3_Alt",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 62,
    "dims": [
      2.369,
      0.75,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_3_alt",
    "bytes": 7192
  },
  {
    "id": "office__office_desk_4",
    "name": "Office_Desk_4",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 165,
    "dims": [
      2.381,
      2.378,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_4",
    "bytes": 13752
  },
  {
    "id": "office__office_desk_4_alt",
    "name": "Office_Desk_4_Alt",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 108,
    "dims": [
      2.381,
      2.378,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_4_alt",
    "bytes": 9672
  },
  {
    "id": "office__office_desk_4_rounded",
    "name": "Office_Desk_4_Rounded",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 229,
    "dims": [
      2.507,
      2.503,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_4_rounded",
    "bytes": 16012
  },
  {
    "id": "office__office_desk_4_rounded_alt",
    "name": "Office_Desk_4_Rounded_Alt",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 179,
    "dims": [
      2.507,
      2.503,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_4_rounded_alt",
    "bytes": 12452
  },
  {
    "id": "office__office_desk_4_two",
    "name": "Office_Desk_4_Two",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 181,
    "dims": [
      2.375,
      3.394,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_4_two",
    "bytes": 14880
  },
  {
    "id": "office__office_desk_4_two_alt",
    "name": "Office_Desk_4_Two_Alt",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 124,
    "dims": [
      2.375,
      3.394,
      0.951
    ],
    "url": "/api/client/pack-assets/office__office_desk_4_two_alt",
    "bytes": 10796
  },
  {
    "id": "office__office_desk_door",
    "name": "Office_Desk_Door",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 22,
    "dims": [
      0.385,
      0.066,
      0.861
    ],
    "url": "/api/client/pack-assets/office__office_desk_door",
    "bytes": 4924
  },
  {
    "id": "office__office_desk_drawer",
    "name": "Office_Desk_drawer",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.51,
      0.534,
      0.159
    ],
    "url": "/api/client/pack-assets/office__office_desk_drawer",
    "bytes": 5792
  },
  {
    "id": "office__office_desk_drawer2",
    "name": "Office_Desk_drawer2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.51,
      0.534,
      0.324
    ],
    "url": "/api/client/pack-assets/office__office_desk_drawer2",
    "bytes": 5796
  },
  {
    "id": "office__shelf_base",
    "name": "Shelf_Base",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 98,
    "dims": [
      0.993,
      0.554,
      2.003
    ],
    "url": "/api/client/pack-assets/office__shelf_base",
    "bytes": 8444
  },
  {
    "id": "office__shelf_door_a",
    "name": "Shelf_Door_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 22,
    "dims": [
      0.439,
      0.066,
      0.922
    ],
    "url": "/api/client/pack-assets/office__shelf_door_a",
    "bytes": 4916
  },
  {
    "id": "office__shelf_door_b",
    "name": "Shelf_Door_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 62,
    "dims": [
      0.439,
      0.066,
      0.922
    ],
    "url": "/api/client/pack-assets/office__shelf_door_b",
    "bytes": 6700
  },
  {
    "id": "office__shelf_drawer",
    "name": "Shelf_Drawer",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 38,
    "dims": [
      0.445,
      0.534,
      0.159
    ],
    "url": "/api/client/pack-assets/office__shelf_drawer",
    "bytes": 5780
  },
  {
    "id": "office__stool_a",
    "name": "Stool_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 192,
    "dims": [
      0.611,
      0.635,
      0.715
    ],
    "url": "/api/client/pack-assets/office__stool_a",
    "bytes": 12208
  },
  {
    "id": "office__stool_b",
    "name": "Stool_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 160,
    "dims": [
      0.477,
      0.502,
      0.724
    ],
    "url": "/api/client/pack-assets/office__stool_b",
    "bytes": 9964
  },
  {
    "id": "office__table_box",
    "name": "Table_Box",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 152,
    "dims": [
      0.719,
      0.75,
      0.951
    ],
    "url": "/api/client/pack-assets/office__table_box",
    "bytes": 11908
  },
  {
    "id": "office__table_circular",
    "name": "Table_Circular",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 348,
    "dims": [
      0.719,
      0.75,
      0.951
    ],
    "url": "/api/client/pack-assets/office__table_circular",
    "bytes": 21932
  },
  {
    "id": "office__wallshelf_box",
    "name": "WallShelf_Box",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 32,
    "dims": [
      0.719,
      0.441,
      0.752
    ],
    "url": "/api/client/pack-assets/office__wallshelf_box",
    "bytes": 5108
  },
  {
    "id": "office__wallshelf_hrect",
    "name": "WallShelf_HRect",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 32,
    "dims": [
      1.163,
      0.441,
      0.327
    ],
    "url": "/api/client/pack-assets/office__wallshelf_hrect",
    "bytes": 5108
  },
  {
    "id": "office__wallshelf_rect",
    "name": "WallShelf_Rect",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 32,
    "dims": [
      1.556,
      0.441,
      0.475
    ],
    "url": "/api/client/pack-assets/office__wallshelf_rect",
    "bytes": 5108
  },
  {
    "id": "office__wallshelf_simple",
    "name": "WallShelf_Simple",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Меблі",
    "tris": 92,
    "dims": [
      1.053,
      0.289,
      0.233
    ],
    "url": "/api/client/pack-assets/office__wallshelf_simple",
    "bytes": 7524
  },
  {
    "id": "office__rfan_a",
    "name": "RFan_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Освітлення",
    "tris": 60,
    "dims": [
      1.76,
      1.726,
      0.025
    ],
    "url": "/api/client/pack-assets/office__rfan_a",
    "bytes": 7312
  },
  {
    "id": "office__rfan_b",
    "name": "RFan_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Освітлення",
    "tris": 176,
    "dims": [
      1.76,
      1.726,
      0.021
    ],
    "url": "/api/client/pack-assets/office__rfan_b",
    "bytes": 13132
  },
  {
    "id": "office__rfan_base",
    "name": "RFan_Base",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Освітлення",
    "tris": 136,
    "dims": [
      0.214,
      0.223,
      0.183
    ],
    "url": "/api/client/pack-assets/office__rfan_base",
    "bytes": 8868
  },
  {
    "id": "office__small_fan",
    "name": "Small_Fan",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Освітлення",
    "tris": 240,
    "dims": [
      0.211,
      0.216,
      0.302
    ],
    "url": "/api/client/pack-assets/office__small_fan",
    "bytes": 14068
  },
  {
    "id": "office__small_fan_acc",
    "name": "Small_Fan_Acc",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Освітлення",
    "tris": 54,
    "dims": [
      0.116,
      0.003,
      0.102
    ],
    "url": "/api/client/pack-assets/office__small_fan_acc",
    "bytes": 6592
  },
  {
    "id": "office__airconditioner_a",
    "name": "AirConditioner_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 98,
    "dims": [
      1.397,
      0.363,
      0.263
    ],
    "url": "/api/client/pack-assets/office__airconditioner_a",
    "bytes": 8012
  },
  {
    "id": "office__airconditioner_b",
    "name": "AirConditioner_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 44,
    "dims": [
      1.278,
      0.036,
      0.066
    ],
    "url": "/api/client/pack-assets/office__airconditioner_b",
    "bytes": 4544
  },
  {
    "id": "office__alcoholdisp_1",
    "name": "AlcoholDisp_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 88,
    "dims": [
      0.177,
      0.213,
      0.284
    ],
    "url": "/api/client/pack-assets/office__alcoholdisp_1",
    "bytes": 7112
  },
  {
    "id": "office__alcoholdisp_1b",
    "name": "AlcoholDisp_1B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 72,
    "dims": [
      0.2,
      0.253,
      0.018
    ],
    "url": "/api/client/pack-assets/office__alcoholdisp_1b",
    "bytes": 5092
  },
  {
    "id": "office__alcoholdisp_2_b",
    "name": "AlcoholDisp_2_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 112,
    "dims": [
      0.058,
      0.136,
      0.101
    ],
    "url": "/api/client/pack-assets/office__alcoholdisp_2_b",
    "bytes": 9504
  },
  {
    "id": "office__alcoholdisp_2_base",
    "name": "AlcoholDisp_2_Base",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 188,
    "dims": [
      0.191,
      0.191,
      0.311
    ],
    "url": "/api/client/pack-assets/office__alcoholdisp_2_base",
    "bytes": 9516
  },
  {
    "id": "office__alcoholdisp_2_c",
    "name": "AlcoholDisp_2_C",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 140,
    "dims": [
      0.226,
      0.315,
      0.023
    ],
    "url": "/api/client/pack-assets/office__alcoholdisp_2_c",
    "bytes": 9416
  },
  {
    "id": "office__box_a",
    "name": "Box_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 12,
    "dims": [
      0.321,
      0.65,
      0.006
    ],
    "url": "/api/client/pack-assets/office__box_a",
    "bytes": 4200
  },
  {
    "id": "office__box_b",
    "name": "Box_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 12,
    "dims": [
      0.382,
      0.65,
      0.024
    ],
    "url": "/api/client/pack-assets/office__box_b",
    "bytes": 4196
  },
  {
    "id": "office__box_base",
    "name": "Box_Base",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 28,
    "dims": [
      0.65,
      0.65,
      0.652
    ],
    "url": "/api/client/pack-assets/office__box_base",
    "bytes": 5072
  },
  {
    "id": "office__briefcase_1",
    "name": "Briefcase_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 184,
    "dims": [
      0.73,
      0.169,
      0.608
    ],
    "url": "/api/client/pack-assets/office__briefcase_1",
    "bytes": 15432
  },
  {
    "id": "office__briefcase_2",
    "name": "Briefcase_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 372,
    "dims": [
      0.664,
      0.3,
      0.602
    ],
    "url": "/api/client/pack-assets/office__briefcase_2",
    "bytes": 25652
  },
  {
    "id": "office__coffeecup",
    "name": "CoffeeCup",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 180,
    "dims": [
      0.156,
      0.113,
      0.117
    ],
    "url": "/api/client/pack-assets/office__coffeecup",
    "bytes": 10604
  },
  {
    "id": "office__coffeecup_filled",
    "name": "CoffeeCup_Filled",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 180,
    "dims": [
      0.156,
      0.113,
      0.117
    ],
    "url": "/api/client/pack-assets/office__coffeecup_filled",
    "bytes": 10620
  },
  {
    "id": "office__coffeemachine",
    "name": "CoffeeMachine",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 324,
    "dims": [
      0.472,
      0.667,
      0.635
    ],
    "url": "/api/client/pack-assets/office__coffeemachine",
    "bytes": 23316
  },
  {
    "id": "office__computer_case",
    "name": "Computer_Case",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 115,
    "dims": [
      0.177,
      0.368,
      0.414
    ],
    "url": "/api/client/pack-assets/office__computer_case",
    "bytes": 9676
  },
  {
    "id": "office__computer_case_old",
    "name": "Computer_Case_Old",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 136,
    "dims": [
      0.177,
      0.367,
      0.399
    ],
    "url": "/api/client/pack-assets/office__computer_case_old",
    "bytes": 12788
  },
  {
    "id": "office__computer_old",
    "name": "Computer_Old",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 70,
    "dims": [
      0.439,
      0.333,
      0.525
    ],
    "url": "/api/client/pack-assets/office__computer_old",
    "bytes": 114868
  },
  {
    "id": "office__controller_1",
    "name": "Controller_1",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 120,
    "dims": [
      0.084,
      0.199,
      0.025
    ],
    "url": "/api/client/pack-assets/office__controller_1",
    "bytes": 9992
  },
  {
    "id": "office__controller_2",
    "name": "Controller_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 248,
    "dims": [
      0.092,
      0.316,
      0.028
    ],
    "url": "/api/client/pack-assets/office__controller_2",
    "bytes": 20176
  },
  {
    "id": "office__food_bread",
    "name": "Food_Bread",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 76,
    "dims": [
      0.178,
      0.178,
      0.026
    ],
    "url": "/api/client/pack-assets/office__food_bread",
    "bytes": 7676
  },
  {
    "id": "office__food_cheeseslice",
    "name": "Food_CheeseSlice",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 244,
    "dims": [
      0.185,
      0.185,
      0.005
    ],
    "url": "/api/client/pack-assets/office__food_cheeseslice",
    "bytes": 14332
  },
  {
    "id": "office__food_cheeseslice_2",
    "name": "Food_CheeseSlice_2",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 156,
    "dims": [
      0.112,
      0.112,
      0.008
    ],
    "url": "/api/client/pack-assets/office__food_cheeseslice_2",
    "bytes": 12272
  },
  {
    "id": "office__food_cheeseslice_3",
    "name": "Food_CheeseSlice_3",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 76,
    "dims": [
      0.178,
      0.178,
      0.026
    ],
    "url": "/api/client/pack-assets/office__food_cheeseslice_3",
    "bytes": 7692
  },
  {
    "id": "office__food_cheeseslice_copy",
    "name": "Food_CheeseSlice_Copy",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 244,
    "dims": [
      0.185,
      0.185,
      0.005
    ],
    "url": "/api/client/pack-assets/office__food_cheeseslice_copy",
    "bytes": 14344
  },
  {
    "id": "office__food_lettuceslice",
    "name": "Food_LettuceSlice",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 120,
    "dims": [
      0.222,
      0.222,
      0.019
    ],
    "url": "/api/client/pack-assets/office__food_lettuceslice",
    "bytes": 12052
  },
  {
    "id": "office__food_tomatoslice",
    "name": "Food_TomatoSlice",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Офіс",
    "tris": 156,
    "dims": [
      0.112,
      0.112,
      0.008
    ],
    "url": "/api/client/pack-assets/office__food_tomatoslice",
    "bytes": 12268
  },
  {
    "id": "office__clock",
    "name": "Clock",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 116,
    "dims": [
      0.4,
      0.048,
      0.4
    ],
    "url": "/api/client/pack-assets/office__clock",
    "bytes": 89492
  },
  {
    "id": "office__clock_a",
    "name": "Clock_A",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 12,
    "dims": [
      0.015,
      0.011,
      0.16
    ],
    "url": "/api/client/pack-assets/office__clock_a",
    "bytes": 4208
  },
  {
    "id": "office__computer_keyboard",
    "name": "Computer_Keyboard",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 92,
    "dims": [
      0.439,
      0.17,
      0.041
    ],
    "url": "/api/client/pack-assets/office__computer_keyboard",
    "bytes": 9324
  },
  {
    "id": "office__computer_monitor",
    "name": "Computer_Monitor",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 58,
    "dims": [
      0.4,
      0.161,
      0.54
    ],
    "url": "/api/client/pack-assets/office__computer_monitor",
    "bytes": 114924
  },
  {
    "id": "office__computer_mouse",
    "name": "Computer_Mouse",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 64,
    "dims": [
      0.087,
      0.152,
      0.039
    ],
    "url": "/api/client/pack-assets/office__computer_mouse",
    "bytes": 7452
  },
  {
    "id": "office__computer_old_keyboard",
    "name": "Computer_Old_Keyboard",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 80,
    "dims": [
      0.439,
      0.17,
      0.041
    ],
    "url": "/api/client/pack-assets/office__computer_old_keyboard",
    "bytes": 8812
  },
  {
    "id": "office__computer_old_monitor",
    "name": "Computer_Old_Monitor",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 112,
    "dims": [
      0.444,
      0.418,
      0.507
    ],
    "url": "/api/client/pack-assets/office__computer_old_monitor",
    "bytes": 117504
  },
  {
    "id": "office__computer_old_mouse",
    "name": "Computer_old_mouse",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 64,
    "dims": [
      0.083,
      0.147,
      0.042
    ],
    "url": "/api/client/pack-assets/office__computer_old_mouse",
    "bytes": 7332
  },
  {
    "id": "office__microwave_new",
    "name": "Microwave_New",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 253,
    "dims": [
      0.725,
      0.513,
      0.472
    ],
    "url": "/api/client/pack-assets/office__microwave_new",
    "bytes": 17548
  },
  {
    "id": "office__microwave_new_b",
    "name": "Microwave_New_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 32,
    "dims": [
      0.62,
      0.027,
      0.452
    ],
    "url": "/api/client/pack-assets/office__microwave_new_b",
    "bytes": 5112
  },
  {
    "id": "office__microwave_old",
    "name": "Microwave_Old",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 243,
    "dims": [
      0.773,
      0.52,
      0.472
    ],
    "url": "/api/client/pack-assets/office__microwave_old",
    "bytes": 15924
  },
  {
    "id": "office__microwave_old_b",
    "name": "Microwave_Old_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 56,
    "dims": [
      0.648,
      0.027,
      0.452
    ],
    "url": "/api/client/pack-assets/office__microwave_old_b",
    "bytes": 6248
  },
  {
    "id": "office__phone_a_base",
    "name": "Phone_A_Base",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 168,
    "dims": [
      0.205,
      0.317,
      0.056
    ],
    "url": "/api/client/pack-assets/office__phone_a_base",
    "bytes": 14764
  },
  {
    "id": "office__phone_b",
    "name": "Phone_B",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 66,
    "dims": [
      0.078,
      0.057,
      0.301
    ],
    "url": "/api/client/pack-assets/office__phone_b",
    "bytes": 7612
  },
  {
    "id": "office__printer",
    "name": "Printer",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 184,
    "dims": [
      0.723,
      0.916,
      0.519
    ],
    "url": "/api/client/pack-assets/office__printer",
    "bytes": 14264
  },
  {
    "id": "office__projector",
    "name": "Projector",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 224,
    "dims": [
      0.347,
      0.357,
      0.122
    ],
    "url": "/api/client/pack-assets/office__projector",
    "bytes": 16760
  },
  {
    "id": "office__watercup",
    "name": "WaterCup",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 124,
    "dims": [
      0.078,
      0.078,
      0.125
    ],
    "url": "/api/client/pack-assets/office__watercup",
    "bytes": 8216
  },
  {
    "id": "office__watercup_filled",
    "name": "WaterCup_Filled",
    "pack": "office",
    "packTitle": "Office Set",
    "category": "Техніка",
    "tris": 124,
    "dims": [
      0.078,
      0.078,
      0.125
    ],
    "url": "/api/client/pack-assets/office__watercup_filled",
    "bytes": 8232
  },
  {
    "id": "xmas__snow_globe_crystal",
    "name": "Snow Globe (Crystal)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 132,
    "dims": [
      0.133,
      0.133,
      0.112
    ],
    "url": "/api/client/pack-assets/xmas__snow_globe_crystal",
    "bytes": 4948
  },
  {
    "id": "xmas__snow_globe_1",
    "name": "Snow Globe 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 217,
    "dims": [
      0.123,
      0.123,
      0.083
    ],
    "url": "/api/client/pack-assets/xmas__snow_globe_1",
    "bytes": 12344
  },
  {
    "id": "xmas__snow_globe_2",
    "name": "Snow Globe 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 236,
    "dims": [
      0.123,
      0.123,
      0.075
    ],
    "url": "/api/client/pack-assets/xmas__snow_globe_2",
    "bytes": 13608
  },
  {
    "id": "xmas__snow_globe_3",
    "name": "Snow Globe 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 486,
    "dims": [
      0.123,
      0.123,
      0.118
    ],
    "url": "/api/client/pack-assets/xmas__snow_globe_3",
    "bytes": 25576
  },
  {
    "id": "xmas__toy_boat",
    "name": "Toy Boat",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 256,
    "dims": [
      0.127,
      0.411,
      0.147
    ],
    "url": "/api/client/pack-assets/xmas__toy_boat",
    "bytes": 14456
  },
  {
    "id": "xmas__toy_car_1",
    "name": "Toy Car 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 386,
    "dims": [
      0.137,
      0.297,
      0.135
    ],
    "url": "/api/client/pack-assets/xmas__toy_car_1",
    "bytes": 21636
  },
  {
    "id": "xmas__toy_figure_1",
    "name": "Toy Figure 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 152,
    "dims": [
      0.056,
      0.038,
      0.125
    ],
    "url": "/api/client/pack-assets/xmas__toy_figure_1",
    "bytes": 11536
  },
  {
    "id": "xmas__toy_figure_2",
    "name": "Toy Figure 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 160,
    "dims": [
      0.073,
      0.056,
      0.139
    ],
    "url": "/api/client/pack-assets/xmas__toy_figure_2",
    "bytes": 12032
  },
  {
    "id": "xmas__toy_figure_3",
    "name": "Toy Figure 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 154,
    "dims": [
      0.067,
      0.051,
      0.125
    ],
    "url": "/api/client/pack-assets/xmas__toy_figure_3",
    "bytes": 11292
  },
  {
    "id": "xmas__toy_figure_4",
    "name": "Toy Figure 4",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 298,
    "dims": [
      0.072,
      0.042,
      0.119
    ],
    "url": "/api/client/pack-assets/xmas__toy_figure_4",
    "bytes": 19264
  },
  {
    "id": "xmas__toy_train_1",
    "name": "Toy Train 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 320,
    "dims": [
      0.16,
      0.321,
      0.219
    ],
    "url": "/api/client/pack-assets/xmas__toy_train_1",
    "bytes": 14524
  },
  {
    "id": "xmas__toy_train_2",
    "name": "Toy Train 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 268,
    "dims": [
      0.16,
      0.334,
      0.203
    ],
    "url": "/api/client/pack-assets/xmas__toy_train_2",
    "bytes": 12868
  },
  {
    "id": "xmas__toy_train_3",
    "name": "Toy Train 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Іграшки",
    "tris": 252,
    "dims": [
      0.16,
      0.334,
      0.158
    ],
    "url": "/api/client/pack-assets/xmas__toy_train_3",
    "bytes": 13604
  },
  {
    "id": "xmas__black_button",
    "name": "Black Button",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 60,
    "dims": [
      0.06,
      0.015,
      0.06
    ],
    "url": "/api/client/pack-assets/xmas__black_button",
    "bytes": 5096
  },
  {
    "id": "xmas__black_top_hat",
    "name": "Black Top Hat",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 212,
    "dims": [
      0.351,
      0.351,
      0.25
    ],
    "url": "/api/client/pack-assets/xmas__black_top_hat",
    "bytes": 9336
  },
  {
    "id": "xmas__candle",
    "name": "Candle",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 120,
    "dims": [
      0.078,
      0.078,
      0.143
    ],
    "url": "/api/client/pack-assets/xmas__candle",
    "bytes": 7424
  },
  {
    "id": "xmas__candle_ac",
    "name": "Candle Ac",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 92,
    "dims": [
      0.09,
      0.09,
      0.041
    ],
    "url": "/api/client/pack-assets/xmas__candle_ac",
    "bytes": 4764
  },
  {
    "id": "xmas__painting_small",
    "name": "Painting Small",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 102,
    "dims": [
      0.208,
      0.133,
      0.293
    ],
    "url": "/api/client/pack-assets/xmas__painting_small",
    "bytes": 283392
  },
  {
    "id": "xmas__stick_1",
    "name": "Stick 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 34,
    "dims": [
      0.603,
      0.031,
      0.035
    ],
    "url": "/api/client/pack-assets/xmas__stick_1",
    "bytes": 3512
  },
  {
    "id": "xmas__stick_2",
    "name": "Stick 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 46,
    "dims": [
      0.567,
      0.04,
      0.038
    ],
    "url": "/api/client/pack-assets/xmas__stick_2",
    "bytes": 4352
  },
  {
    "id": "xmas__stick_3",
    "name": "Stick 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 62,
    "dims": [
      0.602,
      0.067,
      0.041
    ],
    "url": "/api/client/pack-assets/xmas__stick_3",
    "bytes": 5480
  },
  {
    "id": "xmas__wooden_table",
    "name": "Wooden Table",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Декор",
    "tris": 310,
    "dims": [
      2.122,
      0.775,
      0.955
    ],
    "url": "/api/client/pack-assets/xmas__wooden_table",
    "bytes": 21632
  },
  {
    "id": "xmas__gift_1",
    "name": "Gift 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 68,
    "dims": [
      0.27,
      0.27,
      0.27
    ],
    "url": "/api/client/pack-assets/xmas__gift_1",
    "bytes": 5288
  },
  {
    "id": "xmas__gift_2",
    "name": "Gift 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 68,
    "dims": [
      0.27,
      0.27,
      0.497
    ],
    "url": "/api/client/pack-assets/xmas__gift_2",
    "bytes": 5288
  },
  {
    "id": "xmas__gift_3",
    "name": "Gift 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 68,
    "dims": [
      0.27,
      0.67,
      0.199
    ],
    "url": "/api/client/pack-assets/xmas__gift_3",
    "bytes": 5288
  },
  {
    "id": "xmas__gift_4",
    "name": "Gift 4",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 132,
    "dims": [
      0.392,
      0.392,
      0.148
    ],
    "url": "/api/client/pack-assets/xmas__gift_4",
    "bytes": 7048
  },
  {
    "id": "xmas__gift_5",
    "name": "Gift 5",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 92,
    "dims": [
      0.27,
      0.27,
      0.27
    ],
    "url": "/api/client/pack-assets/xmas__gift_5",
    "bytes": 6168
  },
  {
    "id": "xmas__gift_6",
    "name": "Gift 6",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 92,
    "dims": [
      0.27,
      0.27,
      0.497
    ],
    "url": "/api/client/pack-assets/xmas__gift_6",
    "bytes": 6168
  },
  {
    "id": "xmas__gift_bow_1",
    "name": "Gift Bow 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 304,
    "dims": [
      0.309,
      0.053,
      0.103
    ],
    "url": "/api/client/pack-assets/xmas__gift_bow_1",
    "bytes": 16924
  },
  {
    "id": "xmas__gift_bow_2",
    "name": "Gift Bow 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 354,
    "dims": [
      0.237,
      0.237,
      0.098
    ],
    "url": "/api/client/pack-assets/xmas__gift_bow_2",
    "bytes": 18764
  },
  {
    "id": "xmas__gift_bow_3",
    "name": "Gift Bow 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 192,
    "dims": [
      0.229,
      0.173,
      0.059
    ],
    "url": "/api/client/pack-assets/xmas__gift_bow_3",
    "bytes": 10708
  },
  {
    "id": "xmas__gift_top_1",
    "name": "Gift Top 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 84,
    "dims": [
      0.306,
      0.306,
      0.059
    ],
    "url": "/api/client/pack-assets/xmas__gift_top_1",
    "bytes": 4912
  },
  {
    "id": "xmas__gift_top_2",
    "name": "Gift Top 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 84,
    "dims": [
      0.306,
      0.706,
      0.059
    ],
    "url": "/api/client/pack-assets/xmas__gift_top_2",
    "bytes": 4912
  },
  {
    "id": "xmas__gift_top_3",
    "name": "Gift Top 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 132,
    "dims": [
      0.419,
      0.419,
      0.057
    ],
    "url": "/api/client/pack-assets/xmas__gift_top_3",
    "bytes": 5520
  },
  {
    "id": "xmas__xmas_boot",
    "name": "Xmas Boot",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 300,
    "dims": [
      0.159,
      0.078,
      0.209
    ],
    "url": "/api/client/pack-assets/xmas__xmas_boot",
    "bytes": 53336
  },
  {
    "id": "xmas__xmas_boot_alt",
    "name": "Xmas Boot (alt)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Подарунки",
    "tris": 300,
    "dims": [
      0.163,
      0.078,
      0.236
    ],
    "url": "/api/client/pack-assets/xmas__xmas_boot_alt",
    "bytes": 53340
  },
  {
    "id": "xmas__xmas_ac_3",
    "name": "Xmas Ac 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Різдво",
    "tris": 30,
    "dims": [
      1.247,
      0.047,
      0.532
    ],
    "url": "/api/client/pack-assets/xmas__xmas_ac_3",
    "bytes": 35180
  },
  {
    "id": "xmas__candy_1",
    "name": "Candy 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 304,
    "dims": [
      0.079,
      0.027,
      0.198
    ],
    "url": "/api/client/pack-assets/xmas__candy_1",
    "bytes": 57784
  },
  {
    "id": "xmas__candy_2",
    "name": "Candy 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 68,
    "dims": [
      0.095,
      0.033,
      0.01
    ],
    "url": "/api/client/pack-assets/xmas__candy_2",
    "bytes": 48812
  },
  {
    "id": "xmas__candy_3",
    "name": "Candy 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 62,
    "dims": [
      0.071,
      0.004,
      0.172
    ],
    "url": "/api/client/pack-assets/xmas__candy_3",
    "bytes": 47356
  },
  {
    "id": "xmas__candy_4",
    "name": "Candy 4",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 52,
    "dims": [
      0.027,
      0.028,
      0.007
    ],
    "url": "/api/client/pack-assets/xmas__candy_4",
    "bytes": 45832
  },
  {
    "id": "xmas__chocolate_bar",
    "name": "Chocolate Bar",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 56,
    "dims": [
      0.089,
      0.036,
      0.009
    ],
    "url": "/api/client/pack-assets/xmas__chocolate_bar",
    "bytes": 4816
  },
  {
    "id": "xmas__chocolate_bar_open",
    "name": "Chocolate Bar (Open)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 60,
    "dims": [
      0.08,
      0.036,
      0.009
    ],
    "url": "/api/client/pack-assets/xmas__chocolate_bar_open",
    "bytes": 4980
  },
  {
    "id": "xmas__gingerbread",
    "name": "Gingerbread",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 574,
    "dims": [
      0.124,
      0.163,
      0.018
    ],
    "url": "/api/client/pack-assets/xmas__gingerbread",
    "bytes": 35384
  },
  {
    "id": "xmas__marshmallow",
    "name": "Marshmallow",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 116,
    "dims": [
      0.035,
      0.035,
      0.034
    ],
    "url": "/api/client/pack-assets/xmas__marshmallow",
    "bytes": 4016
  },
  {
    "id": "xmas__simple_carrot",
    "name": "Simple Carrot",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 76,
    "dims": [
      0.05,
      0.228,
      0.05
    ],
    "url": "/api/client/pack-assets/xmas__simple_carrot",
    "bytes": 6216
  },
  {
    "id": "xmas__simple_cookie",
    "name": "Simple Cookie",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 148,
    "dims": [
      0.101,
      0.101,
      0.02
    ],
    "url": "/api/client/pack-assets/xmas__simple_cookie",
    "bytes": 9464
  },
  {
    "id": "xmas__simple_plate",
    "name": "Simple Plate",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 116,
    "dims": [
      0.265,
      0.265,
      0.016
    ],
    "url": "/api/client/pack-assets/xmas__simple_plate",
    "bytes": 3756
  },
  {
    "id": "xmas__xmas_cup_empty",
    "name": "Xmas Cup (Empty)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 276,
    "dims": [
      0.179,
      0.119,
      0.12
    ],
    "url": "/api/client/pack-assets/xmas__xmas_cup_empty",
    "bytes": 38348
  },
  {
    "id": "xmas__xmas_cup_filled",
    "name": "Xmas Cup (Filled)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Солодощі та посуд",
    "tris": 228,
    "dims": [
      0.179,
      0.119,
      0.12
    ],
    "url": "/api/client/pack-assets/xmas__xmas_cup_filled",
    "bytes": 37292
  },
  {
    "id": "xmas__big_tree_snow",
    "name": "Big Tree (Snow)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 160,
    "dims": [
      3.326,
      3.325,
      5.037
    ],
    "url": "/api/client/pack-assets/xmas__big_tree_snow",
    "bytes": 12024
  },
  {
    "id": "xmas__big_tree_1",
    "name": "Big Tree 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 105,
    "dims": [
      3.224,
      3.067,
      4.678
    ],
    "url": "/api/client/pack-assets/xmas__big_tree_1",
    "bytes": 8332
  },
  {
    "id": "xmas__big_tree_2",
    "name": "Big Tree 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 92,
    "dims": [
      3.085,
      3.085,
      5.101
    ],
    "url": "/api/client/pack-assets/xmas__big_tree_2",
    "bytes": 7452
  },
  {
    "id": "xmas__bush",
    "name": "Bush",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 64,
    "dims": [
      0.783,
      0.771,
      0.555
    ],
    "url": "/api/client/pack-assets/xmas__bush",
    "bytes": 7656
  },
  {
    "id": "xmas__bush_snow",
    "name": "Bush (snow)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 84,
    "dims": [
      0.792,
      0.786,
      0.568
    ],
    "url": "/api/client/pack-assets/xmas__bush_snow",
    "bytes": 9068
  },
  {
    "id": "xmas__chopped_tree",
    "name": "Chopped Tree",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 146,
    "dims": [
      0.675,
      0.675,
      0.663
    ],
    "url": "/api/client/pack-assets/xmas__chopped_tree",
    "bytes": 11432
  },
  {
    "id": "xmas__fireplace",
    "name": "Fireplace",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 308,
    "dims": [
      1.461,
      0.61,
      1.123
    ],
    "url": "/api/client/pack-assets/xmas__fireplace",
    "bytes": 18732
  },
  {
    "id": "xmas__fireplace_2",
    "name": "Fireplace 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 184,
    "dims": [
      1.482,
      0.599,
      1.123
    ],
    "url": "/api/client/pack-assets/xmas__fireplace_2",
    "bytes": 12168
  },
  {
    "id": "xmas__fireplace_log_1",
    "name": "Fireplace Log 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 30,
    "dims": [
      0.395,
      0.068,
      0.085
    ],
    "url": "/api/client/pack-assets/xmas__fireplace_log_1",
    "bytes": 2988
  },
  {
    "id": "xmas__fireplace_log_2",
    "name": "Fireplace Log 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 46,
    "dims": [
      0.441,
      0.078,
      0.078
    ],
    "url": "/api/client/pack-assets/xmas__fireplace_log_2",
    "bytes": 4212
  },
  {
    "id": "xmas__rock",
    "name": "Rock",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 22,
    "dims": [
      0.652,
      0.639,
      0.324
    ],
    "url": "/api/client/pack-assets/xmas__rock",
    "bytes": 3112
  },
  {
    "id": "xmas__rock_snow",
    "name": "Rock (Snow)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 36,
    "dims": [
      0.655,
      0.639,
      0.333
    ],
    "url": "/api/client/pack-assets/xmas__rock_snow",
    "bytes": 4104
  },
  {
    "id": "xmas__snow_ball",
    "name": "Snow Ball",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 64,
    "dims": [
      0.19,
      0.2,
      0.199
    ],
    "url": "/api/client/pack-assets/xmas__snow_ball",
    "bytes": 3216
  },
  {
    "id": "xmas__snow_ball_big",
    "name": "Snow Ball (Big)",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 120,
    "dims": [
      1.0,
      1.0,
      1.0
    ],
    "url": "/api/client/pack-assets/xmas__snow_ball_big",
    "bytes": 4632
  },
  {
    "id": "xmas__xmas_tree",
    "name": "Xmas Tree",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 92,
    "dims": [
      1.768,
      1.768,
      2.91
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree",
    "bytes": 7448
  },
  {
    "id": "xmas__xmas_tree_ac_0",
    "name": "Xmas Tree Ac 0",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 234,
    "dims": [
      0.129,
      0.016,
      0.187
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_ac_0",
    "bytes": 13184
  },
  {
    "id": "xmas__xmas_tree_ac_1",
    "name": "Xmas Tree Ac 1",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 18,
    "dims": [
      1.065,
      1.12,
      0.436
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_ac_1",
    "bytes": 39828
  },
  {
    "id": "xmas__xmas_tree_ac_2",
    "name": "Xmas Tree Ac 2",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 10,
    "dims": [
      0.898,
      0.896,
      0.226
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_ac_2",
    "bytes": 34072
  },
  {
    "id": "xmas__xmas_tree_ac_3",
    "name": "Xmas Tree Ac 3",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 80,
    "dims": [
      0.118,
      0.018,
      0.188
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_ac_3",
    "bytes": 5924
  },
  {
    "id": "xmas__xmas_tree_ac_4",
    "name": "Xmas Tree Ac 4",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 178,
    "dims": [
      0.142,
      0.142,
      0.156
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_ac_4",
    "bytes": 8204
  },
  {
    "id": "xmas__xmas_tree_ac_5",
    "name": "Xmas Tree Ac 5",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 58,
    "dims": [
      0.129,
      0.129,
      0.166
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_ac_5",
    "bytes": 5052
  },
  {
    "id": "xmas__xmas_tree_star",
    "name": "Xmas Tree Star",
    "pack": "xmas",
    "packTitle": "Xmas Mini Set",
    "category": "Ялинки та природа",
    "tris": 58,
    "dims": [
      0.259,
      0.061,
      0.295
    ],
    "url": "/api/client/pack-assets/xmas__xmas_tree_star",
    "bytes": 5308
  }
];

export const PACK_CATEGORIES: string[] = Array.from(new Set(PACK_CATALOG.map((entry) => entry.category)));
