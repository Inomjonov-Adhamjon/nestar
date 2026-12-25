import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BatchController } from './batch.controller.js';
import { BatchService } from './batch.service.js';
import { DatabaseModule } from './database/database.module.js';
import { ScheduleModule } from "@nestjs/schedule"

@Module({
	imports: [ConfigModule.forRoot(), DatabaseModule, ScheduleModule.forRoot()],
	controllers: [BatchController],
	providers: [BatchService],
})
export class NestarBatchModule { }