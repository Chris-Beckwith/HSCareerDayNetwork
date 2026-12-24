namespace CareerDayApi.Models
{
    public class ContactEmailModel
    {
        public string Subject { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; }
        public string Reason { get; set; }
        public string Description { get; set; }
    }
}