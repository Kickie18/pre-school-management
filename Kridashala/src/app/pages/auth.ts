import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { Scene } from '../shared/scene';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

export const COUNTRY_CODES = [
  ['US', '1'], ['IN', '91'], ['CA', '1'], ['ZA', '27'], ['MY', '60'], ['AE', '971'], ['AU', '61'], ['BD', '880'], ['BH', '973'],
  ['CN', '86'], ['DE', '49'], ['FR', '33'], ['GB', '44'], ['HK', '852'], ['ID', '62'], ['IE', '353'], ['IT', '39'], ['JP', '81'],
  ['KE', '254'], ['KR', '82'], ['KW', '965'], ['LK', '94'], ['MV', '960'], ['NG', '234'], ['NL', '31'], ['NP', '977'], ['NZ', '64'],
  ['OM', '968'], ['PH', '63'], ['PK', '92'], ['QA', '974'], ['SA', '966'], ['SG', '65'], ['TH', '66'], ['TR', '90'], ['VN', '84'],
];

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Icon, Scene],
  styleUrl: './auth.scss',
  template: `
    <div class="auth-page">
      <div class="auth-art"><app-scene variant="auth" /></div>
      <div class="auth-card">
        <div class="auth-head">
          <img class="brand" src="app-logo.png" alt="Kridashala logo" width="96" height="96" />
          <h1>Welcome to Kridaverse!</h1>
          <p>Log in with your Kridaverse mobile app credentials</p>
        </div>

        <div class="role-tabs" [class.family]="role() === 'family'">
          <button type="button" [class.active]="role() === 'school'" (click)="role.set('school')"><app-icon name="school" [stroke]="1.8" />Schools</button>
          <button type="button" [class.active]="role() === 'family'" (click)="role.set('family')"><app-icon name="family" [stroke]="1.6" />Families</button>
        </div>

        <form (submit)="$event.preventDefault(); submit()">
          <label class="lbl" for="mobile">Mobile Number</label>
          <div class="phone">
            <select [(ngModel)]="cc" name="cc" aria-label="Country code">
              @for (c of codes; track $index) { <option [value]="c[0] + c[1]">{{ c[0] }} (+{{ c[1] }})</option> }
            </select>
            <input id="mobile" name="mobile" inputmode="numeric" maxlength="10" placeholder="Mobile number" aria-label="Mobile number"
              [ngModel]="mobile" (ngModelChange)="mobile = digits($event)" />
          </div>

          @if (!otpMode()) {
            <label class="lbl" for="password">Password</label>
            <div class="pw">
              <input id="password" name="password" [type]="showPw() ? 'text' : 'password'" placeholder="Password" aria-label="Password" [(ngModel)]="password" />
              <button type="button" class="eye" (click)="showPw.set(!showPw())" [attr.aria-label]="showPw() ? 'Hide password' : 'Show password'">
                <app-icon [name]="showPw() ? 'eye' : 'eyeOff'" />
              </button>
            </div>
          } @else {
            <label class="lbl" for="otp">OTP</label>
            <div class="pw">
              <input id="otp" name="otp" inputmode="numeric" maxlength="4" placeholder="Enter 4-digit OTP" [(ngModel)]="otp" [disabled]="!otpSent()" />
              <button type="button" class="send-otp" (click)="sendOtp()">{{ otpSent() ? 'Resend' : 'Send OTP' }}</button>
            </div>
          }

          <div class="right"><button type="button" class="link-btn" (click)="otpMode.set(!otpMode())">{{ otpMode() ? 'Login with Password' : 'Login with OTP' }}</button></div>
          @if (error()) { <p class="err">{{ error() }}</p> }
          <button class="login-btn" type="submit" [disabled]="busy()">{{ busy() ? 'LOGGING IN…' : 'LOGIN' }}</button>
          <p class="foot">Don't have an account yet? <a routerLink="/register">Register</a></p>
        </form>
      </div>
      <button class="old-app" (click)="toast.info('The classic web app has been retired in this demo.')">To continue using the old web app, <b>click here</b></button>
    </div>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly toast = inject(ToastService);
  protected readonly codes = COUNTRY_CODES;
  protected readonly role = signal<'school' | 'family'>('school');
  protected readonly otpMode = signal(false);
  protected readonly otpSent = signal(false);
  protected readonly showPw = signal(false);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  cc = 'IN91';
  mobile = '';
  password = '';
  otp = '';

  digits(v: string) { return (v ?? '').replace(/\D/g, ''); }

  async sendOtp() {
    if (!/^\d{10}$/.test(this.mobile)) { this.error.set('Please enter a valid 10-digit mobile number'); return; }
    this.error.set('');
    const res = await this.auth.sendOtp(this.mobile);
    if (res.error) { this.error.set(res.error); return; }
    this.otpSent.set(true);
    this.toast.info(res.devCode ? `OTP sent! (Demo OTP: ${res.devCode})` : 'OTP sent to your mobile');
  }

  async submit() {
    if (this.busy()) return;
    this.busy.set(true);
    const err = await this.auth.login(this.mobile, this.otpMode() ? this.otp : this.password, this.role(), this.otpMode());
    this.busy.set(false);
    this.error.set(err ?? '');
    if (err) return;
    this.toast.show('Login successful!');
    this.router.navigateByUrl(this.role() === 'family' ? '/family' : '/home');
  }
}

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Scene],
  styleUrl: './auth.scss',
  template: `
    <div class="auth-page">
      <div class="auth-art"><app-scene variant="auth" /></div>
      <div class="auth-card">
        <div class="auth-head"><img class="brand" src="app-logo.png" alt="Kridashala logo" width="96" height="96" /><h1>Create your account</h1><p>Register your school on Kridaverse in under a minute</p></div>
        <form (submit)="$event.preventDefault(); submit()">
          <label class="lbl" for="name">Your Name</label>
          <input class="plain" id="name" name="name" placeholder="Full name" [(ngModel)]="name" />
          <label class="lbl" for="school">School Name</label>
          <input class="plain" id="school" name="school" placeholder="School name" [(ngModel)]="school" />
          <label class="lbl" for="mobile">Mobile Number</label>
          <div class="phone">
            <select name="cc" [(ngModel)]="cc" aria-label="Country code">@for (c of codes; track $index) { <option [value]="c[0] + c[1]">{{ c[0] }} (+{{ c[1] }})</option> }</select>
            <input id="mobile" name="mobile" maxlength="10" placeholder="Mobile number" [(ngModel)]="mobile" />
          </div>
          <label class="lbl" for="pw">Password</label>
          <input class="plain" id="pw" name="pw" type="password" placeholder="Create a password" [(ngModel)]="password" />
          @if (error()) { <p class="err">{{ error() }}</p> }
          <button class="login-btn" type="submit" style="margin-top:20px">REGISTER</button>
          <p class="foot">Already have an account? <a routerLink="/school-login">Login</a></p>
        </form>
      </div>
    </div>
  `,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly codes = COUNTRY_CODES;
  protected readonly error = signal('');
  cc = 'IN91'; name = ''; school = ''; mobile = ''; password = '';

  async submit() {
    if (!this.name.trim() || !this.school.trim()) { this.error.set('Please fill in your name and school name'); return; }
    if (!/^\d{10}$/.test(this.mobile)) { this.error.set('Please enter a valid 10-digit mobile number'); return; }
    if (this.password.length < 4) { this.error.set('Password must be at least 4 characters'); return; }
    const err = await this.auth.register(this.name.trim(), this.school.trim(), this.mobile, this.password);
    if (err) { this.error.set(err); return; }
    this.toast.show('Account created! Please log in.');
    this.router.navigateByUrl('/school-login');
  }
}
