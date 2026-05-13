import * as dotenv from 'dotenv';
dotenv.config(); // ensure process.env is populated before any checks below

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { existsSync, mkdirSync } from 'fs';
import { writeFile } from 'fs/promises';
import { join, dirname, normalize } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: ['http://localhost:5173'],
    credentials: true,
  });

  // Local disk upload — active when USE_LOCAL_STORAGE=true
  if (process.env.USE_LOCAL_STORAGE === 'true') {
    const http = app.getHttpAdapter().getInstance();
    const uploadsRoot = join(process.cwd(), 'uploads');

    const extractKey = (url: string) =>
      url.replace(/^\/api\/local-uploads\//, '').split('?')[0];

    // PUT: receive file bytes and write to disk (stream-based, no body-parser dependency)
    http.put('/api/local-uploads/*key', (req: any, res: any) => {
      const key = extractKey(req.url as string);
      const filePath = normalize(join(uploadsRoot, key));
      if (!key || !filePath.startsWith(uploadsRoot)) {
        return res.status(400).json({ error: 'Invalid path' });
      }
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', async () => {
        try {
          mkdirSync(dirname(filePath), { recursive: true });
          await writeFile(filePath, Buffer.concat(chunks));
          res.status(200).send();
        } catch (e) {
          console.error('[LOCAL STORAGE] Write error:', e);
          res.status(500).json({ error: 'Failed to save file' });
        }
      });
      req.on('error', (e: Error) => {
        console.error('[LOCAL STORAGE] Stream error:', e);
        res.status(500).send();
      });
    });

    // GET: serve file from disk
    http.get('/api/local-uploads/*key', (req: any, res: any) => {
      const key = extractKey(req.url as string);
      const filePath = normalize(join(uploadsRoot, key));
      if (!key || !filePath.startsWith(uploadsRoot) || !existsSync(filePath)) {
        return res.status(404).json({ error: 'File not found' });
      }
      res.sendFile(filePath);
    });

    console.log(`[LOCAL STORAGE] Files will be saved to ${uploadsRoot}`);
  }

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`HealthVault API running on http://localhost:${port}/api`);
}
bootstrap();
