import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Common reusable validators beyond Angular's built-ins. */
export class CustomValidators {
  static phoneNumber(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const isValid = /^[0-9+\-\s]{7,15}$/.test(control.value);
      return isValid ? null : { phoneNumber: true };
    };
  }

  static strongPassword(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value: string = control.value ?? '';
      const isValid = value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value);
      return isValid ? null : { strongPassword: true };
    };
  }

  static matchField(otherControlName: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const other = control.parent?.get(otherControlName);
      if (!other) return null;
      return control.value === other.value ? null : { matchField: true };
    };
  }

  static noWhitespace(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value: string = control.value ?? '';
      return value.trim().length === 0 && value.length > 0 ? { noWhitespace: true } : null;
    };
  }
}
