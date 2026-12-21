import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { MemberService } from './member.service.js';
import { AgentsInquiry, LoginInput, MemberInput, MembersInquiry } from '../../libs/dto/member/member.input.js';
import { Member, Members } from '../../libs/dto/member/member.js';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import * as mongoose from 'mongoose';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { MemberType } from '../../libs/enums/member.enum.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { MemberUpdate } from '../../libs/dto/member/member.update.js';
import { getSerialForImage, shapeIntoMongooseObjectId, validMimeTypes } from '../../libs/config.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { GraphQLUpload, type FileUpload } from 'graphql-upload';
import { createWriteStream } from 'fs';
import { Message } from '../../libs/enums/common.enum.js';


@Resolver()
export class MemberResolver {
    constructor(private readonly memberService: MemberService) { }

    // SignUp
    @Mutation(() => Member)
    public async signup(@Args("input") input: MemberInput): Promise<Member> {
        console.log("Mutation: signup");
        return await this.memberService.signup(input);
    }
    // Login
    @Mutation(() => Member)
    public async login(@Args("input") input: LoginInput): Promise<Member> {
        console.log("Mutation: login");
        return await this.memberService.login(input);
    }

    // checkAuth
    @UseGuards(AuthGuard)
    @Query(() => String)
    public async checkAuth(@AuthMember('memberNick') memberNick: string): Promise<string> {
        console.log("Mutation: checkAuth")
        return `hi ${memberNick}`
    }
    // checkAuthRoles
    @Roles(MemberType.USER, MemberType.AGENT)
    @UseGuards(RolesGuard)
    @Query(() => String)
    public async checkAuthRoles(@AuthMember() authMember: Member): Promise<string> {
        console.log("Mutation: checkAuthRoles")
        return `hi ${authMember.memberNick} you are ${authMember.memberType}`
    }

    // updateMember
    @UseGuards(AuthGuard)
    @Mutation(() => Member)
    public async updateMember(
        @Args('input') input: MemberUpdate,
        @AuthMember('_id') memberId: mongoose.ObjectId
    ): Promise<Member> {
        console.log("Mutation: updateMember")
        delete (input as any)._id;
        return await this.memberService.updateMember(memberId, input);
    }

    // Getmember
    @UseGuards(WithoutGuard)
    @Query(() => Member)
    public async getMember(
        @Args("memberId") input: string,
        @AuthMember('_id') memberId: mongoose.ObjectId
    ): Promise<Member> {
        console.log("Query: getMember")
        const targetId = shapeIntoMongooseObjectId(input)


        return await this.memberService.getMember(memberId, targetId);
    }

    @UseGuards(WithoutGuard)
    @Query(() => Members)
    public async getAgents(
        @Args("input") input: AgentsInquiry,
        @AuthMember('_id') memberId: mongoose.ObjectId
    ): Promise<Members> {

        return this.memberService.getAgents(memberId, input)
    }


    @UseGuards(AuthGuard)
    @Mutation(() => Member)
    public async likeTargetMember(@Args("memberId") input: string, @AuthMember('_id') memberId: mongoose.ObjectId,): Promise<Member> {
        console.log('Mutation: likeTargetMember');
        const likeRefId = shapeIntoMongooseObjectId(input);
        return await this.memberService.likeTargetMember(memberId, likeRefId);
    }

    /** ADMIN**/
    // Authorization Admin
    @Roles(MemberType.ADMIN)
    @UseGuards(RolesGuard)
    @Query(() => Members)
    public async getAllMembersByAdmin(@Args("input") input: MembersInquiry): Promise<Members> {
        return await this.memberService.getAllMembersByAdmin(input);
    }

    // Authorization Admin
    @Roles(MemberType.ADMIN)
    @UseGuards(RolesGuard)
    @Mutation(() => Member)
    public async updateMemberByAdmin(@Args('input') input: MemberUpdate,): Promise<Member> {
        console.log("Mutation: updateMemberByAdmin")
        return await this.memberService.updateMemberByAdmin(input);
    }


    // ===========
    /** UPLOADER **/
    @UseGuards(AuthGuard)
    @Mutation((returns) => String)
    public async imageUploader(
        @Args({ name: 'file', type: () => GraphQLUpload })
        { createReadStream, filename, mimetype }: FileUpload,
        @Args('target') target: String,
    ): Promise<string> {
        console.log('Mutation: imageUploader');

        if (!filename) throw new Error(Message.UPLOAD_FAILED);
        const validMime = validMimeTypes.includes(mimetype);
        if (!validMime) throw new Error(Message.PROVIDE_ALLOWED_FORMAT);

        const imageName = getSerialForImage(filename);
        const url = `uploads/${target}/${imageName}`;
        const stream = createReadStream();

        const result = await new Promise((resolve, reject) => {
            stream
                .pipe(createWriteStream(url))
                .on('finish', async () => resolve(true))
                .on('error', () => reject(false));
        });
        if (!result) throw new Error(Message.UPLOAD_FAILED);

        return url;
    }

    @UseGuards(AuthGuard)
    @Mutation((returns) => [String])
    public async imagesUploader(
        @Args('files', { type: () => [GraphQLUpload] })
        files: Promise<FileUpload>[],
        @Args('target') target: String,
    ): Promise<string[]> {
        console.log('Mutation: imagesUploader');

        const uploadedImages: string[] = [];
        const promisedList = files.map(async (img: Promise<FileUpload>, index: number): Promise<Promise<void>> => {
            try {
                const { filename, mimetype, encoding, createReadStream } = await img;

                const validMime = validMimeTypes.includes(mimetype);
                if (!validMime) throw new Error(Message.PROVIDE_ALLOWED_FORMAT);

                const imageName = getSerialForImage(filename);
                const url = `uploads/${target}/${imageName}`;
                const stream = createReadStream();

                const result = await new Promise((resolve, reject) => {
                    stream
                        .pipe(createWriteStream(url))
                        .on('finish', () => resolve(true))
                        .on('error', () => reject(false));
                });
                if (!result) throw new Error(Message.UPLOAD_FAILED);

                uploadedImages[index] = url;
            } catch (err) {
                console.log('Error, file missing!');
            }
        });

        await Promise.all(promisedList);
        return uploadedImages;
    }
}
