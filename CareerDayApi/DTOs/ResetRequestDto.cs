using System.ComponentModel.DataAnnotations;

namespace CareerDayApi.DTOs
{
    public class ResetRequestDto
    {
        [Required]
        public string usernameEmail { get; set; }
        
        [Required]
        public string TurnstileToken { get; set; }
    }
}