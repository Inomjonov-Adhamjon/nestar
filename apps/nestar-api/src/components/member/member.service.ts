import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Member } from '../../libs/dto/member/member.js';
import { LoginInput, MemberInput } from '../../libs/dto/member/member.input.js';
import { MemberStatus } from '../../libs/enums/member.enum.js';
import { Message } from '../../libs/enums/common.enum.js';
import { AuthService } from '../auth/auth.service.js';
import { MemberUpdate } from '../../libs/dto/member/member.update.js';
import { T } from '../../libs/types/common.js';
import { ViewService } from '../view/view.service.js';
import { ViewInput } from '../../libs/dto/view/view.input.js';
import { ViewGroup } from '../../libs/enums/view.enum.js';

@Injectable()
export class MemberService {

    constructor(@InjectModel("Member") private readonly memberModel: Model<Member>,
        private authService: AuthService,
        private viewService: ViewService,
    ) { }

    public async signup(input: MemberInput): Promise<Member> {
        // hash password
        input.memberPassword = await this.authService.hashPassword(input.memberPassword);


        try {
            const result = await this.memberModel.create(input);
            // Authentication Tokens
            result.accessToken = await this.authService.createToken(result)
            return result
        } catch (err) {
            console.log("Error service.model", err);
            throw new BadRequestException(Message.USED_MEMBER_NICK_OR_PHONE)
        }
    }

    public async login(input: LoginInput): Promise<Member> {
        const { memberNick, memberPassword } = input;

        const response: Member | null = await this.memberModel
            .findOne({ memberNick: memberNick })
            .select("+memberPassword")
            .exec()

        if (!response || response.memberStatus === MemberStatus.DELETE) {
            throw new InternalServerErrorException(Message.NO_MEMBER_NICK)
        } else if (response.memberStatus === MemberStatus.BLOCK) {
            throw new InternalServerErrorException(Message.BLOCKED_USER)
        };
        // TODO compare passwords
        const isMatch = await this.authService.comparePasswords(input.memberPassword, response.memberPassword as string);
        if (!isMatch) throw new InternalServerErrorException(Message.WRONG_PASSWORD)
        response.accessToken = await this.authService.createToken(response);

        return response

    }

    public async updateMember(memberId: mongoose.ObjectId, input: MemberUpdate): Promise<Member> {
        const result: Member | null = await this.memberModel.findOneAndUpdate(
            { _id: memberId, memberStatus: MemberStatus.ACTIVE },
            input,
            { new: true }
        ).exec();

        if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

        result.accessToken = await this.authService.createToken(result)


        return result
    }

    public async getMember(memberId: mongoose.ObjectId, targetId: mongoose.ObjectId): Promise<Member> {
        const search: T = {
            _id: targetId,
            memberStatus: {
                $in: [MemberStatus.ACTIVE, MemberStatus.BLOCK]
            },
        };

        const targetMember = await this.memberModel.findOne(search).lean().exec();
        if (!targetMember) throw new InternalServerErrorException(Message.NO_DATA_FOUND)

        if (memberId) {
            const viewInput = { memberId: memberId, viewRefId: targetId, viewGroup: ViewGroup.MEMBER }
            const newView = await this.viewService.recordView(viewInput)
            if (newView) {
                await this.memberModel.findOneAndUpdate(search, { $inc: { memberViews: 1 } }, { new: true }).exec();
            };
            targetMember.memberViews++;

        }

        return targetMember
    }

    public async getAllMembersByAdmin(): Promise<string> {
        return "getAllMembersByAdmin executed"
    }

    public async updateMemberByAdmin(): Promise<string> {
        return "updateMemberByAdmin executed"
    }

}
