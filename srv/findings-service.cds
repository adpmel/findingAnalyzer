using { finding.analyzer as db } from '../db/schema';

@readonly
service FindingsService {
  entity Findings as projection on db.Findings;
}
