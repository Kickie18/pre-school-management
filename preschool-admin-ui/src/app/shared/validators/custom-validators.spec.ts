import { CustomValidators } from './custom-validators';
import { FormControl } from '@angular/forms';

describe('CustomValidators', () => {
  it('phoneNumber accepts valid numbers', () => {
    const control = new FormControl('+1 234 567 8901');
    expect(CustomValidators.phoneNumber()(control)).toBeNull();
  });

  it('phoneNumber rejects invalid numbers', () => {
    const control = new FormControl('abc');
    expect(CustomValidators.phoneNumber()(control)).toEqual({ phoneNumber: true });
  });

  it('strongPassword requires upper, lower, digit and min length', () => {
    expect(CustomValidators.strongPassword()(new FormControl('weak'))).toEqual({ strongPassword: true });
    expect(CustomValidators.strongPassword()(new FormControl('Strong1Pass'))).toBeNull();
  });

  it('noWhitespace flags whitespace-only values', () => {
    expect(CustomValidators.noWhitespace()(new FormControl('   '))).toEqual({ noWhitespace: true });
    expect(CustomValidators.noWhitespace()(new FormControl('ok'))).toBeNull();
  });
});
