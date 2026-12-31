export type PlantOption = { id: string; text: string };

export type PublicPlantQuestion =
	| {
			id: string;
			kind: 'choice';
			prompt: string;
			options: PlantOption[];
	  }
	| {
			id: string;
			kind: 'choice-multi';
			prompt: string;
			options: PlantOption[];
	  }
	| {
			id: string;
			kind: 'match';
			prompt: string;
			left: PlantOption[];
			right: PlantOption[];
	  }
	| {
			id: string;
			kind: 'sequence';
			prompt: string;
			items: PlantOption[];
	  }
	| {
			id: string;
			kind: 'fill';
			prompt: string;
			before: string;
			after: string;
	  };

export type PlantAnswer =
	| { selected: string[] }
	| { matches: Record<string, string> }
	| { order: string[] }
	| { text: string };
