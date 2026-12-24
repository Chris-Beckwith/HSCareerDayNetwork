using System.Net;
using CareerDayApi.Data;
using CareerDayApi.DTOs;
using CareerDayApi.Entities;
using CareerDayApi.Models;
using CareerDayApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace CareerDayApi.Controllers
{
    public class EmailController(EmailService emailService, UserManager<User> userManager, IConfiguration config,
        TurnstileService turnstileService, IOptions<DataProtectionTokenProviderOptions> tokenOptions, 
        ILogger<EmailController> logger) : BaseApiController
    {
        private readonly EmailService _emailService = emailService;
        private readonly UserManager<User> _userManager = userManager;
        private readonly IConfiguration _config = config;
        private readonly TurnstileService _turnstileService = turnstileService;
        private readonly IOptions<DataProtectionTokenProviderOptions> _tokenOptions = tokenOptions;
        private readonly ILogger<EmailController> _logger = logger;

        private readonly string _resetPasswordUrl = "reset";

        /**
         * Sends contact requests to support@hscareerdaynetwork.com
         */
        [AllowAnonymous]
        [HttpPost("contact")]
        public async Task<ActionResult> SendContact([FromForm]ContactRequestDto contactRequestDto)
        {
            var isValid = await _turnstileService.VerifyAsync(contactRequestDto.TurnstileToken);
            if (!isValid) return BadRequest(new ProblemDetails { Title = "Varification failed. Please try again." });
            
            string reason = (RequestOptions)contactRequestDto.Reason switch
            {
                RequestOptions.General => "General Inquiry",
                RequestOptions.Support => "Technical Support",
                RequestOptions.Licensing => "Licensing Information",
                RequestOptions.Feedback => "Feedback / Suggestion",
                RequestOptions.Other => "Other",
                _ => "General",
            };

            var model = new ContactEmailModel
            {
                Subject = "Career Day Support - " + reason,
                Name = contactRequestDto.Name,
                Email = contactRequestDto.Email,
                Reason = reason,
                Description = contactRequestDto.Description
            };

            var emailResponse = await _emailService.SendContactEmail(model);

            if (!emailResponse.Successful)
            {
                _logger.LogError("Failed to send contact email: {Errors}", 
                    string.Join(", ", emailResponse.ErrorMessages));
                return BadRequest(new ProblemDetails { Title = "Failed to submit your message please try again." });
            }

            return StatusCode(201);
        }

        /**
         * Sends reset password email
         */
        [AllowAnonymous]
        [HttpPost("reset")]
        public async Task<ActionResult> SendReset([FromForm]ResetRequestDto resetRequestDto)
        {
            var isValid = await _turnstileService.VerifyAsync(resetRequestDto.TurnstileToken);
            if (!isValid) return BadRequest(new ProblemDetails { Title = "Varification failed. Please try again." });

            var user = await _userManager.FindByNameAsync(resetRequestDto.usernameEmail)
                ?? await _userManager.FindByEmailAsync(resetRequestDto.usernameEmail);

            if (user == null) return StatusCode(201);

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);

            var encodedToken = WebUtility.UrlEncode(token);
            var encodedEmail = WebUtility.UrlEncode(user.Email);

            var resetUrl = _config["HostName"] + _resetPasswordUrl + $"?email={encodedEmail}&token={encodedToken}";

            var model = new ResetPasswordEmailModel
            {
                Name = user.UserName,
                ResetUrl = resetUrl,
                Expiration = _tokenOptions.Value.TokenLifespan
            };

            var emailResponse = await _emailService.SendResetPasswordEmailAsync(user.Email, model);
            if (!emailResponse.Successful)
            {
                _logger.LogError("Failed to send contact email: {Errors}", 
                    string.Join(", ", emailResponse.ErrorMessages));
            }

            return StatusCode(201);
        }
    }
}