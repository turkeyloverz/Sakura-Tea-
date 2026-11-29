using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;

namespace Jellyfin.Plugin.SakuraTea.Helpers;

internal static class HomeArtwork
{
    public static bool IsRestricted(ILibraryManager library, BaseItem item)
    {
        static bool Matches(BaseItem folder) =>
            string.Equals(folder.Name?.Trim(), "Not Safe", StringComparison.OrdinalIgnoreCase);

        if (item is CollectionFolder) return Matches(item);
        return library.GetCollectionFolders(item).Any(Matches);
    }
}
