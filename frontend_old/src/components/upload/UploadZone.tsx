import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { UploadCloud, CheckCircle, X } from 'lucide-react';

interface UploadFile {
  uid: string;
  name: string;
  status: string;
  size: number;
  type: string;
  originFileObj: File;
  lastModified: number;
}

interface UploadZoneProps {
  onFileUpload: (files: File[]) => void;
}

const UploadZone: React.FC<UploadZoneProps> = ({ onFileUpload }) => {
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    // Filter for Excel files
    const excelFiles = acceptedFiles.filter(file =>
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.type === 'application/vnd.ms-excel'
    );

    if (excelFiles.length === 0) {
      // message.error('Please upload only Excel files (.xlsx, .xls)');
      return;
    }

    const newFileList: UploadFile[] = excelFiles.map((file: File) => ({
      uid: Date.now() + Math.random().toString(36),
      name: file.name,
      status: 'done',
      size: file.size,
      type: file.type,
      originFileObj: file,
      lastModified: file.lastModified
    }));

    setFileList(prevFiles => [...prevFiles, ...newFileList]);
    onFileUpload(excelFiles);
  }, [onFileUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    multiple: true
  });

  const handleRemove = (file: UploadFile) => {
    setFileList(prevFiles => prevFiles.filter(f => f.uid !== file.uid));
  };

  const fileVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.1,
        duration: 0.3
      }
    }),
    exit: {
      opacity: 0,
      y: -10,
      scale: 0.95,
      transition: { duration: 0.2 }
    }
  };

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body items-center text-center">
        <div {...getRootProps()} className="p-8 border-2 border-dashed rounded-lg cursor-pointer min-h-[200px] flex flex-col justify-center">
          <input {...getInputProps()} />
          <motion.div
            animate={{
              scale: isDragActive ? 1.02 : 1,
              color: isDragActive ? '#3B82F6' : '#6B7280'
            }}
            transition={{ duration: 0.2 }}
            style={{
              borderColor: isDragActive ? '#3B82F6' : '#D1D5DB',
              backgroundColor: isDragActive ? 'rgba(59, 130, 246, 0.1)' : 'transparent'
            }}
            className="w-full h-full flex flex-col justify-center items-center"
          >
            <UploadCloud className="h-12 w-12 text-primary mx-auto mb-4" />
            <p className="text-lg font-medium mb-2">
              {isDragActive
                ? 'Drop Excel files here...'
                : 'Click or drag Excel files to upload'}
            </p>
            <p className="text-base-content/60 text-sm">
              Support for .xlsx and .xls files. Multiple files can be uploaded at once.
            </p>
          </motion.div>
        </div>

        {fileList.length > 0 && (
          <div className="w-full mt-6">
            <h4 className="text-lg font-semibold mb-4">Uploaded Files:</h4>
            <motion.div
              className="space-y-2"
              initial="hidden"
              animate="visible"
              variants={{
                visible: { transition: { staggerChildren: 0.1 } }
              }}
            >
              {fileList.map((file, index) => (
                <motion.div
                  key={file.uid}
                  variants={fileVariants}
                  custom={index}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex justify-between items-center p-3 bg-base-200 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="h-5 w-5 text-success" />
                    <span className="font-medium">{file.name}</span>
                    <span className="text-sm text-base-content/60">({(file.size / 1024).toFixed(1)} KB)</span>
                  </div>
                  <motion.button
                    onClick={() => handleRemove(file)}
                    whileHover={{ scale: 0.95 }}
                    whileTap={{ scale: 0.9 }}
                    className="btn btn-sm btn-ghost"
                  >
                    <X className="h-4 w-4" />
                  </motion.button>
                </motion.div>
              ))}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadZone;
