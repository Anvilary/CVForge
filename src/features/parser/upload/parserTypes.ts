import { type PdfExtractionResult } from '@/lib/parser/pdfTextExtraction'
import { type HeuristicResult as ParserHeuristicResult } from '@/lib/parser/heuristicResumeParser'
import { type CVState } from '@/features/cv/model/types'

export type HeuristicResult = ParserHeuristicResult

export interface ParserDocument {
  fileName: string
  objectUrl: string
  pdfBytes?: Uint8Array
  extraction?: PdfExtractionResult
  embeddedState?: CVState
  heuristic?: HeuristicResult
  sessionError?: string
  error?: string
}
