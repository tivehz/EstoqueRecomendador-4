export interface PDFGenerationOptions {
  recommendationId: number;
  title?: string;
  subtitle?: string;
}

export async function generatePDF(options: PDFGenerationOptions): Promise<Blob> {
  const response = await fetch(`/api/recommendations/${options.recommendationId}/pdf`);
  
  if (!response.ok) {
    throw new Error(`Failed to generate PDF: ${response.statusText}`);
  }
  
  return response.blob();
}

export async function downloadPDF(blob: Blob, filename: string): Promise<void> {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

export async function printPDF(blob: Blob): Promise<void> {
  const url = window.URL.createObjectURL(blob);
  const printWindow = window.open(url);
  
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
      window.URL.revokeObjectURL(url);
    };
  } else {
    window.URL.revokeObjectURL(url);
    throw new Error('Unable to open print window');
  }
}

export function createPDFFromRecommendation(recommendationId: number): Promise<Blob> {
  return generatePDF({ recommendationId });
}

export async function downloadRecommendationPDF(recommendationId: number): Promise<void> {
  try {
    const blob = await createPDFFromRecommendation(recommendationId);
    await downloadPDF(blob, `recomendacao-${recommendationId}.pdf`);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
}

export async function printRecommendationPDF(recommendationId: number): Promise<void> {
  try {
    const blob = await createPDFFromRecommendation(recommendationId);
    await printPDF(blob);
  } catch (error) {
    console.error('Error printing PDF:', error);
    throw error;
  }
}

export function validatePDFResponse(response: Response): void {
  if (!response.ok) {
    throw new Error(`PDF generation failed: ${response.status} ${response.statusText}`);
  }
  
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/pdf')) {
    throw new Error('Invalid PDF content type received');
  }
}

export async function fetchPDFWithValidation(url: string): Promise<Blob> {
  const response = await fetch(url);
  validatePDFResponse(response);
  return response.blob();
}
