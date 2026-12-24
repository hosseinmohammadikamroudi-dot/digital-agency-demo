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

export type PutObjectInput = {
  key: string
  body: Uint8Array | string
  contentType: string
  cacheControl?: string
}

export type DownloadUrlOptions = {
  contentDisposition?: string
  contentType?: string
}

export interface StorageProvider {
  readonly bucket: string
  createUploadUrl(input: UploadUrlInput): Promise<UploadUrlResult>
  createDownloadUrl(key: string, expiresInSeconds?: number, options?: DownloadUrlOptions): Promise<string>
  putObject(input: PutObjectInput): Promise<void>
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
  private readonly signingClient: S3Client

  constructor(options: S3StorageOptions) {
    this.bucket = options.bucket
    const clientConfig = {
      region: options.region,
      forcePathStyle: options.forcePathStyle,
      credentials: {
        accessKeyId: options.accessKey,
        secretAccessKey: options.secretKey,
      },
    }
    // API calls use the internal endpoint; presigned URLs are signed for the
    // browser-facing origin when S3_PUBLIC_URL is configured.
    this.client = new S3Client({ endpoint: options.endpoint, ...clientConfig })
    this.signingClient = options.publicUrl
      ? new S3Client({ endpoint: options.publicUrl, ...clientConfig })
      : this.client
  }

  async createUploadUrl(input: UploadUrlInput): Promise<UploadUrlResult> {
    const expiresInSeconds = input.expiresInSeconds ?? 600
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: input.key,
      ContentType: input.contentType,
    })
    const url = await getSignedUrl(this.signingClient, command, { expiresIn: expiresInSeconds })
    return {
      url,
      headers: { 'Content-Type': input.contentType },
      expiresInSeconds,
    }
  }

  async createDownloadUrl(key: string, expiresInSeconds = 600, options: DownloadUrlOptions = {}): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ...(options.contentDisposition ? { ResponseContentDisposition: options.contentDisposition } : {}),
      ...(options.contentType ? { ResponseContentType: options.contentType } : {}),
    })
    return getSignedUrl(this.signingClient, command, { expiresIn: expiresInSeconds })
  }

  async putObject(input: PutObjectInput): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        ...(input.cacheControl ? { CacheControl: input.cacheControl } : {}),
      }),
    )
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
