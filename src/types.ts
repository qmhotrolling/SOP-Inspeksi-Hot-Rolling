export interface DefectSeverity {
  description: string;
  criteria?: string;
  imageUrl?: string;
}

export interface SubDefect {
  code: string;
  name: string;
  imageUrl?: string;
  description?: string;
  severities?: {
    L?: DefectSeverity; // Light / Ringan
    M?: DefectSeverity; // Medium / Sedang
    H?: DefectSeverity; // Heavy / Parah
    S?: DefectSeverity; // Very Heavy / Sangat Parah
  };
}

export interface Defect {
  code: string;
  name: string;
  definition: string;
  process: string;
  position: string;
  causes: string[];
  handling?: string;
  actions: string[];
  severities?: {
    L?: DefectSeverity; // Light / Ringan
    M?: DefectSeverity; // Medium / Sedang
    H?: DefectSeverity; // Heavy / Parah
    S?: DefectSeverity; // Very Heavy / Sangat Parah
  };
  otherInfo?: string;
  standardsTable?: {
    title?: string;
    headers: string[];
    rows: string[][];
  };
  subCodes?: SubDefect[];
  imageUrl?: string;
}

export interface InspectionLog {
  id: string;
  timestamp: string;
  coilNumber: string;
  defectCode: string;
  severity: "L" | "M" | "H" | "S";
  notes?: string;
  operatorEmail: string;
}

export interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}
