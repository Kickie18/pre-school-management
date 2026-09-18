# Preschool Management API Workflow

## Base URL

```text
http://localhost:5175
```

Swagger UI:

```text
http://localhost:5175/swagger
```

Scalar:

```text
http://localhost:5175/scalar
```

All school, teacher, parent, student, and classroom endpoints require a bearer token.

## 1. Login

```http
POST /api/Auth/login
Content-Type: application/json
```

Use the seeded Super Admin account:

```json
{
  "email": "superadmin@preschool.local",
  "password": "Admin@123"
}
```

The login response contains `data.accessToken`. Send that token on protected requests:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

## 2. Endpoint Summary

| Resource | Create | Retrieve all | Retrieve one | Update | Delete |
|---|---|---|---|---|---|
| Schools | `POST /api/Schools` | `GET /api/Schools` | `GET /api/Schools/{id}` | `PUT /api/Schools/{id}` | `DELETE /api/Schools/{id}` |
| Teachers | `POST /api/Teachers` | `GET /api/Teachers` | `GET /api/Teachers/{id}` | `PUT /api/Teachers/{id}` | `DELETE /api/Teachers/{id}` |
| Users | `POST /api/Users` | `GET /api/Users` | `GET /api/Users/{id}` | `PUT /api/Users/{id}` | `DELETE /api/Users/{id}` |
| Parents | `POST /api/Parents` | `GET /api/Parents` | `GET /api/Parents/{id}` | `PUT /api/Parents/{id}` | `DELETE /api/Parents/{id}` |
| Classrooms | `POST /api/ClassRooms` | `GET /api/ClassRooms` | `GET /api/ClassRooms/{id}` | `PUT /api/ClassRooms/{id}` | `DELETE /api/ClassRooms/{id}` |
| Students | `POST /api/Students` | `GET /api/Students` | `GET /api/Students/{id}` | `PUT /api/Students/{id}` | `DELETE /api/Students/{id}` |

The classroom route is `/api/ClassRooms` because the controller is named `ClassRoomsController`.

## 3. Recommended Creation Order

Create records in this order:

1. Login and obtain the access token.
2. Create a school.
3. Create a teacher linked to the school.
4. Create a classroom, optionally linked to the teacher.
5. Create a Parent-role user account.
6. Create the parent profile linked to that user.
7. Create a student linked to the classroom and parent.
8. Retrieve the created records using their returned IDs.

Relationships:

```text
School
  └── Teachers
        └── ClassRooms
              └── Students
                    └── Parent
                          └── User login account
```

## 4. Create a School

Only `SuperAdmin` and `PreschoolAdmin` can create schools.

```http
POST /api/Schools
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "schoolName": "Kridashala",
  "address": {
    "addressLine1": "Villa 25",
    "addressLine2": "Bollieni iris",
    "city": "chennai",
    "state": "tamil nadu",
    "postalCode": "600100",
    "country": "india"
  },
  "contactNumber": "7358804709",
  "email": "krish@school.com",
  "logo": "string"
}
```
### school branch
school branch
{
  "schoolId": "7f1a839e-d17c-4eee-9bde-fdaf55a15e2a",
  "branchCode": "001",
  "branchName": "kridashala iris",
  "address": "villa 25, bollieni iris, perumbakam",
  "phoneNumber": "7358804709",
  "email": "krisiris@gmail.com"
}

### Required school fields

| Field | Required | Description |
|---|---:|---|
| `schoolName` | Yes | School name |
| `address` | Yes | Required address object stored in the `Addresses` table |
| `contactNumber` | Yes | School contact number |
| `email` | Yes | School email |
| `logo` | No | Logo URL or file reference |

Save the returned `data.id` as `SCHOOL_ID`.

## 5. Create a Teacher

Retrieve the available roles:

```http
GET /api/Roles
Authorization: Bearer YOUR_ACCESS_TOKEN
```


Create the user:

```http
POST /api/Users
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "firstName": "Sangeetha",
  "lastName": "krish",
  "email": "Sangeetha@gmail.com",
  "phoneNumber": "121331213",
  "password": "krishsang",
  "roleId": "6FD868E3-3922-4FD0-B64C-18944D1DE243",
  "schoolBranchId": "275C9BD4-D464-47DE-AB36-F7D48C2D6EF9",
  "profilePicture": "string"
}

Only `SuperAdmin` and `PreschoolAdmin` can create teachers.

```http
POST /api/Teachers
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "employeeCode": "krish001",
  "firstName": "visu",
  "lastName": "krish",
  "gender": 1,
  "dob": "2000-09-09",
  "qualification": "mba",
  "experience": 2,
  "phoneNumber": "8939363637",
  "email": "visu@gmail.com",
  "joiningDate": "2025-09-09",
  "profileImage": "string",
  "schoolBranchId": "275c9bd4-d464-47de-ab36-f7d48c2d6ef9",
  "userId": "ff40d5d7-bd68-42aa-892e-df2676994811",
  "address": {
    "addressLine1": "perumbakam",
    "addressLine2": "villa 45",
    "city": "chennai",
    "state": "tamilnadu",
    "postalCode": "600100",
    "country": "india"
  }
}
```

### Required teacher fields

| Field | Required | Description |
|---|---:|---|
| `employeeCode` | Yes | Unique employee code |
| `firstName` | Yes | Teacher first name |
| `lastName` | Yes | Teacher last name |
| `gender` | Yes | `1` Male, `2` Female, `3` Other |
| `dob` | Yes | Date of birth |
| `qualification` | Yes | Qualification |
| `experience` | Yes | Years of experience |
| `phoneNumber` | Yes | Contact number |
| `email` | Yes | Teacher email |
| `joiningDate` | Yes | Joining date |
| `schoolBranchId` | Yes | ID returned from school branch creation |
| `userId` | Yes | ID of a User created with the `Teacher` role |
| `profileImage` | No | Image URL or file reference |

Teacher address is required and is stored in `Addresses`; only `addressId` is stored in `Teachers`. Create the teacher's login user first through `POST /api/Users` with the `Teacher` role, then use the returned ID as `userId` here.

Save the returned `data.id` as `TEACHER_ID`.

## 6. Create a Classroom

Only `SuperAdmin`, `PreschoolAdmin`, and `Teacher` can create classrooms.

```http
POST /api/ClassRooms
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "className": "pp1",
  "ageGroup": "4-3",
  "capacity": 15,
  "schoolBranchId": "275c9bd4-d464-47de-ab36-f7d48c2d6ef9",
  "teacherId": "44A4EBA7-4760-4C5A-91C5-44CA817AE81D"
}
```

### Required classroom fields

| Field | Required | Description |
|---|---:|---|
| `className` | Yes | Unique classroom name |
| `ageGroup` | Yes | Age range or group description |
| `capacity` | Yes | Maximum number of students |
| `schoolBranchId` | Yes | ID of the school branch that owns the classroom |
| `teacherId` | No | Assigned teacher ID |

`teacherId` can be `null` when the classroom is not assigned yet:

```json
{
  "className": "pp1",
  "ageGroup": "4-3",
  "capacity": 15,
  "schoolBranchId": "275c9bd4-d464-47de-ab36-f7d48c2d6ef9",
  "teacherId": "44A4EBA7-4760-4C5A-91C5-44CA817AE81D"
}
```

Save the returned `data.id` as `CLASSROOM_ID`.

The current classroom model has no address field. Classroom location information cannot be stored without extending the model.

## 7. Create a Parent User Account

A parent profile references a `User` through `userId`. Create the login user first.

Retrieve the available roles:

```http
GET /api/Roles
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Find the role whose `roleName` is `Parent` and save its ID as `PARENT_ROLE_ID`.

Create the user:

```http
POST /api/Users
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "firstName": "lalitha",
  "lastName": "hemanth",
  "email": "lalitha@gmail.com",
  "phoneNumber": "121331213",
  "password": "admin123",
  "roleId": "14D31548-F0B5-423A-A748-AF4551C6AD79",
  "schoolBranchId": "275C9BD4-D464-47DE-AB36-F7D48C2D6EF9",
  "profilePicture": "string"
}
```

### Required user fields

| Field | Required | Description |
|---|---:|---|
| `firstName` | Yes | User first name |
| `lastName` | Yes | User last name |
| `email` | Yes | Unique login email |
| `phoneNumber` | Yes | Phone number |
| `password` | Yes | Initial login password |
| `roleId` | Yes | Must be the `Parent` role ID |
| `profilePicture` | No | Image URL or file reference |

Save the returned `data.id` as `PARENT_USER_ID`.

## 8. Create the Parent Profile

Only `SuperAdmin` and `PreschoolAdmin` can create parent profiles.

```http
POST /api/Parents
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "fatherName": "hemanth",
  "motherName": "lalitha",
  "email": "lalitha@gmail.com",
  "phoneNumber": "121212121",
  "address": "villa 5, bollieni iris",
  "occupation": "software engineers",
  "userId": "6e5b94e1-b4e5-4d05-b8b0-5eca61f60fda",
  "schoolBranchId": "275c9bd4-d464-47de-ab36-f7d48c2d6ef9"
}
```

### Required parent fields

| Field | Required | Description |
|---|---:|---|
| `fatherName` | Yes | Father's full name |
| `motherName` | Yes | Mother's full name |
| `email` | Yes | Parent profile email |
| `phoneNumber` | Yes | Parent phone number |
| `address` | Yes | Parent residential address as plain text |
| `occupation` | Yes | Parent occupation |
| `userId` | Yes | ID of the parent login user |
| `schoolBranchId` | Yes | ID of the school branch that owns the parent record |

Save the returned `data.id` as `PARENT_ID`.

The parent address is stored in the parent profile's `address` field as plain text. Parent addresses are not part of the normalized `Addresses` table change.

## 9. Create a Student

Only `SuperAdmin`, `PreschoolAdmin`, and `Teacher` can create students.

```http
POST /api/Students
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "admissionNumber": "0001",
  "rollNumber": "12345",
  "firstName": "rithu",
  "lastName": "hemanth",
  "gender": 1,
  "dob": "2023-08-21",
  "bloodGroup": "o+",
  "address": {
    "addressLine1": "string",
    "addressLine2": "string",
    "city": "string",
    "state": "string",
    "postalCode": "string",
    "country": "string"
  },
  "joiningDate": "2026-09-09",
  "classId": "A73309BE-CDD3-4608-9949-CC3559F2D548",
  "parentId": "43FF2FEF-CF8A-4F31-A090-F9406B343F0C",
  "schoolBranchId": "275c9bd4-d464-47de-ab36-f7d48c2d6ef9",
  "profilePicture": "string",
  "status": 1
}
```

### Required student fields

| Field | Required | Description |
|---|---:|---|
| `admissionNumber` | Yes | Unique student admission number |
| `rollNumber` | No | Optional student roll number |
| `firstName` | Yes | Student first name |
| `lastName` | Yes | Student last name |
| `gender` | Yes | `1` Male, `2` Female, `3` Other |
| `dob` | Yes | Date of birth |
| `bloodGroup` | Yes | Blood group |
| `address` | Yes | Required address object stored in the `Addresses` table |
| `joiningDate` | Yes | Joining date |
| `classId` | Yes | Classroom ID |
| `parentId` | Yes | Parent profile ID |
| `schoolBranchId` | Yes | ID of the school branch that owns the student record |
| `profilePicture` | No | Image URL or file reference |
| `status` | Yes | `1` Active, `2` Transferred, `3` Inactive |

The student address is stored in `Addresses`; only `addressId` is stored in `Students` and it does not automatically inherit the parent address.

## 10. Retrieve Records

Retrieve all records:

```http
GET /api/Schools
GET /api/Teachers
GET /api/ClassRooms
GET /api/Parents
GET /api/Students
```

Retrieve one record by ID:

```http
GET /api/Schools/SCHOOL_ID
GET /api/Teachers/TEACHER_ID
GET /api/ClassRooms/CLASSROOM_ID
GET /api/Parents/PARENT_ID
GET /api/Students/STUDENT_ID
```

Every request requires:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

## 11. Pagination, Search, Sorting, and Filtering

List endpoints support these query parameters:

| Parameter | Default | Example |
|---|---:|---|
| `pageNumber` | `1` | `pageNumber=1` |
| `pageSize` | `20` | `pageSize=50` |
| `search` | Empty | `search=Emma` |
| `sortBy` | Empty | `sortBy=firstName` |
| `sortDescending` | `false` | `sortDescending=true` |
| `filterBy` | Empty | `filterBy=status` |
| `filterValue` | Empty | `filterValue=1` |

Example:

```http
GET /api/Students?pageNumber=1&pageSize=20&search=Emma&sortBy=firstName&sortDescending=false
```

Typical response:

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "items": [],
    "pageNumber": 1,
    "pageSize": 20,
    "totalCount": 0,
    "totalPages": 0
  },
  "errors": []
}
```

## 12. Update Records

Updates use `PUT` and require the complete update DTO. Partial updates are not supported.

Example:

```http
PUT /api/Students/STUDENT_ID
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "admissionNumber": "STU-2026-001",
  "rollNumber": "ROLL-001",
  "firstName": "Emma",
  "lastName": "Brown",
  "gender": 2,
  "dob": "2022-03-10T00:00:00Z",
  "bloodGroup": "O+",
  "address": {
    "addressLine1": "90 Maple Road",
    "addressLine2": null,
    "city": "Springfield",
    "state": "Demo State",
    "postalCode": "00000",
    "country": "Demo Country"
  },
  "joiningDate": "2026-08-15T00:00:00Z",
  "classId": "CLASSROOM_ID",
  "parentId": "PARENT_ID",
  "schoolBranchId": "SCHOOL_BRANCH_ID",
  "profilePicture": null,
  "status": 1
}
```

The same `PUT /api/{Resource}/{id}` pattern applies to schools, teachers, users, parents, classrooms, and students.

## 13. Delete Records

Delete is implemented as a soft delete:

```http
DELETE /api/Students/STUDENT_ID
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Typical response:

```json
{
  "success": true,
  "message": "Deleted successfully",
  "data": {
    "id": "STUDENT_ID"
  },
  "errors": []
}
```

## Important Constraints

- School, teacher, and student addresses are stored in the `Addresses` table.
- `Schools.AddressId`, `Teachers.AddressId`, and `Students.AddressId` are the only address values stored on those owner tables.
- Parent address remains `Parent.address`; it was not changed by this request.
- Address creation is mandatory for school, teacher, and student create/update requests.
- Address fields are `addressLine1`, optional `addressLine2`, `city`, `state`, `postalCode`, and `country`.
- Classroom currently has no address property.
- `EmployeeCode` must be unique.
- `AdmissionNumber` must be unique.
- `RollNumber` is optional; when supplied, it is stored in `Students.RollNumber`.
- `ClassName` must be unique.
- User email must be unique.
- A teacher must reference an existing `schoolBranchId`.
- A teacher must reference an existing `userId` whose role is `Teacher`.
- A classroom must reference an existing `schoolBranchId`; `teacherId` remains optional.
- A student must reference an existing `classId` and `parentId`.
- A parent must reference an existing `userId`.
- A parent must reference an existing `schoolBranchId`.
- A student must reference an existing `schoolBranchId` consistent with its classroom.
- Use numeric enum values in JSON: `Gender` is `1` Male, `2` Female, `3` Other; `StudentStatus` is `1` Active, `2` Transferred, `3` Inactive.
- API responses use the structure `{ success, message, data, errors }`.

For an existing database, run [database/address-migration.sql](../database/address-migration.sql) before starting the updated API. It creates and backfills the address table, adds foreign keys, makes the three address IDs mandatory, and removes the old school/student text address columns.

Then run [database/teacher-classroom-migration.sql](../database/teacher-classroom-migration.sql). It links existing teachers to matching Teacher-role users and classrooms to their assigned teacher's school, then makes `Teachers.UserId` and `ClassRooms.SchoolId` mandatory.

Then run [database/parent-student-school-migration.sql](../database/parent-student-school-migration.sql). It backfills student schools from classrooms and parent schools from their students, then makes `Parents.SchoolId` and `Students.SchoolId` mandatory.

Run [database/student-roll-number-migration.sql](../database/student-roll-number-migration.sql) to add the nullable `Students.RollNumber` column to an existing database.

Run [database/schoolbranch-migration.sql](../database/schoolbranch-migration.sql) to create the `SchoolBranches` table.

Run [database/schoolid-to-schoolbranchid-migration.sql](../database/schoolid-to-schoolbranchid-migration.sql) to rename `SchoolId` to `SchoolBranchId` on `Users`, `Teachers`, `Parents`, `Students`, and `ClassRooms`, repointing those foreign keys from `Schools` to `SchoolBranches`. Existing rows must already reference a valid `SchoolBranches.Id` before running this script.

npm run e2e          # headless run
npm run e2e:ui        # interactive UI mode
npm run e2e:report    # view last HTML report
