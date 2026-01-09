import { memoryStorage } from 'multer';

// Multer configuration for PDF files (resumes)
export const pdfMulterConfig = {
  storage: memoryStorage(), // store file in memory
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.match(/^application\/(pdf|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/)) {
      cb(new Error('Only PDF and DOCX files are allowed'), false);
    } else {
      cb(null, true);
    }
  },
};


// Multer configuration for image files (logos)
export const imageMulterConfig = {
  storage: memoryStorage(), // store file in memory
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max for images
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.match(/^image\/(jpeg|png|jpg|gif)$/)) {
      cb(new Error('Only image files (JPEG, PNG, GIF) are allowed'), false);
    } else {
      cb(null, true);
    }
  },
};
