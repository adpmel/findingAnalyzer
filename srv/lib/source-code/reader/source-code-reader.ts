import type { SapObject } from "../model/sap-object";

export interface SourceCodeReader {
  readSource(objectType: string, objectName: string): Promise<SapObject | null>;
  objectExists(objectType: string, objectName: string): Promise<boolean>;
  testConnection(): Promise<void>;
}
