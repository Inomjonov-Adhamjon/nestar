import { NestFactory } from '@nestjs/core';
import { NestarBatchModule } from './batch.module.js';

async function bootstrap() {
	const app = await NestFactory.create(NestarBatchModule);
	await app.listen(process.env.PORT_BATCH ?? 3000);
}
await bootstrap();