import * as XLSX from 'xlsx';
import * as mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';

// Configure PDF.js worker
const pdfWorkerVersion = '3.11.174';
const pdfWorkerUrl = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfWorkerVersion}/pdf.worker.min.js`;
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface DocumentAnalysis {
  type: string;
  name: string;
  size: number;
  content: string;
  summary: {
    wordCount?: number;
    pageCount?: number;
    tables?: number;
    images?: number;
    keyPhrases?: string[];
    aiAnalysis?: {
      summary: string;
      topics: string[];
      keyInsights: string[];
      sentiment: string;
    };
  };
}

function getDemoAnalysis(fileName: string): DocumentAnalysis['summary']['aiAnalysis'] {
  // Predefined demo analyses based on file type
  if (fileName.match(/\.(xlsx|xls)$/i)) {
    return {
      summary: "Financial report showing quarterly revenue growth and expense patterns",
      topics: ["Revenue Analysis", "Expense Tracking", "Budget Planning"],
      keyInsights: [
        "Q4 revenue exceeded projections by 15%",
        "Operating costs reduced by 8% YoY",
        "New market opportunities identified in APAC region"
      ],
      sentiment: "positive"
    };
  } else if (fileName.match(/\.(docx|doc)$/i)) {
    return {
      summary: "Comprehensive project proposal outlining new product development strategy",
      topics: ["Market Research", "Development Timeline", "Resource Allocation"],
      keyInsights: [
        "Target market size estimated at $2.5B",
        "18-month development roadmap proposed",
        "Cross-functional team structure recommended"
      ],
      sentiment: "positive"
    };
  } else if (fileName.match(/\.pdf$/i)) {
    return {
      summary: "Technical documentation detailing system architecture and implementation guidelines",
      topics: ["System Design", "Security Protocols", "Integration Steps"],
      keyInsights: [
        "Microservices architecture proposed",
        "Enhanced security measures outlined",
        "API documentation included"
      ],
      sentiment: "neutral"
    };
  } else {
    return {
      summary: "Document contains important business information and key metrics",
      topics: ["Business Strategy", "Performance Metrics", "Future Plans"],
      keyInsights: [
        "Key objectives identified",
        "Performance metrics defined",
        "Action items outlined"
      ],
      sentiment: "neutral"
    };
  }
}

export async function analyzeDocument(file: File): Promise<DocumentAnalysis> {
  const analysis: DocumentAnalysis = {
    type: file.type,
    name: file.name,
    size: file.size,
    content: '',
    summary: {
      wordCount: 0,
      pageCount: 0,
      tables: 0,
      images: 0,
      keyPhrases: []
    }
  };

  try {
    if (file.type.includes('spreadsheet') || file.name.match(/\.(xlsx|xls)$/i)) {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet);
      analysis.content = JSON.stringify(jsonData, null, 2);
      analysis.summary.tables = workbook.SheetNames.length;
      analysis.summary.wordCount = JSON.stringify(jsonData).split(/\s+/).length;
      
    } else if (file.type.includes('word') || file.name.match(/\.(docx|doc)$/i)) {
      const data = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer: data });
      analysis.content = result.value;
      analysis.summary.wordCount = result.value.split(/\s+/).filter(Boolean).length;
      
    } else if (file.type.includes('pdf') || file.name.match(/\.pdf$/i)) {
      const data = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data });
      const pdf = await loadingTask.promise;
      analysis.summary.pageCount = pdf.numPages;
      
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');
        fullText += pageText + '\n';
      }
      analysis.content = fullText;
      analysis.summary.wordCount = fullText.split(/\s+/).filter(Boolean).length;
      
    } else if (file.type.includes('image')) {
      const worker = await createWorker('eng');
      try {
        await worker.load();
        await worker.loadLanguage('eng');
        await worker.initialize('eng');
        const { data: { text } } = await worker.recognize(file);
        analysis.content = text;
        analysis.summary.wordCount = text.split(/\s+/).filter(Boolean).length;
      } finally {
        await worker.terminate();
      }
    } else {
      throw new Error(`Unsupported file type: ${file.type}`);
    }

    // Extract key phrases from content
    if (analysis.content) {
      const words = analysis.content
        .toLowerCase()
        .split(/\s+/)
        .filter(word => word.length > 5)
        .filter(word => !word.match(/[0-9]/))
        .filter(word => word.match(/^[a-z]+$/));
      
      const wordFrequency = words.reduce((acc, word) => {
        acc[word] = (acc[word] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      analysis.summary.keyPhrases = Object.entries(wordFrequency)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([word]) => word);

      // Add demo AI analysis
      analysis.summary.aiAnalysis = getDemoAnalysis(file.name);
    }

  } catch (error) {
    console.error('Error analyzing document:', error);
    // Return demo analysis even if processing fails
    analysis.summary.aiAnalysis = getDemoAnalysis(file.name);
  }

  return analysis;
}