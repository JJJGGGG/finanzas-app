import { File, Paths } from "expo-file-system";

export function stripFilePrefix(fileName: string) {
  const nativeFilePath = fileName.startsWith('file://') 
    ? fileName.replace('file://', '') 
    : fileName;
  
  return nativeFilePath
}

export async function downloadFileIfNotExists(fileName: string, fileUrl: string, setDownloadProgress?: (percent: number) => void, alwaysDelete?: boolean) {
  const modelFile = new File(Paths.document, fileName);

  console.log(fileUrl)

  if(modelFile.exists && alwaysDelete)
    modelFile.delete()

  if (!modelFile.exists) {
    console.log('Downloading Whisper Multilingual model via modern Class API...');

    await File.downloadFileAsync(fileUrl, modelFile, {
      onProgress: (progressEvent) => {
        if (progressEvent.totalBytes > 0) {
          const progress = (progressEvent.bytesWritten / progressEvent.totalBytes) * 100;
          setDownloadProgress?.(Math.round(progress));
        }
      }
    });
    console.log('Model download completed.');
  } else {
    setDownloadProgress?.(100);
  }

  return modelFile  
}