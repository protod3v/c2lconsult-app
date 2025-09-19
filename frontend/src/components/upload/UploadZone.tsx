import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { InboxOutlined } from '@ant-design/icons';
import { message, Upload } from 'antd';
import type { RcFile, UploadFile, UploadProps } from 'antd/es/upload/interface';

const { Dragger } = Upload;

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
      message.error('Please upload only Excel files (.xlsx, .xls)');
      return;
    }

    const newFileList: UploadFile[] = excelFiles.map((file: File) => {
      const rcFile = file as RcFile;
      return {
        uid: rcFile.uid || file.name,
        name: rcFile.name,
        status: 'done',
        size: rcFile.size,
        type: rcFile.type,
        originFileObj: rcFile,
        // Use a separate property for last modified date
        lastModified: rcFile.lastModified
      };
    });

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

  const handleRemove: UploadProps['onRemove'] = (file) => {
    setFileList(prevFiles => prevFiles.filter(f => f.uid !== file.uid));
    return true;
  };

  const handleChange: UploadProps['onChange'] = (info) => {
    const { fileList } = info;
    setFileList(fileList);
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <Dragger 
        {...getRootProps()}
        multiple
        beforeUpload={() => false} // Prevent auto upload
        onRemove={handleRemove}
        onChange={handleChange}
        fileList={fileList}
      >
        <input {...getInputProps()} />
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">
          {isDragActive 
            ? 'Drop Excel files here' 
            : 'Click or drag Excel files to upload'}
        </p>
        <p className="ant-upload-hint">
          Support for .xlsx and .xls files. 
          Multiple files can be uploaded at once.
        </p>
      </Dragger>
    </div>
  );
};

export default UploadZone;
