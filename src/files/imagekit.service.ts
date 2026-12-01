import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import ImageKitPackage = require('imagekit');
import { randomUUID } from 'node:crypto';

type ImageKitConstructor = new (options: {
  publicKey?: string;
  privateKey: string;
  urlEndpoint?: string;
}) => InstanceType<typeof ImageKitPackage>;

@Injectable()
export class ImageKitService {
  private client() {
    const { IMAGEKIT_PRIVATE_KEY, IMAGEKIT_PUBLIC_KEY, IMAGEKIT_URL_ENDPOINT } = process.env;
    if (!IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_URL_ENDPOINT) {
      throw new ServiceUnavailableException('ImageKit belum dikonfigurasi dengan lengkap');
    }

    // Support both CommonJS exports and packages exposing the constructor as `default`.
    const exported = ImageKitPackage as unknown as { default?: ImageKitConstructor } & ImageKitConstructor;
    const ImageKitConstructorValue = exported.default ?? exported;
    return new ImageKitConstructorValue({
      publicKey: IMAGEKIT_PUBLIC_KEY,
      privateKey: IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: IMAGEKIT_URL_ENDPOINT,
    });
  }

  upload(file: Buffer, fileName: string, folder: string, privateFile = false): Promise<any> {
    return this.client().upload({ file, fileName, folder, useUniqueFileName: true, ...(privateFile ? { isPrivateFile: true } : {}) });
  }

  createBrowserUploadCredentials(count: number) {
    const client = this.client();
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY!;
    const folder = '/spi/reference-documents/batch';
    const credentials = Array.from({ length: count }, () => {
      const token = randomUUID();
      const expire = Math.floor(Date.now() / 1000) + 30 * 60;
      return { ...client.getAuthenticationParameters(token, expire), token, expire };
    });
    return { publicKey, folder, credentials };
  }

  delete(fileId: string): Promise<any> {
    return this.client().deleteFile(fileId);
  }

  createSignedUrl(path: string, expireSeconds = 300): string {
    return this.client().url({ path, signed: true, expireSeconds });
  }
}
