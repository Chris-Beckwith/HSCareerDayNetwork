namespace CareerDayApi.Models
{
    public class ResetPasswordEmailModel
    {
        public string Name { get; set; }
        public string ResetUrl { get; set; }
        public TimeSpan Expiration { get; set; }
    }
}