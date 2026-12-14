import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { PropertyService } from './property.service.js';
import { Property } from '../../libs/dto/property/property.js';
import { PropertyInput } from '../../libs/dto/property/propertyInput.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UseGuards } from '@nestjs/common';
import { MemberType } from '../../libs/enums/member.enum.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import { type ObjectId } from 'mongoose';

@Resolver()
export class PropertyResolver {
    constructor(private readonly propertyService: PropertyService) { }

    @Roles(MemberType.AGENT)
    @UseGuards(RolesGuard)
    @Mutation(() => Property)
    public async createProperty(
        @Args('input') input: PropertyInput,
        @AuthMember("_id") memberId: ObjectId
    ): Promise<Property> {
        console.log("Mutation: createProperty")
        input.memberId = memberId;


        return this.propertyService.createProperty(input)
    }
}
