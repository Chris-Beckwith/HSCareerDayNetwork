using System.ComponentModel.DataAnnotations;

namespace CareerDayApi.DTOs
{
    public class ContactRequestDto
    {
        public string Name { get; set; }

        [Required]
        public string Email { get; set; }

        [Required]
        public int Reason { get; set; }

        [Required]
        public string Description { get; set; }

        [Required]
        public string TurnstileToken { get; set; }
    }

    public enum RequestOptions
    {
        General,
        Support,
        Licensing,
        Feedback,
        Other
    }
}