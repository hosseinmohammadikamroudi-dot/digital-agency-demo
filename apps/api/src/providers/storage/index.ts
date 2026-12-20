import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { AppConfig } from '../../config/env'

export type UploadUrlInput = {
  key: string
  contentType: string
  expiresInSeconds?: number
}

export type UploadUrlResult = {
  url: string
  headers: Record<string, string>
  expiresInSeconds: number
}

export interface StorageProvider {
  readonly bucket: string
  createUploadUrl(input: UploadUrlInput): Promise<UploadUrlResult>
  createDownloadUrl(key: string, expiresInSeconds?: number): Promise<string>
}

export type S3StorageOptions = {
  endpoint: string
  region: string
  accessKey: string
  secretKey: string
  bucket: string
  forcePathStyle: boolean
  publicUrl?: string
}

export class S3StorageProvider implements StorageProvider {
  readonly bucket: string
  private readonly client: S3Client

  constructor(options: S3StorageOptions) {
    this.bucket = options.bucket
    this.client = new S3Client({
      endpoint: options.endpoint,
      region: options.region,
      forcePathStyle: options.forcePathStyle,
      credentials: {
        accessKeyId: options.accessKey,
        secretAccessKey: options.secretKey,
      },
    })
  }

  async createUploadUrl(input: UploadUrlInput): Promise<UploadUrlResult> {
    const expiresInSeconds = input.expiresInSeconds ?? 600
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: input.key,
      ContentType: input.contentType,
    })
    const url = await getSignedUrl(this.client, command, { expiresIn: expiresInSeconds })
    return {
      url,
      headers: { 'Content-Type': input.contentType },
      expiresInSeconds,
    }
  }

  async createDownloadUrl(key: string, expiresInSeconds = 600): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key })
    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds })
  }
}

export function createStorageProvider(config: AppConfig): StorageProvider {
  return new S3StorageProvider({
    endpoint: config.S3_ENDPOINT,
    region: config.S3_REGION,
    accessKey: config.S3_ACCESS_KEY,
    secretKey: config.S3_SECRET_KEY,
    bucket: config.S3_BUCKET,
    forcePathStyle: config.S3_FORCE_PATH_STYLE,
    publicUrl: config.S3_PUBLIC_URL,
  })
}
