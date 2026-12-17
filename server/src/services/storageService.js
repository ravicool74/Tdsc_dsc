import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env.js';

const ensureUploadDir = () => {
  if (!fs.existsSync(env.uploadDir)) {
    fs.mkdirSync(env.uploadDir, { recursive: true });
  }
};

const createS3OrR2Client = async () => {
  const { S3Client } = await import('@aws-sdk/client-s3');
  if (!env.r2Bucket || !env.r2AccessKeyId || !env.r2SecretAccessKey) {
    throw new Error('Cloudflare R2 / S3 credentials or bucket name are not configured.');
  }
  return new S3Client({
    region: env.storageProvider === 'r2' ? 'auto' : env.s3Region || 'ap-south-1',
    ...(env.r2Endpoint ? { endpoint: env.r2Endpoint } : {}),
    credentials: {
      accessKeyId: env.r2AccessKeyId,
      secretAccessKey: env.r2SecretAccessKey,
    },
  });
};

export const saveFileToStorage = async ({ buffer, originalName, mimeType, customerId }) => {
  const checksumSha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const ext = path.extname(originalName).toLowerCase();
  const safeBase = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeBase}${ext}`;
  const storageKey = `${customerId}/${uniqueName}`;

  if ((env.storageProvider === 'r2' || env.storageProvider === 's3') && env.r2Bucket) {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await createS3OrR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.r2Bucket,
        Key: storageKey,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    const provider = env.storageProvider === 'r2' ? 'r2' : 's3';
    return {
      storageProvider: provider,
      storageKey,
      fileUrl: `${provider}://${env.r2Bucket}/${storageKey}`,
      checksumSha256,
    };
  }

  ensureUploadDir();
  const customerDir = path.join(env.uploadDir, String(customerId));
  if (!fs.existsSync(customerDir)) {
    fs.mkdirSync(customerDir, { recursive: true });
  }
  const fullPath = path.join(customerDir, uniqueName);
  await fs.promises.writeFile(fullPath, buffer);

  return {
    storageProvider: 'local',
    storageKey,
    fileUrl: `/api/documents/file/${encodeURIComponent(storageKey)}`,
    checksumSha256,
  };
};

export const readFileFromStorage = async (doc) => {
  if (doc.storageProvider === 'local') {
    const safeResolved = path.resolve(env.uploadDir, doc.storageKey);
    if (!safeResolved.startsWith(path.resolve(env.uploadDir))) {
      throw new Error('Invalid storage path traversal attempt');
    }
    return fs.promises.readFile(safeResolved);
  }

  if (doc.storageProvider === 'r2' || doc.storageProvider === 's3') {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await createS3OrR2Client();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: env.r2Bucket,
        Key: doc.storageKey,
      })
    );
    const bytes = await res.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  throw new Error(`Unsupported or unconfigured cloud retrieval for provider: ${doc.storageProvider}`);
};
