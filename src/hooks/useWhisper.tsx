import { useEffect } from 'react';
import { initWhisper } from 'whisper.rn'; // Your local C++ engine wrapper

export default function useWhisper() {
  useEffect(() => {
    async function setupWhisper() {
      try {
        const context = await initWhisper({
          // Point to your locally bundled tiny/base quantized ggml bin file
          filePath: require('../assets/models/ggml-tiny.en-q5_1.bin'), 
        });
        setWhisperContext(context);
        console.log("Local Whisper model loaded successfully into memory.");
      } catch (err) {
        console.error("Failed to compile local Whisper model binary:", err);
      }
    }
    setupWhisper();
  }, []);
}