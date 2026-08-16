// Mirrors server/app/schemas/*.py response shapes for the FastAPI backend.
// Keep in sync manually — there's no shared codegen between the two.

export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type ValidationStatus = 'pending' | 'approved' | 'rejected';

export interface DocumentResponse {
  id: string;
  filename: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  processing_status: string;
  processing_started_at: string | null;
  processing_completed_at: string | null;
  processing_error: string | null;
  total_pages: number | null;
  total_elements: number;
  word_count: number | null;
  has_tables: boolean;
  has_forms: boolean;
  has_images: boolean;
  layout_analysis: Record<string, unknown> | null;
  extraction_metadata: Record<string, unknown> | null;
  processing_confidence: number | null;
  ocr_confidence: number | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentWithElements extends DocumentResponse {
  elements: ElementResponse[];
  labels: LabelResponse[];
}

export interface DocumentList {
  documents: DocumentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ElementResponse {
  id: string;
  document_id: string;
  element_type: string;
  element_index: number;
  page_number: number;
  content: string | null;
  raw_content: string | null;
  bbox: Record<string, number> | null;
  layout_metadata: Record<string, unknown> | null;
  table_data: Record<string, unknown>[] | null;
  table_rows: number | null;
  table_columns: number | null;
  has_header: boolean;
  form_fields: Record<string, unknown> | null;
  field_type: string | null;
  field_value: string | null;
  image_path: string | null;
  image_metadata: Record<string, unknown> | null;
  ocr_text: string | null;
  extraction_confidence: number | null;
  ocr_confidence: number | null;
  processing_notes: string | null;
  semantic_type: string | null;
  features: Record<string, unknown> | null;
  has_embedding: boolean;
  embedding_model: string | null;
  created_at: string;
  updated_at: string;
}

export interface ElementList {
  elements: ElementResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ElementSearchRequest {
  query: string;
  element_types?: string[];
  document_id?: string;
  page_numbers?: number[];
  limit?: number;
  similarity_threshold?: number;
}

export interface ElementSearchResult {
  element: ElementResponse;
  similarity_score: number;
  matching_content: string | null;
}

export interface JobResponse {
  id: string;
  document_id: string;
  job_type: string;
  processing_config: Record<string, unknown> | null;
  status: string;
  progress: number;
  started_at: string | null;
  completed_at: string | null;
  processing_time: number | null;
  result: Record<string, unknown> | null;
  error_message: string | null;
  error_details: Record<string, unknown> | null;
  worker_id: string | null;
  queue_name: string | null;
  retry_count: number;
  max_retries: number;
  created_at: string;
  updated_at: string;
}

export interface LabelResponse {
  id: string;
  document_id: string;
  element_id: string;
  label: string;
  category: string;
  instruction: string | null;
  created_by: string | null;
  ai_generated: string;
  confidence_score: string | null;
  annotation_data: Record<string, unknown> | null;
  is_validated: string;
  validated_by: string | null;
  validated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LabelSuggestion {
  suggested_label: string;
  category: string;
  confidence: number;
  reasoning: string;
  similar_elements: string[];
}

export interface UploadResponse {
  document_id: string;
  job_id: string;
  status: string;
  filename: string;
}

export interface SOPResponse {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface SOPRuleResponse {
  id: string;
  sop_id: string;
  name: string;
  description: string;
  validation_hint: string | null;
  required: boolean;
  order_index: number;
  example_document_id: string | null;
  example_element_id: string | null;
  example_content: string | null;
  created_at: string;
  updated_at: string;
}

export interface SOPWithRules extends SOPResponse {
  rules: SOPRuleResponse[];
}

export type SOPRuleMatchStatus = 'found' | 'warning' | 'missing';

export interface SOPRuleMatchResponse {
  id: string;
  sop_id: string;
  rule_id: string;
  document_id: string;
  matched_element_id: string | null;
  status: SOPRuleMatchStatus;
  extracted_value: string | null;
  confidence: number | null;
  reasoning: string | null;
  evaluated_at: string;
}
