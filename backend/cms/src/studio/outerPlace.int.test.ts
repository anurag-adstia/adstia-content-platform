import { beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { testPayload } from '../../test/helpers';
import { addableBlocks } from './lib/lists';
import { listFieldAt, outerPlace } from './lib/tree';
import type { StudioSchema } from '@adstia/sdk';

describe('outerPlace (Add block from inside a section)', () => {
  let schema: StudioSchema;
  const doc = {
    body: [
      { blockType: 'hero', id: 'a' },
      { blockType: 'pageSection', id: 'b', innerSection: [{ blockType: 'tabs', id: 'c' }] },
      { blockType: 'faq', id: 'd' },
    ],
  };

  beforeAll(async () => {
    const payload = await testPayload();
    schema = buildStudioSchema(payload.config);
  });

  it('offers the page sections list, right after the block the place is in', () => {
    const place = outerPlace(schema, doc, 'body.1.innerSection');
    expect(place).toEqual({ list: 'body', at: 2, row: 'body.1' });
    const field = listFieldAt(schema, doc, place!.list);
    expect(field?.type).toBe('blocks');
    expect(addableBlocks(field as never)).toContain('contentSection');
  });

  it('has nothing more to offer at the top level or for a missing row', () => {
    expect(outerPlace(schema, doc, 'body')).toBeNull();
    expect(outerPlace(schema, doc, 'body.9.innerSection')).toBeNull();
    expect(outerPlace(schema, doc, 'nope.0.items')).toBeNull();
  });
});
