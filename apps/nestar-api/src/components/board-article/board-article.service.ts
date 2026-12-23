import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { BoardArticle, BoardArticles } from '../../libs/dto/board-article/board-article.js';
import { Model, ObjectId } from 'mongoose';
import { AllBoardArticlesInquiry, BoardArticleInput, BoardArticlesInquiry } from '../../libs/dto/board-article/board-article.input.js';
import { MemberService } from '../member/member.service.js';
import { ViewService } from '../view/view.service.js';
import { Direction, Message } from '../../libs/enums/common.enum.js';
import { StatisticModifier, T } from '../../libs/types/common.js';
import { BoardArticleStatus } from '../../libs/enums/board-article.enum.js';
import { ViewGroup } from '../../libs/enums/view.enum.js';
import { BoardArticleUpdate } from '../../libs/dto/board-article/board-article.update.js';
import { lookupAuthMemberLiked, lookupMember, shapeIntoMongooseObjectId } from '../../libs/config.js';
import { LikeInput } from '../../libs/dto/like/like.input.js';
import { LikeGroup } from '../../libs/enums/like.enum.js';
import { LikeService } from '../like/like.service.js';

@Injectable()
export class BoardArticleService {
    constructor(
        @InjectModel("BoardArticle")
        private readonly boardArticleModel: Model<BoardArticle>,
        private readonly memberService: MemberService,
        private readonly viewService: ViewService,
        private readonly likeService: LikeService,

    ) { }

    public async createBoardArticle(memberId: ObjectId, input: BoardArticleInput): Promise<BoardArticle> {
        input.memberId = memberId;
        // try catch aynan database validation uchun hunuk hatoni customized errorga ogirdik
        try {
            const result = await this.boardArticleModel.create(input);
            await this.memberService.memberStatsEditor({
                _id: memberId,
                targetKey: 'memberArticles',
                modifier: 1,
            });

            return result;
        } catch (err) {
            console.log('Error, Service.Model:', err);
            throw new BadRequestException(Message.CREATE_FAILED);
        }
    }

    public async getBoardArticle(memberId: ObjectId, articleId: ObjectId): Promise<BoardArticle> {
        const search: T = {
            _id: articleId,
            articleStatus: BoardArticleStatus.ACTIVE,
        };

        const targetBoardArticle: BoardArticle | null = await this.boardArticleModel.findOne(search).lean().exec();
        if (!targetBoardArticle) throw new InternalServerErrorException(Message.NO_DATA_FOUND);
        if (memberId) {
            const viewInput = { memberId: memberId, viewRefId: articleId, viewGroup: ViewGroup.ARTICLE };
            const newView = await this.viewService.recordView(viewInput);
            if (newView) {
                await this.boardArticleStatsEditor({ _id: articleId, targetKey: 'articleViews', modifier: 1 });
                targetBoardArticle.articleViews++;
            }

            // meLiked
            const likeInput = { memberId: memberId, likeRefId: articleId, likeGroup: LikeGroup.PROPERTY };
            targetBoardArticle.meLiked = await this.likeService.checkLikeExistence(likeInput);
        }

        targetBoardArticle.memberData = await this.memberService.getMember(null, targetBoardArticle.memberId);
        return targetBoardArticle;
    }

    public async updateBoardArticle(memberId: ObjectId, input: BoardArticleUpdate): Promise<BoardArticle> {
        const { _id, articleStatus } = input;

        const result = await this.boardArticleModel
            .findOneAndUpdate(
                {
                    _id: _id, //  maqolaning ID'si 
                    memberId: memberId, // muallifning ID'si 
                    articleStatus: BoardArticleStatus.ACTIVE,
                },
                input,
                { new: true },
            )
            .exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        if (articleStatus === BoardArticleStatus.DELETE) {
            await this.memberService.memberStatsEditor({
                _id: memberId,
                targetKey: 'memberArticles',
                modifier: -1,
            });
        }

        return result;
    }

    public async getBoardArticles(memberId: ObjectId, input: BoardArticlesInquiry): Promise<BoardArticles> {
        const { articleCategory, text } = input.search;
        const match: T = { articleStatus: BoardArticleStatus.ACTIVE };
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        if (articleCategory) match.articleCategory = articleCategory;
        if (text) match.articleTitle = { $regex: new RegExp(text, 'i') };
        if (input.search?.memberId) {
            match.memberId = shapeIntoMongooseObjectId(input.search.memberId);
        }
        console.log('match:', match);

        const result = await this.boardArticleModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            lookupAuthMemberLiked(memberId, "$_id"),
                            lookupMember,
                            { $unwind: '$memberData' },
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        return result[0];
    }

    public async likeTargetBoardArticle(memberId: ObjectId, likeRefId: ObjectId): Promise<BoardArticle> {
        const target: BoardArticle | null = await this.boardArticleModel
            .findOne({ _id: likeRefId, articleStatus: BoardArticleStatus.ACTIVE })
            .exec();

        if (!target) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        const input: LikeInput = {
            memberId: memberId,
            likeRefId: likeRefId,
            likeGroup: LikeGroup.ARTICLE,
        };

        const modifier: number = await this.likeService.toggleLike(input);  // +1 yoki -1
        const result = await this.boardArticleStatsEditor({
            _id: likeRefId,
            targetKey: 'articleLikes',
            modifier: modifier,   // ← o'sha son shu yerga uzatildi
        });

        if (!result) throw new InternalServerErrorException(Message.SOMETHING_WENT_WRONG);
        return result;
    }

    /** ADMIN */
    public async getAllBoardArticlesByAdmin(input: AllBoardArticlesInquiry): Promise<BoardArticles> {
        const { articleCategory, articleStatus } = input.search;
        const match: T = {};
        const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

        if (articleStatus) match.articleStatus = articleStatus;
        if (articleCategory) match.articleCategory = articleCategory;

        const result = await this.boardArticleModel
            .aggregate([
                { $match: match },
                { $sort: sort },
                {
                    $facet: {
                        list: [
                            { $skip: (input.page - 1) * input.limit },
                            { $limit: input.limit },
                            //meLiked
                            lookupMember,
                            { $unwind: '$memberData' },
                        ],
                        metaCounter: [{ $count: 'total' }],
                    },
                },
            ])
            .exec();
        if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

        return result[0];
    }

    public async updateBoardArticleByAdmin(input: BoardArticleUpdate): Promise<BoardArticle> {
        const { _id, articleStatus } = input;

        const result = await this.boardArticleModel
            .findByIdAndUpdate(
                {
                    _id: _id,
                    articleStatus: BoardArticleStatus.ACTIVE,
                },
                input,
                { new: true },
            )
            .exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        if (articleStatus === BoardArticleStatus.DELETE) {
            await this.memberService.memberStatsEditor({
                _id: result.memberId,
                targetKey: 'memberArticles',
                modifier: -1,
            });
        }
        return result;
    }

    public async removeBoardArticleByAdmin(articleId: ObjectId): Promise<BoardArticle> {
        const search: T = { _id: articleId, articleStatus: BoardArticleStatus.DELETE };
        const result = await this.boardArticleModel.findByIdAndDelete(search).exec();
        if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

        return result;
    }

    public async boardArticleStatsEditor(input: StatisticModifier): Promise<BoardArticle | null> {
        const { _id, targetKey, modifier } = input;
        return await this.boardArticleModel
            .findByIdAndUpdate(
                _id,
                { $inc: { [targetKey]: modifier } },
                {
                    new: true,
                },
            )
            .exec();
    }
}
