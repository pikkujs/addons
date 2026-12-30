# @pikku/addon-wordpress

WordPress integration for Pikku.

## Use it

```bash
bun add @pikku/addon-wordpress
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'wordpress', package: '@pikku/addon-wordpress' })
```

## Variables

- `WORDPRESS_BASE_URL` — The base URL for the WordPress API.

## Credentials

Each user connects their own.

- `wordpress` — WordPress integration for Pikku.

## Functions

<details>
<summary>All 223 functions</summary>

- `createBlockRenderer`
- `createBlock`
- `createBlocksAutosaves`
- `createBlocks`
- `createCategories`
- `createCategory`
- `createComment`
- `createComments`
- `createFontFamiliesFontFaces`
- `createFontFamilies`
- `createFontFamily`
- `createGlobalStyle`
- `createMedia2`
- `createMediaEdit`
- `createMediaPostProcess`
- `createMedia`
- `createMenuItem`
- `createMenuItemsAutosaves`
- `createMenuItems`
- `createMenus2`
- `createMenus`
- `createNavigation2`
- `createNavigationAutosaves`
- `createNavigation`
- `createPage`
- `createPagesAutosaves`
- `createPages`
- `createPlugin`
- `createPlugins`
- `createPost`
- `createPostsAutosaves`
- `createPosts`
- `createSettings`
- `createSidebar`
- `createTag`
- `createTags`
- `createTemplatePart`
- `createTemplatePartsAutosaves`
- `createTemplateParts`
- `createTemplate`
- `createTemplatesAutosaves`
- `createTemplates`
- `createUser`
- `createUsersApplicationPassword`
- `createUsersApplicationPasswords`
- `createUsersMe`
- `createUsers`
- `createWidgetTypesEncode`
- `createWidgetTypesRender`
- `createWidget`
- `createWidgets`
- `createWpPatternCategory2`
- `createWpPatternCategory`
- `deleteBlock`
- `deleteBlocksRevision`
- `deleteCategory`
- `deleteComment`
- `deleteFontFamiliesFontFace`
- `deleteFontFamily`
- `deleteMedia`
- `deleteMenuItem`
- `deleteMenus`
- `deleteNavigationRevision`
- `deleteNavigation`
- `deletePage`
- `deletePagesRevision`
- `deletePlugin`
- `deletePost`
- `deletePostsRevision`
- `deleteTag`
- `deleteTemplatePart`
- `deleteTemplatePartsRevision`
- `deleteTemplate`
- `deleteTemplatesRevision`
- `deleteUser`
- `deleteUsersApplicationPassword`
- `deleteUsersApplicationPasswords`
- `deleteUsersMe`
- `deleteWidget`
- `deleteWpPatternCategory`
- `getBlockRenderer`
- `getBlockType2`
- `getBlockType`
- `getBlock`
- `getBlocksAutosave`
- `getBlocksRevision`
- `getCategory`
- `getComment`
- `getFontCollection`
- `getFontFamiliesFontFace`
- `getFontFamily`
- `getGlobalStyle`
- `getGlobalStylesRevision`
- `getGlobalStylesTheme`
- `getMedia`
- `getMenuItem`
- `getMenuItemsAutosave`
- `getMenuLocation`
- `getMenus`
- `getNavigationAutosave`
- `getNavigationRevision`
- `getNavigation`
- `getPage`
- `getPagesAutosave`
- `getPagesRevision`
- `getPlugin`
- `getPost`
- `getPostsAutosave`
- `getPostsRevision`
- `getSidebar`
- `getStatus`
- `getTag`
- `getTaxonomy`
- `getTemplatePart`
- `getTemplatePartsAutosave`
- `getTemplatePartsRevision`
- `getTemplate`
- `getTemplatesAutosave`
- `getTemplatesRevision`
- `getTheme`
- `getType`
- `getUser`
- `getUsersApplicationPassword`
- `getWidgetType`
- `getWidget`
- `getWpPatternCategory`
- `listBlockDirectorySearch`
- `listBlockPatternsCategories`
- `listBlockPatternsPatterns`
- `listBlockTypes`
- `listBlocksAutosaves`
- `listBlocksRevisions`
- `listBlocks`
- `listCategories`
- `listComments`
- `listFontCollections`
- `listFontFamiliesFontFaces`
- `listFontFamilies`
- `listGlobalStylesRevisions`
- `listGlobalStylesThemesVariations`
- `listMedia`
- `listMenuItemsAutosaves`
- `listMenuItems`
- `listMenuLocations`
- `listMenus`
- `listNavigationAutosaves`
- `listNavigationRevisions`
- `listNavigation`
- `listPagesAutosaves`
- `listPagesRevisions`
- `listPages`
- `listPatternDirectoryPatterns`
- `listPlugins`
- `listPostsAutosaves`
- `listPostsRevisions`
- `listPosts`
- `listSearch`
- `listSettings`
- `listSidebars`
- `listStatuses`
- `listTags`
- `listTaxonomies`
- `listTemplatePartsAutosaves`
- `listTemplatePartsLookup`
- `listTemplatePartsRevisions`
- `listTemplateParts`
- `listTemplatesAutosaves`
- `listTemplatesLookup`
- `listTemplatesRevisions`
- `listTemplates`
- `listThemes`
- `listTypes`
- `listUsersApplicationPasswordsIntrospect`
- `listUsersApplicationPasswords`
- `listUsersMe`
- `listUsers`
- `listWidgetTypes`
- `listWidgets`
- `listWpPatternCategory`
- `updateBlock2`
- `updateBlock`
- `updateCategory2`
- `updateCategory`
- `updateComment2`
- `updateComment`
- `updateFontFamily2`
- `updateFontFamily`
- `updateGlobalStyle2`
- `updateGlobalStyle`
- `updateMedia2`
- `updateMedia`
- `updateMenuItem2`
- `updateMenuItem`
- `updateMenus2`
- `updateMenus`
- `updateNavigation2`
- `updateNavigation`
- `updatePage2`
- `updatePage`
- `updatePlugin2`
- `updatePlugin`
- `updatePost2`
- `updatePost`
- `updateSettings2`
- `updateSettings`
- `updateSidebar2`
- `updateSidebar`
- `updateTag2`
- `updateTag`
- `updateTemplate2`
- `updateTemplatePart2`
- `updateTemplatePart`
- `updateTemplate`
- `updateUser2`
- `updateUser`
- `updateUsersApplicationPassword2`
- `updateUsersApplicationPassword`
- `updateUsersMe2`
- `updateUsersMe`
- `updateWidget2`
- `updateWidget`
- `updateWpPatternCategory2`
- `updateWpPatternCategory`

</details>
