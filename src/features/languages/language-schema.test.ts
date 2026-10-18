import { describe, expect, it } from 'vitest';
import { languageFormSchema } from './language-schema';

const valid = {
  code: 'bn',
  name: 'Bengali',
  nativeName: 'বাংলা',
  displayOrder: 0,
  isActive: true,
};

describe('languageFormSchema', () => {
  it('accepts a valid language', () => {
    expect(languageFormSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an invalid code', () => {
    expect(languageFormSchema.safeParse({ ...valid, code: 'x' }).success).toBe(
      false,
    );
    expect(
      languageFormSchema.safeParse({ ...valid, code: 'has space' }).success,
    ).toBe(false);
  });

  it('requires a name', () => {
    expect(languageFormSchema.safeParse({ ...valid, name: '' }).success).toBe(
      false,
    );
  });

  it('rejects a negative display order', () => {
    expect(
      languageFormSchema.safeParse({ ...valid, displayOrder: -1 }).success,
    ).toBe(false);
  });

  it('allows an optional native name', () => {
    const { nativeName: _omit, ...rest } = valid;
    void _omit;
    expect(languageFormSchema.safeParse(rest).success).toBe(true);
  });
});
