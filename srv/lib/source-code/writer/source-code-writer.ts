import type { SapObject } from "../model/sap-object";

export interface SourceCodeWriter {
  readSource(objectType: string, objectName: string): Promise<SapObject | null>;
  writeSource(objectType: string, objectName: string, sourceCode: string): Promise<void>;
  activateSource(objectType: string, objectName: string): Promise<void>;
}
