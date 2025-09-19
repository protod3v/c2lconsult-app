import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export interface UploadResponse {
  success: boolean;
  message: string;
  data?: {
    ingestId: number;
    filename: string;
    sheetName: string;
    status: string;
  };
}

export const uploadService = {
  async uploadExcelFile(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('filename', file.name);
    
    // Attempt to extract sheet name from filename (you might want to improve this)
    const sheetName = file.name.split('.')[0];
    formData.append('sheetName', sheetName);

    try {
      const response = await axios.post<UploadResponse>(
        `${API_BASE_URL}/upload/excel`, 
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('File upload error:', error);
      throw error;
    }
  },

  async getUploadStatus(ingestId: number) {
    try {
      const response = await axios.get<UploadResponse>(
        `${API_BASE_URL}/upload/status/${ingestId}`
      );
      return response.data;
    } catch (error) {
      console.error('Upload status error:', error);
      throw error;
    }
  },

  async processUploadedFiles(files: File[]): Promise<UploadResponse[]> {
    return Promise.all(
      files.map(file => this.uploadExcelFile(file))
    );
  }
};
