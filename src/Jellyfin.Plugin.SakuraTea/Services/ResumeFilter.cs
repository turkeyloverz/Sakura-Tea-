using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Dto;
using MediaBrowser.Model.Querying;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Jellyfin.Plugin.SakuraTea.Services;

/// <summary>Exclude the Not Safe library before applying resume-list pagination.</summary>
public sealed class ResumeFilter(ILibraryManager libraryManager) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (context.ActionDescriptor is not ControllerActionDescriptor action
            || action.ControllerName != "Items"
            || action.MethodInfo.Name is not ("GetResumeItems" or "GetResumeItemsLegacy"))
        {
            await next();
            return;
        }

        // Read the authorized resume list once, then paginate the permitted items.
        // Filtering an already limited page could leave Continue Watching empty
        // even when eligible titles exist further down the list.
        int start = context.ActionArguments.TryGetValue("startIndex", out var startValue) && startValue is int s ? Math.Max(0, s) : 0;
        int? limit = context.ActionArguments.TryGetValue("limit", out var limitValue) && limitValue is int l ? Math.Max(0, l) : null;
        bool count = !context.ActionArguments.TryGetValue("enableTotalRecordCount", out var countValue) || countValue is not false;
        context.ActionArguments["startIndex"] = 0;
        context.ActionArguments["limit"] = null;
        context.ActionArguments["enableTotalRecordCount"] = true;

        var executed = await next();
        if (executed.Exception is not null || executed.Result is not ObjectResult { Value: QueryResult<BaseItemDto> result }) return;

        var visible = result.Items.Where(dto =>
        {
            var item = libraryManager.GetItemById(dto.Id);
            return item is not null && !libraryManager.GetCollectionFolders(item)
                .Any(folder => string.Equals(folder.Name?.Trim(), "Not Safe", StringComparison.OrdinalIgnoreCase));
        }).ToArray();

        result.TotalRecordCount = count ? visible.Length : 0;
        result.StartIndex = start;
        result.Items = (limit is int take ? visible.Skip(start).Take(take) : visible.Skip(start)).ToArray();
    }
}
