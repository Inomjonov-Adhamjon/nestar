import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BatchController } from './batch.controller.js';
import { BatchService } from './batch.service.js';
import { DatabaseModule } from './database/database.module.js';
import { ScheduleModule } from "@nestjs/schedule"
import { MongooseModule } from '@nestjs/mongoose';
import PropertySchema from '../../nestar-api/src/schemas/Property.model.js';
import MemberSchema from '../../nestar-api/src/schemas/Member.model.js';

@Module({
	imports: [
		ConfigModule.forRoot(),
		DatabaseModule,
		ScheduleModule.forRoot(),
		MongooseModule.forFeature([
			{ name: 'Property', schema: PropertySchema },
			{ name: 'Member', schema: MemberSchema },
		]),
	],
	controllers: [BatchController],
	providers: [BatchService],
})
export class NestarBatchModule { }