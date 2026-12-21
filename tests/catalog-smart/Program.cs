using System.Text.Json;
using Paker.Intelligence;
using Paker.Security;

var raw = File.ReadAllText("apps.json");
if (!ReleaseIntegrity.ValidCatalog(raw))
    throw new InvalidDataException("Invalid Manager catalogue");
using var document = JsonDocument.Parse(raw);
var apps = document.RootElement.GetProperty("apps").EnumerateArray()
    .ToDictionary(item => item.GetProperty("id").GetString()!, StringComparer.Ordinal);
var allowed = IntelligenceEngine.Profiles.SelectMany(p => p.Needs).ToHashSet(StringComparer.Ordinal);
foreach (var (id, row) in apps) {
    if (!row.TryGetProperty("smartCapabilities", out var extra)) continue;
    var labels = extra.Deserialize<string[]>() ?? throw new InvalidDataException(id);
    if (labels.Length == 0 || labels.Any(label => !allowed.Contains(label)) ||
        labels.Distinct(StringComparer.Ordinal).Count() != labels.Length)
        throw new InvalidDataException("Unknown or duplicate capability for " + id);
}

foreach (var (id, capability, profile) in new[] {
    ("monitor", "hardware", "service"), ("speedtest", "network", "service"),
    ("iptv", "video-stream", "home")
}) {
    var row = apps[id];
    var repo = row.GetProperty("repo").GetString()!;
    var apk = row.GetProperty("android");
    if (!ReleaseIntegrity.IsRepo(repo) ||
        !ReleaseIntegrity.IsAssetTemplate(row.GetProperty("asset").GetString()!, ".exe") ||
        !ReleaseIntegrity.IsAndroidPackage(repo, apk.GetProperty("package").GetString()!) ||
        !ReleaseIntegrity.IsAssetTemplate(apk.GetProperty("asset").GetString()!, ".apk"))
        throw new InvalidDataException("Platform mismatch for " + id);

    var app = new SmartApp(id, row.GetProperty("nameEn").GetString()!, false, false, false,
                           row.GetProperty("smartCapabilities").Deserialize<string[]>());
    var profiles = new[] { profile };
    var pack = SmartWorkspace.DecodePack(SmartWorkspace.EncodePack(new[]{ id }));
    if (!IntelligenceEngine.Capabilities(app).SequenceEqual(new[]{ capability }) ||
        SmartWorkspace.PersonalCatalog(new[]{ app }, profiles).Single().Id != id ||
        SmartWorkspace.ResolvePack(pack, new[]{ app }).Length != 0)
        throw new InvalidDataException("Incorrect hint or unverified installer offered for " + id);
    // Simulate availability without downloading or installing anything.
    var ready = new[]{ app with { Ready = true } };
    var match = IntelligenceEngine.Recommend(ready, profiles, Array.Empty<string>()).Single();
    if (!match.Installable || match.App.Id != id || match.Capability != capability ||
        IntelligenceEngine.Recommend(ready, profiles, new[]{ capability }).Length != 0 ||
        SmartWorkspace.ResolvePack(pack, new[]{ app with { Ready=true, Installed=true } }).Length != 0)
        throw new InvalidDataException("Recommendation or existing-coverage check failed for " + id);
    var existing = new[] { capability };
    var hidden = SmartFeedback.Filter(ready, new[] { id });
    if (IntelligenceEngine.PakerAlternatives(ready, profiles, existing).Single().Id != id ||
        IntelligenceEngine.PakerAlternatives(hidden, profiles, existing).Length != 0 ||
        SmartWorkspace.ResolvePack(pack, hidden).Length != 0 ||
        SmartWorkspace.PersonalCatalog(hidden, profiles).Length != 0)
        throw new InvalidDataException("Excluded app resurfaced or alternative lost for " + id);
    Console.WriteLine($"PASS: {profile} / {capability} / {id}, Windows and Android metadata");
}
