using CareerDayApi.Data;
using CareerDayApi.DTOs;
using CareerDayApi.Entities;
using CareerDayApi.Extensions;
using CareerDayApi.RequestHelpers;
using CareerDayApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CareerDayApi.Controllers
{
    public class SurveysController(CareerDayContext context, ExcelService excelService,
        UserManager<User> userManager, ILogger<SurveysController> logger) : BaseApiController
    {
        private readonly CareerDayContext _context = context;
        private readonly ExcelService _excelService = excelService;
        private readonly UserManager<User> _userManager = userManager;
        private readonly ILogger<SurveysController> _logger = logger;
        
        [HttpGet("{eventId}")]
        [Authorize(Roles = "Admin, FullLicenseUser, SurveyLicenseUser, SchoolUser")]
        public async Task<ActionResult<List<Survey>>> GetSurveysByEvent(int eventId)
        {
            var currentUser = await _userManager.GetUserAsync(User);

            return await _context.Surveys
                .Where(s => s.Student.EventId == eventId && s.Student.Event.LicenseId == currentUser.LicenseId)
                .Include(s => s.PrimaryCareers)
                .Include(s => s.AlternateCareers)
                .Include(s => s.Student)
                .ToListAsync();
        }

        [HttpPut]
        [Authorize(Roles = "Admin, FullLicenseUser, SurveyLicenseUser")]
        public async Task<ActionResult<Survey>> UpdateSurvey([FromForm] UpdateSurveyDto surveyDto)
        {
            var currentUser = await _userManager.GetUserAsync(User);

            var survey = await _context.Surveys
                .Include(s => s.Student)
                .Include(s => s.PrimaryCareers)
                .Include(s => s.AlternateCareers)
                .FirstOrDefaultAsync(s => s.Id == surveyDto.Id && s.Student.Event.LicenseId == currentUser.LicenseId);

            if (survey == null) return NotFound();

            var primaryCareerIds = surveyDto.PrimaryCareers.Select(pc => pc.Id).ToList();
            var alternateCareerIds = surveyDto.AlternateCareers.Select(ac => ac.Id).ToList();

            if (primaryCareerIds.Count != primaryCareerIds.Distinct().Count() ||
                alternateCareerIds.Count != alternateCareerIds.Distinct().Count() ||
                primaryCareerIds.Intersect(alternateCareerIds).Any())
            {
                return BadRequest(new ProblemDetails { Title = "A career cannot be selected more than once." });
            }

            List<Career> primaryCareers = await _context.Careers
                .Where(c => primaryCareerIds.Contains(c.Id) && c.LicenseId == currentUser.LicenseId)
                .ToListAsync();
            List<Career> alternateCareers = await _context.Careers
                .Where(c => alternateCareerIds.Contains(c.Id) && c.LicenseId == currentUser.LicenseId)
                .ToListAsync();

            if (primaryCareers.Count != primaryCareerIds.Count || alternateCareers.Count != alternateCareerIds.Count)
                return BadRequest(new ProblemDetails { Title = "Problem updating survey: Careers not found" });

            var primaryCareersToRemove = survey.PrimaryCareers.Except(primaryCareers).ToList();
            foreach (var career in primaryCareersToRemove)
            {
                survey.PrimaryCareers.Remove(career);
            }

            var primaryCareersToAdd = primaryCareers.Except(survey.PrimaryCareers).ToList();
            foreach (var career in primaryCareersToAdd)
            {
                survey.PrimaryCareers.Add(career);
            }

            var alternateCareersToRemove = survey.AlternateCareers.Except(alternateCareers).ToList();
            foreach (var career in alternateCareersToRemove)
            {
                survey.AlternateCareers.Remove(career);
            }

            var alternateCareersToAdd = alternateCareers.Except(survey.AlternateCareers).ToList();
            foreach (var career in alternateCareersToAdd)
            {
                survey.AlternateCareers.Add(career);
            }

            var result = await _context.SaveChangesAsync() > 0;

            if (result) return Ok(survey);

            return BadRequest(new ProblemDetails { Title = "Problem updating survey" });
        }

        /**
         * Currently unused
         */
        [HttpDelete("{eventId}")]
        [Authorize(Roles = "Admin, FullLicenseUser, SurveyLicenseUser")]
        public async Task<ActionResult> DeleteSurveysByEvent(int eventId)
        {
            var currentUser = await _userManager.GetUserAsync(User);

            var surveys = await _context.Surveys
                .Where(s => s.Student.EventId == eventId && s.Student.Event.LicenseId == currentUser.LicenseId)
                .ToListAsync();

            var students = await _context.Students
                .Where(s => s.EventId == eventId && s.SurveyComplete == true
                    && s.Event.LicenseId == currentUser.LicenseId)
                .ToListAsync();

            if (surveys.Count == 0) return Ok();

            _context.Surveys.RemoveRange(surveys);

            foreach(Student s in students)
            {
                s.SurveyComplete = false;
            }

            var result = await _context.SaveChangesAsync() > 0;

            var updateProgress = await UpdateSurveyProgress.UpdateSurveyProgressAsync(eventId, _context);
            if (!updateProgress) _logger.LogWarning("(DeleteSurveysByEvent) Failed to update event survey progress. EventId: {eventId}", eventId);

            if (result) return Ok();

            return BadRequest(new ProblemDetails { Title = "Problem deleting surveys for event" });
        }

        /**
         * Export excel of all surveys taken for event.
         */
        [HttpGet("export")]
        [Authorize(Roles = "Admin, FullLicenseUser, SurveyLicenseUser, SchoolUser")]
        public async Task<ActionResult> ExportSurvey([FromQuery] SurveyParams surveyParams)
        {
            var currentUser = await _userManager.GetUserAsync(User);

            var surveyResults = await _context.Surveys
                .Where(s => s.Student.EventId == surveyParams.EventId && s.Student.Event.LicenseId == currentUser.LicenseId)
                .Include(s => s.PrimaryCareers)
                .Include(s => s.AlternateCareers)
                .Include(s => s.Student)
                .ToListAsync();

            var careerEvent = await _context.Events.getEventDetails()
                .FirstOrDefaultAsync(e => e.Id == surveyParams.EventId && e.LicenseId == currentUser.LicenseId);

            if (surveyResults.Count == 0)
                return NotFound("No surveys found for event: " + surveyParams.EventId);

            if (careerEvent == null)
                return NotFound("No event found for event Id: " + surveyParams.EventId);

            var headers = new List<string>();

            //By Students
            if (surveyParams.ViewOption) {
                headers.Add("Student Number");
                headers.Add("Student Name");
                headers.Add("Gender");
                headers.Add("Grade");
                headers.Add("Teacher");
                headers.Add("Room");
                headers.Add("Primary Choice 1");
                headers.Add("Primary Choice 2");
                headers.Add("Primary Choice 3");
                headers.Add("Alternate Choice 1");
                headers.Add("Alternate Choice 2");
            }
            //By Categories
            else {
                headers.Add("Course Id");
                headers.Add("Category");
                headers.Add("Count");
                
                //Include Alternate Counts
                if (surveyParams.IncludeAlternate) {
                    headers.Add("Alternate Count");
                }
            }

            var rows = new List<object[]>();

            //By Students
            if (surveyParams.ViewOption) {
                rows.AddRange(surveyResults.Select(survey => new object[]
                {
                    survey.Student.StudentNumber,
                    survey.Student.LastFirstName,
                    survey.Student.Gender,
                    survey.Student.Grade,
                    survey.Student.HomeroomTeacher,
                    survey.Student.HomeroomNumber,
                    survey.PrimaryCareers[0].Name,
                    survey.PrimaryCareers[1].Name,
                    survey.PrimaryCareers[2].Name,
                    survey.AlternateCareers[0].Name,
                    survey.AlternateCareers[1].Name
                }).ToList());
            }
            // By Categories
            else {
                var primaryCounts = careerEvent.Careers.Select(career => new CareerCountDto
                {
                    Name = career.Name,
                    Category = career.Category,
                    CourseId = career.CourseId,
                    Count = surveyResults
                        .SelectMany(s => s.PrimaryCareers)
                        .Count(selectedCareer => selectedCareer.Name == career.Name)
                }).ToList();
                
                var alternateCounts = careerEvent.Careers.Select(career => new CareerCountDto
                {
                    Name = career.Name,
                    Category = career.Category,
                    CourseId = career.CourseId,
                    Count = surveyResults
                        .SelectMany(s => s.AlternateCareers)
                        .Count(selectedCareer => selectedCareer.Name == career.Name)
                }).ToList();

                var sortedCounts = surveyParams.SortOption == true
                    ? primaryCounts.OrderByDescending(c => c.Count).ToList()
                    : primaryCounts.OrderBy(c => c.CourseId).ToList();
                
                string categoryName = "";

                foreach(var career in sortedCounts)
                {
                    if (categoryName != career.Category) {
                        categoryName = career.Category;
                        rows.Add([
                            categoryName
                        ]);
                    }

                    if (surveyParams.IncludeAlternate) {
                        var altCount = alternateCounts.Find(c => c.Name == career.Name).Count;
                        rows.Add([
                            career.CourseId,
                            career.Name,
                            career.Count,
                            altCount
                        ]);
                    } else {
                        rows.Add([
                            career.CourseId,
                            career.Name,
                            career.Count
                        ]);
                    }
                }
            }

            string fileName;
            //Student Survey Results
            if (surveyParams.ViewOption) {
                fileName = $"StudentSurveyResults_{careerEvent.Name}_{DateTime.Now:MM-dd-yyyy}.xlsx";
            }
            //Category Counts
            else {
                fileName = $"CategorySurveyResults_{careerEvent.Name}_{DateTime.Now:MM-dd-yyyy}.xlsx";
            }

            var stream = await _excelService.ExportToExcel(headers, rows, "Survey Results");

            Response.AddExcelHeader(fileName, _excelService.excelMimeType);

            return File(stream, _excelService.excelMimeType, fileName);
        }

        /**
         * Generate Test Surveys for event.
         */
        [HttpPost("TestData")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult> CreateTestSurveyData([FromBody] EventIdDto eventIdDto)
        {
            var eventId = eventIdDto.EventId;
            var careerEvent = await _context.Events.Include(c => c.Careers)
                .FirstOrDefaultAsync(e => e.Id == eventId && e.LicenseId == null); //Admin LicenseId is null
            var students = await _context.Students.Where(s => s.EventId == eventId).ToListAsync();
            var surveys = new List<Survey>();
            var primaryChoices = careerEvent.SessionCount;
            var alternateChoices = careerEvent.AlternateChoices;

            foreach(Student s in students)
            {
                if (!s.SurveyComplete) {
                    var totalCareers = careerEvent.Careers.OrderBy(x => Guid.NewGuid()).Take(primaryChoices + alternateChoices).ToList();
                    var pCareers = totalCareers.Take(primaryChoices).ToList();
                    var aCareers = totalCareers.Skip(primaryChoices).Take(alternateChoices).ToList();
                    var survey = new Survey
                    {
                        Student = s,
                        StudentId = s.Id,
                        PrimaryCareers = pCareers,
                        AlternateCareers = aCareers
                    };
                    surveys.Add(survey);
                }
                s.SurveyComplete = true;
            }

            _context.Surveys.AddRange(surveys);

            var result = await _context.SaveChangesAsync() > 0;

            var updateProgress = await UpdateSurveyProgress.UpdateSurveyProgressAsync(eventId, _context);
            if (!updateProgress) _logger.LogWarning("(CreateTestSurveyData) Failed to update event survey progress. EventId: {eventId}", eventId);

            if (result) return Ok(result);

            return BadRequest(new ProblemDetails { Title = "Problem creating test surveys "});
        }
    }
}