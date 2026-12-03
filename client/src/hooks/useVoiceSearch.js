import { useCallback, useEffect, useRef, useState } from 'react';

// Uses the browser's built-in Web Speech API. No audio is stored or sent to our API.
const useVoiceSearch = ({ onResult, lang = 'en-IN' } = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const onResultRef = useRef(onResult);
  const submittedRef = useRef(false);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  const supported = typeof window !== 'undefined' && Boolean(
    window.SpeechRecognition || window.webkitSpeechRecognition
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const startListening = useCallback(() => {
    if (!supported) {
      setError('Voice search is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    recognitionRef.current?.abort();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    submittedRef.current = false;
    setError('');

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      let transcript = '';
      let isFinal = false;

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
        isFinal = isFinal || event.results[index].isFinal;
      }

      if (isFinal && transcript.trim() && !submittedRef.current) {
        submittedRef.current = true;
        onResultRef.current?.(transcript.trim());
        recognition.stop();
      }
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setError(event.error === 'not-allowed'
          ? 'Microphone access was blocked. Allow it in your browser settings to use voice search.'
          : 'Voice search could not hear that. Please try again.');
      }
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  }, [lang, supported]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { supported, isListening, error, startListening, stopListening };
};

export default useVoiceSearch;
