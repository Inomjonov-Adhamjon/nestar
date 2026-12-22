import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { FollowService } from './follow.service.js';
import { UseGuards } from '@nestjs/common';
import { Follower, Followers, Followings } from '../../libs/dto/follow/follow.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import mongoose from 'mongoose';
import { shapeIntoMongooseObjectId } from '../../libs/config.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { FollowInquiry } from '../../libs/dto/follow/follow.input.js';

@Resolver()
export class FollowResolver {
    constructor(private readonly followService: FollowService) { }

    @UseGuards(AuthGuard)
    @Mutation((returns) => Follower)
    public async subscribe(
        @Args('input') input: string, // kimga follow shuni idsi
        @AuthMember('_id') memberId: mongoose.ObjectId 
    ): Promise<Follower> {
        console.log('Muttation: subscribe');
        const followingId = shapeIntoMongooseObjectId(input);
        return await this.followService.subscribe(memberId, followingId);
    }

    @UseGuards(AuthGuard)
    @Mutation((returns) => Follower)
    public async unsubscribe(@Args('input') input: string, @AuthMember('_id') memberId: mongoose.ObjectId): Promise<Follower> {
        console.log('Muttation: unsubscribe');
        const followingId = shapeIntoMongooseObjectId(input);
        return await this.followService.unsubscribe(memberId, followingId);
    }

    @UseGuards(WithoutGuard)
    @Query((returns) => Followings)
    public async getMemberFollowings( // podpiski men kimlarga obunaman?
        @Args('input') input: FollowInquiry,
        @AuthMember('_id') memberId: mongoose.ObjectId,
    ): Promise<Followings> {
        console.log('Query: getMemberFollowings');
        const { followerId } = input.search;
        input.search.followerId = shapeIntoMongooseObjectId(followerId);
        return await this.followService.getMemberFollowings(memberId, input);
    }

    @UseGuards(WithoutGuard)
    @Query((returns) => Followers)
    public async getMemberFollowers( // podpischiki menga kimlar obuna?
        @Args('input') input: FollowInquiry,
        @AuthMember('_id') memberId: mongoose.ObjectId,
    ): Promise<Followers> {
        console.log('Muttation: getMemberFollowers');
        const { followingId } = input.search;
        input.search.followingId = shapeIntoMongooseObjectId(followingId);
        return await this.followService.getMemberFollowers(memberId, input);
    }
}
