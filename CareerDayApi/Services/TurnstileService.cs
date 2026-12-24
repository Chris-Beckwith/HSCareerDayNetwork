using System.Text.Json.Serialization;

namespace CareerDayApi.Services
{
    public class TurnstileResponse
    {
        [JsonPropertyName("success")]
        public bool Success { get; set; }

        [JsonPropertyName("error-codes")]
        public string[] ErrorCodes { get; set; }
    }

    public class TurnstileService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;
        private readonly ILogger<TurnstileService> _logger;
        private const string _verifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

        public TurnstileService(HttpClient httpClient, IConfiguration config, ILogger<TurnstileService> logger)
        {
            _httpClient = httpClient;
            _config = config;
            _logger = logger;
        }

        public async Task<bool> VerifyAsync(string token)
        {
            if (string.IsNullOrWhiteSpace(token) || token.Length > 2048)
                return false;

            var parameters = new Dictionary<string, string>
            {
                { "secret", _config["Turnstile:SecretKey"] },
                { "response", token }
            };

            try
            {
                using var content = new FormUrlEncodedContent(parameters);
                using var response = await _httpClient.PostAsync(_verifyUrl, content);

                response.EnsureSuccessStatusCode();

                var result = await response.Content.ReadFromJsonAsync<TurnstileResponse>();

                if (result?.Success != true)
                {
                    _logger.LogWarning("Turnstile verification failed: {Errors}",
                        string.Join(", ", result?.ErrorCodes ?? Array.Empty<string>()));
                }

                return result?.Success == true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Turnstile verification request failed.");
                return false;
            }
        }
    }
}