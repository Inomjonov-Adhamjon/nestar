import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { BoardArticleService } from './board-article.service.js';
import { UseGuards } from '@nestjs/common';
import { BoardArticle, BoardArticles } from '../../libs/dto/board-article/board-article.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import mongoose from 'mongoose';
import { BoardArticleInput, BoardArticlesInquiry } from '../../libs/dto/board-article/board-article.input.js';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { shapeIntoMongooseObjectId } from '../../libs/config.js';
import { BoardArticleUpdate } from '../../libs/dto/board-article/board-article.update.js';

@Resolver()
export class BoardArticleResolver {

    constructor(private readonly boardArticleService: BoardArticleService) { }


    @UseGuards(AuthGuard)
    @Mutation(() => BoardArticle)
    public async createBoardArticle(
        @Args('input') input: BoardArticleInput,
        @AuthMember('_id') memberId: mongoose.ObjectId,
    ): Promise<BoardArticle> {
        console.log('Mutation: createBoardArticle');
        return await this.boardArticleService.createBoardArticle(memberId, input);
    }

    @UseGuards(WithoutGuard)
    @Query((returns) => BoardArticle)
    public async getBoardArticle(
        @Args('articleId') input: string,
        @AuthMember('_id') memberId: mongoose.ObjectId,
    ): Promise<BoardArticle> {
        console.log('Query:, getBoardArticle');
        const articleId = shapeIntoMongooseObjectId(input);
        return await this.boardArticleService.getBoardArticle(memberId, articleId);
    }

    @UseGuards(AuthGuard)
    @Mutation((returns) => BoardArticle)
    public async updateBoardArticle(
        @Args('input') input: BoardArticleUpdate,
        @AuthMember('_id') memberId: mongoose.ObjectId,
    ): Promise<BoardArticle> {
        console.log('Mutation:, updateBoardArticle');
        input._id = shapeIntoMongooseObjectId(input._id);
        return await this.boardArticleService.updateBoardArticle(memberId, input);
    }

    @UseGuards(WithoutGuard)
    @Query((returns) => BoardArticles)
    public async getBoardArticles(
        @Args('input') input: BoardArticlesInquiry,
        @AuthMember('_id') memberId: mongoose.ObjectId,
    ): Promise<BoardArticles> {
        console.log('Query:, getBoardArticles');
        return await this.boardArticleService.getBoardArticles(memberId, input);
    }


}
