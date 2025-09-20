import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import UploadZone from '../components/upload/UploadZone';
import MainLayout from '../components/layout/MainLayout';
import type { UploadResponse } from '../services/uploadService';
import { uploadService } from '../services/uploadService';
import { Info, FileText, CheckCircle, AlertCircle } from 'lucide-react';

const UploadPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploadResponses, setUploadResponses] = useState<UploadResponse[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileUpload = (files: File[]) => {
    setUploadedFiles(files);
    // message.success(`${files.length} file(s) uploaded successfully`);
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
        // message.success('All files processed successfully');
        setCurrentStep(2);
      } else {
        // message.warning('Some files had issues during processing');
      }
    } catch (error) {
      // message.error('File processing failed');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const stepVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: { 
      opacity: 1, 
      x: 0,
      transition: { duration: 0.5 }
    },
    exit: { 
      opacity: 0, 
      x: -50,
      transition: { duration: 0.3 }
    }
  };

  const headerVariants = {
    hidden: { opacity: 0, y: -20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6 }
    }
  };

  const stepsVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const stepItemVariants = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: { scale: 1, opacity: 1 }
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
      content: (
        <motion.div 
          className="max-w-3xl mx-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <motion.div 
            className="card bg-base-100 shadow-xl"
            initial={{ scale: 0.95, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="card-body items-center text-center">
              <motion.h2 
                className="card-title text-2xl font-bold text-primary mb-2"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                Upload Excel Files
              </motion.h2>
              <p className="text-base-content/70 mb-6">Select one or more Excel files to analyze</p>
              <UploadZone onFileUpload={handleFileUpload} />
            </div>
          </motion.div>
        </motion.div>
      )
    },
    {
      title: 'Preview & Validate',
      content: (
        <motion.div className="max-w-4xl mx-auto">
          <motion.div 
            className="card bg-base-100 shadow-xl mb-6"
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <div className="card-body">
              <motion.div 
                className="alert alert-info mb-6"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Info className="stroke-current shrink-0 w-6 h-6" />
                <span>Files Ready for Processing - Review the uploaded files below and click 'Process Files' to continue.</span>
              </motion.div>
              
              <motion.div 
                className="space-y-4 mb-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {uploadedFiles.map((file, index) => {
                  const response = uploadResponses[index];
                  return (
                    <motion.div
                      key={index}
                      className="card bg-base-100 hover:bg-base-200 transition-all duration-200 compact"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <div className="card-body">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <FileText className="h-6 w-6 text-primary" />
                            <div>
                              <div className="font-semibold text-base-content">{file.name}</div>
                              <div className="text-sm text-base-content/60">
                                Size: {(file.size / 1024).toFixed(2)} KB
                              </div>
                            </div>
                          </div>
                          {response && (
                            <div className={`badge ${response.success ? 'badge-success' : 'badge-error'}`}>
                              {response.success ? 'Ready' : 'Error'}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>

              <motion.div 
                className="flex justify-between items-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <motion.button
                  onClick={handleReset}
                  className="btn btn-ghost btn"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Start Over
                </motion.button>
                <motion.button
                  className={`btn btn-primary btn-lg px-8 ${isProcessing ? 'loading' : ''}`}
                  onClick={handleProcessFiles}
                  disabled={isProcessing}
                  whileHover={isProcessing ? {} : { scale: 1.05 }}
                  whileTap={isProcessing ? {} : { scale: 0.95 }}
                >
                  {isProcessing ? 'Processing Files...' : 'Process Files'}
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )
    },
    {
      title: 'Processing Complete',
      content: (
        <motion.div className="max-w-4xl mx-auto">
          <motion.div 
            className="card bg-base-100 shadow-xl mb-6"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="card-body items-center text-center">
              <motion.div 
                className="h-16 w-16 text-success mb-4 mx-auto"
                initial={{ scale: 0, rotate: 180 }}
                animate={{ scale: 1, rotate: 360 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              >
                <CheckCircle className="h-16 w-16" />
              </motion.div>
              <motion.h2 
                className="card-title text-2xl font-bold text-success mb-2"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.4, delay: 0.2 }}
              >
                Processing Complete!
              </motion.h2>
              <p className="text-base-content/70 mb-6">Your files have been successfully processed and are ready for analysis.</p>

              <motion.progress 
                className="progress progress-success w-full mb-6"
                value="100" 
                max="100"
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />
            </div>
          </motion.div>

          <motion.div 
            className="card bg-base-100 shadow-xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="card-body">
              <motion.h3 
                className="card-title mb-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                Processing Results
              </motion.h3>
              <motion.div 
                className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                {uploadResponses.map((response, index) => (
                  <motion.div
                    key={index}
                    className="card bg-gradient-to-r from-success/10 to-info/10 border-l-4 border-success compact"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                  >
                    <div className="card-body">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-base-content">Filename:</span>
                          <span className="text-base-content">{response.data?.filename}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-base-content">Ingest ID:</span>
                          <span className="text-primary font-mono text-sm">{response.data?.ingestId}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-base-content">Status:</span>
                          <span className="badge badge-success">
                            {response.data?.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div 
                className="flex justify-center space-x-4 mt-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <motion.button
                  className="btn btn-primary btn-lg"
                  onClick={handleReset}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Upload More Files
                </motion.button>
                <motion.button
                  className="btn btn-outline btn-lg"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  View Data Analysis
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )
    }
  ];

  return (
    <MainLayout>
      <div className="min-h-screen bg-base-100">
        <div className="container mx-auto px-4 py-8">
          {/* Header Section */}
          <motion.div 
            className="text-center mb-8"
            initial="hidden"
            animate="visible"
            variants={headerVariants}
          >
            <motion.h1 
              className="text-4xl font-bold text-primary mb-2"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.4, delay: 0.2 }}
            >
              Data Upload Center
            </motion.h1>
            <p className="text-xl text-base-content/70">Upload and process your Excel files with ease</p>
          </motion.div>
          
          {/* Progress Steps */}
          <motion.div 
            className="max-w-4xl mx-auto mb-8"
            initial="hidden"
            animate="visible"
            variants={stepsVariants}
          >
            <div className="steps steps-horizontal max-w-full">
              {steps.map((step, index) => (
                <motion.div 
                  key={step.title} 
                  className={`step ${index <= currentStep ? 'step-primary' : ''}`}
                  variants={stepItemVariants}
                >
                  {step.title}
                </motion.div>
              ))}
            </div>
          </motion.div>
          
          {/* Content Area */}
          <div className="max-w-6xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={stepVariants}
              >
                {steps[currentStep].content}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default UploadPage;
