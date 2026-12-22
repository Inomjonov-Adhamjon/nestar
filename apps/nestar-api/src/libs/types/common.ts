import { type ObjectId } from "mongoose";

export interface T {
	[key: string]: any;
}

export interface StatisticModifier {
	_id: ObjectId; // collection doc id
	targetKey: string; // memberPropertise misol
	modifier: number; //  + 1 
}
// ESM: breaks the circular import between member.ts and follow.ts in decorator metadata
export type Relation<T> = T;