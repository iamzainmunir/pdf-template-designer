import type { Element, ContentElement, RepeaterElement, ConditionalElement } from '@/types/elements';
import { isContentElement, isRepeater, isConditional } from '@/types/elements';

/** Valid Handlebars identifier: letters, numbers, underscore */
const VARIABLE_NAME_REGEX = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export function isValidVariableName(name: string): boolean {
  return name.length > 0 && VARIABLE_NAME_REGEX.test(name);
}

export interface VariableUsage {
  variableName: string;
  source: string;
  elementId: string;
}

/**
 * Collect all variable names that must be unique per template:
 * - Dynamic content variableName (text/heading/button/image)
 * - Repeater listVariableName (not itemVariableName - that is scoped per block)
 * - Conditional conditionVariableName
 */
export function collectVariableUsages(elements: Element[]): VariableUsage[] {
  const usages: VariableUsage[] = [];

  function walk(el: Element) {
    if (isContentElement(el)) {
      if (el.dynamic && el.variableName?.trim()) {
        usages.push({
          variableName: el.variableName.trim(),
          source: `${el.type} element`,
          elementId: el.id,
        });
      }
    } else if (isRepeater(el)) {
      if (el.listVariableName?.trim()) {
        usages.push({
          variableName: el.listVariableName.trim(),
          source: 'Repeater list',
          elementId: el.id,
        });
      }
      el.children?.forEach(walk);
    } else if (isConditional(el)) {
      if (el.conditionVariableName?.trim()) {
        usages.push({
          variableName: el.conditionVariableName.trim(),
          source: 'Conditional',
          elementId: el.id,
        });
      }
      el.children?.forEach(walk);
      el.elseChildren?.forEach(walk);
    }
  }

  elements.forEach(walk);
  return usages;
}

export interface UniquenessError {
  variableName: string;
  usedIn: string[];
}

export function checkVariableUniqueness(
  elements: Element[]
): { valid: boolean; errors: UniquenessError[] } {
  const usages = collectVariableUsages(elements);
  const byName = new Map<string, VariableUsage[]>();
  for (const u of usages) {
    const list = byName.get(u.variableName) ?? [];
    list.push(u);
    byName.set(u.variableName, list);
  }
  const errors: UniquenessError[] = [];
  for (const [, list] of byName) {
    if (list.length > 1) {
      errors.push({
        variableName: list[0].variableName,
        usedIn: list.map((u) => u.source),
      });
    }
  }
  return { valid: errors.length === 0, errors };
}

export function getUniqueVariableNames(elements: Element[]): string[] {
  const usages = collectVariableUsages(elements);
  const set = new Set(usages.map((u) => u.variableName));
  return Array.from(set).sort();
}

/**
 * Validate variable name for a single field (e.g. while editing).
 * Returns error message or null if valid.
 */
export function validateVariableName(
  elements: Element[],
  newName: string,
  editingElementId: string
): string | null {
  const trimmed = newName.trim();
  if (!trimmed) return 'Enter a variable name';
  if (!isValidVariableName(trimmed)) return 'Use only letters, numbers, and underscore';
  const usages = collectVariableUsages(elements);
  const normalized = usages.map((u) =>
    u.elementId === editingElementId ? { ...u, variableName: trimmed } : u
  );
  const byName = new Map<string, VariableUsage[]>();
  for (const u of normalized) {
    if (!u.variableName) continue;
    const list = byName.get(u.variableName) ?? [];
    list.push(u);
    byName.set(u.variableName, list);
  }
  const dupe = Array.from(byName.entries()).find(([, list]) => list.length > 1);
  if (dupe) return `Variable name '${dupe[0]}' is already used`;
  return null;
}
