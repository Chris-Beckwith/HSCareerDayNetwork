using System.Security.Cryptography;
using System.Text;
using CareerDayApi.Data;
using CareerDayApi.DTOs;
using CareerDayApi.Entities;
using CareerDayApi.Extensions;
using CareerDayApi.RequestHelpers;
using CareerDayApi.Services;
using FluentEmail.Core;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CareerDayApi.Controllers
{
    public class LicenseController(UserManager<User> userManager, ILogger<LicenseController> logger,
        EmailService emailService, IConfiguration config, CareerDayContext context) : BaseApiController
    {
        private readonly UserManager<User> _userManager = userManager;
        private readonly ILogger<LicenseController> _logger = logger;
        private readonly EmailService _emailService = emailService;
        private readonly IConfiguration _config = config;
        private readonly CareerDayContext _context = context;

        private readonly string _licenseRegistrationUrl = "registration/";

        /**
         * Pulls all licenses for display on the front end
         */
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<ActionResult<PagedList<License>>> GetLicenses([FromQuery] LicenseParams licenseParams)
        {
            //Not including everything, can add later or call different endpoint..
            var query = _context.Licenses
                .Include(l => l.Users)
                .Include(l => l.Events).ThenInclude(e => e.School)
                .Include(l => l.Schools).ThenInclude(s => s.Address)
                .Include(l => l.Careers)
                .Include(l => l.Speakers)
                .Search(licenseParams.SearchTerm);

            var licenses = await PagedList<License>.ToPagedList(query,
                licenseParams.PageNumber, licenseParams.PageSize);

            Response.AddPaginationHeader(licenses.MetaData);

            return licenses;
        }

        /**
         * Allows unregistered user to pull license invite for registering their license
         */
        [AllowAnonymous]
        [HttpGet("licenseInvite/{hashToken}")]
        public async Task<ActionResult<LicenseInvitationDto>> LicenseInvite(string hashToken)
        {
            var tokenHash = HashToken(hashToken);

            var invitation = await _context.LicenseInvitations
                .Include(i => i.License)
                .FirstOrDefaultAsync(i => i.TokenHash == tokenHash);

            if (invitation == null) return NotFound();

            var invitationDto = new LicenseInvitationDto
            {
                Email = invitation.Email,
                ExpirationDate = invitation.ExpirationDate,
                UsedAt = invitation.UsedAt,
                License = invitation.License
            };
            
            return invitationDto;
        }

        /**
         * Admin creates license and sends invite from frontend after receiving payment offline
         */
        [Authorize(Roles = "Admin")]
        [HttpPost("createLicense")]
        public async Task<ActionResult> CreateLicense([FromForm]CreateLicenseDto createLicenseDto)
        {
            //Check for existing user with email
            var userExists = await _context.Users.AnyAsync(u => u.Email == createLicenseDto.Email);
            var unregisteredUserExists = await _context.Licenses.AnyAsync(i => i.InviteEmail == createLicenseDto.Email);
            if (userExists || unregisteredUserExists)
            {
                return BadRequest(new ProblemDetails { Title = "User email already assigned to a License" });
            }

            var license = new License
            {
                Type = createLicenseDto.Type,
                InviteEmail = createLicenseDto.Email,
                Status = LicenseStatus.Unregistered,
                StartDate = DateTime.UtcNow,
                ExpirationDate = createLicenseDto.ExpirationDate,
                MaxSchools = createLicenseDto.MaxSchools,
                MaxEvents = createLicenseDto.MaxEvents
            };

            _context.Licenses.Add(license);
            var licenseResult = await _context.SaveChangesAsync() > 0;

            if (!licenseResult)
            {
                _logger.LogError("Problem creating license for email: {email}", createLicenseDto.Email);
                return BadRequest(new ProblemDetails { Title = "Failed to create the license" });
            }

            var token = GenerateToken();
            var invitation = new LicenseInvitation
            {
                LicenseId = license.Id,
                Email = createLicenseDto.Email,
                TokenHash = HashToken(token),
                CreatedAt = DateTime.UtcNow,
                ExpirationDate = DateTime.UtcNow.AddDays(2)
            };

            _context.LicenseInvitations.Add(invitation);
            var inviteResult = await _context.SaveChangesAsync() > 0;

            if (!inviteResult)
            {
                _logger.LogError("Problem creating invite for email: {email}", createLicenseDto.Email);
                return BadRequest(new ProblemDetails { Title = "Failed to create the invite" });
            }

            //Send email
            var registrationUrl = _config["HostName"] + _licenseRegistrationUrl + token;
            var emailResponse = await _emailService
                .SendLicenseInvitation(invitation.Email, registrationUrl, license.Type, invitation.ExpirationDate);

            if (!emailResponse.Successful)
            {
                _logger.LogError("Failed to send license invitation to {email}: {Errors}",
                    invitation.Email,
                    string.Join(", ", emailResponse.ErrorMessages));
                //Need to build resend email batch job
                return BadRequest(new ProblemDetails { Title = "Failed to send invite email" });
            }

            return StatusCode(201);
        }

        /**
         * Admin updates license, deactivate, switch license type, max schools/events
         */
        [Authorize(Roles = "Admin")]
        [HttpPut]
        public async Task<ActionResult<License>> UpdateLicense([FromForm]UpdateLicenseDto updateLicenseDto)
        {
            var license = await _context.Licenses
                .Include(l => l.Users)
                .FirstOrDefaultAsync(l => l.Id == updateLicenseDto.LicenseId);
            if (license == null) return NotFound(new ProblemDetails { Title = "License not found" });

            await using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                if (license.Type != updateLicenseDto.Type)
                {
                    var oldRole = license.Type == LicenseType.Full ? "FullLicenseUser" : "SurveyLicenseUser";
                    var newRole = updateLicenseDto.Type == LicenseType.Full ? "FullLicenseUser" : "SurveyLicenseUser";

                    foreach (var user in license.Users)
                    {
                        var roles = await _userManager.GetRolesAsync(user);
                        if (roles.Contains(oldRole))
                        {
                            var result = await _userManager.RemoveFromRoleAsync(user, oldRole);

                            if (!result.Succeeded)
                            {
                                await transaction.RollbackAsync();
                                return BadRequest(result.Errors);
                            }
                        }
                        
                        if (!roles.Contains(newRole))
                        {
                            var result = await _userManager.AddToRoleAsync(user, newRole);

                            if (!result.Succeeded)
                            {
                                await transaction.RollbackAsync();
                                return BadRequest(result.Errors);
                            }
                        }
                    }
                }

                license.Type = updateLicenseDto.Type;
                license.MaxSchools = updateLicenseDto.MaxSchools;
                license.MaxEvents = updateLicenseDto.MaxEvents;
                license.Status = updateLicenseDto.Status;

                var licenseUpdateResult = await _context.SaveChangesAsync() > 0;

                if (!licenseUpdateResult)
                {
                    _logger.LogError("Problem updating license for email: {email}", license.InviteEmail);
                    return BadRequest(new ProblemDetails { Title = "Problem updating license" });
                }

                await transaction.CommitAsync();
                return Ok(license);
            }
            catch
            {
                await transaction.RollbackAsync();
                return BadRequest(new ProblemDetails { Title = "Problem updating license" });
            }
        }

        /**
        * Admin resends invite for a license by expiring old and creating new
        */
        [Authorize(Roles = "Admin")]
        [HttpPost("inviteOnly")]
        public async Task<ActionResult> CreateLicenseInvitation(LicenseIdDto licenseIdDto)
        {
            var license = await _context.Licenses.FindAsync(licenseIdDto.LicenseId);

            if (license == null) return NotFound(new ProblemDetails { Title = "License not found" });
            if (license.Status != LicenseStatus.Unregistered)
                return BadRequest(new ProblemDetails { Title = "License is already registered" });

            //expire existing license invites
            var existingInvites = await _context.LicenseInvitations
                .Where(i => i.LicenseId == license.Id 
                    && i.Email == license.InviteEmail
                    && i.UsedAt == null)
                .ToListAsync();

            foreach (var invite in existingInvites)
                invite.ExpirationDate = DateTime.UtcNow;

            var token = GenerateToken();

            var invitation = new LicenseInvitation
            {
                LicenseId = license.Id,
                Email = license.InviteEmail,
                TokenHash = HashToken(token),
                CreatedAt = DateTime.UtcNow,
                ExpirationDate = DateTime.UtcNow.AddDays(2)
            };

            _context.LicenseInvitations.Add(invitation);
            var inviteResult = await _context.SaveChangesAsync() > 0;

            if (!inviteResult)
            {
                _logger.LogError("Problem creating invite for email: {email}", license.InviteEmail);
                return BadRequest(new ProblemDetails { Title = "Failed to create the invite" });
            }

            //Send email
            var registrationUrl = _config["HostName"] + _licenseRegistrationUrl + token;
            var emailResponse = await _emailService
                .SendLicenseInvitation(invitation.Email, registrationUrl, license.Type, invitation.ExpirationDate);

            if (!emailResponse.Successful)
            {
                _logger.LogError("Failed to send license invitation to {email}: {Errors}",
                    invitation.Email,
                    string.Join(", ", emailResponse.ErrorMessages));
                //Need to build resend email batch job
                return BadRequest(new ProblemDetails { Title = "Failed to send invite email" });
            }

            return StatusCode(201);
        }

        /**
         * Allows user to register an unregistered license
         */
        [AllowAnonymous]
        [HttpPost("registerLicenseUserFromInvite")]
        public async Task<ActionResult> RegisterLicenseUserFromInvite([FromForm]RegisterLicenseUserDto registerLicenseUserDto)
        {
            //Pull invitation
            var tokenHash = HashToken(registerLicenseUserDto.InviteToken);

            var invitation = await _context.LicenseInvitations
                .Include(i => i.License)
                .FirstOrDefaultAsync(i => i.TokenHash == tokenHash);

            if (invitation == null)
                return BadRequest(new ProblemDetails { Title = "Invitation not found" });

            if (invitation.UsedAt != null || invitation.ExpirationDate < DateTime.UtcNow)
                return BadRequest(new ProblemDetails { Title = "Invitation no longer valid" });

            if (invitation.License.Status != LicenseStatus.Unregistered)
                return BadRequest(new ProblemDetails { Title = "License has already been registered" });

            //Register User
            var user = new User
            {
                UserName = registerLicenseUserDto.Username,
                Email = invitation.Email,
                LicenseId = invitation.LicenseId
            };

            var result = await _userManager.CreateAsync(user, registerLicenseUserDto.Password);

            if (!result.Succeeded)
            {
                _logger.LogError("Failed to register user with license: {user}, {license}", invitation.Email, invitation.LicenseId);
                foreach (var error in result.Errors)
                {
                    ModelState.AddModelError(error.Code, error.Description);
                }

                return ValidationProblem();
            }

            _logger.LogInformation("License User successfully created: {userEmail}, {userName}, {licenseId}",
                user.Email, user.UserName, user.LicenseId);

            //Add Role
            var roleResult = await _userManager.AddToRoleAsync(user, 
                invitation.License.Type == LicenseType.Full ? "FullLicenseUser" : "SurveyLicenseUser");

            if (!roleResult.Succeeded)
            {
                _logger.LogError("Failed to add license user to role: {userEmail}, {licenseId}, {role}",
                    user.Email, user.LicenseId, invitation.License.Type);

                foreach (var error in roleResult.Errors)
                    ModelState.AddModelError(error.Code, error.Description);

                return ValidationProblem();
            }

            _logger.LogInformation("License User successfully added role: {role}", invitation.License.Type);

            //Complete Invitation
            invitation.UsedAt = DateTime.UtcNow;
            var invitationSaved = await _context.SaveChangesAsync() > 0;

            if (!invitationSaved)
            {
                _logger.LogError("Invitation failed to mark as used: {invite}", invitation.Id);
            }

            //Update License Status to Active
            var license = await _context.Licenses.FirstOrDefaultAsync(i => i.Id == invitation.LicenseId);
            license.Status = LicenseStatus.Active;
            var licenseUpdated = await _context.SaveChangesAsync() > 0;

            if (!licenseUpdated)
            {
                _logger.LogError("License failed to update to active status: {licenseId}", license.Id);
            }

            return StatusCode(201);
        }

        /**
         * Update expiration date, add one year, or set to one year from today
         */
        [Authorize(Roles = "Admin")]
        [HttpPut("renew")]
        public async Task<ActionResult<License>> RenewLicense(LicenseIdDto licenseIdDto)
        {
            var license = await _context.Licenses.FirstOrDefaultAsync(l => l.Id == licenseIdDto.LicenseId);
            if (license == null) return NotFound(new ProblemDetails { Title = "License not found" });

            //If expiration date not past, add one year to expiration date, otherwise add one year to today.
            license.ExpirationDate = license.ExpirationDate > DateOnly.FromDateTime(DateTime.Today)
                ? license.ExpirationDate.Value.AddYears(1)
                : DateOnly.FromDateTime(DateTime.Today).AddYears(1);
            
            //Update Max Schools/Events TODO
            license.MaxSchools++;
            license.MaxEvents++;

            var licenseUpdateResult = await _context.SaveChangesAsync() > 0;
            if (!licenseUpdateResult)
            {
                _logger.LogError("Problem updating license expiration date for email: {email}", license.InviteEmail);
                return BadRequest(new ProblemDetails { Title = "Problem updating license" });
            }

            return Ok(license);
        }

        private static string HashToken(string token)
        {
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(token));
            return Convert.ToHexString(hash);
        }

        private static string GenerateToken()
        {
            return Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
                .Replace("+", "-")
                .Replace("/", "_")
                .Replace("=", "");
        }
    }
}