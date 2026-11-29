using Jellyfin.Plugin.SakuraTea.Helpers;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.SakuraTea.Controllers;

[ApiController]
[Route("SakuraTea")]
public sealed class SakuraTeaAssetsController : ControllerBase
{
    [Authorize]
    [HttpGet("HomeArtwork")]
    public ActionResult GetHomeArtwork([FromQuery] string ids, [FromServices] ILibraryManager library,
        [FromServices] IUserManager users)
    {
        Response.Headers.CacheControl = "no-store";
        if (!Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out var userId)
            || users.GetUserById(userId) is not { } user) return Unauthorized();
        var requested = ids.Split(',');
        if (requested.Length > 64) return BadRequest();
        var restricted = new List<string>();
        foreach (var value in requested.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            if (!Guid.TryParse(value, out var id)) continue;
            var item = library.GetItemById<BaseItem>(id, user);
            if (item is not null && item.IsVisible(user) && HomeArtwork.IsRestricted(library, item))
                restricted.Add(value);
        }
        return Ok(new { restricted });
    }

    // Visual settings are readable by signed-in viewers, not just administrators.
    [HttpGet("Settings")]
    [Authorize]
    public ActionResult GetSettings()
    {
        Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
        return Ok(SakuraTeaPlugin.Instance.Configuration);
    }

    [HttpGet("{assetFileName}")]
    [AllowAnonymous]
    public ActionResult GetAsset(string assetFileName)
    {
        if (!FrontendAssets.ByFileName.TryGetValue(assetFileName, out FrontendAssets.Asset? asset))
            return NotFound();

        Stream? stream = typeof(SakuraTeaPlugin).Assembly.GetManifestResourceStream(asset.ResourceName);
        if (stream is null) return NotFound();

        Response.Headers.CacheControl = "public, max-age=3600";
        return File(stream, asset.ContentType);
    }
}
