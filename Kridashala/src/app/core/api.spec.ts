import { describe, expect, it } from 'vitest';
import { mobileApiBase } from './api';

describe('mobile API origin', () => {
  it('accepts an HTTPS origin', () => {
    expect(mobileApiBase('https://api.example.com')).toBe('https://api.example.com/api');
  });

  it('rejects missing, insecure, or non-origin configuration', () => {
    for (const origin of ['', 'http://localhost:5248', 'https://api.example.com/api', 'https://user:pass@api.example.com']) {
      expect(mobileApiBase(origin)).toBe('');
    }
  });
});
