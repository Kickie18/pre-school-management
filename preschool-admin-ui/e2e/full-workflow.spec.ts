import { test, expect } from '@playwright/test';
import { login, selectMatOption, fillAddress } from './utils';

/**
 * Full workflow: School -> Branch -> Teacher -> Classroom -> Parent -> Student,
 * then view + edit the created Student. Each entity is created through the real
 * UI forms against the live API (no mocking), using a per-run unique suffix so
 * repeated runs don't collide with existing seed data.
 */
test.describe('Preschool admin end-to-end workflow', () => {
  const runId = Date.now().toString().slice(-8);

  const school = { name: `E2E School ${runId}`, contact: '9998887777', email: `e2e.school.${runId}@test.local` };
  const branch = { code: `B-${runId}`, name: `E2E Branch ${runId}`, phone: '9998887778', email: `e2e.branch.${runId}@test.local` };
  const teacher = {
    employeeCode: `EMP-${runId}`,
    firstName: 'Erin',
    lastName: `Teacher${runId}`,
    email: `e2e.teacher.${runId}@test.local`,
    phone: '9998887779',
    password: 'Teacher@123',
  };
  const classroom = { name: `E2E Class ${runId}`, ageGroup: '3-4' };
  const parent = {
    fatherName: `Frank${runId}`,
    motherName: `Faith${runId}`,
    email: `e2e.parent.${runId}@test.local`,
    phone: '9998887780',
    loginFirstName: 'Parent',
    loginLastName: `Login${runId}`,
    password: 'Parent@123',
  };
  const student = {
    admissionNumber: `ADM-${runId}`,
    firstName: 'Sam',
    lastName: `Student${runId}`,
    bloodGroup: 'O+',
    updatedBloodGroup: 'AB+',
  };

  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('creates school, branch, teacher, classroom, parent and student end-to-end, then views and edits the student', async ({ page }) => {
    await test.step('Create School', async () => {
      await page.goto('/schools/new');
      await page.locator('input[formcontrolname="schoolName"]').fill(school.name);
      await page.locator('input[formcontrolname="contactNumber"]').fill(school.contact);
      await page.locator('input[formcontrolname="email"]').fill(school.email);
      await fillAddress(page);
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/schools');
      await expect(page.getByText('School created.')).toBeVisible();
    });

    await test.step('Create Branch', async () => {
      await page.goto('/schools/branches/new');
      await selectMatOption(page, page.locator('mat-select[formcontrolname="schoolId"]'), school.name);
      await page.locator('input[formcontrolname="branchCode"]').fill(branch.code);
      await page.locator('input[formcontrolname="branchName"]').fill(branch.name);
      await page.locator('input[formcontrolname="phoneNumber"]').fill(branch.phone);
      await page.locator('input[formcontrolname="email"]').fill(branch.email);
      await page.locator('input[formcontrolname="address"]').fill('12 Sunrise Blvd, Chennai');
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/schools/branches');
      await expect(page.getByText('Branch created.')).toBeVisible();
    });

    await test.step('Create Teacher', async () => {
      await page.goto('/teachers/new');
      await page.locator('input[formcontrolname="employeeCode"]').fill(teacher.employeeCode);
      await page.locator('input[formcontrolname="firstName"]').fill(teacher.firstName);
      await page.locator('input[formcontrolname="lastName"]').fill(teacher.lastName);
      await page.locator('input[formcontrolname="qualification"]').fill('M.Ed');
      await page.locator('input[formcontrolname="dob"]').fill('01/15/1990');
      await page.locator('input[formcontrolname="experience"]').fill('5');
      await page.locator('input[formcontrolname="joiningDate"]').fill('09/01/2026');
      await page.locator('input[formcontrolname="phoneNumber"]').fill(teacher.phone);
      await page.locator('input[formcontrolname="email"]').fill(teacher.email);
      await page.locator('input[formcontrolname="password"]').fill(teacher.password);
      await fillAddress(page);
      await selectMatOption(page, page.locator('mat-select[formcontrolname="schoolBranchId"]'), branch.name);
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/teachers');
      await expect(page.getByText('Teacher created.')).toBeVisible();
    });

    await test.step('Create Classroom', async () => {
      await page.goto('/classrooms/new');
      await page.locator('input[formcontrolname="className"]').fill(classroom.name);
      await page.locator('input[formcontrolname="ageGroup"]').fill(classroom.ageGroup);
      await page.locator('input[formcontrolname="capacity"]').fill('20');
      await selectMatOption(page, page.locator('mat-select[formcontrolname="schoolBranchId"]'), branch.name);
      await selectMatOption(
        page,
        page.locator('mat-select[formcontrolname="teacherId"]'),
        `${teacher.firstName} ${teacher.lastName}`,
      );
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/classrooms');
      await expect(page.getByText('Classroom created.')).toBeVisible();
    });

    await test.step('Create Parent', async () => {
      await page.goto('/parents/new');
      await page.locator('input[formcontrolname="fatherName"]').fill(parent.fatherName);
      await page.locator('input[formcontrolname="motherName"]').fill(parent.motherName);
      await page.locator('input[formcontrolname="email"]').fill(parent.email);
      await page.locator('input[formcontrolname="phoneNumber"]').fill(parent.phone);
      await page.locator('input[formcontrolname="occupation"]').fill('Engineer');
      await selectMatOption(page, page.locator('mat-select[formcontrolname="schoolBranchId"]'), branch.name);
      await page.locator('input[formcontrolname="address"]').fill('45 Palm Street, Chennai');
      await page.locator('input[formcontrolname="loginFirstName"]').fill(parent.loginFirstName);
      await page.locator('input[formcontrolname="loginLastName"]').fill(parent.loginLastName);
      await page.locator('input[formcontrolname="password"]').fill(parent.password);
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/parents');
      await expect(page.getByText('Parent created.')).toBeVisible();
    });

    await test.step('Create Student', async () => {
      await page.goto('/students/new');
      await page.locator('input[formcontrolname="admissionNumber"]').fill(student.admissionNumber);
      await page.locator('input[formcontrolname="firstName"]').fill(student.firstName);
      await page.locator('input[formcontrolname="lastName"]').fill(student.lastName);
      await page.locator('input[formcontrolname="dob"]').fill('06/10/2021');
      await page.locator('input[formcontrolname="bloodGroup"]').fill(student.bloodGroup);
      await fillAddress(page);
      await page.locator('input[formcontrolname="joiningDate"]').fill('09/01/2026');
      await selectMatOption(page, page.locator('mat-select[formcontrolname="classId"]'), classroom.name);
      await selectMatOption(
        page,
        page.locator('mat-select[formcontrolname="parentId"]'),
        `${parent.fatherName} / ${parent.motherName}`,
      );
      await selectMatOption(page, page.locator('mat-select[formcontrolname="schoolBranchId"]'), branch.name);
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/students');
      await expect(page.getByText('Student created.')).toBeVisible();
    });

    await test.step('View the created Student in the list', async () => {
      await page.goto('/students');
      await page.getByPlaceholder('Search...').fill(student.admissionNumber);
      const row = page.getByRole('row', { name: new RegExp(student.admissionNumber) });
      await expect(row).toBeVisible();
      await expect(row).toContainText(student.firstName);
      await expect(row).toContainText(student.lastName);
    });

    await test.step('Edit the Student and verify the change persists', async () => {
      await page.getByPlaceholder('Search...').fill(student.admissionNumber);
      const row = page.getByRole('row', { name: new RegExp(student.admissionNumber) });
      await row.getByRole('button', { name: 'Edit' }).click();
      await page.waitForURL('**/students/*/edit');

      const bloodGroupInput = page.locator('input[formcontrolname="bloodGroup"]');
      await expect(bloodGroupInput).toHaveValue(student.bloodGroup);
      await bloodGroupInput.fill(student.updatedBloodGroup);
      await page.getByRole('button', { name: 'Save' }).click();
      await page.waitForURL('**/students');
      await expect(page.getByText('Student updated.')).toBeVisible();

      await page.getByPlaceholder('Search...').fill(student.admissionNumber);
      const updatedRow = page.getByRole('row', { name: new RegExp(student.admissionNumber) });
      await updatedRow.getByRole('button', { name: 'Edit' }).click();
      await page.waitForURL('**/students/*/edit');
      await expect(page.locator('input[formcontrolname="bloodGroup"]')).toHaveValue(student.updatedBloodGroup);
    });
  });
});
