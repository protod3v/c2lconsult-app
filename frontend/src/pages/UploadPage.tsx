import React, { useState } from 'react';
import { Button, message, Steps, Card, Progress, Alert } from 'antd';
import { FileTextOutlined, CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons';
import UploadZone from '../components/upload/UploadZone';
import MainLayout from '../components/layout/MainLayout';
import type { UploadResponse } from '../services/uploadService';
import { uploadService } from '../services/uploadService';

const UploadPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploadResponses, setUploadResponses] = useState<UploadResponse[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileUpload = (files: File[]) => {
    setUploadedFiles(files);
    message.success(`${files.length} file(s) uploaded successfully`);
    setCurrentStep(1);
  };

  const handleProcessFiles = async () => {
    setIsProcessing(true);
    try {
      const responses = await uploadService.processUploadedFiles(uploadedFiles);
      setUploadResponses(responses);
      
      // Check if all uploads were successful
      const allSuccessful = responses.every(response => response.success);
      
      if (allSuccessful) {
        message.success('All files processed successfully');
        setCurrentStep(2);
      } else {
        message.warning('Some files had issues during processing');
      }
    } catch (error) {
      message.error('File processing failed');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setUploadedFiles([]);
    setUploadResponses([]);
    setIsProcessing(false);
  };

  const steps = [
    {
      title: 'Upload Files',
      icon: <FileTextOutlined />,
      content: (
        <div className="max-w-3xl mx-auto">
          <Card className="shadow-lg border-0">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">Upload Excel Files</h2>
              <p className="text-gray-600">Select one or more Excel files to analyze</p>
            </div>
            <UploadZone onFileUpload={handleFileUpload} />
          </Card>
        </div>
      )
    },
    {
      title: 'Preview & Validate',
      icon: <LoadingOutlined />,
      content: (
        <div className="max-w-4xl mx-auto">
          <Card title="File Validation" className="shadow-lg border-0 mb-6">
            <div className="mb-6">
              <Alert 
                message="Files Ready for Processing" 
                description="Review the uploaded files below and click 'Process Files' to continue."
                type="info" 
                showIcon 
                className="mb-4"
              />
            </div>
            
            <div className="space-y-3 mb-6">
              {uploadedFiles.map((file, index) => {
                const response = uploadResponses[index];
                return (
                  <Card 
                    key={index} 
                    size="small"
                    className="hover:shadow-md transition-shadow"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-3">
                        <FileTextOutlined className="text-blue-500 text-lg" />
                        <div>
                          <div className="font-medium text-gray-800">{file.name}</div>
                          <div className="text-sm text-gray-500">
                            Size: {(file.size / 1024).toFixed(2)} KB
                          </div>
                        </div>
                      </div>
                      {response && (
                        <div className={`
                          px-3 py-1 rounded-full text-sm font-medium
                          ${response.success 
                            ? 'bg-green-100 text-green-700 border border-green-200' 
                            : 'bg-red-100 text-red-700 border border-red-200'
                          }
                        `}>
                          {response.success ? 'Ready' : 'Error'}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>

            <div className="flex justify-between items-center">
              <Button 
                onClick={handleReset}
                className="bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200"
              >
                Start Over
              </Button>
              <Button 
                type="primary" 
                size="large"
                onClick={handleProcessFiles}
                loading={isProcessing}
                disabled={isProcessing}
                className="px-8"
              >
                {isProcessing ? 'Processing Files...' : 'Process Files'}
              </Button>
            </div>
          </Card>
        </div>
      )
    },
    {
      title: 'Processing Complete',
      icon: <CheckCircleOutlined />,
      content: (
        <div className="max-w-4xl mx-auto">
          <Card className="shadow-lg border-0 mb-6">
            <div className="text-center mb-6">
              <CheckCircleOutlined className="text-green-500 text-5xl mb-4" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">Processing Complete!</h2>
              <p className="text-gray-600">Your files have been successfully processed and are ready for analysis.</p>
            </div>

            <Progress 
              percent={100} 
              status="success" 
              className="mb-6"
              strokeColor="#52c41a"
            />
          </Card>

          <Card title="Processing Results" className="shadow-lg border-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {uploadResponses.map((response, index) => (
                <Card 
                  key={index} 
                  size="small"
                  className="bg-gradient-to-r from-green-50 to-blue-50 border-l-4 border-green-400"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-700">Filename:</span>
                      <span className="text-gray-900">{response.data?.filename}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-700">Ingest ID:</span>
                      <span className="text-blue-600 font-mono text-sm">{response.data?.ingestId}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-700">Status:</span>
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                        {response.data?.status}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <div className="mt-8 text-center">
              <Button 
                type="primary" 
                size="large"
                onClick={handleReset}
                className="mr-4"
              >
                Upload More Files
              </Button>
              <Button 
                size="large"
                className="bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100"
              >
                View Data Analysis
              </Button>
            </div>
          </Card>
        </div>
      )
    }
  ];

  return (
    <MainLayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="container mx-auto px-6 py-8">
          {/* Header Section */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Data Upload Center</h1>
            <p className="text-xl text-gray-600">Upload and process your Excel files with ease</p>
          </div>
          
          {/* Progress Steps */}
          <div className="max-w-4xl mx-auto mb-8">
            <Steps 
              current={currentStep} 
              size="default"
              className="mb-8"
            >
              {steps.map((item, index) => (
                <Steps.Step 
                  key={item.title} 
                  title={item.title}
                  icon={item.icon}
                  className="font-medium"
                />
              ))}
            </Steps>
          </div>
          
          {/* Content Area */}
          <div className="steps-content">
            {steps[currentStep].content}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default UploadPage;
