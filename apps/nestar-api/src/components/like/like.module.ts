import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LikeService } from './like.service.js';
import LikeSchema from '../../schemas/Like.model.js';

@Module({
    imports: [MongooseModule.forFeature([{ name: 'Like', schema: LikeSchema }]),],
    providers: [LikeService],
    exports: [LikeService],
})
export class LikeModule { }
