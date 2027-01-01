/** Call in a worker. Returns the UTF-8 JSON response, including OCR errors. */
export const recognizeFile: (image: string, models: string) => string;
export const cancelAll: () => void;
