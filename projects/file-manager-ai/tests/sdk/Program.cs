using System.Text;
using System.Text.Json;
using Paker.Intelligence;
using Paker.Security;

// No user data or installation operations. Read exported JS contract fixtures and a
// pinned real catalogue. Ready/installed values below simulate Manager decisions.
static void Check(bool ok, string error)
{
    if (!ok) throw new InvalidDataException(error);
}
static string Text(JsonElement obj, string field) =>
    obj.TryGetProperty(field, out var value) ? value.GetString() ?? "" : "";
static void Fields(JsonElement obj, params string[] expected)
{
    var keys = obj.EnumerateObject().Select(p => p.Name).ToArray();
    Check(keys.Length == expected.Length && expected.All(k => keys.Contains(k)),
          "Unexpected or duplicate data in the JS contract");
}

using var contractDoc = JsonDocument.Parse(File.ReadAllBytes(args[0]));
var contract = contractDoc.RootElement;
Fields(contract, "format", "apps", "profiles", "packs");
Check(contract.GetProperty("format").GetInt32() == IntelligenceEngine.ContractVersion &&
      IntelligenceEngine.ContractVersion == 1, "Unsupported Intelligence contract");

var raw = File.ReadAllText(args[1]);
Check(ReleaseIntegrity.ValidCatalog(raw), "SDK rejected the pinned Paker catalogue");
using var document = JsonDocument.Parse(raw);
var catalogue = document.RootElement.GetProperty("apps").EnumerateArray()
    .ToDictionary(item => Text(item, "id"), StringComparer.Ordinal);
var models = new Dictionary<string, SmartApp>(StringComparer.Ordinal);
var windows = new HashSet<string>(StringComparer.Ordinal);
var android = new HashSet<string>(StringComparer.Ordinal);
foreach (var entry in contract.GetProperty("apps").EnumerateArray())
{
    Fields(entry, "id", "capability", "windows", "android");
    var id = Text(entry, "id");
    var capability = Text(entry, "capability");
    if (!catalogue.TryGetValue(id, out var row))
        throw new InvalidDataException($"No such catalogue entry: {id}");
    var repo = Text(row, "repo");
    var supportsWindows = ReleaseIntegrity.IsRepo(repo) &&
                          ReleaseIntegrity.IsAssetTemplate(Text(row, "asset"), ".exe");
    var supportsAndroid = false;
    if (row.TryGetProperty("android", out var apk) && apk.ValueKind == JsonValueKind.Object)
    {
        var overrideRepo = Text(apk, "repo");
        supportsAndroid = ReleaseIntegrity.IsAndroidPackage(
            overrideRepo.Length == 0 ? repo : overrideRepo, Text(apk, "package")) &&
            ReleaseIntegrity.IsAssetTemplate(Text(apk, "asset"), ".apk");
    }
    Check((supportsWindows || supportsAndroid) &&
          entry.GetProperty("windows").GetBoolean() == supportsWindows &&
          entry.GetProperty("android").GetBoolean() == supportsAndroid,
          $"Platform declarations differ for {id}");
    if (supportsWindows) windows.Add(id);
    if (supportsAndroid) android.Add(id);
    var extra = row.TryGetProperty("smartCapabilities", out var hints)
        ? hints.Deserialize<string[]>() : null;
    var model = new SmartApp(id, Text(row, "nameEn"), false, false, false, extra);
    Check(models.TryAdd(id, model), $"Repeated catalogue entry: {id}");
    Check(IntelligenceEngine.Capabilities(model).Contains(capability),
          $"SDK capability mismatch for {id}: {capability}");
}
Check(models.Count > 0, "Empty application export");

var signals = new HashSet<string>(StringComparer.Ordinal);
foreach (var signal in contract.GetProperty("profiles").EnumerateObject())
{
    Check(signals.Add(signal.Name) && SmartUsage.ValidCapability(signal.Name),
          $"Invalid or repeated capability: {signal.Name}");
    var expected = IntelligenceEngine.InferActiveProfiles(new[] { signal.Name });
    var actual = signal.Value.EnumerateArray().Select(e => e.GetString() ?? "").ToArray();
    Check(expected.SequenceEqual(actual), $"Profile inference differs for {signal.Name}");
}
Check(signals.Count > 0, "Empty profile export");

var packCount = 0;
foreach (var pack in contract.GetProperty("packs").EnumerateArray())
{
    var ids = SmartWorkspace.DecodePack(Encoding.UTF8.GetBytes(pack.GetRawText()));
    Check(ids.All(models.ContainsKey), "Pack contains an unlisted application");
    Check(SmartWorkspace.DecodePack(SmartWorkspace.EncodePack(ids)).SequenceEqual(ids),
          "SDK pack round trip changed the selection");
    foreach (var supported in new[] { windows, android })
    {
        // Declared platform support is not proof of readiness. Only these test
        // doubles receive Ready=true, to check the Manager selection rules.
        var candidates = models.Values.Select(a => a with { Ready = supported.Contains(a.Id) }).ToArray();
        var resolved = SmartWorkspace.ResolvePack(ids, candidates).Select(a => a.Id).ToArray();
        Check(resolved.Length == resolved.Distinct().Count() &&
              resolved.ToHashSet().SetEquals(ids.Where(supported.Contains)),
              "SDK resolved the wrong platform selection");
        Check(SmartWorkspace.ResolvePack(ids, candidates.Select(a => a with { Installed = true })).Length == 0,
              "SDK offered to reinstall an installed app");
        Check(SmartWorkspace.ResolvePack(ids, models.Values).Length == 0,
              "SDK offered an app without release readiness");
    }
    packCount++;
}
Check(packCount > 0, "Empty pack export");
Console.WriteLine($"PASS: Paker SDK contract 1, {models.Count} apps, {signals.Count} signals, {packCount} packs on both platforms.");
