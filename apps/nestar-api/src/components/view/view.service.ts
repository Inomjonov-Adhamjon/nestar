import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { View } from '../../libs/dto/view/view.js';
import { ViewInput } from '../../libs/dto/view/view.input.js';
import { T } from '../../libs/types/common.js';

@Injectable()
export class ViewService {
    constructor(@InjectModel("View") private readonly viewModel: Model<View>) { }


    public async recordView(input: ViewInput): Promise<View | null> {
        const viewExist = await this.checkViewExistance(input);

        if(!viewExist) {
            console.log("-new view insertion-");
            return await this.viewModel.create(input)
        } else return null



        return null
    }

    private async checkViewExistance(input: ViewInput): Promise<View | null> {
        const { memberId, viewRefId } = input;
        const search: T = { memberId: memberId, viewRefId: viewRefId };
        return await this.viewModel.findOne(search).exec()
    }
}
