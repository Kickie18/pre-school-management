import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreateStudentRequest, Student, UpdateStudentRequest } from '../../core/models/student.model';

@Injectable({ providedIn: 'root' })
export class StudentsApiService extends CrudService<Student, CreateStudentRequest, UpdateStudentRequest> {
  protected readonly resourcePath = API_ENDPOINTS.students;
}
