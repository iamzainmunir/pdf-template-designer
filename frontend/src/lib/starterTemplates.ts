import type { Page } from '@/types';
import type { Element } from '@/types/elements';
import { createDefaultCanvas } from '@/types';
import { createDefaultContentElement, createDefaultRepeater } from './defaultElements';

const A4 = createDefaultCanvas('A4', 'portrait');
const padding = A4.padding;

function invoicePage(): Page {
  const heading = createDefaultContentElement('heading');
  heading.id = 'inv-title';
  heading.position = { x: padding.left + 20, y: padding.top + 20 };
  heading.size = { width: 300, height: 36 };
  heading.content = 'Invoice';

  const customer = createDefaultContentElement('text');
  customer.id = 'inv-customer';
  customer.position = { x: padding.left + 20, y: padding.top + 70 };
  customer.size = { width: 250, height: 24 };
  customer.content = 'Customer name';
  customer.dynamic = true;
  customer.variableName = 'customer_name';

  const itemName = createDefaultContentElement('text');
  itemName.id = 'inv-item-name';
  itemName.position = { x: 0, y: 0 };
  itemName.size = { width: 200, height: 22 };
  itemName.content = '';
  itemName.dynamic = true;
  itemName.variableName = 'name';

  const itemQty = createDefaultContentElement('text');
  itemQty.id = 'inv-item-qty';
  itemQty.position = { x: 210, y: 0 };
  itemQty.size = { width: 60, height: 22 };
  itemQty.content = '';
  itemQty.dynamic = true;
  itemQty.variableName = 'qty';

  const items = createDefaultRepeater();
  items.id = 'inv-items';
  items.position = { x: padding.left + 20, y: padding.top + 110 };
  items.size = { width: 400, height: 120 };
  items.children = [itemName, itemQty];

  return {
    id: crypto.randomUUID(),
    canvas: { ...A4 },
    elements: [heading, customer, items],
  };
}

function certificatePage(): Page {
  const title = createDefaultContentElement('heading');
  title.id = 'cert-title';
  title.position = { x: padding.left + 80, y: padding.top + 120 };
  title.size = { width: 400, height: 40 };
  title.content = 'Certificate of Completion';

  const name = createDefaultContentElement('text');
  name.id = 'cert-name';
  name.position = { x: padding.left + 80, y: padding.top + 200 };
  name.size = { width: 400, height: 28 };
  name.content = 'Recipient name';
  name.dynamic = true;
  name.variableName = 'recipient_name';

  const date = createDefaultContentElement('text');
  date.id = 'cert-date';
  date.position = { x: padding.left + 80, y: padding.top + 250 };
  date.size = { width: 200, height: 24 };
  date.content = 'Date';
  date.dynamic = true;
  date.variableName = 'date';

  return {
    id: crypto.randomUUID(),
    canvas: { ...A4 },
    elements: [title, name, date],
  };
}

export const STARTER_TEMPLATES: Record<string, { name: string; description: string; pages: Page[] }> = {
  invoice: {
    name: 'Simple Invoice',
    description: 'Heading, customer name, and a repeatable items list.',
    pages: [invoicePage()],
  },
  certificate: {
    name: 'Simple Certificate',
    description: 'Certificate with recipient name and date.',
    pages: [certificatePage()],
  },
};

export const STARTER_LOAD_KEY = 'pdf_designer_load_starter';
