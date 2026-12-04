import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { detectImageType } from '../../src/lib/uploads/index.js';

describe('detectImageType', () => {
  it('recognises JPEG, PNG and WebP from their first bytes', () => {
    assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00])), 'jpg');
    assert.equal(
      detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])),
      'png',
    );
    assert.equal(detectImageType(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')])), 'webp');
  });

  it('rejects anything else, whatever it is called', () => {
    assert.equal(detectImageType(Buffer.from('<?php echo 1; ?>')), null);
    assert.equal(detectImageType(Buffer.from('GIF89a......')), null);
    assert.equal(detectImageType(Buffer.alloc(0)), null);
  });
});
