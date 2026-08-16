import { analyzeDocument as processDocument } from './documentProcessing';
import type {
  DocumentWithElements,
  DocumentList,
  UploadResponse,
  SOPResponse,
  SOPWithRules,
  SOPRuleResponse,
  SOPRuleMatchResponse,
} from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export class BackendApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'BackendApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new BackendApiError(
      `Could not reach the backend at ${API_BASE_URL}. Is the server running?`
    );
  }

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = await response.json();
      detail = body.detail || detail;
    } catch {
      // response wasn't JSON, keep statusText
    }
    throw new BackendApiError(detail, response.status);
  }

  return response.json();
}

/** Uploads a file to the backend, which starts real Docling-based processing in the background. */
export async function uploadDocumentToBackend(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  return request<UploadResponse>('/upload/', { method: 'POST', body: formData });
}

export async function getBackendDocument(
  documentId: string,
  includeElements = true
): Promise<DocumentWithElements> {
  return request<DocumentWithElements>(
    `/documents/${documentId}?include_elements=${includeElements}`
  );
}

/**
 * Polls the document's processing status until it reaches a terminal state.
 * There's no dedicated job-status endpoint, so this is the only way to observe
 * background processing progress from the client.
 */
export async function pollBackendDocument(
  documentId: string,
  { intervalMs = 1500, timeoutMs = 15 * 60_000 }: { intervalMs?: number; timeoutMs?: number } = {}
): Promise<DocumentWithElements> {
  const deadline = Date.now() + timeoutMs;

  while (true) {
    const document = await getBackendDocument(documentId, true);
    if (document.processing_status === 'completed' || document.processing_status === 'failed') {
      return document;
    }
    if (Date.now() >= deadline) {
      throw new BackendApiError('Timed out waiting for document processing to finish.');
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export async function listDocuments(
  { skip = 0, limit = 50 }: { skip?: number; limit?: number } = {}
): Promise<DocumentList> {
  return request<DocumentList>(`/documents/?skip=${skip}&limit=${limit}`);
}

// --- SOP Rule Builder ---

export async function createSOP(name: string, description?: string): Promise<SOPResponse> {
  return request<SOPResponse>('/sops/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description }),
  });
}

export async function listSOPs(): Promise<SOPResponse[]> {
  return request<SOPResponse[]>('/sops/');
}

export async function getSOP(sopId: string): Promise<SOPWithRules> {
  return request<SOPWithRules>(`/sops/${sopId}`);
}

export async function deleteSOP(sopId: string): Promise<void> {
  await request(`/sops/${sopId}`, { method: 'DELETE' });
}

export interface CreateSOPRuleInput {
  name: string;
  description: string;
  validation_hint?: string;
  required?: boolean;
  order_index?: number;
  example_document_id?: string;
  example_element_id?: string;
  example_content?: string;
}

export async function createSOPRule(
  sopId: string,
  rule: CreateSOPRuleInput
): Promise<SOPRuleResponse> {
  return request<SOPRuleResponse>(`/sops/${sopId}/rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rule),
  });
}

export async function updateSOPRule(
  sopId: string,
  ruleId: string,
  updates: Partial<Pick<CreateSOPRuleInput, 'name' | 'description' | 'validation_hint' | 'required' | 'order_index'>>
): Promise<SOPRuleResponse> {
  return request<SOPRuleResponse>(`/sops/${sopId}/rules/${ruleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
}

export async function deleteSOPRule(sopId: string, ruleId: string): Promise<void> {
  await request(`/sops/${sopId}/rules/${ruleId}`, { method: 'DELETE' });
}

/** Runs LLM-based matching for every rule in the SOP against a document's extracted
 * elements. Requires OPENAI_API_KEY to be configured on the backend. */
export async function evaluateSOP(sopId: string, documentId: string): Promise<SOPRuleMatchResponse[]> {
  return request<SOPRuleMatchResponse[]>(`/sops/${sopId}/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ document_id: documentId }),
  });
}

export async function getSOPEvaluation(sopId: string, documentId: string): Promise<SOPRuleMatchResponse[]> {
  return request<SOPRuleMatchResponse[]>(`/sops/${sopId}/evaluations/${documentId}`);
}

export async function analyzeDocument(file: File) {
  try {
    // Add file validation
    if (!file) {
      throw new Error('No file provided');
    }

    if (file.size === 0) {
      throw new Error('File is empty');
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error('File size exceeds 10MB limit');
    }

    return await processDocument(file);
  } catch (error) {
    console.error('Error analyzing document:', error);
    // Return a structured error response
    return {
      type: file.type,
      name: file.name,
      size: file.size,
      content: '',
      summary: {
        wordCount: 0,
        aiAnalysis: {
          summary: "Unable to process document. Please try again with a different file.",
          topics: [],
          keyInsights: [],
          sentiment: "neutral"
        }
      }
    };
  }
}