export type ArtifactKind = 'js' | 'css' | 'other';
export type SizeMode = 'raw' | 'gzip' | 'brotli';
export type BudgetFormat = 'table' | 'json';

export interface BudgetRule {
  readonly name: string;
  readonly kind: ArtifactKind | 'any';
  readonly maxBytes: number;
  readonly mode: SizeMode;
  readonly include: readonly string[];
}

export interface BudgetConfig {
  readonly root: string;
  readonly include: readonly string[];
  readonly exclude: readonly string[];
  readonly budgets: readonly BudgetRule[];
  readonly perFile?: Readonly<Record<string, number>>;
  readonly mode: SizeMode;
  readonly format: BudgetFormat;
}

export interface ArtifactInput {
  readonly path: string;
  readonly absolutePath: string;
  readonly kind: ArtifactKind;
  readonly bytes: Uint8Array;
}

export interface ArtifactMeasurement {
  readonly path: string;
  readonly kind: ArtifactKind;
  readonly bytes: number;
  readonly mode: SizeMode;
  readonly size: number;
}

export interface BudgetViolation {
  readonly code: 'BUDGET_EXCEEDED' | 'FILE_BUDGET_EXCEEDED' | 'MISSING_ARTIFACT';
  readonly rule: string;
  readonly path?: string;
  readonly actual: number;
  readonly max: number;
  readonly mode: SizeMode;
}

export interface CheckResult {
  readonly ok: boolean;
  readonly measurements: readonly ArtifactMeasurement[];
  readonly violations: readonly BudgetViolation[];
  readonly errors: readonly { readonly code: string; readonly message: string }[];
  readonly totals: Readonly<Record<string, number>>;
}

export const enum ExitStatus {
  pass = 0,
  violation = 1,
  usage = 2,
  error = 3,
}
