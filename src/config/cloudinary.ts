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
    // Force PDFs to be uploaded as raw files
    const uploadOptions: UploadApiOptions = {
      folder,
      resource_type: 'auto',
      overwrite:true, 
      invalidate:true,
      access_mode: "public",
       format: 'pdf',
      ...options,
    };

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

  async deleteFile(publicId: string, resourceType: 'image' | 'raw' = 'image') {
    return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  }
}
