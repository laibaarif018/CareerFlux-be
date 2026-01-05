import { memoryStorage } from 'multer';

export const multerConfig = {
  storage: memoryStorage(), // store file in memory
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (req, file, cb) => {
     if (file.mimetype !== 'application/pdf') {
      cb(new Error('Only PDF and DOCX files are allowed'), false);
    } else {
      cb(null, true);
    }
  },
};
