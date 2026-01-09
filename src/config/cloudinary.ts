import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, UploadApiOptions } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_NAME,
      api_key: process.env.CLOUDINARY_KEY,
      api_secret: process.env.CLOUDINARY_SECRET,
    });
  }

  async uploadFile(
    file: Express.Multer.File,
    folder: string,
    options?: UploadApiOptions
  ) {
    // Determine the appropriate resource type and format based on file mimetype
    let resourceType: 'image' | 'raw' | 'video' |'auto';
    let format: string | undefined;

    if (file.mimetype.startsWith('image/')) {
      resourceType = 'image';
      // Don't force a format for images, let Cloudinary auto-detect
      format = undefined;
    } else if (file.mimetype === 'application/pdf') {
      resourceType = 'raw'; // For PDF files
      format = 'pdf';
    } else {
      resourceType = 'raw'; // For other file types like DOCX
    }

    const uploadOptions: UploadApiOptions = {
      folder,
      resource_type: resourceType,
      overwrite: true,
      invalidate: true,
      access_mode: "public",
      ...options,
    };

    // Only add format if it's defined
    if (format) {
      (uploadOptions as any).format = format;
    }

    return new Promise<any>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          uploadOptions,
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        )
        .end(file.buffer);
    });
  }

  async deleteFile(publicId: string, resourceType: 'image' | 'raw' | 'video' = 'image') {
    return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  }
}
