import { ObjectId } from "bson"

export const availableAgentsSorts = ["createdAt", "updatedAt", "membersLikes", "memberViews", "memberRank"]


export const shapeIntoMongooseObjectId = (target: any) => {
    return typeof target === 'string' ? new ObjectId(target) : target
};