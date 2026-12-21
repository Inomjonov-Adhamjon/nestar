import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import FollowSchema from '../../schemas/Follow.model.js';
import { AuthModule } from '../auth/auth.module.js';
import { MemberModule } from '../member/member.module.js';
import { FollowResolver } from './follow.resolver.js';
import { FollowService } from './follow.service.js';

@Module({
     imports: [
        MongooseModule.forFeature([{ name: 'Follow', schema: FollowSchema }]),
        AuthModule,
        MemberModule,
    ],
    providers: [FollowResolver, FollowService],
    exports: [FollowService],
})
export class FollowModule {}

