using Microsoft.AspNetCore.Mvc;
using PreschoolManagement.Application.DTOs;
using PreschoolManagement.Application.Interfaces;

namespace PreschoolManagement.API.Controllers;

[Route("api/[controller]")]
[ApiController]
public class SchoolBranchesController(ICrudService<SchoolBranchDto, SchoolBranchCreateDto, SchoolBranchUpdateDto> crudService)
    : BaseCrudController<SchoolBranchDto, SchoolBranchCreateDto, SchoolBranchUpdateDto>(crudService);
