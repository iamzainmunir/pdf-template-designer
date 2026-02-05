import { describe, it, expect } from 'vitest';
import {
  collectVariableUsages,
  checkVariableUniqueness,
  getUniqueVariableNames,
  isValidVariableName,
  validateVariableName,
} from './variableValidation';
import type { Element } from '@/types/elements';

describe('variableValidation', () => {
  describe('isValidVariableName', () => {
    it('accepts alphanumeric and underscore', () => {
      expect(isValidVariableName('a')).toBe(true);
      expect(isValidVariableName('customer_name')).toBe(true);
    });
    it('rejects empty or invalid', () => {
      expect(isValidVariableName('')).toBe(false);
      expect(isValidVariableName('a-b')).toBe(false);
    });
  });

  describe('checkVariableUniqueness', () => {
    it('returns valid when all names unique', () => {
      const elements: Element[] = [
        {
          id: '1',
          type: 'text',
          position: { x: 0, y: 0 },
          size: { width: 100, height: 20 },
          dynamic: true,
          variableName: 'a',
        },
        {
          id: '2',
          type: 'text',
          position: { x: 0, y: 30 },
          size: { width: 100, height: 20 },
          dynamic: true,
          variableName: 'b',
        },
      ];
      const { valid } = checkVariableUniqueness(elements);
      expect(valid).toBe(true);
    });

    it('returns errors when duplicate', () => {
      const elements: Element[] = [
        {
          id: '1',
          type: 'text',
          position: { x: 0, y: 0 },
          size: { width: 100, height: 20 },
          dynamic: true,
          variableName: 'x',
        },
        {
          id: '2',
          type: 'heading',
          position: { x: 0, y: 30 },
          size: { width: 100, height: 24 },
          dynamic: true,
          variableName: 'x',
        },
      ];
      const { valid, errors } = checkVariableUniqueness(elements);
      expect(valid).toBe(false);
      expect(errors[0].variableName).toBe('x');
    });
  });

  describe('getUniqueVariableNames', () => {
    it('returns sorted unique names', () => {
      const elements: Element[] = [
        {
          id: '1',
          type: 'text',
          position: { x: 0, y: 0 },
          size: { width: 100, height: 20 },
          dynamic: true,
          variableName: 'z',
        },
        {
          id: '2',
          type: 'text',
          position: { x: 0, y: 0 },
          size: { width: 100, height: 20 },
          dynamic: true,
          variableName: 'a',
        },
      ];
      const names = getUniqueVariableNames(elements);
      expect(names).toEqual(['a', 'z']);
    });
  });
});
