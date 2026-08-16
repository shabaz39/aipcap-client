import { pipeline, env } from '@xenova/transformers';

// Configure environment
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;

interface TransformerModels {
  classifier: any;
  summarizer: any;
}

class TransformerManager {
  private static instance: TransformerManager;
  private models: Partial<TransformerModels> = {};
  private initializationPromise: Promise<void> | null = null;
  private initializationError: Error | null = null;
  private retryCount = 0;
  private maxRetries = 3;
  private retryDelay = 2000;

  private constructor() {}

  static getInstance(): TransformerManager {
    if (!TransformerManager.instance) {
      TransformerManager.instance = new TransformerManager();
    }
    return TransformerManager.instance;
  }

  async initialize(): Promise<TransformerModels> {
    if (this.models.classifier && this.models.summarizer) {
      return this.models as TransformerModels;
    }

    if (this.initializationError && this.retryCount >= this.maxRetries) {
      throw new Error('Max retry attempts reached for transformer initialization');
    }

    if (this.initializationPromise) {
      try {
        await this.initializationPromise;
        return this.models as TransformerModels;
      } catch (error) {
        // If the existing promise failed, we'll try again below
        this.initializationPromise = null;
      }
    }

    this.initializationPromise = this.initializeModels();
    
    try {
      await this.initializationPromise;
      this.initializationError = null;
      this.retryCount = 0;
      return this.models as TransformerModels;
    } catch (error) {
      this.initializationError = error as Error;
      this.retryCount++;
      
      if (this.retryCount < this.maxRetries) {
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this.initialize();
      }
      
      throw error;
    }
  }

  private async initializeModels(): Promise<void> {
    try {
      // Initialize models sequentially to avoid memory issues
      this.models.classifier = await pipeline(
        'text-classification',
        'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
        { quantized: true }
      );

      this.models.summarizer = await pipeline(
        'summarization',
        'Xenova/distilbart-cnn-6-6',
        { quantized: true }
      );
    } catch (error) {
      this.models = {};
      throw error;
    }
  }

  async classifyText(text: string): Promise<{ label: string; score: number }> {
    const models = await this.initialize();
    const result = await models.classifier(text);
    return result[0];
  }

  async summarizeText(text: string): Promise<string> {
    const models = await this.initialize();
    const result = await models.summarizer(text, {
      max_length: 130,
      min_length: 30,
      do_sample: false
    });
    return result[0].summary_text;
  }
}

export const transformerManager = TransformerManager.getInstance();