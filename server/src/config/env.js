import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseAllowedOrigins = () => {
  const origins = [
    process.env.CLIENT_URL || 'http://localhost:5173',
    process.env.PORTAL_URL || 'https://apply.trivenidsc.com',
    process.env.MAIN_WEBSITE_URL || 'https://www.trivenidsc.com',
    'http://localhost:5000',
    'http://127.0.0.1:5173',
  ].filter(Boolean);
  return [...new Set(origins)];
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI || '',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  mainWebsiteUrl: process.env.MAIN_WEBSITE_URL || 'https://www.trivenidsc.com',
  portalUrl: process.env.PORTAL_URL || 'https://apply.trivenidsc.com',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  allowedOrigins: parseAllowedOrigins(),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret_replace_in_production',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_replace_in_production',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '30m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  encryptionKey:
    process.env.ENCRYPTION_KEY ||
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './storage/documents'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 5),
  r2AccountId: process.env.R2_ACCOUNT_ID || '',
  r2Bucket: process.env.R2_BUCKET || process.env.S3_BUCKET || '',
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID || '',
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY || '',
  r2Endpoint:
    process.env.R2_ENDPOINT ||
    (process.env.R2_ACCOUNT_ID
      ? `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
      : process.env.S3_ENDPOINT || ''),
  s3Region: process.env.S3_REGION || 'auto',
  uidaiAuthEnabled: process.env.UIDAI_AUTH_ENABLED === 'true',
  rdServiceEndpoint: process.env.RD_SERVICE_ENDPOINT || '',
  prodigiSignApiEnabled: process.env.PRODIGISIGN_API_ENABLED === 'true',
  prodigiSignApiBaseUrl: process.env.PRODIGISIGN_API_BASE_URL || '',
  prodigiSignPartnerId: process.env.PRODIGISIGN_PARTNER_ID || '',
  prodigiSignApiKey: process.env.PRODIGISIGN_API_KEY || '',
  prodigiSignApiSecret: process.env.PRODIGISIGN_API_SECRET || '',
};
