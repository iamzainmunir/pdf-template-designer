import { describe, it, expect } from 'vitest';
import { pagesToHandlebars } from './handlebars';
import type { Page } from '@/types';

describe('handlebars generator', () => {
  it('outputs single page with content', () => {
    const pages: Page[] = [
      {
        id: 'p1',
        canvas: {
          width: 595,
          height: 842,
          padding: { top: 40, right: 40, bottom: 40, left: 40 },
          pageSize: 'A4',
          orientation: 'portrait',
        },
        elements: [
          {
            id: 'e1',
            type: 'heading',
            position: { x: 50, y: 50 },
            size: { width: 200, height: 30 },
            content: 'Hello',
          },
        ],
      },
    ];
    const html = pagesToHandlebars(pages);
    expect(html).toContain('Hello');
    expect(html).toContain('position:absolute');
    expect(html).toContain('left:50px');
    expect(html).toContain('page-break-after:always');
  });

  it('outputs dynamic variable for text when dynamic', () => {
    const pages: Page[] = [
      {
        id: 'p1',
        canvas: {
          width: 595,
          height: 842,
          padding: { top: 40, right: 40, bottom: 40, left: 40 },
          pageSize: 'A4',
          orientation: 'portrait',
        },
        elements: [
          {
            id: 'e1',
            type: 'text',
            position: { x: 0, y: 0 },
            size: { width: 100, height: 20 },
            content: 'Fallback',
            dynamic: true,
            variableName: 'customer_name',
          },
        ],
      },
    ];
    const html = pagesToHandlebars(pages);
    expect(html).toContain('{{customer_name}}');
  });

  it('outputs repeater block', () => {
    const pages: Page[] = [
      {
        id: 'p1',
        canvas: {
          width: 595,
          height: 842,
          padding: { top: 40, right: 40, bottom: 40, left: 40 },
          pageSize: 'A4',
          orientation: 'portrait',
        },
        elements: [
          {
            id: 'e1',
            type: 'repeater',
            position: { x: 0, y: 0 },
            size: { width: 300, height: 100 },
            listVariableName: 'items',
            itemVariableName: 'item',
            children: [
              {
                id: 'e2',
                type: 'text',
                position: { x: 0, y: 0 },
                size: { width: 100, height: 20 },
                content: '',
                dynamic: true,
                variableName: 'name',
              },
            ],
          },
        ],
      },
    ];
    const html = pagesToHandlebars(pages);
    expect(html).toContain('{{#each items}}');
    expect(html).toContain('{{/each}}');
    expect(html).toContain('{{name}}');
  });

  it('outputs conditional block', () => {
    const pages: Page[] = [
      {
        id: 'p1',
        canvas: {
          width: 595,
          height: 842,
          padding: { top: 40, right: 40, bottom: 40, left: 40 },
          pageSize: 'A4',
          orientation: 'portrait',
        },
        elements: [
          {
            id: 'e1',
            type: 'conditional',
            position: { x: 0, y: 0 },
            size: { width: 200, height: 80 },
            conditionVariableName: 'showSection',
            children: [
              {
                id: 'e2',
                type: 'text',
                position: { x: 0, y: 0 },
                size: { width: 100, height: 20 },
                content: 'Yes',
              },
            ],
            elseChildren: [],
          },
        ],
      },
    ];
    const html = pagesToHandlebars(pages);
    expect(html).toContain('{{#if showSection}}');
    expect(html).toContain('{{/if}}');
  });
});
