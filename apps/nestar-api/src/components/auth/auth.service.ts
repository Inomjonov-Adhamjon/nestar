import { Injectable } from '@nestjs/common';
import bcrypt from "bcryptjs"
import { Member } from '../../libs/dto/member/member.js';
import { T } from '../../libs/types/common.js';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
    constructor(private jwtService: JwtService) { }

    public async hashPassword(memberPassword: string): Promise<string> {
        const salt = await bcrypt.genSalt();
        return await bcrypt.hash(memberPassword, salt);
    }

    public async comparePasswords(password: string, hashedPassword: string): Promise<boolean> {

        return await bcrypt.compare(password, hashedPassword)
    }

    public async createToken(member: Member): Promise<string> {
        const payload: T = {};
        // member malumotini payloadga yuklayapmiz
        // object class orqali memberni topamiz slash dogni ichidan kelsa shuni olib beradi
        Object.keys(member['_doc'] ? member['_doc'] : member).map((ele) => {
            payload[`${ele}`] = member[`${ele}`];
        });
        delete payload.memberPassword;
        // console.log("member:", payload)

        // jwtService objecti bizga tokendi hosil qladi
        return await this.jwtService.signAsync(payload);
    }

    public async verifyAuth(token: string): Promise<Member> {
        const member = await this.jwtService.verifyAsync(token);
        return member
    }



}
