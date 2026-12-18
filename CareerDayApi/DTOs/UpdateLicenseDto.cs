using System.ComponentModel.DataAnnotations;
using CareerDayApi.Entities;

namespace CareerDayApi.DTOs
{
    public class UpdateLicenseDto
    {
        [Required]
        public int LicenseId { get; set; }
        
        [Required]
        [EnumDataType(typeof(LicenseType))]
        public LicenseType Type { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Maximum schools must be at least 1")]
        public int MaxSchools { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Maximum events must be at least 1")]
        public int MaxEvents { get; set; }

        [Required]
        [EnumDataType(typeof(LicenseStatus))]
        public LicenseStatus Status { get; set; }
    }
}